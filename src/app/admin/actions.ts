"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/db";
import {
  adminUsers,
  categories,
  orderStatus,
  productImages,
  productVariants,
  products,
  shippingZones,
  type OrderStatus
} from "@/db/schema";
import { requireAdmin } from "@/lib/admin-session";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { createUploadSignature, UPLOAD_FOLDER } from "@/lib/cloudinary";
import { slugify } from "@/lib/format";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { categorySchema, productSchema, shippingZoneSchema, variantSchema } from "@/lib/validations";
import { notifyOrderPaid, notifyOrderShipped } from "@/services/notifications";
import { changeOrderStatus } from "@/services/orders";

export type ActionState = { error?: string; success?: string };

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");

  const limitKey = `login:${clientIp(await headers())}:${email}`;
  const limit = rateLimit(limitKey, 5, 15 * 60_000);
  if (!limit.allowed) {
    return { error: `Demasiados intentos. Intenta de nuevo en ${Math.ceil(limit.retryAfterMs / 60_000)} minutos.` };
  }

  const user = await db.query.adminUsers.findFirst({ where: eq(adminUsers.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Correo o contraseña incorrectos" };
  }
  resetRateLimit(limitKey);

  const token = await createSessionToken({ sub: user.id, email: user.email, name: user.name });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function saveProductAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const optionalNumber = (key: string) => (formData.get(key) ? formData.get(key) : undefined);

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    categoryId: formData.get("categoryId"),
    description: formData.get("description"),
    material: formData.get("material") || undefined,
    warrantyMonths: optionalNumber("warrantyMonths"),
    deliveryDays: formData.get("deliveryDays"),
    basePrice: formData.get("basePrice"),
    compareAtPrice: optionalNumber("compareAtPrice"),
    active: formData.get("active") === "on",
    featured: formData.get("featured") === "on",
    images: String(formData.get("images") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${issue.path.join(".")}: ${issue.message}` };
  }

  const { images, ...data } = parsed.data;
  const slug = slugify(data.slug || data.name);

  const clash = await db.query.products.findFirst({
    where: id ? and(eq(products.slug, slug), ne(products.id, id)) : eq(products.slug, slug)
  });
  if (clash) return { error: "Ya existe un producto con ese slug" };

  const values = {
    ...data,
    slug,
    material: data.material ?? null,
    warrantyMonths: data.warrantyMonths ?? null,
    compareAtPrice: data.compareAtPrice || null
  };

  const productId = await db.transaction(async (tx) => {
    const [row] = id
      ? await tx.update(products).set(values).where(eq(products.id, id)).returning()
      : await tx.insert(products).values(values).returning();
    await tx.delete(productImages).where(eq(productImages.productId, row.id));
    if (images.length) {
      await tx.insert(productImages).values(images.map((url, position) => ({ productId: row.id, url, alt: row.name, position })));
    }
    return row.id;
  });

  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/productos/${productId}`);
  return { success: "Producto guardado" };
}

export async function addVariantAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const parsed = variantSchema.safeParse({
    sku: formData.get("sku"),
    name: formData.get("name"),
    size: formData.get("size") || undefined,
    color: formData.get("color") || undefined,
    price: formData.get("price"),
    stock: formData.get("stock")
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const exists = await db.query.productVariants.findFirst({ where: eq(productVariants.sku, parsed.data.sku) });
  if (exists) return { error: "El SKU ya existe" };

  await db.insert(productVariants).values({ ...parsed.data, productId });
  revalidatePath(`/admin/productos/${productId}`);
  return { success: "Variante agregada" };
}

export async function updateVariantAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));
  if (!Number.isInteger(price) || price < 1000 || !Number.isInteger(stock) || stock < 0) return;

  const [row] = await db
    .update(productVariants)
    .set({ price, stock, active: formData.get("active") === "on" })
    .where(eq(productVariants.id, id))
    .returning();
  revalidatePath(`/admin/productos/${row.productId}`);
  revalidatePath("/", "layout");
}

export async function updateOrderStatusAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as OrderStatus;
  if (!orderStatus.enumValues.includes(status)) return { error: "Estado inválido" };

  try {
    const change = await changeOrderStatus(id, status, {
      carrier: String(formData.get("carrier") ?? "").trim(),
      trackingNumber: String(formData.get("trackingNumber") ?? "").trim()
    });
    if (change?.next === "SHIPPED") after(() => notifyOrderShipped(id));
    if (change?.next === "PAID" && change.previous === "PENDING") after(() => notifyOrderPaid(id));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar el pedido" };
  }

  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
  revalidatePath("/", "layout");
  return { success: "Pedido actualizado" };
}

export async function getUploadSignatureAction(folder?: string) {
  await requireAdmin();
  const safeFolder = folder && /^tienda\/[a-z0-9-]+$/.test(folder) ? folder : UPLOAD_FOLDER;
  return createUploadSignature(safeFolder);
}

export async function saveCategoryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description") || undefined,
    imageUrl: String(formData.get("imageUrl") ?? "").split("\n")[0] || undefined,
    position: formData.get("position") || 0
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const slug = slugify(parsed.data.slug || parsed.data.name);
  const clash = await db.query.categories.findFirst({
    where: id ? and(eq(categories.slug, slug), ne(categories.id, id)) : eq(categories.slug, slug)
  });
  if (clash) return { error: "Ya existe una categoría con ese slug" };

  const values = { ...parsed.data, slug, description: parsed.data.description ?? null, imageUrl: parsed.data.imageUrl ?? null };
  if (id) await db.update(categories).set(values).where(eq(categories.id, id));
  else await db.insert(categories).values(values);

  revalidatePath("/", "layout");
  if (!id) redirect("/admin/categorias");
  return { success: "Categoría guardada" };
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const used = await db.query.products.findFirst({ where: eq(products.categoryId, id) });
  if (used) return;
  await db.delete(categories).where(eq(categories.id, id));
  revalidatePath("/", "layout");
}

export async function saveShippingZoneAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const parsed = shippingZoneSchema.safeParse({
    city: formData.get("city"),
    department: formData.get("department"),
    price: formData.get("price"),
    estimatedDays: formData.get("estimatedDays"),
    active: formData.get("active") === "on"
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const clash = await db.query.shippingZones.findFirst({
    where: and(
      eq(shippingZones.city, parsed.data.city),
      eq(shippingZones.department, parsed.data.department),
      id ? ne(shippingZones.id, id) : undefined
    )
  });
  if (clash) return { error: "Esa ciudad ya tiene una tarifa" };

  if (id) await db.update(shippingZones).set(parsed.data).where(eq(shippingZones.id, id));
  else await db.insert(shippingZones).values(parsed.data);

  revalidatePath("/admin/envios");
  revalidatePath("/checkout");
  return { success: id ? "Tarifa actualizada" : "Ciudad agregada" };
}

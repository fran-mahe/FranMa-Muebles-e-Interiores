"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { adminUsers, orderStatus, orders, productImages, productVariants, products, type OrderStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-session";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { productSchema, variantSchema } from "@/lib/validations";

export type ActionState = { error?: string; success?: string };

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");

  const user = await db.query.adminUsers.findFirst({ where: eq(adminUsers.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Correo o contraseña incorrectos" };
  }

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

export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as OrderStatus;
  if (!orderStatus.enumValues.includes(status)) return;
  await db.update(orders).set({ status }).where(eq(orders.id, id));
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
}

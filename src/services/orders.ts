import { and, eq, inArray, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { customers, orderItems, orders, payments, productVariants, shippingZones } from "@/db/schema";
import type { CheckoutInput } from "@/lib/validations";
import type { WompiTransaction } from "@/lib/wompi";

export class CheckoutError extends Error {}

const newReference = () => {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `CD-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
};

export async function createOrder(input: CheckoutInput) {
  const quantities = new Map<string, number>();
  for (const item of input.items) {
    quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
  }

  const variants = await db.query.productVariants.findMany({
    where: inArray(productVariants.id, [...quantities.keys()]),
    with: { product: true }
  });

  if (variants.length !== quantities.size) throw new CheckoutError("Algunos productos ya no están disponibles");

  for (const v of variants) {
    const qty = quantities.get(v.id)!;
    if (!v.active || !v.product.active) throw new CheckoutError(`${v.product.name} ya no está disponible`);
    if (v.stock < qty) throw new CheckoutError(`Solo quedan ${v.stock} unidades de ${v.product.name} (${v.name})`);
  }

  const zone = await db.query.shippingZones.findFirst({
    where: and(eq(shippingZones.id, input.shipping.zoneId), eq(shippingZones.active, true))
  });
  if (!zone) throw new CheckoutError("No realizamos envíos a la ciudad seleccionada");

  const subtotal = variants.reduce((sum, v) => sum + v.price * quantities.get(v.id)!, 0);
  const total = subtotal + zone.price;

  return db.transaction(async (tx) => {
    const [customer] = await tx
      .insert(customers)
      .values(input.customer)
      .onConflictDoUpdate({
        target: customers.email,
        set: {
          name: input.customer.name,
          phone: input.customer.phone,
          documentType: input.customer.documentType,
          documentNumber: input.customer.documentNumber
        }
      })
      .returning();

    const [order] = await tx
      .insert(orders)
      .values({
        reference: newReference(),
        customerId: customer.id,
        shippingZoneId: zone.id,
        address: input.shipping.address,
        addressDetails: input.shipping.addressDetails || null,
        notes: input.shipping.notes || null,
        subtotal,
        shippingCost: zone.price,
        total
      })
      .returning();

    await tx.insert(orderItems).values(
      variants.map((v) => ({
        orderId: order.id,
        variantId: v.id,
        productName: v.product.name,
        variantName: v.name,
        sku: v.sku,
        unitPrice: v.price,
        quantity: quantities.get(v.id)!
      }))
    );

    return { order, customer };
  });
}

export async function applyTransaction(transaction: WompiTransaction) {
  const order = await db.query.orders.findFirst({ where: eq(orders.reference, transaction.reference) });
  if (!order) return { ok: false as const, reason: "order_not_found" };
  if (transaction.currency !== "COP" || transaction.amount_in_cents !== order.total * 100) {
    return { ok: false as const, reason: "amount_mismatch" };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(payments)
      .values({
        orderId: order.id,
        transactionId: transaction.id,
        status: transaction.status,
        amount: transaction.amount_in_cents / 100,
        method: transaction.payment_method_type ?? null,
        raw: transaction
      })
      .onConflictDoUpdate({
        target: payments.transactionId,
        set: { status: transaction.status, raw: transaction }
      });

    if (transaction.status !== "APPROVED") return;

    const updated = await tx
      .update(orders)
      .set({ status: "PAID" })
      .where(and(eq(orders.id, order.id), eq(orders.status, "PENDING")))
      .returning({ id: orders.id });

    if (updated.length === 0) return;

    const items = await tx.query.orderItems.findMany({ where: eq(orderItems.orderId, order.id) });
    for (const item of items) {
      await tx
        .update(productVariants)
        .set({ stock: sql`greatest(${productVariants.stock} - ${item.quantity}, 0)` })
        .where(eq(productVariants.id, item.variantId));
    }
  });

  return { ok: true as const };
}

export async function getOrderByReference(reference: string) {
  return db.query.orders.findFirst({
    where: eq(orders.reference, reference),
    with: { items: true, shippingZone: true, customer: true }
  });
}

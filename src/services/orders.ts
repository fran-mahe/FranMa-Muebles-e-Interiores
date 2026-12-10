import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { TransactionRollbackError } from "drizzle-orm/errors";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { customers, orderItems, orders, payments, productVariants, shippingZones, type OrderStatus } from "@/db/schema";
import type { CheckoutInput } from "@/lib/validations";
import type { WompiTransaction } from "@/lib/wompi";

export class CheckoutError extends Error {}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const PENDING_ORDER_TTL_MINUTES = 60;

const newReference = () => {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `CD-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
};

async function reserveStock(tx: Tx, orderId: string) {
  const items = await tx.query.orderItems.findMany({ where: eq(orderItems.orderId, orderId) });
  for (const item of items) {
    const updated = await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
      .where(and(eq(productVariants.id, item.variantId), sql`${productVariants.stock} >= ${item.quantity}`))
      .returning({ id: productVariants.id });
    if (updated.length === 0) return false;
  }
  return true;
}

async function releaseStock(tx: Tx, orderId: string) {
  const items = await tx.query.orderItems.findMany({ where: eq(orderItems.orderId, orderId) });
  for (const item of items) {
    await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} + ${item.quantity}` })
      .where(eq(productVariants.id, item.variantId));
  }
}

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

    if (!(await reserveStock(tx, order.id))) {
      tx.rollback();
    }

    return { order, customer };
  }).catch((error) => {
    if (error instanceof TransactionRollbackError) {
      throw new CheckoutError("Otro cliente acaba de comprar las últimas unidades. Revisa tu carrito.");
    }
    throw error;
  });
}

export type ApplyResult =
  | { ok: false; reason: "order_not_found" | "amount_mismatch" }
  | { ok: true; becamePaid: boolean; orderId: string };

export async function applyTransaction(transaction: WompiTransaction): Promise<ApplyResult> {
  const order = await db.query.orders.findFirst({ where: eq(orders.reference, transaction.reference) });
  if (!order) return { ok: false, reason: "order_not_found" };
  if (transaction.currency !== "COP" || transaction.amount_in_cents !== order.total * 100) {
    return { ok: false, reason: "amount_mismatch" };
  }

  const becamePaid = await db.transaction(async (tx) => {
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

    if (transaction.status !== "APPROVED") return false;

    const [current] = await tx
      .select({ status: orders.status, stockReserved: orders.stockReserved })
      .from(orders)
      .where(eq(orders.id, order.id))
      .for("update");

    if (current.status !== "PENDING" && current.status !== "CANCELLED") return false;

    if (!current.stockReserved) {
      const items = await tx.query.orderItems.findMany({ where: eq(orderItems.orderId, order.id) });
      for (const item of items) {
        await tx
          .update(productVariants)
          .set({ stock: sql`greatest(${productVariants.stock} - ${item.quantity}, 0)` })
          .where(eq(productVariants.id, item.variantId));
      }
    }

    await tx.update(orders).set({ status: "PAID", paidAt: new Date(), stockReserved: true }).where(eq(orders.id, order.id));
    return true;
  });

  return { ok: true, becamePaid, orderId: order.id };
}

export type StatusChange = { previous: OrderStatus; next: OrderStatus } | null;

export async function changeOrderStatus(
  orderId: string,
  next: OrderStatus,
  shipping?: { carrier?: string | null; trackingNumber?: string | null }
): Promise<StatusChange> {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!current) return null;

    const patch: Partial<typeof orders.$inferInsert> = {};
    if (shipping) {
      patch.carrier = shipping.carrier || null;
      patch.trackingNumber = shipping.trackingNumber || null;
    }

    if (current.status !== next) {
      patch.status = next;
      if (next === "CANCELLED" && current.stockReserved) {
        await releaseStock(tx, orderId);
        patch.stockReserved = false;
      }
      if (next !== "CANCELLED" && !current.stockReserved) {
        if (!(await reserveStock(tx, orderId))) throw new Error("Stock insuficiente para reactivar el pedido");
        patch.stockReserved = true;
      }
      if (next === "PAID" && !current.paidAt) patch.paidAt = new Date();
      if (next === "SHIPPED" && !current.shippedAt) patch.shippedAt = new Date();
    }

    if (Object.keys(patch).length) await tx.update(orders).set(patch).where(eq(orders.id, orderId));
    return current.status !== next ? { previous: current.status, next } : null;
  });
}

export async function expirePendingOrders(now = new Date()) {
  const cutoff = new Date(now.getTime() - PENDING_ORDER_TTL_MINUTES * 60_000);
  const stale = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "PENDING"), lt(orders.createdAt, cutoff)));

  let expired = 0;
  for (const { id } of stale) {
    const approved = await db.query.payments.findFirst({
      where: and(eq(payments.orderId, id), eq(payments.status, "APPROVED"))
    });
    if (approved) continue;
    const change = await changeOrderStatus(id, "CANCELLED");
    if (change) expired++;
  }
  return { checked: stale.length, expired };
}

export async function getOrderByReference(reference: string) {
  return db.query.orders.findFirst({
    where: eq(orders.reference, reference),
    with: { items: true, shippingZone: true, customer: true }
  });
}

export async function getOrderForEmail(orderId: string) {
  return db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: { items: true, shippingZone: true, customer: true }
  });
}

export type OrderWithDetails = NonNullable<Awaited<ReturnType<typeof getOrderForEmail>>>;

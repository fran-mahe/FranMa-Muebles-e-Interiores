import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { categories, customers, orders, productVariants, products, shippingZones } from "@/db/schema";
import type { CheckoutInput } from "@/lib/validations";
import { applyTransaction, changeOrderStatus, CheckoutError, createOrder, expirePendingOrders } from "@/services/orders";

const run = process.env.DATABASE_URL ? describe : describe.skip;
const tag = `test-${Date.now()}`;
let categoryId = "";
let zoneId = "";
let productId = "";

async function variantWithStock(stock: number, price = 100000) {
  const [v] = await db
    .insert(productVariants)
    .values({ productId, sku: `${tag}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase(), name: "Doble", price, stock })
    .returning();
  return v;
}

const stockOf = async (id: string) => (await db.query.productVariants.findFirst({ where: eq(productVariants.id, id) }))!.stock;

const input = (variantId: string, quantity = 1): CheckoutInput => ({
  customer: { name: "Cliente Prueba", email: `${tag}@test.co`, phone: "3001234567", documentType: "CC", documentNumber: "123456" },
  shipping: { zoneId, address: "Calle 1 # 2-3" },
  items: [{ variantId, quantity }],
  acceptTerms: true
});

const approved = (reference: string, total: number, id = `tx-${Math.random()}`) => ({
  id,
  reference,
  status: "APPROVED" as const,
  amount_in_cents: total * 100,
  currency: "COP",
  payment_method_type: "CARD"
});

run("ciclo de vida del pedido", () => {
  beforeAll(async () => {
    const [c] = await db.insert(categories).values({ name: tag, slug: tag }).returning();
    categoryId = c.id;
    const [z] = await db.insert(shippingZones).values({ city: tag, department: "Test", price: 20000, estimatedDays: 2 }).returning();
    zoneId = z.id;
    const [p] = await db
      .insert(products)
      .values({ categoryId, name: tag, slug: tag, description: "Producto de prueba", basePrice: 100000 })
      .returning();
    productId = p.id;
  });

  afterAll(async () => {
    const customer = await db.query.customers.findFirst({ where: eq(customers.email, `${tag}@test.co`) });
    if (customer) await db.delete(orders).where(eq(orders.customerId, customer.id));
    if (customer) await db.delete(customers).where(eq(customers.id, customer.id));
    await db.delete(products).where(eq(products.id, productId));
    await db.delete(shippingZones).where(eq(shippingZones.id, zoneId));
    await db.delete(categories).where(eq(categories.id, categoryId));
  });

  it("calcula totales en el servidor y reserva stock al crear el pedido", async () => {
    const v = await variantWithStock(3, 250000);
    const { order } = await createOrder(input(v.id, 2));
    expect(order.subtotal).toBe(500000);
    expect(order.total).toBe(520000);
    expect(await stockOf(v.id)).toBe(1);
  });

  it("no vende la última unidad dos veces en compras simultáneas", async () => {
    const v = await variantWithStock(1);
    const results = await Promise.allSettled([createOrder(input(v.id)), createOrder(input(v.id)), createOrder(input(v.id))]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(failed.every((r) => r.reason instanceof CheckoutError)).toBe(true);
    expect(await stockOf(v.id)).toBe(0);
  });

  it("confirma el pago una sola vez aunque el evento llegue repetido", async () => {
    const v = await variantWithStock(5);
    const { order } = await createOrder(input(v.id, 2));
    const tx = approved(order.reference, order.total, `tx-dup-${tag}`);
    const first = await applyTransaction(tx);
    const second = await applyTransaction(tx);
    expect(first).toMatchObject({ ok: true, becamePaid: true });
    expect(second).toMatchObject({ ok: true, becamePaid: false });
    expect(await stockOf(v.id)).toBe(3);
    const saved = await db.query.orders.findFirst({ where: eq(orders.id, order.id) });
    expect(saved?.status).toBe("PAID");
    expect(saved?.paidAt).toBeInstanceOf(Date);
  });

  it("ignora transacciones con monto distinto al del pedido", async () => {
    const v = await variantWithStock(2);
    const { order } = await createOrder(input(v.id));
    const result = await applyTransaction({ ...approved(order.reference, order.total), amount_in_cents: 100 });
    expect(result).toEqual({ ok: false, reason: "amount_mismatch" });
  });

  it("devuelve stock al cancelar y lo vuelve a reservar al reactivar", async () => {
    const v = await variantWithStock(4);
    const { order } = await createOrder(input(v.id, 3));
    expect(await stockOf(v.id)).toBe(1);
    await changeOrderStatus(order.id, "CANCELLED");
    expect(await stockOf(v.id)).toBe(4);
    await changeOrderStatus(order.id, "PREPARING");
    expect(await stockOf(v.id)).toBe(1);
  });

  it("expira pedidos pendientes vencidos y acepta un pago tardío", async () => {
    const v = await variantWithStock(2);
    const { order } = await createOrder(input(v.id, 2));
    await db.update(orders).set({ createdAt: new Date(Date.now() - 2 * 3600_000) }).where(eq(orders.id, order.id));

    await expirePendingOrders();
    const cancelled = await db.query.orders.findFirst({ where: eq(orders.id, order.id) });
    expect(cancelled?.status).toBe("CANCELLED");
    expect(await stockOf(v.id)).toBe(2);

    const late = await applyTransaction(approved(order.reference, order.total));
    expect(late).toMatchObject({ ok: true, becamePaid: true });
    expect(await stockOf(v.id)).toBe(0);
  });
});

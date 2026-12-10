import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import Link from "next/link";
import StatusBadge from "@/components/admin/StatusBadge";
import { db } from "@/db";
import { orders, productVariants, products } from "@/db/schema";
import { formatCOP, formatDate } from "@/lib/format";

const paidStatuses = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] as const;

export default async function AdminHome() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [[sales], [pending], toShip, lowStock, latest] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${orders.total}), 0)::int`, count: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(inArray(orders.status, [...paidStatuses]), gte(orders.createdAt, monthStart))),
    db.select({ count: sql<number>`count(*)::int` }).from(orders).where(eq(orders.status, "PENDING")),
    db.select({ count: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["PAID", "PREPARING"])),
    db
      .select({ id: productVariants.id, sku: productVariants.sku, name: productVariants.name, stock: productVariants.stock, productId: products.id, product: products.name })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(productVariants.active, true), lte(productVariants.stock, 3)))
      .orderBy(productVariants.stock)
      .limit(8),
    db.query.orders.findMany({ with: { customer: true }, orderBy: [desc(orders.createdAt)], limit: 6 })
  ]);

  const cards = [
    { label: "Ventas del mes", value: formatCOP(sales.total) },
    { label: "Pedidos pagados del mes", value: String(sales.count) },
    { label: "Por despachar", value: String(toShip[0].count) },
    { label: "Pendientes de pago", value: String(pending.count) }
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Resumen</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white p-5">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="mt-2 text-2xl font-semibold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Últimos pedidos</h2>
            <Link href="/admin/pedidos" className="text-sm text-muted">Ver todos</Link>
          </div>
          <ul className="mt-4 divide-y divide-line text-sm">
            {latest.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                <Link href={`/admin/pedidos/${o.id}`} className="min-w-0">
                  <p className="font-medium">{o.reference}</p>
                  <p className="truncate text-muted">{o.customer.name} · {formatDate(o.createdAt)}</p>
                </Link>
                <div className="text-right">
                  <p>{formatCOP(o.total)}</p>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            ))}
            {latest.length === 0 && <li className="py-3 text-muted">Aún no hay pedidos.</li>}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-5">
          <h2 className="font-semibold">Inventario bajo (3 o menos)</h2>
          <ul className="mt-4 divide-y divide-line text-sm">
            {lowStock.map((v) => (
              <li key={v.id} className="flex justify-between py-3">
                <Link href={`/admin/productos/${v.productId}`}>
                  {v.product} <span className="text-muted">· {v.name}</span>
                </Link>
                <span className={v.stock === 0 ? "font-medium text-red-600" : "text-brand"}>{v.stock} und.</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="py-3 text-muted">Todo el inventario está en niveles normales.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

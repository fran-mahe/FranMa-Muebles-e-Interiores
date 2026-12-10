import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import StatusBadge from "@/components/admin/StatusBadge";
import { db } from "@/db";
import { orderStatus, orders, type OrderStatus } from "@/db/schema";
import { formatCOP, formatDate, orderStatusLabel } from "@/lib/format";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const status = orderStatus.enumValues.includes(estado as OrderStatus) ? (estado as OrderStatus) : undefined;

  const rows = await db.query.orders.findMany({
    where: status ? eq(orders.status, status) : undefined,
    with: { customer: true, shippingZone: true },
    orderBy: [desc(orders.createdAt)],
    limit: 100
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Pedidos</h1>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/pedidos" className={`rounded-full px-3 py-1.5 ${!status ? "bg-ink text-white" : "bg-white"}`}>Todos</Link>
        {orderStatus.enumValues.map((s) => (
          <Link key={s} href={`/admin/pedidos?estado=${s}`} className={`rounded-full px-3 py-1.5 ${status === s ? "bg-ink text-white" : "bg-white"}`}>
            {orderStatusLabel[s]}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-4 font-medium">Referencia</th>
              <th className="p-4 font-medium">Cliente</th>
              <th className="p-4 font-medium">Ciudad</th>
              <th className="p-4 font-medium">Fecha</th>
              <th className="p-4 font-medium">Total</th>
              <th className="p-4 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-cream">
                <td className="p-4 font-medium"><Link href={`/admin/pedidos/${o.id}`}>{o.reference}</Link></td>
                <td className="p-4">{o.customer.name}</td>
                <td className="p-4">{o.shippingZone.city}</td>
                <td className="p-4 text-muted">{formatDate(o.createdAt)}</td>
                <td className="p-4">{formatCOP(o.total)}</td>
                <td className="p-4"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-muted">No hay pedidos con este filtro.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

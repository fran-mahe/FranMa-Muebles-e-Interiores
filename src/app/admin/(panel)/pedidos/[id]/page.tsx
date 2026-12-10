import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import OrderStatusForm from "@/components/admin/OrderStatusForm";
import StatusBadge from "@/components/admin/StatusBadge";
import { db } from "@/db";
import { orderStatus, orders } from "@/db/schema";
import { formatCOP, formatDate, paymentStatusLabel } from "@/lib/format";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: { customer: true, shippingZone: true, items: true, payments: true }
  });
  if (!order) notFound();

  const whatsapp = `https://wa.me/57${order.customer.phone}?text=${encodeURIComponent(`Hola ${order.customer.name}, te escribimos por tu pedido ${order.reference}.`)}`;

  return (
    <div className="space-y-6">
      <Link href="/admin/pedidos" className="text-sm text-muted">Volver a pedidos</Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Pedido {order.reference}</h1>
          <p className="text-sm text-muted">{formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5">
            <h2 className="font-semibold">Productos</h2>
            <table className="mt-4 w-full text-sm">
              <tbody className="divide-y divide-line">
                {order.items.map((i) => (
                  <tr key={i.id}>
                    <td className="py-3">
                      {i.productName}
                      <p className="text-muted">{i.variantName} · SKU {i.sku}</p>
                    </td>
                    <td className="py-3 text-center">x{i.quantity}</td>
                    <td className="py-3 text-right">{formatCOP(i.unitPrice * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatCOP(order.subtotal)}</span></div>
              <div className="flex justify-between"><span>Envío</span><span>{formatCOP(order.shippingCost)}</span></div>
              <div className="flex justify-between font-semibold"><span>Total</span><span>{formatCOP(order.total)}</span></div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5">
            <h2 className="font-semibold">Pagos</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {order.payments.map((p) => (
                <li key={p.id} className="flex justify-between py-3">
                  <span>{p.method ?? "Wompi"} <span className="text-muted">· {p.transactionId}</span></span>
                  <span>{paymentStatusLabel[p.status]} · {formatCOP(p.amount)}</span>
                </li>
              ))}
              {order.payments.length === 0 && <li className="py-3 text-muted">Sin transacciones registradas.</li>}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5 text-sm">
            <h2 className="font-semibold">Cambiar estado</h2>
            <OrderStatusForm
              id={order.id}
              status={order.status}
              statuses={orderStatus.enumValues}
              carrier={order.carrier}
              trackingNumber={order.trackingNumber}
            />
            {(order.paidAt || order.shippedAt) && (
              <dl className="mt-4 space-y-1 border-t border-line pt-3 text-xs text-muted">
                {order.paidAt && <div>Pagado: {formatDate(order.paidAt)}</div>}
                {order.shippedAt && <div>Despachado: {formatDate(order.shippedAt)}</div>}
                {order.trackingNumber && <div>Guía: {order.carrier} {order.trackingNumber}</div>}
              </dl>
            )}
          </section>

          <section className="space-y-1 rounded-2xl bg-white p-5 text-sm">
            <h2 className="mb-2 font-semibold">Cliente</h2>
            <p>{order.customer.name}</p>
            <p className="text-muted">{order.customer.documentType} {order.customer.documentNumber}</p>
            <p className="text-muted">{order.customer.email}</p>
            <p className="text-muted">{order.customer.phone}</p>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-outline mt-3 w-full py-2">Escribir por WhatsApp</a>
          </section>

          <section className="space-y-1 rounded-2xl bg-white p-5 text-sm">
            <h2 className="mb-2 font-semibold">Entrega</h2>
            <p>{order.address}</p>
            {order.addressDetails && <p className="text-muted">{order.addressDetails}</p>}
            <p className="text-muted">{order.shippingZone.city}, {order.shippingZone.department}</p>
            {order.notes && <p className="mt-2 rounded-lg bg-cream p-3">{order.notes}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { notifyOrderPaid } from "@/services/notifications";
import ClearCart from "@/components/store/ClearCart";
import TrackPurchase from "@/components/store/TrackPurchase";
import { formatCOP, orderStatusLabel } from "@/lib/format";
import { fetchTransaction } from "@/lib/wompi";
import { applyTransaction, getOrderByReference } from "@/services/orders";

export const metadata: Metadata = { title: "Estado del pedido", robots: { index: false } };

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ id?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { reference } = await params;
  const { id } = await searchParams;

  let order = await getOrderByReference(reference);
  if (!order) notFound();

  let transactionStatus: string | null = null;
  if (id && order.status === "PENDING") {
    const tx = await fetchTransaction(id).catch(() => null);
    if (tx && tx.reference === order.reference) {
      transactionStatus = tx.status;
      const result = await applyTransaction(tx);
      if (result.ok && result.becamePaid) after(() => notifyOrderPaid(result.orderId));
      order = (await getOrderByReference(reference))!;
    }
  }

  const paid = order.status !== "PENDING" && order.status !== "CANCELLED";
  const declined = !paid && transactionStatus && transactionStatus !== "PENDING";

  return (
    <div className="container-page max-w-3xl py-14">
      {paid && <ClearCart />}
      {paid && (
        <TrackPurchase
          reference={order.reference}
          total={order.total}
          shipping={order.shippingCost}
          items={order.items.map((i) => ({ id: i.sku, name: i.productName, variant: i.variantName, price: i.unitPrice, quantity: i.quantity }))}
        />
      )}
      <div className="rounded-3xl bg-cream p-8 text-center sm:p-12">
        <p className="text-sm uppercase tracking-widest text-muted">Pedido {order.reference}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          {paid ? "Gracias por tu compra" : declined ? "El pago no fue aprobado" : "Estamos confirmando tu pago"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          {paid
            ? `Enviamos la confirmación a ${order.customer.email}. Te contactaremos para coordinar la entrega.`
            : declined
              ? "Puedes intentarlo de nuevo con otro medio de pago. Tu carrito sigue guardado."
              : "Esto puede tardar unos minutos. Recarga la página para ver el estado actualizado."}
        </p>
        <span className="mt-6 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-medium">{orderStatusLabel[order.status]}</span>
      </div>

      <div className="mt-10 space-y-3 text-sm">
        {order.items.map((i) => (
          <div key={i.id} className="flex justify-between border-b border-line pb-3">
            <span>
              {i.productName} <span className="text-muted">· {i.variantName} x{i.quantity}</span>
            </span>
            <span>{formatCOP(i.unitPrice * i.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between"><span>Envío a {order.shippingZone.city}</span><span>{order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}</span></div>
        <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatCOP(order.total)}</span></div>
      </div>

      <div className="mt-10 flex justify-center gap-3">
        {declined ? <Link href="/checkout" className="btn-primary">Intentar de nuevo</Link> : <Link href="/catalogo" className="btn-primary">Seguir comprando</Link>}
      </div>
    </div>
  );
}

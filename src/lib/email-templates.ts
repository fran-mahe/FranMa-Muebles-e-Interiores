import { formatCOP } from "./format";
import type { OrderWithDetails } from "@/services/orders";

const storeName = () => process.env.NEXT_PUBLIC_STORE_NAME ?? "Casa Descanso";
const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html>
<html lang="es"><body style="margin:0;background:#f8f5f1;font-family:Arial,Helvetica,sans-serif;color:#1f1d1a">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-size:18px;font-weight:bold;padding-bottom:24px">${escapeHtml(storeName())}</td></tr>
<tr><td style="font-size:22px;font-weight:bold;padding-bottom:12px">${escapeHtml(title)}</td></tr>
<tr><td style="font-size:14px;line-height:1.6;color:#4a4540">${body}</td></tr>
</table>
<p style="font-size:12px;color:#6b6560;margin-top:16px">${escapeHtml(storeName())} · Este correo se envió por una compra en ${escapeHtml(siteUrl())}</p>
</td></tr></table></body></html>`;
}

function itemsTable(order: OrderWithDetails) {
  const rows = order.items
    .map(
      (i) => `<tr>
<td style="padding:8px 0;border-bottom:1px solid #e7e2dc">${escapeHtml(i.productName)}<br><span style="color:#6b6560">${escapeHtml(i.variantName)} x${i.quantity}</span></td>
<td align="right" style="padding:8px 0;border-bottom:1px solid #e7e2dc">${formatCOP(i.unitPrice * i.quantity)}</td></tr>`
    )
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${rows}
<tr><td style="padding:8px 0">Envío a ${escapeHtml(order.shippingZone.city)}</td><td align="right">${order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}</td></tr>
<tr><td style="padding:8px 0;font-weight:bold">Total</td><td align="right" style="font-weight:bold">${formatCOP(order.total)}</td></tr></table>`;
}

const button = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:#1f1d1a;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;margin-top:8px">${escapeHtml(label)}</a>`;

export function orderPaidEmail(order: OrderWithDetails) {
  const body = `<p>Hola ${escapeHtml(order.customer.name.split(" ")[0])}, recibimos tu pago del pedido <strong>${escapeHtml(order.reference)}</strong>.</p>
<p>Lo estamos preparando y te contactaremos para coordinar la entrega en ${escapeHtml(order.address)}, ${escapeHtml(order.shippingZone.city)}.</p>
${itemsTable(order)}
${button(`${siteUrl()}/pedido/${order.reference}`, "Ver mi pedido")}`;
  return { subject: `Confirmamos tu pedido ${order.reference}`, html: layout("Gracias por tu compra", body) };
}

export function orderShippedEmail(order: OrderWithDetails) {
  const tracking =
    order.carrier || order.trackingNumber
      ? `<p>Transportadora: <strong>${escapeHtml(order.carrier ?? "Envío propio")}</strong>${order.trackingNumber ? `<br>Guía: <strong>${escapeHtml(order.trackingNumber)}</strong>` : ""}</p>`
      : "";
  const body = `<p>Tu pedido <strong>${escapeHtml(order.reference)}</strong> ya va en camino a ${escapeHtml(order.shippingZone.city)}.</p>
${tracking}
<p>Tiempo estimado de entrega: ${order.shippingZone.estimatedDays} días hábiles.</p>
${itemsTable(order)}`;
  return { subject: `Tu pedido ${order.reference} fue despachado`, html: layout("Tu pedido va en camino", body) };
}

export function adminNewOrderEmail(order: OrderWithDetails) {
  const body = `<p>Nuevo pedido pagado <strong>${escapeHtml(order.reference)}</strong> de ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.phone)}).</p>
${itemsTable(order)}
${button(`${siteUrl()}/admin/pedidos/${order.id}`, "Abrir en el panel")}`;
  return { subject: `Nuevo pedido ${order.reference} por ${formatCOP(order.total)}`, html: layout("Nuevo pedido pagado", body) };
}

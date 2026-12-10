import { sendEmail } from "@/lib/email";
import { adminNewOrderEmail, orderPaidEmail, orderShippedEmail } from "@/lib/email-templates";
import { getOrderForEmail } from "./orders";

async function safe(label: string, task: () => Promise<unknown>) {
  try {
    await task();
  } catch (error) {
    console.error(label, error);
  }
}

export async function notifyOrderPaid(orderId: string) {
  const order = await getOrderForEmail(orderId);
  if (!order) return;
  await safe("email_order_paid_failed", () => sendEmail({ to: order.customer.email, ...orderPaidEmail(order) }));
  const adminTo = process.env.ADMIN_NOTIFY_EMAIL;
  if (adminTo) await safe("email_admin_new_order_failed", () => sendEmail({ to: adminTo, ...adminNewOrderEmail(order) }));
}

export async function notifyOrderShipped(orderId: string) {
  const order = await getOrderForEmail(orderId);
  if (!order) return;
  await safe("email_order_shipped_failed", () => sendEmail({ to: order.customer.email, ...orderShippedEmail(order) }));
}

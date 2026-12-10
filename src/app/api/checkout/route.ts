import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validations";
import { buildCheckoutUrl } from "@/lib/wompi";
import { CheckoutError, createOrder } from "@/services/orders";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Revisa los datos del formulario", fieldErrors }, { status: 422 });
  }

  try {
    const { order, customer } = await createOrder(parsed.data);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
    const checkoutUrl = buildCheckoutUrl({
      reference: order.reference,
      amountInCents: order.total * 100,
      redirectUrl: `${siteUrl}/pedido/${order.reference}`,
      customerEmail: customer.email,
      customerName: customer.name,
      customerPhone: customer.phone
    });
    return NextResponse.json({ reference: order.reference, checkoutUrl });
  } catch (error) {
    if (error instanceof CheckoutError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("checkout_error", error);
    return NextResponse.json({ error: "No pudimos crear tu pedido. Intenta de nuevo." }, { status: 500 });
  }
}

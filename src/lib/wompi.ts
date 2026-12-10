import { createHash, timingSafeEqual } from "node:crypto";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const wompiConfig = () => {
  const publicKey = process.env.WOMPI_PUBLIC_KEY ?? "";
  return {
    publicKey,
    integritySecret: process.env.WOMPI_INTEGRITY_SECRET ?? "",
    eventsSecret: process.env.WOMPI_EVENTS_SECRET ?? "",
    apiUrl: publicKey.startsWith("pub_prod") ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1"
  };
};

export function buildCheckoutUrl(params: {
  reference: string;
  amountInCents: number;
  redirectUrl: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
}) {
  const { publicKey, integritySecret } = wompiConfig();
  const currency = "COP";
  const signature = sha256(`${params.reference}${params.amountInCents}${currency}${integritySecret}`);
  const query = new URLSearchParams({
    "public-key": publicKey,
    currency,
    "amount-in-cents": String(params.amountInCents),
    reference: params.reference,
    "signature:integrity": signature,
    "redirect-url": params.redirectUrl,
    "customer-data:email": params.customerEmail,
    "customer-data:full-name": params.customerName,
    "customer-data:phone-number": params.customerPhone,
    "customer-data:phone-number-prefix": "+57"
  });
  return `https://checkout.wompi.co/p/?${query.toString()}`;
}

export type WompiTransaction = {
  id: string;
  reference: string;
  status: "PENDING" | "APPROVED" | "DECLINED" | "VOIDED" | "ERROR";
  amount_in_cents: number;
  currency: string;
  payment_method_type?: string;
};

export type WompiEvent = {
  event: string;
  data: { transaction: WompiTransaction };
  environment: string;
  signature: { properties: string[]; checksum: string };
  timestamp: number;
  sent_at: string;
};

const readPath = (source: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((acc, key) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined), source);

export function verifyEventChecksum(event: WompiEvent, secret = wompiConfig().eventsSecret) {
  if (!secret || !event?.signature?.properties || !event.signature.checksum) return false;
  const values = event.signature.properties.map((p) => String(readPath(event.data, p) ?? "")).join("");
  const expected = sha256(`${values}${event.timestamp}${secret}`);
  const received = event.signature.checksum.toLowerCase();
  if (expected.length !== received.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

export async function fetchTransaction(id: string): Promise<WompiTransaction | null> {
  const res = await fetch(`${wompiConfig().apiUrl}/transactions/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: WompiTransaction };
  return json.data ?? null;
}

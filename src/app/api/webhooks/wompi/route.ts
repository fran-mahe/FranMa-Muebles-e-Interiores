import { NextResponse } from "next/server";
import { verifyEventChecksum, type WompiEvent } from "@/lib/wompi";
import { applyTransaction } from "@/services/orders";

export async function POST(req: Request) {
  const event = (await req.json().catch(() => null)) as WompiEvent | null;

  if (!event || !verifyEventChecksum(event)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  if (event.event !== "transaction.updated") return NextResponse.json({ ok: true });

  const result = await applyTransaction(event.data.transaction);
  if (!result.ok) console.warn("wompi_event_ignored", result.reason, event.data.transaction.reference);

  return NextResponse.json({ ok: true });
}

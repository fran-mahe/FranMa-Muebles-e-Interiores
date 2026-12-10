import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { expirePendingOrders } from "@/services/orders";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || header.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await expirePendingOrders();
  return NextResponse.json(result);
}

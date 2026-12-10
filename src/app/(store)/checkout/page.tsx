import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import CheckoutForm from "@/components/store/CheckoutForm";
import { db } from "@/db";
import { shippingZones } from "@/db/schema";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default async function CheckoutPage() {
  const zones = await db
    .select()
    .from(shippingZones)
    .where(eq(shippingZones.active, true))
    .orderBy(asc(shippingZones.department), asc(shippingZones.city));

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Finalizar compra</h1>
      <CheckoutForm zones={zones.map((z) => ({ id: z.id, label: `${z.city}, ${z.department}`, price: z.price, days: z.estimatedDays }))} />
    </div>
  );
}

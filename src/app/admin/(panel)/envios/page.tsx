import { asc } from "drizzle-orm";
import ShippingZoneForm from "@/components/admin/ShippingZoneForm";
import { db } from "@/db";
import { shippingZones } from "@/db/schema";

export default async function ShippingZonesPage() {
  const zones = await db.select().from(shippingZones).orderBy(asc(shippingZones.department), asc(shippingZones.city));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Zonas de envío</h1>
        <p className="mt-1 text-sm text-muted">Solo las ciudades activas aparecen en el checkout. Tarifa 0 se muestra como envío gratis.</p>
      </div>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-semibold">Agregar ciudad</h2>
        <ShippingZoneForm />
      </section>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-semibold">Tarifas actuales ({zones.length})</h2>
        <div className="divide-y divide-line">
          {zones.map((z) => (
            <ShippingZoneForm key={z.id} zone={z} />
          ))}
        </div>
      </section>
    </div>
  );
}

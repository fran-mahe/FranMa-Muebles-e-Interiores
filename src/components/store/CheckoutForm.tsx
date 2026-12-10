"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { analytics } from "@/lib/analytics";
import { formatCOP } from "@/lib/format";
import { cartSubtotal, useCart } from "@/store/cart";

type Zone = { id: string; label: string; price: number; days: number };

export default function CheckoutForm({ zones }: { zones: Zone[] }) {
  const items = useCart((s) => s.items);
  const [mounted, setMounted] = useState(false);
  const [zoneId, setZoneId] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted || items.length === 0) return;
    analytics.beginCheckout(items.map((i) => ({ id: i.variantId, name: i.productName, variant: i.variantName, price: i.price, quantity: i.quantity })));
  }, [mounted]);

  if (!mounted) return <div className="mt-8 h-64 animate-pulse rounded-2xl bg-cream" />;
  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-cream p-12 text-center">
        <p className="text-muted">No tienes productos en el carrito.</p>
        <Link href="/catalogo" className="btn-primary mt-6">Ir al catálogo</Link>
      </div>
    );
  }

  const zone = zones.find((z) => z.id === zoneId);
  const subtotal = cartSubtotal(items);
  const total = subtotal + (zone?.price ?? 0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    const f = new FormData(e.currentTarget);
    const payload = {
      customer: {
        name: f.get("name"),
        email: f.get("email"),
        phone: f.get("phone"),
        documentType: f.get("documentType"),
        documentNumber: f.get("documentNumber")
      },
      shipping: {
        zoneId: f.get("zoneId"),
        address: f.get("address"),
        addressDetails: f.get("addressDetails") || undefined,
        notes: f.get("notes") || undefined
      },
      items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      acceptTerms: f.get("acceptTerms") === "on"
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "No pudimos procesar tu pedido");
        setLoading(false);
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setFormError("Error de conexión. Intenta de nuevo.");
      setLoading(false);
    }
  }

  const err = (key: string) => errors[key] && <p className="mt-1 text-xs text-red-600">{errors[key]}</p>;

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]" noValidate>
      <div className="space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-4 text-lg font-semibold">Datos de contacto</legend>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Nombre completo</label>
            <input id="name" name="name" className="input" autoComplete="name" required />
            {err("customer.name")}
          </div>
          <div>
            <label className="label" htmlFor="email">Correo electrónico</label>
            <input id="email" name="email" type="email" className="input" autoComplete="email" required />
            {err("customer.email")}
          </div>
          <div>
            <label className="label" htmlFor="phone">Celular</label>
            <input id="phone" name="phone" inputMode="numeric" placeholder="3001234567" className="input" autoComplete="tel-national" required />
            {err("customer.phone")}
          </div>
          <div>
            <label className="label" htmlFor="documentType">Tipo de documento</label>
            <select id="documentType" name="documentType" className="input" defaultValue="CC">
              <option value="CC">Cédula de ciudadanía</option>
              <option value="CE">Cédula de extranjería</option>
              <option value="NIT">NIT</option>
              <option value="PP">Pasaporte</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="documentNumber">Número de documento</label>
            <input id="documentNumber" name="documentNumber" className="input" required />
            {err("customer.documentNumber")}
          </div>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-4 text-lg font-semibold">Envío</legend>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="zoneId">Ciudad</label>
            <select id="zoneId" name="zoneId" className="input" value={zoneId} onChange={(e) => setZoneId(e.target.value)} required>
              <option value="">Selecciona tu ciudad</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label} · {z.price === 0 ? "Gratis" : formatCOP(z.price)}
                </option>
              ))}
            </select>
            {err("shipping.zoneId")}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">Dirección</label>
            <input id="address" name="address" placeholder="Calle 1 # 2-3" className="input" autoComplete="street-address" required />
            {err("shipping.address")}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="addressDetails">Apartamento, torre, barrio (opcional)</label>
            <input id="addressDetails" name="addressDetails" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="notes">Indicaciones para la entrega (opcional)</label>
            <textarea id="notes" name="notes" rows={3} placeholder="Piso, ascensor, horario preferido" className="input" />
          </div>
        </fieldset>
      </div>

      <aside className="h-fit rounded-2xl bg-cream p-6 lg:sticky lg:top-28">
        <p className="text-lg font-semibold">Resumen</p>
        <ul className="mt-4 space-y-3 text-sm">
          {items.map((i) => (
            <li key={i.variantId} className="flex justify-between gap-4">
              <span>
                {i.productName} <span className="text-muted">· {i.variantName} x{i.quantity}</span>
              </span>
              <span className="whitespace-nowrap">{formatCOP(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatCOP(subtotal)}</span></div>
          <div className="flex justify-between">
            <span>Envío</span>
            <span>{zone ? (zone.price === 0 ? "Gratis" : formatCOP(zone.price)) : "Selecciona ciudad"}</span>
          </div>
          {zone && <p className="text-xs text-muted">Entrega estimada: {zone.days} días hábiles después del despacho</p>}
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <span>Total</span><span>{formatCOP(total)}</span>
          </div>
        </div>
        <label className="mt-5 flex items-start gap-2 text-xs text-muted">
          <input type="checkbox" name="acceptTerms" className="mt-0.5" />
          <span>
            Acepto los <Link href="/legal/terminos" className="underline" target="_blank">términos y condiciones</Link> y la{" "}
            <Link href="/legal/privacidad" className="underline" target="_blank">política de tratamiento de datos</Link>.
          </span>
        </label>
        {err("acceptTerms")}
        {formError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
        <button type="submit" disabled={loading} className="btn-primary mt-5 w-full">
          {loading ? "Procesando..." : "Ir a pagar"}
        </button>
        <p className="mt-3 text-center text-xs text-muted">Pago seguro procesado por Wompi</p>
      </aside>
    </form>
  );
}

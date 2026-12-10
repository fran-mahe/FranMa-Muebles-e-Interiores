"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCOP } from "@/lib/format";
import { cartSubtotal, useCart } from "@/store/cart";

export default function CartView() {
  const { items, setQuantity, remove } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-cream" />;

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-cream p-12 text-center">
        <p className="text-muted">Tu carrito está vacío.</p>
        <Link href="/catalogo" className="btn-primary mt-6">Ir al catálogo</Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={item.variantId} className="flex gap-4 py-6">
            <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-cream">
              {item.image && <Image src={item.image} alt={item.productName} fill sizes="112px" className="object-cover" />}
            </div>
            <div className="flex flex-1 flex-col justify-between sm:flex-row sm:items-center">
              <div>
                <Link href={`/producto/${item.productSlug}`} className="font-medium">{item.productName}</Link>
                <p className="text-sm text-muted">{item.variantName}</p>
                <p className="mt-1 text-sm">{formatCOP(item.price)}</p>
              </div>
              <div className="mt-3 flex items-center gap-4 sm:mt-0">
                <div className="flex items-center rounded-full border border-line">
                  <button className="h-9 w-9" onClick={() => setQuantity(item.variantId, item.quantity - 1)} aria-label="Restar">-</button>
                  <span className="w-6 text-center text-sm">{item.quantity}</span>
                  <button className="h-9 w-9" onClick={() => setQuantity(item.variantId, item.quantity + 1)} aria-label="Sumar">+</button>
                </div>
                <p className="w-28 text-right font-medium">{formatCOP(item.price * item.quantity)}</p>
                <button className="text-sm text-muted underline" onClick={() => remove(item.variantId)}>Quitar</button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-2xl bg-cream p-6">
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <span className="font-medium">{formatCOP(cartSubtotal(items))}</span>
        </div>
        <p className="mt-2 text-xs text-muted">El envío se calcula según tu ciudad en el siguiente paso.</p>
        <Link href="/checkout" className="btn-primary mt-6 w-full">Continuar con la compra</Link>
        <Link href="/catalogo" className="mt-3 block text-center text-sm text-muted">Seguir comprando</Link>
      </aside>
    </div>
  );
}

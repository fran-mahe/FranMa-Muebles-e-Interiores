"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCOP } from "@/lib/format";
import { useCart } from "@/store/cart";

type Variant = { id: string; name: string; price: number; stock: number };
type Props = {
  product: { slug: string; name: string; image?: string; basePrice: number; compareAtPrice: number | null };
  variants: Variant[];
};

export default function VariantPicker({ product, variants }: Props) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const firstAvailable = variants.find((v) => v.stock > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState(firstAvailable?.id);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const selected = variants.find((v) => v.id === selectedId);

  if (!selected) return <p className="mt-6 text-muted">Producto sin variantes disponibles.</p>;

  const outOfStock = selected.stock <= 0;
  const showCompare = product.compareAtPrice && product.compareAtPrice > selected.price;

  const addToCart = (goToCart: boolean) => {
    add({
      variantId: selected.id,
      productSlug: product.slug,
      productName: product.name,
      variantName: selected.name,
      image: product.image,
      price: selected.price,
      quantity,
      maxStock: selected.stock
    });
    if (goToCart) router.push("/carrito");
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  return (
    <div className="mt-4">
      <p className="text-2xl font-semibold">
        {formatCOP(selected.price)}
        {showCompare && <span className="ml-3 text-base font-normal text-muted line-through">{formatCOP(product.compareAtPrice!)}</span>}
      </p>

      <div className="mt-8">
        <p className="label">{variants.some((v) => /\d+x\d+/.test(v.name)) ? "Medida" : "Opción"}</p>
        <div className="flex flex-wrap gap-2">
          {variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setSelectedId(v.id);
                setQuantity(1);
              }}
              disabled={v.stock <= 0}
              className={`rounded-full border px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                v.id === selectedId ? "border-ink bg-ink text-white" : "border-line hover:border-ink"
              }`}
            >
              {v.name}
            </button>
          ))}
        </div>
        <p className={`mt-3 text-sm ${outOfStock ? "text-red-600" : selected.stock <= 3 ? "text-brand" : "text-muted"}`}>
          {outOfStock ? "Agotado" : selected.stock <= 3 ? `Últimas ${selected.stock} unidades` : "Disponible"}
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex items-center rounded-full border border-line">
          <button type="button" className="h-11 w-11" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Restar">-</button>
          <span className="w-8 text-center text-sm">{quantity}</span>
          <button type="button" className="h-11 w-11" onClick={() => setQuantity((q) => Math.min(selected.stock, q + 1))} aria-label="Sumar">+</button>
        </div>
        <button type="button" className="btn-outline flex-1" disabled={outOfStock} onClick={() => addToCart(false)}>
          {added ? "Agregado" : "Agregar al carrito"}
        </button>
      </div>
      <button type="button" className="btn-primary mt-3 w-full" disabled={outOfStock} onClick={() => addToCart(true)}>
        Comprar ahora
      </button>
    </div>
  );
}

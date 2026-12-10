"use client";

import { useActionState } from "react";
import { saveProductAction, type ActionState } from "@/app/admin/actions";

type Category = { id: string; name: string };
type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  material: string | null;
  warrantyMonths: number | null;
  deliveryDays: number;
  basePrice: number;
  compareAtPrice: number | null;
  active: boolean;
  featured: boolean;
  images: { url: string }[];
};

export default function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProductAction, {});

  return (
    <form action={action} className="grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-2">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div>
        <label className="label" htmlFor="name">Nombre</label>
        <input id="name" name="name" defaultValue={product?.name} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="slug">Slug (URL)</label>
        <input id="slug" name="slug" defaultValue={product?.slug} placeholder="Se genera del nombre" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="categoryId">Categoría</label>
        <select id="categoryId" name="categoryId" defaultValue={product?.categoryId} className="input" required>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="material">Material</label>
        <input id="material" name="material" defaultValue={product?.material ?? ""} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="description">Descripción</label>
        <textarea id="description" name="description" rows={4} defaultValue={product?.description} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="basePrice">Precio desde (COP)</label>
        <input id="basePrice" name="basePrice" type="number" min={1000} step={1000} defaultValue={product?.basePrice} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="compareAtPrice">Precio antes (opcional)</label>
        <input id="compareAtPrice" name="compareAtPrice" type="number" min={0} step={1000} defaultValue={product?.compareAtPrice ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="warrantyMonths">Garantía (meses)</label>
        <input id="warrantyMonths" name="warrantyMonths" type="number" min={0} defaultValue={product?.warrantyMonths ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="deliveryDays">Días de despacho</label>
        <input id="deliveryDays" name="deliveryDays" type="number" min={1} defaultValue={product?.deliveryDays ?? 5} className="input" required />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="images">URLs de imágenes (una por línea, la primera es la principal)</label>
        <textarea id="images" name="images" rows={3} defaultValue={product?.images.map((i) => i.url).join("\n")} className="input font-mono text-xs" />
      </div>
      <div className="flex gap-6 text-sm sm:col-span-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Publicado
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} /> Destacado en inicio
        </label>
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>{pending ? "Guardando..." : "Guardar producto"}</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.success && <p className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

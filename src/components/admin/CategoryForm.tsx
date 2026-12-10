"use client";

import { useActionState } from "react";
import { saveCategoryAction, type ActionState } from "@/app/admin/actions";
import ImageManager from "./ImageManager";

type Category = { id: string; name: string; slug: string; description: string | null; imageUrl: string | null; position: number };

export default function CategoryForm({ category }: { category?: Category }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveCategoryAction, {});
  return (
    <form action={action} className="grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-3">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div>
        <label className="label" htmlFor="name">Nombre</label>
        <input id="name" name="name" defaultValue={category?.name} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="slug">Slug (URL)</label>
        <input id="slug" name="slug" defaultValue={category?.slug} placeholder="Se genera del nombre" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="position">Orden en el menú</label>
        <input id="position" name="position" type="number" min={0} defaultValue={category?.position ?? 0} className="input" />
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor="description">Descripción (opcional)</label>
        <textarea id="description" name="description" rows={2} defaultValue={category?.description ?? ""} className="input" />
      </div>
      <div className="sm:col-span-3">
        <p className="label">Imagen</p>
        <ImageManager name="imageUrl" initial={category?.imageUrl ? [category.imageUrl] : []} max={1} folder="tienda/categorias" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Guardando..." : category ? "Guardar cambios" : "Crear categoría"}</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.success && <p className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

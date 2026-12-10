"use client";

import { useActionState, useEffect, useRef } from "react";
import { addVariantAction, type ActionState } from "@/app/admin/actions";

export default function VariantForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addVariantAction, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-6">
      <input type="hidden" name="productId" value={productId} />
      <p className="text-sm font-medium sm:col-span-6">Agregar variante</p>
      <input name="sku" placeholder="SKU" className="input" required />
      <input name="name" placeholder="Nombre (ej. Queen 160x190)" className="input sm:col-span-2" required />
      <input name="size" placeholder="Medida" className="input" />
      <input name="color" placeholder="Color" className="input" />
      <input name="price" type="number" min={1000} step={1000} placeholder="Precio" className="input" required />
      <input name="stock" type="number" min={0} placeholder="Stock" className="input" required />
      <div className="flex items-center gap-4 sm:col-span-5">
        <button className="btn-primary py-2.5" disabled={pending}>Agregar</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.success && <p className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

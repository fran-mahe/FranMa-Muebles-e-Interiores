"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveShippingZoneAction, type ActionState } from "@/app/admin/actions";

type Zone = { id: string; city: string; department: string; price: number; estimatedDays: number; active: boolean };

export default function ShippingZoneForm({ zone }: { zone?: Zone }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveShippingZoneAction, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!zone && state.success) ref.current?.reset();
  }, [state, zone]);

  return (
    <form ref={ref} action={action} className="grid grid-cols-2 items-center gap-2 py-3 sm:grid-cols-[1.3fr_1.3fr_1fr_0.7fr_auto_auto]">
      {zone && <input type="hidden" name="id" value={zone.id} />}
      <input name="city" defaultValue={zone?.city} placeholder="Ciudad" className="input" required />
      <input name="department" defaultValue={zone?.department} placeholder="Departamento" className="input" required />
      <input name="price" type="number" min={0} step={1000} defaultValue={zone?.price} placeholder="Tarifa COP" className="input" required />
      <input name="estimatedDays" type="number" min={1} defaultValue={zone?.estimatedDays} placeholder="Días" className="input" required />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={zone?.active ?? true} /> Activa
      </label>
      <button className={zone ? "btn-outline py-2" : "btn-primary py-2"} disabled={pending}>{zone ? "Guardar" : "Agregar"}</button>
      {(state.error || state.success) && (
        <p className={`col-span-full text-xs ${state.error ? "text-red-600" : "text-emerald-700"}`}>{state.error ?? state.success}</p>
      )}
    </form>
  );
}

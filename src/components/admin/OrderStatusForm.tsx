"use client";

import { useActionState, useState } from "react";
import { updateOrderStatusAction, type ActionState } from "@/app/admin/actions";
import { orderStatusLabel } from "@/lib/format";

type Props = {
  id: string;
  status: string;
  statuses: readonly string[];
  carrier: string | null;
  trackingNumber: string | null;
};

const CARRIERS = ["Envío propio", "Servientrega", "Coordinadora", "Interrapidísimo", "TCC", "Envía"];

export default function OrderStatusForm({ id, status, statuses, carrier, trackingNumber }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateOrderStatusAction, {});
  const [selected, setSelected] = useState(status);
  const showShipping = ["SHIPPED", "DELIVERED"].includes(selected);

  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="id" value={id} />
      <select name="status" value={selected} onChange={(e) => setSelected(e.target.value)} className="input">
        {statuses.map((s) => (
          <option key={s} value={s}>{orderStatusLabel[s]}</option>
        ))}
      </select>
      {showShipping && (
        <>
          <select name="carrier" defaultValue={carrier ?? "Envío propio"} className="input">
            {CARRIERS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input name="trackingNumber" defaultValue={trackingNumber ?? ""} placeholder="Número de guía (opcional)" className="input" />
        </>
      )}
      {selected === "SHIPPED" && status !== "SHIPPED" && <p className="text-xs text-muted">Se enviará un correo al cliente con los datos del despacho.</p>}
      {selected === "CANCELLED" && status !== "CANCELLED" && <p className="text-xs text-red-600">Al cancelar, las unidades vuelven al inventario.</p>}
      <button className="btn-primary w-full py-2.5" disabled={pending}>{pending ? "Guardando..." : "Guardar"}</button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-emerald-700">{state.success}</p>}
    </form>
  );
}

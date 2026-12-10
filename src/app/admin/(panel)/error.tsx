"use client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-2xl bg-white p-8">
      <h1 className="text-xl font-semibold">No se pudo cargar esta sección</h1>
      <p className="mt-2 text-sm text-muted">{error.message || "Error inesperado"}</p>
      <button onClick={reset} className="btn-primary mt-6">Reintentar</button>
    </div>
  );
}

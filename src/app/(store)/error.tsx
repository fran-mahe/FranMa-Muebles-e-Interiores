"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="mt-2 text-muted">Tuvimos un problema cargando esta página. Intenta de nuevo en un momento.</p>
      <div className="mt-6 flex gap-3">
        <button onClick={reset} className="btn-primary">Reintentar</button>
        <Link href="/" className="btn-outline">Ir al inicio</Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-muted">Código: {error.digest}</p>}
    </div>
  );
}

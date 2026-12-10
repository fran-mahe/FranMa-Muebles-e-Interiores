import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-sm uppercase tracking-widest text-muted">Error 404</p>
      <h1 className="text-3xl font-semibold">No encontramos esta página</h1>
      <Link href="/" className="btn-primary">Volver al inicio</Link>
    </div>
  );
}

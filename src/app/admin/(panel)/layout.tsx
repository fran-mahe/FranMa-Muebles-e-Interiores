import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const nav = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/categorias", label: "Categorías" },
  { href: "/admin/envios", label: "Zonas de envío" }
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-white p-5 lg:min-h-screen lg:border-b-0 lg:border-r">
        <p className="font-semibold">Administración</p>
        <p className="mt-1 truncate text-xs text-muted">{session.email}</p>
        <nav className="mt-6 flex gap-1 text-sm lg:flex-col">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 hover:bg-cream">{n.label}</Link>
          ))}
          <Link href="/" target="_blank" className="rounded-lg px-3 py-2 text-muted hover:bg-cream">Ver tienda</Link>
        </nav>
        <form action={logoutAction} className="mt-6">
          <button className="text-sm text-muted underline">Cerrar sesión</button>
        </form>
      </aside>
      <main className="p-5 sm:p-8">{children}</main>
    </div>
  );
}

import Link from "next/link";
import { getCategories } from "@/services/catalog";
import CartButton from "./CartButton";

const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Casa Descanso";

export default async function Header() {
  const categories = await getCategories();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="bg-ink py-2 text-center text-xs text-white">Envío gratis en Zipaquirá · Paga con tarjeta, PSE o Nequi</div>
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {storeName}
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className="text-muted hover:text-ink">
              {c.name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <form action="/catalogo" className="hidden lg:block">
            <input name="q" placeholder="Buscar productos" className="input w-56 rounded-full" />
          </form>
          <CartButton />
        </div>
      </div>
      <nav className="container-page flex gap-4 overflow-x-auto pb-3 text-sm md:hidden">
        {categories.map((c) => (
          <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className="whitespace-nowrap text-muted">
            {c.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}

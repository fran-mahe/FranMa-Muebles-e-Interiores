import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import { getCatalog, getCategories, type SortOption } from "@/services/catalog";

type Search = { categoria?: string; q?: string; min?: string; max?: string; orden?: string; pagina?: string };

const toInt = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const { categoria } = await searchParams;
  return { title: categoria ? categoria.charAt(0).toUpperCase() + categoria.slice(1) : "Catálogo" };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const sort: SortOption = sp.orden === "precio-asc" || sp.orden === "precio-desc" ? sp.orden : "recientes";
  const [categories, result] = await Promise.all([
    getCategories(),
    getCatalog({ category: sp.categoria, q: sp.q, min: toInt(sp.min), max: toInt(sp.max), sort, page: toInt(sp.pagina) })
  ]);

  const pageHref = (page: number) => {
    const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    params.set("pagina", String(page));
    return `/catalogo?${params.toString()}`;
  };

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">{result.category?.name ?? (sp.q ? `Resultados para "${sp.q}"` : "Todos los productos")}</h1>
      <p className="mt-2 text-sm text-muted">{result.total} productos</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside>
          <form className="space-y-6 text-sm">
            {sp.q && <input type="hidden" name="q" value={sp.q} />}
            <div>
              <p className="label">Categoría</p>
              <select name="categoria" defaultValue={sp.categoria ?? ""} className="input">
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="label">Precio (COP)</p>
              <div className="flex gap-2">
                <input name="min" inputMode="numeric" placeholder="Mín." defaultValue={sp.min} className="input" />
                <input name="max" inputMode="numeric" placeholder="Máx." defaultValue={sp.max} className="input" />
              </div>
            </div>
            <div>
              <p className="label">Ordenar por</p>
              <select name="orden" defaultValue={sort} className="input">
                <option value="recientes">Más recientes</option>
                <option value="precio-asc">Precio: menor a mayor</option>
                <option value="precio-desc">Precio: mayor a menor</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary flex-1 py-2.5">Filtrar</button>
              <Link href="/catalogo" className="btn-outline py-2.5">Limpiar</Link>
            </div>
          </form>
        </aside>

        <section>
          {result.items.length === 0 ? (
            <p className="rounded-2xl bg-cream p-10 text-center text-muted">No encontramos productos con esos filtros.</p>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
          {result.pages > 1 && (
            <nav className="mt-12 flex justify-center gap-2">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm ${n === result.page ? "bg-ink text-white" : "border border-line"}`}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

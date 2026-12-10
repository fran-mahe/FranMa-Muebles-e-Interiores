import Image from "next/image";
import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import { getCategories, getFeaturedProducts } from "@/services/catalog";

export default async function HomePage() {
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedProducts()]);

  return (
    <>
      <section className="bg-cream">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-brand">Descanso y hogar</p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Muebles y colchones que se sienten como en casa
            </h1>
            <p className="mt-5 max-w-lg text-muted">
              Fabricación nacional, garantía real y entrega a domicilio. Elige la medida, paga seguro y recíbelo en pocos días.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/catalogo?categoria=colchones" className="btn-primary">Ver colchones</Link>
              <Link href="/catalogo" className="btn-outline">Todo el catálogo</Link>
            </div>
          </div>
          {categories[0]?.imageUrl && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
              <Image src={categories[0].imageUrl} alt="Colchones" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>
      </section>

      <section className="container-page py-16">
        <h2 className="text-2xl font-semibold tracking-tight">Compra por categoría</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className="group relative aspect-square overflow-hidden rounded-2xl bg-cream">
              {c.imageUrl && (
                <Image src={c.imageUrl} alt={c.name} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <span className="absolute bottom-4 left-4 text-lg font-medium text-white">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page py-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Destacados</h2>
          <Link href="/catalogo" className="text-sm text-muted hover:text-ink">Ver todo</Link>
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="container-page mt-20 grid gap-6 rounded-3xl bg-cream p-8 text-sm sm:grid-cols-3 sm:p-12">
        {[
          ["Envío a domicilio", "Tarifas claras por ciudad y entrega con armado básico."],
          ["Pago seguro", "Tarjeta, PSE, Nequi y Bancolombia a través de Wompi."],
          ["Garantía real", "Hasta 7 años en colchones y 12 meses en muebles."]
        ].map(([title, text]) => (
          <div key={title}>
            <p className="font-semibold">{title}</p>
            <p className="mt-2 text-muted">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/store/ProductCard";
import VariantPicker from "@/components/store/VariantPicker";
import { getProductBySlug, getRelatedProducts } from "@/services/catalog";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Producto no encontrado" };
  return {
    title: product.name,
    description: product.description.slice(0, 155),
    openGraph: { images: product.images[0] ? [product.images[0].url] : [] }
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product.categoryId, product.id);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((i) => i.url),
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      price: v.price,
      priceCurrency: "COP",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    }))
  };

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-sm text-muted">
        <Link href="/catalogo">Catálogo</Link>
        <span className="mx-2">/</span>
        <Link href={`/catalogo?categoria=${product.category.slug}`}>{product.category.name}</Link>
      </nav>

      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div className="space-y-4">
          {product.images.map((img, i) => (
            <div key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-cream">
              <Image src={img.url} alt={img.alt ?? product.name} fill priority={i === 0} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <h1 className="text-3xl font-semibold tracking-tight">{product.name}</h1>
          <VariantPicker
            product={{
              slug: product.slug,
              name: product.name,
              image: product.images[0]?.url,
              compareAtPrice: product.compareAtPrice,
              basePrice: product.basePrice
            }}
            variants={product.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock }))}
          />
          <div className="mt-10 space-y-4 border-t border-line pt-8 text-sm">
            <p className="leading-relaxed text-muted">{product.description}</p>
            <dl className="grid grid-cols-2 gap-4">
              {product.material && (
                <div>
                  <dt className="text-muted">Material</dt>
                  <dd className="font-medium">{product.material}</dd>
                </div>
              )}
              {product.warrantyMonths ? (
                <div>
                  <dt className="text-muted">Garantía</dt>
                  <dd className="font-medium">{product.warrantyMonths >= 12 ? `${Math.round(product.warrantyMonths / 12)} años` : `${product.warrantyMonths} meses`}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-muted">Despacho</dt>
                <dd className="font-medium">{product.deliveryDays} días hábiles aprox.</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="text-2xl font-semibold tracking-tight">También te puede gustar</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

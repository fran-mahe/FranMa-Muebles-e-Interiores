import Image from "next/image";
import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { ProductCardData } from "@/services/catalog";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const image = product.images[0];
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.basePrice
      ? Math.round((1 - product.basePrice / product.compareAtPrice) * 100)
      : 0;

  return (
    <Link href={`/producto/${product.slug}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cream">
        {image && (
          <Image
            src={image.url}
            alt={image.alt ?? product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        {discount > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">-{discount}%</span>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted">{product.category.name}</p>
        <p className="font-medium">{product.name}</p>
        <p className="text-sm">
          <span className="text-muted">Desde </span>
          <span className="font-semibold">{formatCOP(product.basePrice)}</span>
          {discount > 0 && <span className="ml-2 text-muted line-through">{formatCOP(product.compareAtPrice!)}</span>}
        </p>
      </div>
    </Link>
  );
}

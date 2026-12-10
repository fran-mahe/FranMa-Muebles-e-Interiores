import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [productRows, categoryRows] = await Promise.all([
    db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.active, true)),
    db.select({ slug: categories.slug }).from(categories)
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    ...categoryRows.map((c) => ({ url: `${base}/catalogo?categoria=${c.slug}`, priority: 0.8 })),
    ...productRows.map((p) => ({ url: `${base}/producto/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 }))
  ];
}

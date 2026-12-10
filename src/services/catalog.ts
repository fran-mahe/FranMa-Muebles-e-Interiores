import { and, asc, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, productVariants, products } from "@/db/schema";

export type SortOption = "recientes" | "precio-asc" | "precio-desc";

export type CatalogFilters = {
  category?: string;
  q?: string;
  min?: number;
  max?: number;
  sort?: SortOption;
  page?: number;
};

export const PAGE_SIZE = 12;

export async function getCategories() {
  return db.query.categories.findMany({ orderBy: [asc(categories.position)] });
}

export async function getFeaturedProducts(limit = 8) {
  return db.query.products.findMany({
    where: and(eq(products.active, true), eq(products.featured, true)),
    with: { images: { orderBy: (i, { asc }) => [asc(i.position)], limit: 1 }, category: true },
    orderBy: [desc(products.createdAt)],
    limit
  });
}

export async function getCatalog(filters: CatalogFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const conditions: SQL[] = [eq(products.active, true)];

  if (filters.category) {
    const category = await db.query.categories.findFirst({ where: eq(categories.slug, filters.category) });
    if (!category) return { items: [], total: 0, page, pages: 0, category: null };
    conditions.push(eq(products.categoryId, category.id));
  }
  if (filters.q) conditions.push(ilike(products.name, `%${filters.q}%`));
  if (filters.min) conditions.push(gte(products.basePrice, filters.min));
  if (filters.max) conditions.push(lte(products.basePrice, filters.max));

  const where = and(...conditions);
  const orderBy =
    filters.sort === "precio-asc"
      ? [asc(products.basePrice)]
      : filters.sort === "precio-desc"
        ? [desc(products.basePrice)]
        : [desc(products.createdAt)];

  const [items, [{ count }]] = await Promise.all([
    db.query.products.findMany({
      where,
      with: { images: { orderBy: (i, { asc }) => [asc(i.position)], limit: 1 }, category: true },
      orderBy,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE
    }),
    db.select({ count: sql<number>`count(*)::int` }).from(products).where(where)
  ]);

  const category = filters.category
    ? ((await db.query.categories.findFirst({ where: eq(categories.slug, filters.category) })) ?? null)
    : null;

  return { items, total: count, page, pages: Math.ceil(count / PAGE_SIZE), category };
}

export async function getProductBySlug(slug: string) {
  return db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.active, true)),
    with: {
      category: true,
      images: { orderBy: (i, { asc }) => [asc(i.position)] },
      variants: { where: eq(productVariants.active, true), orderBy: (v, { asc }) => [asc(v.price)] }
    }
  });
}

export async function getRelatedProducts(categoryId: string, excludeId: string, limit = 4) {
  return db.query.products.findMany({
    where: and(eq(products.categoryId, categoryId), eq(products.active, true), sql`${products.id} <> ${excludeId}`),
    with: { images: { orderBy: (i, { asc }) => [asc(i.position)], limit: 1 }, category: true },
    limit
  });
}

export type ProductCardData = Awaited<ReturnType<typeof getFeaturedProducts>>[number];

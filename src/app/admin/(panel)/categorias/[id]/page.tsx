import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryForm from "@/components/admin/CategoryForm";
import { db } from "@/db";
import { categories } from "@/db/schema";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const category = await db.query.categories.findFirst({ where: eq(categories.id, id) });
  if (!category) notFound();
  return (
    <div className="space-y-6">
      <Link href="/admin/categorias" className="text-sm text-muted">Volver a categorías</Link>
      <h1 className="text-2xl font-semibold">{category.name}</h1>
      <CategoryForm category={category} />
    </div>
  );
}

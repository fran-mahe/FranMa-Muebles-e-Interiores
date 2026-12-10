import { asc, count, eq } from "drizzle-orm";
import Link from "next/link";
import { deleteCategoryAction } from "@/app/admin/actions";
import CategoryForm from "@/components/admin/CategoryForm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export default async function AdminCategoriesPage() {
  const rows = await db
    .select({ id: categories.id, name: categories.name, slug: categories.slug, position: categories.position, products: count(products.id) })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.position));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Categorías</h1>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-4 font-medium">Orden</th>
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">URL</th>
              <th className="p-4 font-medium">Productos</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="p-4">{c.position}</td>
                <td className="p-4 font-medium"><Link href={`/admin/categorias/${c.id}`}>{c.name}</Link></td>
                <td className="p-4 text-muted">/catalogo?categoria={c.slug}</td>
                <td className="p-4">{c.products}</td>
                <td className="p-4 text-right">
                  {c.products === 0 ? (
                    <form action={deleteCategoryAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="text-sm text-red-600">Eliminar</button>
                    </form>
                  ) : (
                    <span className="text-xs text-muted">Con productos</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="text-lg font-semibold">Nueva categoría</h2>
      <CategoryForm />
    </div>
  );
}

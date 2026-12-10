import { desc } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { products } from "@/db/schema";
import { formatCOP } from "@/lib/format";

export default async function AdminProductsPage() {
  const rows = await db.query.products.findMany({
    with: { category: true, variants: true },
    orderBy: [desc(products.updatedAt)]
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Productos</h1>
        <Link href="/admin/productos/nuevo" className="btn-primary py-2.5">Nuevo producto</Link>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-4 font-medium">Producto</th>
              <th className="p-4 font-medium">Categoría</th>
              <th className="p-4 font-medium">Precio desde</th>
              <th className="p-4 font-medium">Variantes</th>
              <th className="p-4 font-medium">Stock total</th>
              <th className="p-4 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((p) => {
              const stock = p.variants.reduce((n, v) => n + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-cream">
                  <td className="p-4 font-medium"><Link href={`/admin/productos/${p.id}`}>{p.name}</Link></td>
                  <td className="p-4">{p.category.name}</td>
                  <td className="p-4">{formatCOP(p.basePrice)}</td>
                  <td className="p-4">{p.variants.length}</td>
                  <td className={`p-4 ${stock === 0 ? "text-red-600" : ""}`}>{stock}</td>
                  <td className="p-4">{p.active ? "Publicado" : <span className="text-muted">Oculto</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

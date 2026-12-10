import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateVariantAction } from "@/app/admin/actions";
import ProductForm from "@/components/admin/ProductForm";
import VariantForm from "@/components/admin/VariantForm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getCategories } from "@/services/catalog";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [product, categories] = await Promise.all([
    db.query.products.findFirst({
      where: eq(products.id, id),
      with: { images: { orderBy: (i, { asc }) => [asc(i.position)] }, variants: { orderBy: (v, { asc }) => [asc(v.price)] } }
    }),
    getCategories()
  ]);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/productos" className="text-sm text-muted">Volver a productos</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{product.name}</h1>
        <Link href={`/producto/${product.slug}`} target="_blank" className="btn-outline py-2">Ver en tienda</Link>
      </div>

      <ProductForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} product={product} />

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-semibold">Variantes e inventario</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">SKU</th>
                <th className="py-2 pr-4 font-medium">Variante</th>
                <th className="py-2 pr-4 font-medium">Precio</th>
                <th className="py-2 pr-4 font-medium">Stock</th>
                <th className="py-2 pr-4 font-medium">Activa</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {product.variants.map((v) => (
                <tr key={v.id}>
                  <td className="py-2 pr-4 font-mono text-xs">{v.sku}</td>
                  <td className="py-2 pr-4">{v.name}</td>
                  <td className="py-2 pr-4" colSpan={4}>
                    <form action={updateVariantAction} className="flex items-center gap-3">
                      <input type="hidden" name="id" value={v.id} />
                      <input name="price" type="number" min={1000} step={1000} defaultValue={v.price} className="input w-36" />
                      <input name="stock" type="number" min={0} defaultValue={v.stock} className="input w-24" />
                      <input name="active" type="checkbox" defaultChecked={v.active} className="h-4 w-4" />
                      <button className="btn-outline px-4 py-2">Actualizar</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <VariantForm productId={product.id} />
      </section>
    </div>
  );
}

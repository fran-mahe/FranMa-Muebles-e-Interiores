import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { getCategories } from "@/services/catalog";

export default async function NewProductPage() {
  const categories = await getCategories();
  return (
    <div className="space-y-6">
      <Link href="/admin/productos" className="text-sm text-muted">Volver a productos</Link>
      <h1 className="text-2xl font-semibold">Nuevo producto</h1>
      <ProductForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      <p className="text-sm text-muted">Después de guardar podrás agregar medidas, colores e inventario.</p>
    </div>
  );
}

import type { Metadata } from "next";
import CartView from "@/components/store/CartView";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Tu carrito</h1>
      <CartView />
    </div>
  );
}


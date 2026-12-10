import type { Metadata } from "next";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Ingreso administrador", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Panel administrativo</h1>
        <p className="mt-1 text-sm text-muted">Ingresa con tu cuenta de administrador</p>
        <LoginForm next={next ?? "/admin"} />
      </div>
    </div>
  );
}

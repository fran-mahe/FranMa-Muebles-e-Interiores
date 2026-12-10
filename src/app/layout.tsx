import type { Metadata } from "next";
import "./globals.css";

const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Casa Descanso";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${storeName} | Muebles y colchones`, template: `%s | ${storeName}` },
  description: "Colchones, camas, salas y comedores con envío a tu ciudad y pago seguro.",
  openGraph: { type: "website", locale: "es_CO", siteName: storeName }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}

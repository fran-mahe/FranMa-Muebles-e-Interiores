import Link from "next/link";

const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Casa Descanso";
const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP ?? "";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-cream">
      <div className="container-page grid gap-10 py-14 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-base font-semibold">{storeName}</p>
          <p className="mt-3 text-muted">Muebles y colchones con fabricación nacional, garantía y entrega a domicilio.</p>
        </div>
        <div>
          <p className="font-medium">Tienda</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/catalogo">Todos los productos</Link></li>
            <li><Link href="/catalogo?categoria=colchones">Colchones</Link></li>
            <li><Link href="/carrito">Mi carrito</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-medium">Información legal</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/legal/terminos">Términos y condiciones</Link></li>
            <li><Link href="/legal/privacidad">Política de tratamiento de datos</Link></li>
            <li><Link href="/legal/retracto">Derecho de retracto y garantías</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-medium">Atención</p>
          <ul className="mt-3 space-y-2 text-muted">
            {whatsapp && (
              <li>
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </li>
            )}
            <li>Lunes a sábado, 8:00 a.m. a 6:00 p.m.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} {storeName}. Todos los derechos reservados.
      </div>
    </footer>
  );
}

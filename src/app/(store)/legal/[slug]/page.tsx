import type { Metadata } from "next";
import { notFound } from "next/navigation";

const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Casa Descanso";

const pages: Record<string, { title: string; body: string[] }> = {
  terminos: {
    title: "Términos y condiciones",
    body: [
      `Estos términos regulan las compras realizadas en el sitio web de ${storeName}. Al realizar un pedido aceptas estas condiciones.`,
      "Los precios incluyen IVA y están expresados en pesos colombianos. El valor del envío se informa antes del pago según la ciudad de destino.",
      "Un pedido se considera confirmado cuando la pasarela de pagos aprueba la transacción. Los tiempos de entrega se cuentan en días hábiles desde la confirmación.",
      "Texto de referencia: el cliente debe reemplazarlo por la versión revisada por su asesor legal."
    ]
  },
  privacidad: {
    title: "Política de tratamiento de datos personales",
    body: [
      `${storeName} trata los datos personales de sus clientes conforme a la Ley 1581 de 2012 y sus decretos reglamentarios.`,
      "Los datos se usan para procesar pedidos, coordinar entregas, emitir facturas y atender solicitudes. No se venden a terceros.",
      "Como titular puedes conocer, actualizar, rectificar y solicitar la supresión de tus datos escribiendo a nuestros canales de atención.",
      "Texto de referencia: el cliente debe completar razón social, NIT, canal de contacto y finalidades específicas."
    ]
  },
  retracto: {
    title: "Derecho de retracto, reversión del pago y garantías",
    body: [
      "En compras a distancia puedes ejercer el derecho de retracto dentro de los cinco días hábiles siguientes a la entrega, conforme al Estatuto del Consumidor (Ley 1480 de 2011).",
      "Los productos deben devolverse en las mismas condiciones en que se recibieron. Los costos de transporte de la devolución corren por cuenta del comprador.",
      "Las garantías de colchones y muebles se rigen por el término indicado en cada producto y cubren defectos de fabricación.",
      "Texto de referencia: el cliente debe validarlo con su asesor legal."
    ]
  }
};

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = pages[(await params).slug];
  return { title: page?.title ?? "Legal" };
}

export default async function LegalPage({ params }: Props) {
  const page = pages[(await params).slug];
  if (!page) notFound();
  return (
    <article className="container-page max-w-3xl py-14">
      <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-muted">
        {page.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </article>
  );
}

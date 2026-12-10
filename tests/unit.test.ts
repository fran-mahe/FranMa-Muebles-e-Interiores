import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signParams } from "@/lib/cloudinary";
import { escapeHtml } from "@/lib/email-templates";
import { formatCOP, slugify } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validations";
import { buildCheckoutUrl, verifyEventChecksum, type WompiEvent } from "@/lib/wompi";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

describe("wompi", () => {
  it("firma la integridad con referencia, monto, moneda y secreto", () => {
    process.env.WOMPI_PUBLIC_KEY = "pub_test_abc";
    process.env.WOMPI_INTEGRITY_SECRET = "integrity_secret";
    const url = new URL(
      buildCheckoutUrl({ reference: "REF-1", amountInCents: 150000, redirectUrl: "https://x.co/p", customerEmail: "a@b.co", customerName: "A", customerPhone: "3001234567" })
    );
    expect(url.searchParams.get("signature:integrity")).toBe(sha256("REF-1150000COPintegrity_secret"));
    expect(url.searchParams.get("amount-in-cents")).toBe("150000");
  });

  const event = (secret: string): WompiEvent => {
    const tx = { id: "tx-1", status: "APPROVED" as const, amount_in_cents: 4490000, reference: "R1", currency: "COP" };
    return {
      event: "transaction.updated",
      data: { transaction: tx },
      environment: "test",
      timestamp: 1700000000,
      sent_at: "",
      signature: {
        properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"],
        checksum: sha256(`tx-1APPROVED44900001700000000${secret}`)
      }
    };
  };

  it("acepta eventos con checksum correcto", () => {
    expect(verifyEventChecksum(event("events_secret"), "events_secret")).toBe(true);
  });

  it("rechaza checksum con otro secreto o datos alterados", () => {
    expect(verifyEventChecksum(event("otro"), "events_secret")).toBe(false);
    const tampered = event("events_secret");
    tampered.data.transaction.amount_in_cents = 100;
    expect(verifyEventChecksum(tampered, "events_secret")).toBe(false);
  });

  it("rechaza si no hay secreto configurado", () => {
    expect(verifyEventChecksum(event(""), "")).toBe(false);
  });
});

describe("cloudinary", () => {
  it("firma parámetros ordenados alfabéticamente (vector de la documentación)", () => {
    const signature = signParams(
      { timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" },
      "abcd"
    );
    expect(signature).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });
});

describe("validaciones de checkout", () => {
  const valid = {
    customer: { name: "Ana Pérez", email: "ANA@MAIL.COM ", phone: "3001234567", documentType: "CC", documentNumber: "1012345678" },
    shipping: { zoneId: "6f9619ff-8b86-4d11-b42d-00c04fc964ff", address: "Calle 1 # 2-3" },
    items: [{ variantId: "6f9619ff-8b86-4d11-b42d-00c04fc964ff", quantity: 1 }],
    acceptTerms: true
  };

  it("normaliza el correo", () => {
    const r = checkoutSchema.safeParse(valid);
    expect(r.success && r.data.customer.email).toBe("ana@mail.com");
  });

  it("exige celular colombiano, términos y cantidades válidas", () => {
    expect(checkoutSchema.safeParse({ ...valid, customer: { ...valid.customer, phone: "12345" } }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, acceptTerms: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, items: [{ ...valid.items[0], quantity: 0 }] }).success).toBe(false);
  });
});

describe("utilidades", () => {
  it("rate limit bloquea al superar el límite y se reinicia con la ventana", () => {
    const key = `t-${Math.random()}`;
    expect(rateLimit(key, 2, 1000, 0).allowed).toBe(true);
    expect(rateLimit(key, 2, 1000, 10).allowed).toBe(true);
    expect(rateLimit(key, 2, 1000, 20).allowed).toBe(false);
    expect(rateLimit(key, 2, 1000, 1001).allowed).toBe(true);
  });

  it("escapa HTML en datos del cliente para los correos", () => {
    expect(escapeHtml(`<script>"x"</script>`)).toBe("&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
  });

  it("genera slugs sin tildes y formatea pesos", () => {
    expect(slugify("Colchón Ortopédico Doble")).toBe("colchon-ortopedico-doble");
    expect(formatCOP(1250000).replace(/\s/g, " ")).toMatch(/1\.250\.000/);
  });
});

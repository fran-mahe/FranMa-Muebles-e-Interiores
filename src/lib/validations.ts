import { z } from "zod";

export const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(3, "Ingresa tu nombre completo"),
    email: z.string().trim().toLowerCase().email("Correo inválido"),
    phone: z.string().trim().regex(/^3\d{9}$/, "Celular colombiano de 10 dígitos"),
    documentType: z.enum(["CC", "CE", "NIT", "PP"]),
    documentNumber: z.string().trim().min(5, "Documento inválido").max(15)
  }),
  shipping: z.object({
    zoneId: z.string().uuid("Selecciona una ciudad"),
    address: z.string().trim().min(5, "Ingresa la dirección"),
    addressDetails: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(300).optional()
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10)
      })
    )
    .min(1, "El carrito está vacío")
    .max(30),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Debes aceptar los términos" }) })
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(3),
  slug: z.string().trim().optional(),
  categoryId: z.string().uuid(),
  description: z.string().trim().min(10),
  material: z.string().trim().optional(),
  warrantyMonths: z.coerce.number().int().min(0).optional(),
  deliveryDays: z.coerce.number().int().min(1).max(60),
  basePrice: z.coerce.number().int().min(1000),
  compareAtPrice: z.coerce.number().int().min(0).optional(),
  active: z.boolean(),
  featured: z.boolean(),
  images: z.array(z.string().url()).max(10)
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto"),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(300).optional(),
  imageUrl: z.string().url("URL de imagen inválida").optional(),
  position: z.coerce.number().int().min(0).max(999)
});

export const shippingZoneSchema = z.object({
  city: z.string().trim().min(2, "Ciudad inválida"),
  department: z.string().trim().min(2, "Departamento inválido"),
  price: z.coerce.number().int().min(0, "Tarifa inválida"),
  estimatedDays: z.coerce.number().int().min(1).max(60),
  active: z.boolean()
});

export const variantSchema = z.object({
  sku: z.string().trim().min(3).toUpperCase(),
  name: z.string().trim().min(2),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  price: z.coerce.number().int().min(1000),
  stock: z.coerce.number().int().min(0)
});

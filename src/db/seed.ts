import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as s from "./schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema: s });

const img = (id: string) => `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;
const round = (n: number) => Math.round(n / 1000) * 1000;

const mattressSizes = [
  { key: "SEN", name: "Sencillo 100x190", size: "100x190", factor: 1 },
  { key: "SEM", name: "Semidoble 120x190", size: "120x190", factor: 1.15 },
  { key: "DOB", name: "Doble 140x190", size: "140x190", factor: 1.3 },
  { key: "QUE", name: "Queen 160x190", size: "160x190", factor: 1.5 },
  { key: "KIN", name: "King 200x200", size: "200x200", factor: 1.8 }
];

const categoryData = [
  { name: "Colchones", slug: "colchones", position: 1, imageUrl: img("photo-1631049307264-da0ec9d70304") },
  { name: "Camas y bases", slug: "camas", position: 2, imageUrl: img("photo-1505693416388-ac5ce068fe85") },
  { name: "Salas", slug: "salas", position: 3, imageUrl: img("photo-1555041469-a586c61ea9bc") },
  { name: "Comedores", slug: "comedores", position: 4, imageUrl: img("photo-1617806118233-18e1de247200") }
];

const mattresses = [
  { name: "Colchón Ortopédico Firme", slug: "colchon-ortopedico-firme", base: 690000, material: "Resortes bonnell y espuma de alta densidad", warranty: 60, image: "photo-1631049307264-da0ec9d70304", featured: true },
  { name: "Colchón Pocket Confort", slug: "colchon-pocket-confort", base: 1150000, material: "Resortes pocket independientes y memory foam", warranty: 84, image: "photo-1617325247661-675ab4b64ae2", featured: true },
  { name: "Colchón Espuma Básico", slug: "colchon-espuma-basico", base: 420000, material: "Espuma de densidad 26", warranty: 24, image: "photo-1586105251261-72a756497a11", featured: false }
];

const furniture = [
  { name: "Sofá Modular Nórdico", slug: "sofa-modular-nordico", category: "salas", base: 2390000, compare: 2790000, material: "Tela antifluidos y estructura en madera", image: "photo-1555041469-a586c61ea9bc", colors: ["Gris", "Beige", "Azul"], featured: true },
  { name: "Comedor Roble 6 Puestos", slug: "comedor-roble-6-puestos", category: "comedores", base: 1890000, compare: null, material: "Madera de roble y patas metálicas", image: "photo-1617806118233-18e1de247200", colors: ["Natural", "Wengué"], featured: true },
  { name: "Base Cama Tapizada", slug: "base-cama-tapizada", category: "camas", base: 590000, compare: 690000, material: "Madera y tapizado en lino", image: "photo-1505693416388-ac5ce068fe85", colors: ["Gris", "Arena"], featured: false }
];

const zones = [
  { city: "Zipaquirá", department: "Cundinamarca", price: 0, estimatedDays: 2 },
  { city: "Chía", department: "Cundinamarca", price: 40000, estimatedDays: 2 },
  { city: "Cajicá", department: "Cundinamarca", price: 40000, estimatedDays: 2 },
  { city: "Bogotá", department: "Bogotá D.C.", price: 70000, estimatedDays: 3 },
  { city: "Tunja", department: "Boyacá", price: 120000, estimatedDays: 5 },
  { city: "Medellín", department: "Antioquia", price: 180000, estimatedDays: 7 }
];

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@tienda.com";
  const password = process.env.ADMIN_PASSWORD ?? "Admin12345";
  await db
    .insert(s.adminUsers)
    .values({ email, name: "Administrador", passwordHash: await bcrypt.hash(password, 10) })
    .onConflictDoNothing();

  const cat: Record<string, string> = {};
  for (const c of categoryData) {
    const [row] = await db
      .insert(s.categories)
      .values(c)
      .onConflictDoUpdate({ target: s.categories.slug, set: c })
      .returning();
    cat[c.slug] = row.id;
  }

  const products = [
    ...mattresses.map((m) => ({
      product: {
        name: m.name,
        slug: m.slug,
        categoryId: cat.colchones,
        description: `${m.name} con ${m.material.toLowerCase()}. Soporte uniforme y ventilación para un descanso reparador toda la noche.`,
        material: m.material,
        warrantyMonths: m.warranty,
        deliveryDays: 4,
        basePrice: m.base,
        featured: m.featured
      },
      image: m.image,
      variants: mattressSizes.map((z) => ({
        sku: `${m.slug.toUpperCase().slice(0, 14)}-${z.key}`,
        name: z.name,
        size: z.size,
        price: round(m.base * z.factor),
        stock: 10
      }))
    })),
    ...furniture.map((f) => ({
      product: {
        name: f.name,
        slug: f.slug,
        categoryId: cat[f.category],
        description: `${f.name} fabricado en ${f.material.toLowerCase()}. Diseño funcional pensado para durar y combinar con cualquier espacio.`,
        material: f.material,
        warrantyMonths: 12,
        deliveryDays: 7,
        basePrice: f.base,
        compareAtPrice: f.compare,
        featured: f.featured
      },
      image: f.image,
      variants: f.colors.map((c) => ({
        sku: `${f.slug.toUpperCase().slice(0, 14)}-${c.toUpperCase().slice(0, 3)}`,
        name: c,
        color: c,
        price: f.base,
        stock: 5
      }))
    }))
  ];

  for (const p of products) {
    const [row] = await db.insert(s.products).values(p.product).onConflictDoNothing().returning();
    if (!row) continue;
    await db.insert(s.productImages).values({ productId: row.id, url: img(p.image), alt: row.name });
    await db.insert(s.productVariants).values(p.variants.map((v) => ({ ...v, productId: row.id })));
  }

  await db.insert(s.shippingZones).values(zones).onConflictDoNothing();
}

main()
  .then(() => console.log("Seed completado"))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

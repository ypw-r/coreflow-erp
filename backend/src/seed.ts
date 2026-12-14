import { prisma } from "./lib/prisma.js";

const categories = [
  "Herramientas manuales",
  "Herramientas eléctricas",
  "Material eléctrico",
  "Gasfitería y tuberías",
  "Pinturas y acabados",
  "Fijaciones",
  "Cemento y construcción",
];

const suppliers = [
  { name: "Distribuidora Andina SAC", taxId: "20100000001" },
  { name: "Importaciones Ferro Lima", taxId: "20100000002" },
  { name: "Cementos y Más SRL", taxId: "20100000003" },
];

type Row = [string, string, string, number, number, number, number, number];
// [sku, nombre, unidad, precio, stock, stock mínimo, índice de categoría, índice de proveedor]
const products: Row[] = [
  ["HM-001", "Martillo de uña 16 oz", "UND", 28.9, 40, 10, 0, 0],
  ["HM-002", "Destornillador Phillips N°2", "UND", 9.5, 80, 20, 0, 0],
  ["HM-003", "Alicate universal 8 pulgadas", "UND", 24.0, 35, 10, 0, 0],
  ["HM-004", "Cinta métrica 5 m", "UND", 15.5, 50, 15, 0, 0],
  ["HE-001", "Taladro percutor 650 W", "UND", 189.0, 12, 4, 1, 1],
  ["HE-002", "Amoladora 4 1/2 pulgadas 650 W", "UND", 169.0, 3, 3, 1, 1],
  ["HE-003", "Disco de corte para metal 4 1/2", "UND", 4.5, 120, 30, 1, 1],
  ["HE-004", "Broca para concreto 8 mm", "UND", 6.8, 60, 15, 1, 1],
  ["ME-001", "Cable THW 14 AWG", "M", 1.8, 500, 100, 2, 1],
  ["ME-002", "Interruptor simple", "UND", 6.5, 90, 20, 2, 1],
  ["ME-003", "Tomacorriente doble", "UND", 8.9, 75, 20, 2, 1],
  ["ME-004", "Foco LED 9 W", "UND", 5.5, 150, 40, 2, 1],
  ["GF-001", "Tubo PVC 1/2 pulgada x 3 m", "UND", 12.0, 60, 15, 3, 0],
  ["GF-002", "Codo PVC 1/2 pulgada", "UND", 1.2, 200, 50, 3, 0],
  ["GF-003", "Cinta teflón 1/2 pulgada", "UND", 1.5, 180, 40, 3, 0],
  ["GF-004", "Llave de paso 1/2 pulgada", "UND", 18.5, 6, 8, 3, 0],
  ["PA-001", "Pintura látex blanca", "GALÓN", 62.0, 25, 8, 4, 0],
  ["PA-002", "Pintura esmalte", "GALÓN", 78.0, 4, 5, 4, 0],
  ["PA-003", "Brocha 3 pulgadas", "UND", 9.0, 45, 12, 4, 0],
  ["PA-004", "Rodillo 9 pulgadas", "UND", 14.5, 30, 10, 4, 0],
  ["FI-001", "Clavos de 2 pulgadas", "KG", 7.5, 100, 25, 5, 0],
  ["FI-002", "Tornillo drywall 6x1", "CAJA", 14.0, 60, 15, 5, 0],
  ["FI-003", "Perno hexagonal 3/8 x 2", "UND", 1.8, 300, 80, 5, 0],
  ["CC-001", "Cemento Portland", "BOLSA", 29.9, 150, 40, 6, 2],
  ["CC-002", "Alambre N°16", "KG", 6.8, 80, 20, 6, 2],
  ["CC-003", "Ladrillo King Kong", "UND", 1.4, 800, 200, 6, 2],
];

async function main() {
  const defaultCustomer = await prisma.customer.findFirst({
    where: { isDefault: true },
  });
  if (!defaultCustomer) {
    await prisma.customer.create({
      data: { name: "Cliente general", isDefault: true },
    });
  }

  const categoryIds: number[] = [];
  for (const name of categories) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryIds.push(category.id);
  }

  const supplierIds: number[] = [];
  for (const supplier of suppliers) {
    const saved = await prisma.supplier.upsert({
      where: { taxId: supplier.taxId },
      update: {},
      create: supplier,
    });
    supplierIds.push(saved.id);
  }

  for (const [sku, name, unit, price, stock, minStock, cat, sup] of products) {
    const exists = await prisma.product.findUnique({ where: { sku } });
    if (exists) continue;

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku,
          name,
          unit,
          price,
          stock,
          minStock,
          categoryId: categoryIds[cat],
          supplierId: supplierIds[sup],
        },
      });
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "ENTRY",
          quantity: stock,
          reason: "Stock inicial",
        },
      });
    });
  }

  console.log("Seed completado");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
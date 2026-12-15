import { prisma } from "../src/infrastructure/database/prisma";

const products = [
  {
    id: 1,
    slug: "classic-cotton-baseball-cap",
    name: "Classic Cotton Baseball Cap-1",
    description:
      "100% cotton six-panel baseball cap with adjustable strap, suitable for wholesale customization.",
    sku: "CAP-BB-001",
    price: 4.5,
    stock: 320,
    createdAt: new Date("2025-01-10T08:30:00Z"),
  },
  {
    id: 2,
    slug: "mesh-trucker-hat",
    name: "Mesh Trucker Hat-1",
    description:
      "Breathable mesh back trucker hat with foam front, ideal for summer wholesale orders.",
    sku: "CAP-TR-002",
    price: 5.25,
    stock: 180,
    createdAt: new Date("2025-01-15T09:00:00Z"),
  },
  {
    id: 3,
    slug: "wool-blend-beanie",
    name: "Wool Blend Beanie-1",
    description:
      "Warm wool blend knit beanie with folded cuff, available in multiple colors for bulk purchase.",
    sku: "CAP-BN-003",
    price: 6.8,
    stock: 95,
    createdAt: new Date("2025-02-01T07:45:00Z"),
  },
];

await prisma.product.deleteMany();
await prisma.product.createMany({ data: products });
// 显式写入 id 后把自增序列对齐，避免以后新增记录时主键冲突
await prisma.$queryRawUnsafe(
  "SELECT setval(pg_get_serial_sequence('product', 'id'), (SELECT MAX(id) FROM product))",
);
console.log(`Seeded ${products.length} products`);
await prisma.$disconnect();

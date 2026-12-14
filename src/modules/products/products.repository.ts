import { prisma } from "../../infrastructure/database/prisma";

export async function findProductsPage({ skip, take }: { skip: number; take: number }) {
  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({ skip, take, orderBy: { id: "asc" } }),
    prisma.product.count(),
  ]);
  return { rows, total };
}

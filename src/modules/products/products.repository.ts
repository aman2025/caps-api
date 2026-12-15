import { prisma } from "../../infrastructure/database/prisma";

export async function findProductsPage({ skip, take }: { skip: number; take: number }) {
  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({ skip, take, orderBy: { id: "asc" } }),
    prisma.product.count(),
  ]);
  return { rows, total };
}

/** 走 product_slug_key 唯一索引；查不到返回 null，不抛异常 */
export async function findProductBySlug(slug: string) {
  return prisma.product.findUnique({ where: { slug } });
}

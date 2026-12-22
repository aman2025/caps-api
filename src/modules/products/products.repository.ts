import { prisma } from "../../infrastructure/database/prisma";
import type { ProductInput } from "./products.model";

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

/** 按主键查一行；查不到返回 null，不抛异常 */
export async function findProductById(id: number) {
  return prisma.product.findUnique({ where: { id } });
}

export async function insertProduct(input: ProductInput) {
  return prisma.product.create({ data: input });
}

/** 商品不存在时 Prisma 抛 P2025，调用方要先确认存在 */
export async function updateProductById(id: number, input: ProductInput) {
  return prisma.product.update({ where: { id }, data: input });
}

export async function deleteProductById(id: number) {
  return prisma.product.delete({ where: { id } });
}

import type { Prisma } from "../../generated/prisma/client";
import type {
  Pagination,
  Product,
  ProductDetail,
  ProductListData,
  ProductListQuery,
} from "./products.model";
import { findProductBySlug, findProductsPage } from "./products.repository";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;

function toPositiveInt(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
}

function toProduct(row: {
  id: number;
  slug: string;
  name: string;
  description: string;
  createdAt: Date;
}): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listProducts(query: ProductListQuery): Promise<ProductListData> {
  const page = toPositiveInt(query.page, DEFAULT_PAGE);
  const pageSize = toPositiveInt(query.pageSize, DEFAULT_PAGE_SIZE);
  const { rows, total } = await findProductsPage({ skip: (page - 1) * pageSize, take: pageSize });
  const pagination: Pagination = {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
  return { list: rows.map(toProduct), pagination };
}

function toProductDetail(row: {
  id: number;
  slug: string;
  name: string;
  description: string;
  sku: string;
  price: Prisma.Decimal;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}): ProductDetail {
  return {
    ...toProduct(row),
    sku: row.sku,
    // Prisma 的 Decimal 直接 JSON 序列化会变成字符串，这里显式转成 number
    price: row.price.toNumber(),
    stock: row.stock,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** 查不到返回 null，由路由决定怎么响应（404） */
export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const row = await findProductBySlug(slug);
  return row ? toProductDetail(row) : null;
}

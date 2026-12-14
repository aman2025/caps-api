import type { Pagination, Product, ProductListData, ProductListQuery } from "./products.model";
import { findProductsPage } from "./products.repository";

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

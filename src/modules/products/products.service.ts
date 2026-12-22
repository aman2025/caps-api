import { Prisma } from "../../generated/prisma/client";
import type {
  AdminProductListData,
  FullProduct,
  Pagination,
  Product,
  ProductDetail,
  ProductId,
  ProductInput,
  ProductListData,
  ProductListQuery,
  ServiceResult,
} from "./products.model";
import {
  deleteProductById,
  findProductById,
  findProductBySlug,
  findProductsPage,
  insertProduct,
  updateProductById,
} from "./products.repository";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;

// product 表的列宽限制：price 是 Decimal(10,2)、stock 是 int4。
// 超范围的输入在应用层挡掉，别让它变成数据库报的 500。
const MAX_PRICE = 99_999_999.99;
const MAX_STOCK = 2_147_483_647;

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

function toFullProduct(row: {
  id: number;
  slug: string;
  name: string;
  description: string;
  sku: string;
  price: Prisma.Decimal;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}): FullProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    sku: row.sku,
    // Prisma 的 Decimal 直接 JSON 序列化会变成字符串，这里显式转成 number
    price: row.price.toNumber(),
    stock: row.stock,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** 分页取数：公开列表和 admin 列表共用同一套分页参数和查询 */
async function fetchProductPage(query: ProductListQuery) {
  const page = toPositiveInt(query.page, DEFAULT_PAGE);
  const pageSize = toPositiveInt(query.pageSize, DEFAULT_PAGE_SIZE);
  const { rows, total } = await findProductsPage({ skip: (page - 1) * pageSize, take: pageSize });
  return { page, pageSize, rows, total };
}

function toPagination(page: number, pageSize: number, total: number): Pagination {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function listProducts(query: ProductListQuery): Promise<ProductListData> {
  const { page, pageSize, rows, total } = await fetchProductPage(query);
  return { list: rows.map(toProduct), pagination: toPagination(page, pageSize, total) };
}

/** admin 列表：返回 product 表的全部字段 */
export async function listAdminProducts(query: ProductListQuery): Promise<AdminProductListData> {
  const { page, pageSize, rows, total } = await fetchProductPage(query);
  return { list: rows.map(toFullProduct), pagination: toPagination(page, pageSize, total) };
}

/** 查不到返回 null，由路由决定怎么响应（404） */
export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const row = await findProductBySlug(slug);
  return row ? toFullProduct(row) : null;
}

/** 读一个非空字符串（trim 后）；不是字符串或空串返回 null */
function readText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * 校验新增 / 修改的请求体。服务端是权威校验，不信任前端表单。
 * 失败时给出具体字段的提示，前端会原样显示在 toast 里。
 */
function parseProductInput(
  input: unknown,
): { ok: true; data: ProductInput } | { ok: false; message: string } {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, message: "请求体必须是 JSON 对象" };
  }
  const raw = input as Record<string, unknown>;

  const name = readText(raw.name);
  if (name === null) return { ok: false, message: "name 不能为空" };
  const slug = readText(raw.slug);
  if (slug === null) return { ok: false, message: "slug 不能为空" };
  const description = readText(raw.description);
  if (description === null) return { ok: false, message: "description 不能为空" };
  const sku = readText(raw.sku);
  if (sku === null) return { ok: false, message: "sku 不能为空" };

  const price = raw.price;
  if (typeof price !== "number" || !Number.isFinite(price)) {
    return { ok: false, message: "price 必须是数字" };
  }
  if (price < 0) return { ok: false, message: "price 不能小于 0" };
  if (price > MAX_PRICE) return { ok: false, message: "price 超出允许范围" };

  const stock = raw.stock;
  if (typeof stock !== "number" || !Number.isInteger(stock)) {
    return { ok: false, message: "stock 必须是整数" };
  }
  if (stock < 0) return { ok: false, message: "stock 不能小于 0" };
  if (stock > MAX_STOCK) return { ok: false, message: "stock 超出允许范围" };

  return {
    ok: true,
    data: {
      name,
      slug,
      description,
      sku,
      // 列是 Decimal(10,2)，先舍入到两位小数，接口返回值和库里存的一致
      price: Math.round(price * 100) / 100,
      stock,
    },
  };
}

/** 路由参数 :id 是字符串，转成正整数；不合法返回 null */
function parseProductId(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

/** Prisma 的已知错误带 code：P2002 唯一索引冲突、P2025 记录不存在 */
function prismaErrorCode(error: unknown): string | null {
  return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : null;
}

function badRequest(message: string): ServiceResult<never> {
  return { ok: false, status: 400, code: 400, message };
}

function productNotFound(): ServiceResult<never> {
  return { ok: false, status: 404, code: 404, message: "Product not found" };
}

function slugTaken(): ServiceResult<never> {
  return { ok: false, status: 409, code: 409, message: "Slug 已存在" };
}

/** admin 商品详情：查不到返回 404 的失败结果 */
export async function getProductById({ id }: ProductId): Promise<ServiceResult<FullProduct>> {
  const productId = parseProductId(id);
  if (productId === null) return badRequest("id 必须是正整数");
  const row = await findProductById(productId);
  if (!row) return productNotFound();
  return { ok: true, data: toFullProduct(row) };
}

/** admin 新增商品：slug 撞唯一索引时返回 409，不让它抛成 500 */
export async function createProduct(input: unknown): Promise<ServiceResult<FullProduct>> {
  const parsed = parseProductInput(input);
  if (!parsed.ok) return badRequest(parsed.message);
  try {
    const row = await insertProduct(parsed.data);
    return { ok: true, data: toFullProduct(row) };
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") return slugTaken();
    throw error;
  }
}

/** admin 修改商品 */
export async function updateProduct(
  { id }: ProductId,
  input: unknown,
): Promise<ServiceResult<FullProduct>> {
  const productId = parseProductId(id);
  if (productId === null) return badRequest("id 必须是正整数");
  const parsed = parseProductInput(input);
  if (!parsed.ok) return badRequest(parsed.message);
  const existing = await findProductById(productId);
  if (!existing) return productNotFound();
  try {
    const row = await updateProductById(productId, parsed.data);
    return { ok: true, data: toFullProduct(row) };
  } catch (error) {
    const code = prismaErrorCode(error);
    if (code === "P2002") return slugTaken();
    if (code === "P2025") return productNotFound();
    throw error;
  }
}

/** admin 删除商品 */
export async function deleteProduct({ id }: ProductId): Promise<ServiceResult<null>> {
  const productId = parseProductId(id);
  if (productId === null) return badRequest("id 必须是正整数");
  const existing = await findProductById(productId);
  if (!existing) return productNotFound();
  try {
    await deleteProductById(productId);
  } catch (error) {
    if (prismaErrorCode(error) === "P2025") return productNotFound();
    throw error;
  }
  return { ok: true, data: null };
}

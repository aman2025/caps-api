/** 公开列表的返回：只给前端展示用的字段 */
export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  createdAt: string;
}

/** product 表的全部字段：详情接口和 admin 列表都返回这一套 */
export interface FullProduct {
  id: number;
  slug: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

/** 详情接口的返回：列表字段 + 只在详情里出现的字段 */
export interface ProductDetail extends Product, FullProduct {}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ProductListData {
  list: Product[];
  pagination: Pagination;
}

/** admin 列表的返回：每条都是 product 表的完整字段 */
export interface AdminProductListData {
  list: FullProduct[];
  pagination: Pagination;
}

export interface ProductListQuery {
  page?: string;
  pageSize?: string;
}

/** 新增 / 修改商品的请求体：字段与 product 表一一对应 */
export interface ProductInput {
  name: string;
  slug: string;
  description: string;
  sku: string;
  price: number;
  stock: number;
}

/** 路由路径参数 :id —— Elysia 的 path 参数到手是字符串 */
export interface ProductId {
  id: string;
}

/**
 * 服务层的结果：成功带 data，失败带 HTTP 状态码和文案。
 * 路由层按这个结果决定 set.status 和错误体。
 */
export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; code: number; message: string };

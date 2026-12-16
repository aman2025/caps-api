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

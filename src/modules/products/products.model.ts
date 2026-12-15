export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  createdAt: string;
}

/** 详情接口的返回：列表字段 + 只在详情里出现的字段 */
export interface ProductDetail extends Product {
  sku: string;
  price: number;
  stock: number;
  updatedAt: string;
}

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

export interface ProductListQuery {
  page?: string;
  pageSize?: string;
}

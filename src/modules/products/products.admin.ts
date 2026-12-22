// admin 路由：列表 + 增删改，与公开路由共用同一个 service / repository；
// 公开路由（/api/products/*）不动，web 前端还在用。
import { Elysia, type StatusMap } from "elysia";
import { success } from "../../shared/response";
import type { ServiceResult } from "./products.model";
import {
  createProduct,
  deleteProduct,
  getProductById,
  listAdminProducts,
  updateProduct,
} from "./products.service";

/**
 * 把 service 的结果转成响应：失败时设 HTTP 状态码，
 * 并返回 { code, message, data: null }，前端才能把后端的 message 原样显示出来。
 */
function respond<T>(set: { status?: number | keyof StatusMap }, result: ServiceResult<T>) {
  if (!result.ok) {
    set.status = result.status;
    return { code: result.code, message: result.message, data: null };
  }
  return success(result.data);
}

const adminProductsModule = new Elysia({ prefix: "/products" })
  /**
   * 错误出口：Elysia 解析请求体失败时抛自己的 ParseError，默认回的是纯文本，
   * 不在 { code, message, data } 结构里。这里统一转成契约里的信封，
   * 前端才能把后端的 message 原样显示出来。
   */
  .onError(({ error, set }) => {
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number((error as { status: number }).status) || 500
        : 500;
    set.status = status;
    return {
      code: status,
      message: error instanceof Error ? error.message : "Internal Server Error",
      data: null,
    };
  })
  .get("/", async ({ query }) => success(await listAdminProducts(query)))
  .get("/:id", async ({ params, set }) => respond(set, await getProductById(params)))
  .post("/", async ({ body, set }) => respond(set, await createProduct(body)))
  .put("/:id", async ({ params, body, set }) => respond(set, await updateProduct(params, body)))
  .delete("/:id", async ({ params, set }) => respond(set, await deleteProduct(params)));

export default adminProductsModule;

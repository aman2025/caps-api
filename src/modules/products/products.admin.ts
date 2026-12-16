// admin 路由示例：本期只读，与公开路由共用同一个 service / repository；
// 后续的增删改、鉴权、校验都在这个文件里扩展，公开路由不动。
import { Elysia } from "elysia";
import { success } from "../../shared/response";
import { listAdminProducts } from "./products.service";

const adminProductsModule = new Elysia({ prefix: "/products" }).get("/", async ({ query }) =>
  success(await listAdminProducts(query)),
);

export default adminProductsModule;

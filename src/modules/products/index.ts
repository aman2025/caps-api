import { Elysia } from "elysia";
import { success } from "../../shared/response";
import { listProducts } from "./products.service";

const productsModule = new Elysia({ prefix: "/products" }).get("/", async ({ query }) =>
  success(await listProducts(query)),
);

export default productsModule;

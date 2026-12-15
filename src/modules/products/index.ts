import { Elysia } from "elysia";
import { success } from "../../shared/response";
import { getProductBySlug, listProducts } from "./products.service";

const productsModule = new Elysia({ prefix: "/products" })
  .get("/", async ({ query }) => success(await listProducts(query)))
  .get("/:slug", async ({ params, set }) => {
    const product = await getProductBySlug(params.slug);
    if (!product) {
      set.status = 404;
      return { code: 404, message: "Product not found", data: null };
    }
    return success(product);
  });

export default productsModule;

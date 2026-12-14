import { Elysia } from "elysia";
import productsModule from "../modules/products";
import adminProductsModule from "../modules/products/products.admin";

const apiRoutes = new Elysia()
  .group("/api", (app) => app.use(productsModule))
  .group("/api/admin", (app) => app.use(adminProductsModule));

export default apiRoutes;

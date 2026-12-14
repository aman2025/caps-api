import { Elysia } from "elysia";
import apiRoutes from "./routes";

const port = Number(process.env.PORT) || 3001;
const app = new Elysia().use(apiRoutes).listen(port);

console.log(`API listening on http://${app.server?.hostname}:${app.server?.port}`);

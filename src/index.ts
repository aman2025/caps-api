import { Elysia } from "elysia";
import apiRoutes from "./routes";

const port = Number(process.env.PORT) || 3001;
const hostname = process.env.HOST || "127.0.0.1";
const app = new Elysia().use(apiRoutes).listen({ port, hostname });

console.log(`API listening on http://${app.server?.hostname}:${app.server?.port}`);

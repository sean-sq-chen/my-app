import Fastify from "fastify";
import sensible from "@fastify/sensible";
import {
  createDbClient,
  createItemRepository,
  createItemService,
} from "@my-app/core";
import { itemRoutes } from "./routes/items.js";

const PORT = Number(process.env.API_PORT ?? 3000);
const HOST = process.env.API_HOST ?? "0.0.0.0";

const db = createDbClient({
  url: process.env.COUCHDB_URL ?? "http://localhost:5984",
  user: process.env.COUCHDB_USER ?? "admin",
  password: process.env.COUCHDB_PASSWORD ?? "password",
  dbName: process.env.COUCHDB_DB ?? "my-app",
});

const itemRepo = createItemRepository(db.db);
const itemService = createItemService(itemRepo);

const app = Fastify({ logger: true });

await app.register(sensible);

app.register(itemRoutes, { prefix: "/items", itemService });

app.get("/health", async () => ({ status: "ok" }));

try {
  await app.listen({ port: PORT, host: HOST });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

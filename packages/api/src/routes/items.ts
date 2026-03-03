import type { FastifyInstance } from "fastify";
import type { ItemService } from "@my-app/core";

interface RouteOptions {
  itemService: ItemService;
}

export async function itemRoutes(
  app: FastifyInstance,
  { itemService }: RouteOptions
) {
  app.get("/", async () => {
    return itemService.listItems();
  });

  app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
    try {
      return await itemService.getItem(req.params.id);
    } catch {
      return reply.notFound();
    }
  });

  app.post<{ Body: { name: string; description?: string } }>(
    "/",
    async (req, reply) => {
      const item = await itemService.createItem(
        req.body.name,
        req.body.description ?? ""
      );
      return reply.status(201).send(item);
    }
  );

  app.patch<{
    Params: { id: string };
    Body: { name?: string; description?: string };
  }>("/:id", async (req, reply) => {
    try {
      return await itemService.updateItem(req.params.id, req.body);
    } catch {
      return reply.notFound();
    }
  });

  app.delete<{ Params: { id: string } }>("/:id", async (req, reply) => {
    try {
      await itemService.deleteItem(req.params.id);
      return reply.status(204).send();
    } catch {
      return reply.notFound();
    }
  });
}

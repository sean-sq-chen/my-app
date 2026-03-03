import type { ItemService } from "@my-app/core";

export function createItemCommands(itemService: ItemService) {
  return {
    async list() {
      const items = await itemService.listItems();
      if (items.length === 0) {
        console.log("No items found.");
        return;
      }
      for (const item of items) {
        console.log(`  [${item._id}] ${item.name} — ${item.description}`);
      }
    },

    async get(args: string[]) {
      const id = args[0];
      if (!id) { console.error("Usage: get <id>"); return; }
      try {
        const item = await itemService.getItem(id);
        console.log(JSON.stringify(item, null, 2));
      } catch (err: unknown) {
        console.error((err as Error).message);
      }
    },

    async create(args: string[]) {
      const [name, ...rest] = args;
      if (!name) { console.error("Usage: create <name> [description]"); return; }
      const item = await itemService.createItem(name, rest.join(" "));
      console.log(`Created: [${item._id}] ${item.name}`);
    },

    async update(args: string[]) {
      const [id, field, ...rest] = args;
      if (!id || !field) { console.error("Usage: update <id> name|description <value>"); return; }
      const value = rest.join(" ");
      try {
        const item = await itemService.updateItem(id, { [field]: value });
        console.log(`Updated: [${item._id}] ${item.name}`);
      } catch (err: unknown) {
        console.error((err as Error).message);
      }
    },

    async delete(args: string[]) {
      const id = args[0];
      if (!id) { console.error("Usage: delete <id>"); return; }
      try {
        await itemService.deleteItem(id);
        console.log(`Deleted: ${id}`);
      } catch (err: unknown) {
        console.error((err as Error).message);
      }
    },
  };
}

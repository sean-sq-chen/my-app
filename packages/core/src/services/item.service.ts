import type { Item, ItemRepository } from "../repositories/item.repository.js";

export interface ItemService {
  getItem(id: string): Promise<Item>;
  listItems(): Promise<Item[]>;
  createItem(name: string, description: string): Promise<Item>;
  updateItem(id: string, data: Partial<Pick<Item, "name" | "description">>): Promise<Item>;
  deleteItem(id: string): Promise<void>;
}

export function createItemService(repo: ItemRepository): ItemService {
  return {
    async getItem(id) {
      const item = await repo.findById(id);
      if (!item) throw new Error(`Item not found: ${id}`);
      return item;
    },

    listItems() {
      return repo.findAll();
    },

    createItem(name, description) {
      if (!name.trim()) throw new Error("Item name is required");
      return repo.create({ name: name.trim(), description });
    },

    updateItem(id, data) {
      return repo.update(id, data);
    },

    deleteItem(id) {
      return repo.remove(id);
    },
  };
}

import type { NanoDb } from "../db.js";

export interface Item {
  _id?: string;
  _rev?: string;
  type: "item";
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItemRepository {
  findById(id: string): Promise<Item | null>;
  findAll(): Promise<Item[]>;
  create(data: Omit<Item, "_id" | "_rev" | "type" | "createdAt" | "updatedAt">): Promise<Item>;
  update(id: string, data: Partial<Pick<Item, "name" | "description">>): Promise<Item>;
  remove(id: string): Promise<void>;
}

export function createItemRepository(db: NanoDb): ItemRepository {
  return {
    async findById(id) {
      try {
        const doc = await db.get(id) as Item;
        if (doc.type !== "item") return null;
        return doc;
      } catch (err: unknown) {
        if ((err as { statusCode?: number }).statusCode === 404) return null;
        throw err;
      }
    },

    async findAll() {
      const result = await db.find({
        selector: { type: "item" },
        sort: [{ createdAt: "desc" }],
      });
      return result.docs as Item[];
    },

    async create(data) {
      const now = new Date().toISOString();
      const doc: Item = { ...data, type: "item", createdAt: now, updatedAt: now };
      const response = await db.insert(doc as unknown as Record<string, unknown>);
      return { ...doc, _id: response.id, _rev: response.rev };
    },

    async update(id, data) {
      const existing = await db.get(id) as Item;
      const updated: Item = { ...existing, ...data, updatedAt: new Date().toISOString() };
      const response = await db.insert(updated as unknown as Record<string, unknown>);
      return { ...updated, _rev: response.rev };
    },

    async remove(id) {
      const doc = await db.get(id);
      await db.destroy(id, doc._rev as string);
    },
  };
}

import readline from "node:readline";
import {
  createDbClient,
  createItemRepository,
  createItemService,
} from "@my-app/core";
import { createItemCommands } from "./commands/items.js";

const db = createDbClient({
  url: process.env.COUCHDB_URL ?? "http://localhost:5984",
  user: process.env.COUCHDB_USER ?? "admin",
  password: process.env.COUCHDB_PASSWORD ?? "password",
  dbName: process.env.COUCHDB_DB ?? "my-app",
});

const itemService = createItemService(createItemRepository(db.db));
const items = createItemCommands(itemService);

const HELP = `
Commands:
  items list
  items get <id>
  items create <name> [description]
  items update <id> name|description <value>
  items delete <id>
  help
  exit
`.trim();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "> ",
});

console.log("my-app REPL — type 'help' for commands\n");
rl.prompt();

rl.on("line", async (line) => {
  const [cmd, sub, ...args] = line.trim().split(/\s+/);

  try {
    if (cmd === "help" || cmd === "?") {
      console.log(HELP);
    } else if (cmd === "exit" || cmd === "quit") {
      rl.close();
      return;
    } else if (cmd === "items") {
      switch (sub) {
        case "list":   await items.list(); break;
        case "get":    await items.get(args); break;
        case "create": await items.create(args); break;
        case "update": await items.update(args); break;
        case "delete": await items.delete(args); break;
        default:       console.log(`Unknown subcommand: ${sub}. ${HELP}`);
      }
    } else if (cmd) {
      console.log(`Unknown command: ${cmd}. Type 'help' for usage.`);
    }
  } catch (err: unknown) {
    console.error("Error:", (err as Error).message);
  }

  rl.prompt();
});

rl.on("close", () => {
  console.log("Bye!");
  process.exit(0);
});

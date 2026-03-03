import nano from "nano";

export interface DbConfig {
  url: string;
  user: string;
  password: string;
  dbName: string;
}

export function createDbClient(config: DbConfig) {
  const { url, user, password, dbName } = config;
  const [protocol, rest] = url.split("://");
  const authenticatedUrl = `${protocol}://${user}:${password}@${rest}`;

  const client = nano(authenticatedUrl);
  const db = client.use<Record<string, unknown>>(dbName);

  return { client, db };
}

export type DbClient = ReturnType<typeof createDbClient>;
export type NanoDb = DbClient["db"];

import { neon } from "@neondatabase/serverless";
import { createTables, type Query } from "./store.ts";

let ready: Promise<Query> | undefined;

/** The database, or null when none is configured. */
export async function database(): Promise<Query | null> {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) return null;
  ready ??= (async () => {
    const sql = neon(url);
    const query: Query = (text, params) => sql.query(text, params);
    await createTables(query);
    return query;
  })();
  return ready.catch((error) => {
    ready = undefined; // try again on the next request
    throw error;
  });
}

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { env } from "@/env";

// Lazy initialization — avoids build-time errors when DATABASE_URL is not set.
type DB = ReturnType<typeof drizzle<typeof schema>>;
let _db: DB | null = null;

function getDb(): DB {
  if (!_db) {
    const url = env.DATABASE_URL;
    const sql = neon(url);
    _db = drizzle(sql, { schema });
  }
  return _db;
}

export const db: DB = new Proxy({} as DB, {
  get(_target, prop) {
    return getDb()[prop as keyof DB];
  },
});

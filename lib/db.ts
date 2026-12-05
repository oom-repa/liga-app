import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Připojení se vytváří až při prvním dotazu, aby build proběhl i bez DATABASE_URL.
let instance: { db: NodePgDatabase<typeof schema>; pool: Pool } | undefined;

function connect() {
  if (!instance) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    instance = { pool, db: drizzle(pool, { schema }) };
  }
  return instance;
}

export const db = () => connect().db;
/** Surový pg pool pro dotazy v SQL textu (stejný dotaz jako živý dotaz Realtime). */
export const pool = () => connect().pool;

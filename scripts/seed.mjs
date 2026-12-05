// Nahraje seed.sql (fiktivní data) a případně role demo účtů: npm run db:seed [-- demo-roles.sql]
import { readFile } from "node:fs/promises";
import pg from "pg";

const file = process.argv[2] ?? "seed.sql";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(await readFile(new URL(`../${file}`, import.meta.url), "utf8"));
await client.end();
console.log(`seed: ${file} hotovo`);

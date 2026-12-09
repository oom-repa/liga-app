// Demo při buildu (po migracích): nahraje seed.sql, založí demo účty (rozhodci.milan, kapitan.karel,
// hrac.petr, organizator) v Neon Auth, nastaví jim jména
// a přidělí jim role (demo-roles.sql). Vše idempotentní, nic se nespouští ručně.
// Jako migrace běží na Vercelu jen při produkčním buildu. Chyba nezastaví nasazení:
// chybějící účet založí pojistka při prvním demo přihlášení (app/api/auth/[...path]/route.ts).
import { readFile } from "node:fs/promises";
import pg from "pg";
import { ensureDemoAccounts, productionOrigin } from "../lib/demo-setup.mjs";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`demo-setup: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.log("demo-setup: přeskočeno (chybí DATABASE_URL)");
  process.exit(0);
}

const sqlFile = (name) => readFile(new URL(`../${name}`, import.meta.url), "utf8");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
await client.connect();
try {
  await client.query(await sqlFile("seed.sql"));
  console.log("demo-setup: seed.sql hotovo");
  try {
    const created = await ensureDemoAccounts(client, {
      authBaseUrl: process.env.NEON_AUTH_BASE_URL,
      password: process.env.DEMO_PASSWORD,
      origin: productionOrigin(),
    });
    console.log(`demo-setup: demo účty ${created.length ? `založeny (${created.join(", ")})` : "už existují"}`);
  } catch (error) {
    console.warn(`demo-setup: demo účty teď nejdou založit, založí je první demo přihlášení: ${error.message}`);
  }
  await client.query(await sqlFile("demo-roles.sql"));
  console.log("demo-setup: role demo účtů hotovo");
} catch (error) {
  console.warn(`demo-setup: selhalo, nasazení pokračuje: ${error.message}`);
} finally {
  await client.end();
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "./db";
import { DEMO_SEASON_ID } from "./demo-scope";

// Denní obnova demo dat: zápasy ukázkové sezóny ze seed.sql se smažou a znovu nahrají s daty
// relativními k dnešku (1. kolo před týdnem, 2. kolo dnes, 3. kolo za týden) a demo rozhodčí
// dostane znovu přidělená 2. a 3. kolo (demo-roles.sql). Demo rozhodčí tak má každý den zápasy
// „dnes“ připravené k zápisu. Spouští se líně při přihlášení demo účtem, nejvýš jednou denně.
// Týmy, soupisky a role zůstávají. Mazání je omezené na ukázkovou sezónu ze seedu (pevné id);
// seed.sql jen vkládá s ON CONFLICT DO NOTHING a upravuje skóre dvou ukázkových zápasů podle id,
// demo-roles.sql mění jen role demo účtů a zápasy ukázkové sezóny. Skutečná data tím zůstávají netknutá.
// Odehraný zápas 1. kola ze seedu; když nemá datum „před týdnem“, data jsou ze staršího dne.
const MARKER_MATCH_ID = "2c33bf63-1db6-45e0-a970-2847cfb82549";

const sqlFile = (name: string) => readFile(path.join(process.cwd(), name), "utf8");

/** Role demo účtů (demo-roles.sql, idempotentní). Volá se po automatickém založení demo účtu. */
export async function applyDemoRoles() {
  await pool().query(await sqlFile("demo-roles.sql"));
}

export async function refreshDemoDataIfStale() {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('liga-app:demo-reset'))");
    const season = await client.query("SELECT 1 FROM seasons WHERE id = $1", [DEMO_SEASON_ID]);
    // Stejný výraz pro datum jako v seed.sql.
    const fresh = await client.query(
      `SELECT 1 FROM matches WHERE id = $1 AND starts_at = (current_date + -7) + time '17:00' AT TIME ZONE 'Europe/Prague'`,
      [MARKER_MATCH_ID],
    );
    if (season.rows.length === 0 || fresh.rows.length > 0) {
      await client.query("COMMIT");
      return false;
    }

    const seasonMatches = "SELECT id FROM matches WHERE season_id = $1";
    await client.query(`DELETE FROM match_events WHERE match_id IN (${seasonMatches})`, [DEMO_SEASON_ID]);
    await client.query(`DELETE FROM match_lineups WHERE match_id IN (${seasonMatches})`, [DEMO_SEASON_ID]);
    await client.query(`DELETE FROM attendance WHERE match_id IN (${seasonMatches})`, [DEMO_SEASON_ID]);
    await client.query("DELETE FROM matches WHERE season_id = $1", [DEMO_SEASON_ID]);
    // Soubory obsahují víc příkazů, proto bez parametrů.
    await client.query(await sqlFile("seed.sql"));
    await client.query(await sqlFile("demo-roles.sql"));
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

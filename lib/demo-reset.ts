import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PoolClient } from "pg";
import { pool } from "./db";
import { DEMO_DOMAIN, DEMO_LEAGUE_ID, DEMO_SEASON_ID } from "./demo-scope";
import { ensureDemoAccounts } from "./demo-setup.mjs";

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
    // Hlášení „chyba ve výsledku“ zůstávají, jen přijdou o odkaz na smazaný zápas.
    await client.query(`UPDATE feedback SET match_id = NULL WHERE match_id IN (${seasonMatches})`, [DEMO_SEASON_ID]);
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

const DEMO_LEAGUE_SQL = {
  seasons: "SELECT id FROM seasons WHERE league_id = $1",
  groups: "SELECT g.id FROM groups g JOIN seasons s ON s.id = g.season_id WHERE s.league_id = $1",
  teams: "SELECT t.id FROM teams t JOIN groups g ON g.id = t.group_id JOIN seasons s ON s.id = g.season_id WHERE s.league_id = $1",
  players:
    "SELECT p.id FROM players p JOIN teams t ON t.id = p.team_id JOIN groups g ON g.id = t.group_id JOIN seasons s ON s.id = g.season_id WHERE s.league_id = $1",
  matches: "SELECT m.id FROM matches m JOIN seasons s ON s.id = m.season_id WHERE s.league_id = $1",
};

/**
 * Smaže všechno v ukázkové lize (zápasy, zápisy, sestavy, účast, skupiny, týmy, soupisky)
 * a role a propojení demo účtů. Ligu a sezónu nechá (zachová se příznak aktuální sezóny).
 * Skutečné ligy a účty mimo ukázkovou ligu zůstávají netknuté.
 */
async function wipeDemoLeague(client: PoolClient) {
  const league = [DEMO_LEAGUE_ID];
  const demoUsers = `SELECT id::text FROM neon_auth."user" WHERE lower(email) LIKE '%' || $2`;
  await client.query(`UPDATE feedback SET match_id = NULL WHERE match_id IN (${DEMO_LEAGUE_SQL.matches})`, league);
  await client.query(`DELETE FROM match_events WHERE match_id IN (${DEMO_LEAGUE_SQL.matches}) OR player_id IN (${DEMO_LEAGUE_SQL.players})`, league);
  await client.query(`DELETE FROM match_lineups WHERE match_id IN (${DEMO_LEAGUE_SQL.matches}) OR player_id IN (${DEMO_LEAGUE_SQL.players})`, league);
  await client.query(`DELETE FROM attendance WHERE match_id IN (${DEMO_LEAGUE_SQL.matches}) OR player_id IN (${DEMO_LEAGUE_SQL.players})`, league);
  await client.query(`DELETE FROM matches WHERE id IN (${DEMO_LEAGUE_SQL.matches})`, league);
  // Role a propojení: demo účtů všechny, ostatních jen ty v ukázkové lize (dostanou je znovu, lib/demo-data.ts).
  await client.query(`DELETE FROM team_members WHERE player_id IN (${DEMO_LEAGUE_SQL.players}) OR user_id IN (${demoUsers})`, [DEMO_LEAGUE_ID, DEMO_DOMAIN]);
  await client.query(`DELETE FROM user_roles WHERE team_id IN (${DEMO_LEAGUE_SQL.teams}) OR user_id IN (${demoUsers})`, [DEMO_LEAGUE_ID, DEMO_DOMAIN]);
  await client.query(`DELETE FROM players WHERE id IN (${DEMO_LEAGUE_SQL.players})`, league);
  await client.query(`DELETE FROM teams WHERE id IN (${DEMO_LEAGUE_SQL.teams})`, league);
  await client.query(`DELETE FROM groups WHERE id IN (${DEMO_LEAGUE_SQL.groups})`, league);
}

/**
 * „Přegenerovat demo data“ (tlačítko v administraci a na stránce O tomto demu): smaže všechna
 * demo data a nahraje výchozí sadu ze seed.sql (data relativní k dnešku), založí chybějící demo
 * účty pro všechny role a přidělí jim role (demo-roles.sql). Lze opakovat kdykoli.
 */
export async function regenerateDemoData({ origin }: { origin?: string } = {}) {
  // Demo účty (HTTP volání Neon Auth) mimo transakci; když to nejde, přihlášení je založí samo.
  const accounts = await ensureDemoAccounts(pool(), {
    authBaseUrl: process.env.NEON_AUTH_BASE_URL,
    password: process.env.DEMO_PASSWORD,
    origin,
  }).catch((error: Error) => {
    console.warn("demo-regenerate: demo účty teď nejdou založit:", error.message);
    return null;
  });

  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('liga-app:demo-reset'))");
    await wipeDemoLeague(client);
    await client.query(await sqlFile("seed.sql"));
    await client.query(await sqlFile("demo-roles.sql"));
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return { accountsReady: accounts !== null };
}

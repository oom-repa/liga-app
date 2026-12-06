import { sql } from "drizzle-orm";
import { db } from "./db";

// Ukázková data pro každého uživatele: liga (tabulky, zápasy) je sdílená ze seed.sql. Kdo nemá žádnou roli,
// dostane po přihlášení výchozí role, ať vidí i „Můj tým“ a „Hráč“: kapitán ukázkového týmu FC Dřevěné Nohy
// a propojení s ukázkovým hráčem č. 10 téhož týmu. Idempotentní: zámek na uživatele + kontrola rolí.

const DEMO_TEAM = "FC Dřevěné Nohy";
const DEMO_PLAYER_NUMBER = 10;

export async function ensureDemoData(userId: string) {
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + userId}))`);
    const existing = await tx.execute(sql`
      SELECT 1 FROM user_roles WHERE user_id = ${userId}
      UNION ALL SELECT 1 FROM team_members WHERE user_id = ${userId}
      LIMIT 1`);
    if (existing.rows.length > 0) return;

    await tx.execute(sql`
      INSERT INTO user_roles (user_id, role, team_id)
      SELECT ${userId}, 'captain', id FROM teams WHERE name = ${DEMO_TEAM} LIMIT 1`);
    await tx.execute(sql`
      INSERT INTO user_roles (user_id, role)
      SELECT ${userId}, 'player' WHERE EXISTS (SELECT 1 FROM teams WHERE name = ${DEMO_TEAM})`);
    await tx.execute(sql`
      INSERT INTO team_members (user_id, player_id)
      SELECT ${userId}, p.id FROM players p JOIN teams t ON t.id = p.team_id
      WHERE t.name = ${DEMO_TEAM} AND p.number = ${DEMO_PLAYER_NUMBER} LIMIT 1`);
  });
}

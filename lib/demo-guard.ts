import { sql } from "drizzle-orm";
import { db } from "./db";
import { demoScopeViolation, isDemoEmail } from "./demo-scope";

// Serverová kontrola pro akce organizátora: demo účet smí měnit jen ukázkovou ligu a demo účty
// (lib/demo-scope.ts). Pro ostatní organizátory nic nedělá.

type Scope = {
  seasonId?: string;
  groupId?: string;
  teamIds?: string[];
  matchId?: string;
  playerId?: string;
  userIds?: string[];
  userEmails?: string[];
  createsLeague?: boolean;
};

async function one(query: ReturnType<typeof sql>) {
  const { rows } = await db().execute(query);
  return ((rows[0] as { v?: string } | undefined)?.v ?? null) as string | null;
}

const leagueOfSeason = (id: string) => one(sql`SELECT league_id::text AS v FROM seasons WHERE id::text = ${id}`);
const leagueOfGroup = (id: string) =>
  one(sql`SELECT s.league_id::text AS v FROM groups g JOIN seasons s ON s.id = g.season_id WHERE g.id::text = ${id}`);
const leagueOfTeam = (id: string) =>
  one(sql`SELECT s.league_id::text AS v FROM teams t JOIN groups g ON g.id = t.group_id JOIN seasons s ON s.id = g.season_id WHERE t.id::text = ${id}`);
const leagueOfMatch = (id: string) =>
  one(sql`SELECT s.league_id::text AS v FROM matches m JOIN seasons s ON s.id = m.season_id WHERE m.id::text = ${id}`);
const leagueOfPlayer = (id: string) =>
  one(sql`SELECT s.league_id::text AS v FROM players p JOIN teams t ON t.id = p.team_id JOIN groups g ON g.id = t.group_id
          JOIN seasons s ON s.id = g.season_id WHERE p.id::text = ${id}`);
const emailOfUser = (id: string) => one(sql`SELECT email AS v FROM neon_auth."user" WHERE id::text = ${id}`);

/** Vyhodí chybu, když demo účet sahá mimo ukázková data. */
export async function guardDemo(actor: { email: string }, scope: Scope) {
  if (!isDemoEmail(actor.email)) return;
  const leagueIds = await Promise.all([
    ...(scope.seasonId !== undefined ? [leagueOfSeason(scope.seasonId)] : []),
    ...(scope.groupId !== undefined ? [leagueOfGroup(scope.groupId)] : []),
    ...(scope.teamIds ?? []).map(leagueOfTeam),
    ...(scope.matchId !== undefined ? [leagueOfMatch(scope.matchId)] : []),
    ...(scope.playerId !== undefined ? [leagueOfPlayer(scope.playerId)] : []),
  ]);
  const userEmails = [...(scope.userEmails ?? []), ...(await Promise.all((scope.userIds ?? []).map(emailOfUser)))];
  const error = demoScopeViolation(actor.email, { leagueIds, userEmails, createsLeague: scope.createsLeague });
  if (error) throw new Error(error);
}

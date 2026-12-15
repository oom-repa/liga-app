import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { computeStandings } from "./league";
import { attendance, feedback, groups, leagues, matchEvents, matchLineups, matches, players, seasons, teams, userRoles, type Match } from "./schema";

/** Aktuální sezóna (MVP = jedna liga) i s názvem ligy. */
export async function currentSeason() {
  const [row] = await db()
    .select({ season: seasons, leagueName: leagues.name })
    .from(seasons)
    .innerJoin(leagues, eq(leagues.id, seasons.leagueId))
    .where(eq(seasons.isCurrent, true))
    .orderBy(asc(seasons.name))
    .limit(1);
  return row ? { ...row.season, leagueName: row.leagueName } : null;
}

export async function seasonGroups(seasonId: string) {
  const groupRows = await db().select().from(groups).where(eq(groups.seasonId, seasonId)).orderBy(asc(groups.name));
  const teamRows = groupRows.length
    ? await db().select().from(teams).where(inArray(teams.groupId, groupRows.map((g) => g.id))).orderBy(asc(teams.name))
    : [];
  return groupRows.map((g) => ({ ...g, teams: teamRows.filter((t) => t.groupId === g.id) }));
}

export type MatchRow = Match & { home: string; away: string };

/** Zápasy sezóny s názvy týmů, seřazené podle kola a času. */
export async function seasonMatches(seasonId: string, where = eq(matches.seasonId, seasonId)): Promise<MatchRow[]> {
  const rows = await db().select().from(matches).where(where).orderBy(asc(matches.round), asc(matches.startsAt));
  return withTeamNames(rows);
}

export async function withTeamNames(rows: Match[]): Promise<MatchRow[]> {
  const ids = [...new Set(rows.flatMap((m) => [m.homeTeamId, m.awayTeamId]))];
  const names = new Map(ids.length ? (await db().select().from(teams).where(inArray(teams.id, ids))).map((t) => [t.id, t.name]) : []);
  return rows.map((m) => ({ ...m, home: names.get(m.homeTeamId) ?? "?", away: names.get(m.awayTeamId) ?? "?" }));
}

/** Tabulky skupin ze schválených výsledků. */
export async function standings(seasonId: string) {
  const groupList = await seasonGroups(seasonId);
  const approved = await db()
    .select()
    .from(matches)
    .where(and(eq(matches.seasonId, seasonId), eq(matches.status, "approved")));
  return groupList.map((g) => ({
    group: g,
    rows: computeStandings(g.teams, approved.filter((m) => m.groupId === g.id)),
  }));
}

export type PlayerStats = { playerId: string; name: string; number: number | null; team: string; goals: number; yellow: number; red: number; matches: number };

/** Statistiky hráčů ze schválených zápasů (góly bez vlastních, karty, odehrané zápasy podle sestav). */
export async function playerStats(seasonId: string, playerIds?: string[]): Promise<PlayerStats[]> {
  const filter = playerIds ? sql`AND p.id IN (${sql.join(playerIds.map((id) => sql`${id}::uuid`), sql`, `)})` : sql``;
  const { rows } = await db().execute(sql`
    SELECT p.id AS "playerId", p.name, p.number, t.name AS team,
      count(*) FILTER (WHERE e.type IN ('goal', 'penalty_goal'))::int AS goals,
      count(*) FILTER (WHERE e.type = 'yellow')::int AS yellow,
      count(*) FILTER (WHERE e.type = 'red')::int AS red,
      (SELECT count(*)::int FROM match_lineups l JOIN matches lm ON lm.id = l.match_id
        WHERE l.player_id = p.id AND lm.status = 'approved' AND lm.season_id = ${seasonId}) AS matches
    FROM players p
    JOIN teams t ON t.id = p.team_id
    JOIN groups g ON g.id = t.group_id AND g.season_id = ${seasonId}
    LEFT JOIN match_events e ON e.player_id = p.id
      AND e.match_id IN (SELECT id FROM matches WHERE status = 'approved' AND season_id = ${seasonId})
    WHERE true ${filter}
    GROUP BY p.id, t.name
    ORDER BY goals DESC, p.name`);
  return rows as PlayerStats[];
}

/** Detail zápasu: zápas, události se jmény hráčů, sestavy a soupisky obou týmů. */
export async function matchDetail(id: string) {
  const [row] = await db().select().from(matches).where(eq(matches.id, id));
  if (!row) return null;
  const [match] = await withTeamNames([row]);
  const roster = await db()
    .select()
    .from(players)
    .where(and(inArray(players.teamId, [match.homeTeamId, match.awayTeamId]), eq(players.active, true)))
    .orderBy(asc(players.number), asc(players.name));
  const lineups = await db().select().from(matchLineups).where(eq(matchLineups.matchId, id));
  const events = await db().select().from(matchEvents).where(eq(matchEvents.matchId, id)).orderBy(asc(matchEvents.minute));
  const names = new Map(roster.map((p) => [p.id, p]));
  return {
    match,
    roster,
    lineups,
    events: events.map((e) => ({ ...e, player: e.playerId ? (names.get(e.playerId) ?? null) : null })),
  };
}

export async function teamRoster(teamId: string) {
  return db()
    .select()
    .from(players)
    .where(and(eq(players.teamId, teamId), eq(players.active, true)))
    .orderBy(asc(players.number), asc(players.name));
}

/** Nadcházející a neodehrané zápasy týmu. */
export async function teamUpcoming(teamId: string) {
  const rows = await db()
    .select()
    .from(matches)
    .where(and(sql`${teamId} IN (${matches.homeTeamId}, ${matches.awayTeamId})`, inArray(matches.status, ["scheduled", "live"])))
    .orderBy(asc(matches.startsAt));
  return withTeamNames(rows);
}

export async function attendanceFor(matchIds: string[]) {
  if (!matchIds.length) return [];
  return db().select().from(attendance).where(inArray(attendance.matchId, matchIds));
}

export type AppUser = { id: string; name: string; email: string };

/** Uživatelé z Neon Auth a jejich role (pro organizátora). */
export async function usersWithRoles() {
  const { rows } = await db().execute(sql`SELECT id::text AS id, name, email FROM neon_auth."user" ORDER BY email`);
  const roles = await db().select().from(userRoles);
  return (rows as AppUser[]).map((u) => ({ ...u, roles: roles.filter((r) => r.userId === u.id) }));
}

export async function userByEmail(email: string) {
  const { rows } = await db().execute(sql`SELECT id::text AS id, name, email FROM neon_auth."user" WHERE lower(email) = lower(${email})`);
  return (rows[0] as AppUser | undefined) ?? null;
}

/** Hlášení „chyba ve výsledku“ pro organizátora (všechna, nebo jen k jednomu zápasu). */
export async function resultReports(matchId?: string) {
  const where = matchId ? and(eq(feedback.context, "chyba_vysledku"), eq(feedback.matchId, matchId)) : eq(feedback.context, "chyba_vysledku");
  return db().select().from(feedback).where(where).orderBy(desc(feedback.createdAt)).limit(30);
}

/** Projevený zájem (Tým plus, vést celou ligu) z tabulky feedback, nejnovější první (lib/interest.ts). */
export async function interestRows() {
  return db()
    .select()
    .from(feedback)
    .where(inArray(feedback.context, ["zajem_tym_plus", "zajem_liga"]))
    .orderBy(desc(feedback.createdAt))
    .limit(200);
}

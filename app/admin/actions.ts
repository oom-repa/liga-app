"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { guardDemo } from "@/lib/demo-guard";
import { DEMO_SCOPE_ERROR, isDemoEmail } from "@/lib/demo-scope";
import { roundRobin, scoreFromEvents } from "@/lib/league";
import { userByEmail } from "@/lib/queries";
import { groups, leagues, matchEvents, matches, seasons, teamMembers, teams, userRoles, type Role } from "@/lib/schema";

// Akce organizátora ligy (= admin podle ADMIN_EMAILS). Každá začíná kontrolou; demo organizátor
// (veřejný přístup) smí měnit jen ukázkovou ligu a demo účty (guardDemo, lib/demo-guard.ts).
const organizer = requireAdmin;

/* ---------- Struktura ligy ---------- */

export async function createLeagueSeason(formData: FormData) {
  await guardDemo(await organizer(), { createsLeague: true });
  const [league] = await db().insert(leagues).values({ name: String(formData.get("league")) }).returning();
  await db().update(seasons).set({ isCurrent: false });
  await db()
    .insert(seasons)
    .values({ leagueId: league.id, name: String(formData.get("season")), halfMinutes: Number(formData.get("halfMinutes")) || 25 });
  revalidatePath("/", "layout");
}

export async function createGroup(seasonId: string, formData: FormData) {
  await guardDemo(await organizer(), { seasonId });
  await db().insert(groups).values({ seasonId, name: String(formData.get("name")) });
  revalidatePath("/admin/liga");
}

/** Import týmů: jeden název na řádek. */
export async function importTeams(groupId: string, formData: FormData) {
  await guardDemo(await organizer(), { groupId });
  const names = String(formData.get("names"))
    .split("\n")
    .map((n) => n.trim())
    .filter(Boolean);
  if (names.length) await db().insert(teams).values(names.map((name) => ({ groupId, name })));
  revalidatePath("/admin/liga");
}

/* ---------- Rozpis ---------- */

/** Datum a čas z formuláře jsou pražský čas; převod (včetně letního času) udělá Postgres. */
function pragueTime(date: string, time: string, plusDays = 0, plusHours = 0) {
  return sql<Date>`((${date}::date + ${plusDays}::int) + ${time}::time + ${plusHours} * interval '1 hour') AT TIME ZONE 'Europe/Prague'`;
}

export async function createMatch(seasonId: string, formData: FormData) {
  await guardDemo(await organizer(), { seasonId, teamIds: [String(formData.get("home")), String(formData.get("away"))] });
  const [home] = await db().select().from(teams).where(eq(teams.id, String(formData.get("home"))));
  await db()
    .insert(matches)
    .values({
      seasonId,
      groupId: home.groupId,
      round: Number(formData.get("round")),
      startsAt: pragueTime(String(formData.get("date")), String(formData.get("time"))),
      place: String(formData.get("place") ?? ""),
      homeTeamId: home.id,
      awayTeamId: String(formData.get("away")),
    });
  revalidatePath("/admin/zapasy");
}

/** Rozpis skupiny každý s každým: kola po týdnu (nebo jiném intervalu) od zadaného data. */
export async function generateSchedule(seasonId: string, formData: FormData) {
  const groupId = String(formData.get("group"));
  await guardDemo(await organizer(), { seasonId, groupId });
  const groupTeams = await db().select().from(teams).where(eq(teams.groupId, groupId));
  const firstRound = Number(formData.get("firstRound")) || 1;
  const days = Number(formData.get("days")) || 7;
  const date = String(formData.get("date"));
  const time = String(formData.get("time"));
  const rows = roundRobin(groupTeams.map((t) => t.id)).flatMap((pairs, r) =>
    pairs.map(([homeTeamId, awayTeamId], i) => ({
      seasonId,
      groupId,
      round: firstRound + r,
      startsAt: pragueTime(date, time, r * days, i), // zápasy kola po hodině
      place: String(formData.get("place") ?? ""),
      homeTeamId,
      awayTeamId,
    })),
  );
  if (rows.length) await db().insert(matches).values(rows);
  revalidatePath("/", "layout");
}

export async function assignReferee(matchId: string, formData: FormData) {
  const refereeId = String(formData.get("referee")) || null;
  await guardDemo(await organizer(), { matchId, userIds: refereeId ? [refereeId] : [] });
  await db().update(matches).set({ refereeId }).where(eq(matches.id, matchId));
  revalidatePath("/admin/zapasy");
}

/* ---------- Schválení a úprava výsledku ---------- */

async function recomputeScore(matchId: string) {
  const [match] = await db().select().from(matches).where(eq(matches.id, matchId));
  const events = await db().select().from(matchEvents).where(eq(matchEvents.matchId, matchId));
  const score = scoreFromEvents(events, match.homeTeamId, match.awayTeamId);
  await db().update(matches).set({ scoreHome: score.home, scoreAway: score.away }).where(eq(matches.id, matchId));
  revalidatePath("/", "layout");
}

export async function approveMatch(matchId: string) {
  await guardDemo(await organizer(), { matchId });
  await db().update(matches).set({ status: "approved", period: "konec" }).where(eq(matches.id, matchId));
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function addEvent(matchId: string, formData: FormData) {
  const [teamId, playerId] = String(formData.get("player")).split(":");
  await guardDemo(await organizer(), { matchId, teamIds: [teamId] });
  await db()
    .insert(matchEvents)
    .values({
      matchId,
      minute: Number(formData.get("minute")) || 0,
      type: String(formData.get("type")) as typeof matchEvents.$inferInsert.type,
      teamId,
      playerId: playerId || null,
    });
  await recomputeScore(matchId);
}

export async function deleteEvent(matchId: string, eventId: string) {
  await guardDemo(await organizer(), { matchId });
  await db().delete(matchEvents).where(and(eq(matchEvents.id, eventId), eq(matchEvents.matchId, matchId)));
  await recomputeScore(matchId);
}

/* ---------- Uživatelé a role ---------- */

/** Demo organizátor smí hledat jen demo účty; jinak by z hlášky „není registrovaný“ poznal, kdo appku používá. */
function guardDemoLookup(me: { email: string }, email: string) {
  if (isDemoEmail(me.email) && !isDemoEmail(email)) redirect(`/admin?chyba=${encodeURIComponent(DEMO_SCOPE_ERROR)}`);
}

export async function assignRole(formData: FormData) {
  const me = await organizer();
  guardDemoLookup(me, String(formData.get("email")));
  const user = await userByEmail(String(formData.get("email")));
  if (!user) redirect("/admin?chyba=Uživatel s tímto e-mailem není registrovaný");
  const role = String(formData.get("role")) as Role;
  if (role !== "referee" && role !== "captain") throw new Error("Neznámá role"); // organizátora určuje ADMIN_EMAILS
  const teamId = role === "captain" ? String(formData.get("team")) : null;
  await guardDemo(me, { userEmails: [user.email], teamIds: teamId ? [teamId] : [] });
  await db()
    .insert(userRoles)
    .values({ userId: user.id, role, teamId })
    .onConflictDoUpdate({ target: [userRoles.userId, userRoles.role], set: { teamId } });
  revalidatePath("/admin");
}

export async function removeRole(userId: string, role: Role) {
  await guardDemo(await organizer(), { userIds: [userId] });
  await db().delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)));
  revalidatePath("/admin");
}

/** Propojí účet s hráčem soupisky (a přidá roli hráč). */
export async function linkPlayer(formData: FormData) {
  const me = await organizer();
  guardDemoLookup(me, String(formData.get("email")));
  const user = await userByEmail(String(formData.get("email")));
  if (!user) redirect("/admin?chyba=Uživatel s tímto e-mailem není registrovaný");
  const playerId = String(formData.get("player"));
  await guardDemo(me, { userEmails: [user.email], playerId });
  await db().insert(teamMembers).values({ userId: user.id, playerId }).onConflictDoUpdate({ target: teamMembers.userId, set: { playerId } });
  await db().insert(userRoles).values({ userId: user.id, role: "player" }).onConflictDoNothing();
  revalidatePath("/admin");
}

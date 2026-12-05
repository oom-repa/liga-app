"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { roundRobin, scoreFromEvents } from "@/lib/league";
import { userByEmail } from "@/lib/queries";
import { requireRole } from "@/lib/roles";
import { groups, leagues, matchEvents, matches, seasons, teamMembers, teams, userRoles, type Role } from "@/lib/schema";

// Akce organizátora ligy. Každá začíná kontrolou role.
const organizer = () => requireRole("organizer");

/** První uživatel se může stát organizátorem, dokud žádný není. */
export async function becomeOrganizer() {
  const user = await requireUser();
  const existing = await db().select().from(userRoles).where(eq(userRoles.role, "organizer")).limit(1);
  if (existing.length) throw new Error("Organizátor už existuje");
  await db().insert(userRoles).values({ userId: user.id, role: "organizer" });
  revalidatePath("/", "layout");
}

/* ---------- Struktura ligy ---------- */

export async function createLeagueSeason(formData: FormData) {
  await organizer();
  const [league] = await db().insert(leagues).values({ name: String(formData.get("league")) }).returning();
  await db().update(seasons).set({ isCurrent: false });
  await db()
    .insert(seasons)
    .values({ leagueId: league.id, name: String(formData.get("season")), halfMinutes: Number(formData.get("halfMinutes")) || 25 });
  revalidatePath("/", "layout");
}

export async function createGroup(seasonId: string, formData: FormData) {
  await organizer();
  await db().insert(groups).values({ seasonId, name: String(formData.get("name")) });
  revalidatePath("/admin/liga");
}

/** Import týmů: jeden název na řádek. */
export async function importTeams(groupId: string, formData: FormData) {
  await organizer();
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
  await organizer();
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
  await organizer();
  const groupId = String(formData.get("group"));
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
  await organizer();
  const refereeId = String(formData.get("referee")) || null;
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
  await organizer();
  await db().update(matches).set({ status: "approved", period: "konec" }).where(eq(matches.id, matchId));
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function addEvent(matchId: string, formData: FormData) {
  await organizer();
  const [teamId, playerId] = String(formData.get("player")).split(":");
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
  await organizer();
  await db().delete(matchEvents).where(and(eq(matchEvents.id, eventId), eq(matchEvents.matchId, matchId)));
  await recomputeScore(matchId);
}

/* ---------- Uživatelé a role ---------- */

export async function assignRole(formData: FormData) {
  await organizer();
  const user = await userByEmail(String(formData.get("email")));
  if (!user) redirect("/admin?chyba=Uživatel s tímto e-mailem není registrovaný");
  const role = String(formData.get("role")) as Role;
  const teamId = role === "captain" ? String(formData.get("team")) : null;
  await db()
    .insert(userRoles)
    .values({ userId: user.id, role, teamId })
    .onConflictDoUpdate({ target: [userRoles.userId, userRoles.role], set: { teamId } });
  revalidatePath("/admin");
}

export async function removeRole(userId: string, role: Role) {
  await organizer();
  await db().delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)));
  revalidatePath("/admin");
}

/** Propojí účet s hráčem soupisky (a přidá roli hráč). */
export async function linkPlayer(formData: FormData) {
  await organizer();
  const user = await userByEmail(String(formData.get("email")));
  if (!user) redirect("/admin?chyba=Uživatel s tímto e-mailem není registrovaný");
  const playerId = String(formData.get("player"));
  await db().insert(teamMembers).values({ userId: user.id, playerId }).onConflictDoUpdate({ target: teamMembers.userId, set: { playerId } });
  await db().insert(userRoles).values({ userId: user.id, role: "player" }).onConflictDoNothing();
  revalidatePath("/admin");
}

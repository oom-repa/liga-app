"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { scoreFromEvents, type EventType } from "@/lib/league";
import { requireRole } from "@/lib/roles";
import { attendance, matchEvents, matchLineups, matches, players, teamMembers } from "@/lib/schema";

// Oprávnění (v zadání „RLS“) se vynucují tady: zápis událostí jen rozhodčí daného zápasu,
// soupisky a sestavy jen kapitán týmu, účast jen hráč sám za sebe. Akce organizátora jsou v app/admin/actions.ts.

/* ---------- Rozhodčí ---------- */

async function refereeMatch(matchId: string) {
  const { user } = await requireRole("referee");
  const [match] = await db().select().from(matches).where(eq(matches.id, matchId));
  if (!match || match.refereeId !== user.id) throw new Error("Zápas nemáte přidělený");
  return match;
}

/** Průběžné skóre pro veřejné live skóre (rozepsaný zápis žije v prohlížeči rozhodčího). */
export async function pushLiveScore(matchId: string, score: { home: number; away: number; period: string }) {
  const match = await refereeMatch(matchId);
  if (match.status === "finished" || match.status === "approved") return;
  await db()
    .update(matches)
    .set({ status: "live", scoreHome: score.home, scoreAway: score.away, period: score.period })
    .where(eq(matches.id, matchId));
}

export type RecordedEvent = { minute: number; type: EventType; teamId: string; playerId: string | null };

/** Odeslání celého zápisu po konci zápasu. Čeká pak na schválení organizátorem. */
export async function submitMatch(matchId: string, events: RecordedEvent[]) {
  const match = await refereeMatch(matchId);
  if (match.status === "approved") throw new Error("Zápas už je schválený");
  const score = scoreFromEvents(events, match.homeTeamId, match.awayTeamId);
  await db().transaction(async (tx) => {
    await tx.delete(matchEvents).where(eq(matchEvents.matchId, matchId));
    if (events.length) await tx.insert(matchEvents).values(events.map((e) => ({ ...e, matchId })));
    await tx
      .update(matches)
      .set({ status: "finished", scoreHome: score.home, scoreAway: score.away, period: "konec" })
      .where(eq(matches.id, matchId));
  });
  revalidatePath("/", "layout");
}

/* ---------- Kapitán ---------- */

async function captainTeam() {
  const { teamId } = await requireRole("captain");
  if (!teamId) throw new Error("Kapitán nemá přiřazený tým");
  return teamId;
}

function numberOrNull(value: FormDataEntryValue | null) {
  const n = Number(value);
  return value !== null && value !== "" && Number.isFinite(n) ? n : null;
}

export async function addPlayer(formData: FormData) {
  const teamId = await captainTeam();
  await db()
    .insert(players)
    .values({ teamId, name: String(formData.get("name")), number: numberOrNull(formData.get("number")) });
  revalidatePath("/tym");
}

export async function updatePlayer(formData: FormData) {
  const teamId = await captainTeam();
  await db()
    .update(players)
    .set({ name: String(formData.get("name")), number: numberOrNull(formData.get("number")) })
    .where(and(eq(players.id, String(formData.get("id"))), eq(players.teamId, teamId)));
  revalidatePath("/tym");
}

/** Hráč zmizí ze soupisky; v historii zápasů zůstává. */
export async function removePlayer(playerId: string) {
  const teamId = await captainTeam();
  await db()
    .update(players)
    .set({ active: false })
    .where(and(eq(players.id, playerId), eq(players.teamId, teamId)));
  revalidatePath("/tym");
}

/** Sestava na zápas: zaškrtnutí hráči soupisky s čísly dresů. */
export async function saveLineup(matchId: string, formData: FormData) {
  const teamId = await captainTeam();
  const [match] = await db().select().from(matches).where(eq(matches.id, matchId));
  if (!match || ![match.homeTeamId, match.awayTeamId].includes(teamId)) throw new Error("Zápas není vašeho týmu");
  if (match.status === "finished" || match.status === "approved") throw new Error("Zápas už je odehraný");

  const roster = await db().select().from(players).where(eq(players.teamId, teamId));
  const chosen = roster
    .filter((p) => formData.get(`p-${p.id}`) === "on")
    .map((p) => ({ matchId, teamId, playerId: p.id, number: numberOrNull(formData.get(`n-${p.id}`)) }));
  await db().transaction(async (tx) => {
    await tx.delete(matchLineups).where(and(eq(matchLineups.matchId, matchId), eq(matchLineups.teamId, teamId)));
    if (chosen.length) await tx.insert(matchLineups).values(chosen);
  });
  revalidatePath(`/tym/sestava/${matchId}`);
  // Příznak pro jednorázovou otázku kapitánovi (palec nahoru / dolů).
  redirect(`/tym/sestava/${matchId}?ulozeno=1`);
}

/* ---------- Hráč ---------- */

export async function setAttendance(matchId: string, status: "yes" | "no") {
  const user = await requireUser();
  const [member] = await db().select().from(teamMembers).where(eq(teamMembers.userId, user.id));
  if (!member) throw new Error("Účet není propojený s hráčem");
  await db()
    .insert(attendance)
    .values({ matchId, playerId: member.playerId, status })
    .onConflictDoUpdate({ target: [attendance.matchId, attendance.playerId], set: { status } });
  revalidatePath("/hrac");
}

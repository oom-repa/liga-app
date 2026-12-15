import assert from "node:assert/strict";
import { test } from "node:test";
import { INTEREST_CONTEXTS, INTEREST_KEYS, summarizeInterest } from "../lib/interest.ts";

const row = (context: string, extra: Record<string, unknown>, who = "") => ({ context, extra, who, userEmail: null, createdAt: new Date() });

test("zájem o Tým plus se počítá po týmech, zájem o ligu zvlášť (#2)", () => {
  const summary = summarizeInterest([
    row(INTEREST_CONTEXTS.teamPlus, { [INTEREST_KEYS.teamId]: "a", [INTEREST_KEYS.team]: "FC A" }, "jan@a.cz"),
    row(INTEREST_CONTEXTS.teamPlus, { [INTEREST_KEYS.teamId]: "a", [INTEREST_KEYS.team]: "FC A" }, "petr@a.cz"),
    row(INTEREST_CONTEXTS.teamPlus, { [INTEREST_KEYS.team]: "Rychlý zápas: Lvi" }, "eva@b.cz"),
    row(INTEREST_CONTEXTS.league, {}, "liga@c.cz"),
    row("panel", {}),
  ]);
  assert.deepEqual(summary, { teamPlusTeams: 2, teamPlusRequests: 3, league: 1 });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeResult, encodeResult, parseNumbers, quickScore, type QuickResult } from "../lib/quick-match.ts";

test("čísla hráčů: seznam i rozsahy (#1)", () => {
  assert.deepEqual(parseNumbers("1, 4, 7-9 4"), [1, 4, 7, 8, 9]);
  assert.deepEqual(parseNumbers("10-8;abc 120"), [8, 9, 10]);
  assert.deepEqual(parseNumbers(""), []);
});

test("výsledek rychlého zápasu projde odkazem tam a zpět, i s diakritikou (#1)", () => {
  const result: QuickResult = {
    home: "Šťastní Žraloci",
    away: "Hosté & spol.",
    halfMinutes: 20,
    playedAt: 1_765_000_000 * 1000,
    events: [
      { minute: 3, type: "goal", side: "home", number: 7 },
      { minute: 12, type: "own_goal", side: "home", number: null },
      { minute: 30, type: "yellow", side: "away", number: 4 },
      { minute: 38, type: "penalty_goal", side: "away", number: 9 },
    ],
  };
  const code = encodeResult(result);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  const back = decodeResult(code);
  assert.deepEqual(back, { ...result, playedAt: Math.round(result.playedAt / 60000) * 60000 });
  assert.deepEqual(quickScore(back!.events), { home: 1, away: 2 });
});

test("poškozený odkaz nespadne (#1)", () => {
  assert.equal(decodeResult("nesmysl!"), null);
  assert.equal(decodeResult(""), null);
  assert.equal(decodeResult(null), null);
});

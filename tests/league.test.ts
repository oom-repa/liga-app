import assert from "node:assert/strict";
import { test } from "node:test";
import { computeStandings, matchMinute, roundRobin, scoreFromEvents } from "../lib/league.ts";

test("skóre z událostí počítá vlastní góly soupeři a karty ignoruje", () => {
  const events = [
    { type: "goal", teamId: "H" },
    { type: "penalty_goal", teamId: "H" },
    { type: "own_goal", teamId: "H" },
    { type: "yellow", teamId: "A" },
    { type: "goal", teamId: "A" },
  ] as const;
  assert.deepEqual(scoreFromEvents([...events], "H", "A"), { home: 2, away: 2 });
});

test("tabulka: body, rozdíl skóre, vstřelené góly", () => {
  const teams = [
    { id: "a", name: "Alfa" },
    { id: "b", name: "Beta" },
    { id: "c", name: "Gama" },
  ];
  const rows = computeStandings(teams, [
    { homeTeamId: "a", awayTeamId: "b", scoreHome: 1, scoreAway: 0 },
    { homeTeamId: "c", awayTeamId: "b", scoreHome: 0, scoreAway: 3 },
    { homeTeamId: "a", awayTeamId: "c", scoreHome: 2, scoreAway: 2 },
  ]);
  assert.deepEqual(
    rows.map((r) => [r.name, r.points, r.goalsFor - r.goalsAgainst]),
    [
      ["Alfa", 4, 1],
      ["Beta", 3, 2],
      ["Gama", 1, -3],
    ],
  );
});

test("rozpis každý s každým: každá dvojice právě jednou", () => {
  for (const n of [4, 5, 8]) {
    const teams = Array.from({ length: n }, (_, i) => i);
    const rounds = roundRobin(teams);
    const pairs = rounds.flat().map(([a, b]) => [a, b].sort().join("-"));
    assert.equal(new Set(pairs).size, (n * (n - 1)) / 2);
    assert.equal(pairs.length, (n * (n - 1)) / 2);
  }
});

test("minuta zápasu ve 2. poločase navazuje na délku poločasu", () => {
  assert.equal(matchMinute(1, 0, 30_000, 25), 1);
  assert.equal(matchMinute(2, 0, 61_000, 25), 27);
});

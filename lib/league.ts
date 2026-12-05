// Čistá logika ligy (bez DB): skóre z událostí, tabulka, rozpis každý s každým.
// Importuje se i z testů, proto bez aliasu @/ a bez závislostí.

export type EventType = "goal" | "own_goal" | "penalty_goal" | "yellow" | "red";

export const EVENT_LABELS: Record<EventType, string> = {
  goal: "Gól",
  own_goal: "Vlastní gól",
  penalty_goal: "Gól z penalty",
  yellow: "Žlutá karta",
  red: "Červená karta",
};

/** Událost zápasu; teamId = tým hráče, který ji způsobil (u vlastního gólu tým, který gól dostal). */
export type MatchEvent = { type: EventType; teamId: string };

export function scoreFromEvents(events: MatchEvent[], homeId: string, awayId: string) {
  let home = 0;
  let away = 0;
  for (const e of events) {
    if (e.type === "goal" || e.type === "penalty_goal") {
      if (e.teamId === homeId) home++;
      else if (e.teamId === awayId) away++;
    } else if (e.type === "own_goal") {
      if (e.teamId === homeId) away++;
      else if (e.teamId === awayId) home++;
    }
  }
  return { home, away };
}

export type StandingRow = {
  teamId: string;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

type Result = { homeTeamId: string; awayTeamId: string; scoreHome: number; scoreAway: number };

/**
 * Tabulka ze schválených výsledků: výhra 3, remíza 1, prohra 0.
 * Řazení: body, rozdíl skóre, vstřelené góly, název.
 */
export function computeStandings(teams: { id: string; name: string }[], results: Result[]): StandingRow[] {
  const rows = new Map<string, StandingRow>(
    teams.map((t) => [t.id, { teamId: t.id, name: t.name, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]),
  );
  for (const r of results) {
    const home = rows.get(r.homeTeamId);
    const away = rows.get(r.awayTeamId);
    if (!home || !away) continue;
    home.played++;
    away.played++;
    home.goalsFor += r.scoreHome;
    home.goalsAgainst += r.scoreAway;
    away.goalsFor += r.scoreAway;
    away.goalsAgainst += r.scoreHome;
    if (r.scoreHome > r.scoreAway) {
      home.won++;
      away.lost++;
    } else if (r.scoreHome < r.scoreAway) {
      away.won++;
      home.lost++;
    } else {
      home.drawn++;
      away.drawn++;
    }
  }
  for (const row of rows.values()) row.points = row.won * 3 + row.drawn;
  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      a.name.localeCompare(b.name, "cs"),
  );
}

/** Rozpis každý s každým (kruhová metoda). Vrací kola s dvojicemi [domácí, hosté]; lichý počet = jeden tým volno. */
export function roundRobin<T>(teams: T[]): [T, T][][] {
  const list: (T | null)[] = teams.length % 2 ? [...teams, null] : [...teams];
  const rounds: [T, T][][] = [];
  for (let r = 0; r < list.length - 1; r++) {
    const round: [T, T][] = [];
    for (let i = 0; i < list.length / 2; i++) {
      const a = list[i];
      const b = list[list.length - 1 - i];
      if (a !== null && b !== null) round.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(round);
    list.splice(1, 0, list.pop()!); // první tým stojí, ostatní se otočí
  }
  return rounds;
}

/** Minuta zápasu z času od začátku poločasu (1. minuta = 0–59 s). */
export function matchMinute(half: 1 | 2, halfStartedAt: number, now: number, halfMinutes: number) {
  const minute = Math.floor((now - halfStartedAt) / 60000) + 1;
  return half === 1 ? minute : halfMinutes + minute;
}

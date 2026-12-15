// Ověření zájmu (fake door, #2 a #1): „Chci Tým plus“ a „Chceme tak vést celou ligu“.
// Ukládá se do tabulky feedback (kontext níže) a jako ostatní zpětná vazba jde i do repa se zpětnou vazbou.
// Čistá logika bez DB (testy v tests/interest.test.ts).

export const INTEREST_CONTEXTS = { teamPlus: "zajem_tym_plus", league: "zajem_liga" } as const;
export type InterestContext = (typeof INTEREST_CONTEXTS)[keyof typeof INTEREST_CONTEXTS];

/** Klíče v `feedback.extra` (čitelné i v issue se zpětnou vazbou). */
export const INTEREST_KEYS = { teamId: "Id týmu", team: "Tým", source: "Odkud" } as const;

export const TEAM_PLUS_FEATURES = [
  "Docházka s připomínkami: hráči dostanou upozornění před zápasem a kapitán hned vidí, kolik vás přijde.",
  "Automatický příspěvek s výsledkem a střelci pro týmový chat a sociální sítě.",
  "Vlastní stránka týmu s historií zápasů, statistikami hráčů a vlastní adresou.",
];

type InterestRow = { context: string; extra: Record<string, unknown>; who: string; userEmail: string | null; createdAt: Date };

/** Souhrn pro organizátora: počet týmů se zájmem o Tým plus (jeden tým se počítá jednou) a počet zájemců o ligu. */
export function summarizeInterest(rows: InterestRow[]) {
  const teamPlus = rows.filter((r) => r.context === INTEREST_CONTEXTS.teamPlus);
  const teamKey = (r: InterestRow) => String(r.extra[INTEREST_KEYS.teamId] || r.extra[INTEREST_KEYS.team] || r.who || r.userEmail || "").trim().toLowerCase();
  const teams = new Set(teamPlus.map(teamKey).filter(Boolean));
  return {
    teamPlusTeams: teams.size,
    teamPlusRequests: teamPlus.length,
    league: rows.filter((r) => r.context === INTEREST_CONTEXTS.league).length,
  };
}

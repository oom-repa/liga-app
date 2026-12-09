/**
 * Hranice demo přístupu. Demo organizátor je veřejný účet (tlačítko na přihlašovací stránce),
 * proto smí měnit jen ukázkovou ligu ze seed.sql a demo účty; ostatní data jen číst.
 * Čistá logika (testy v tests/demo-scope.test.ts); dotazy do DB jsou v lib/demo-guard.ts.
 */
export const DEMO_DOMAIN = "@liga-app-demo.cz";
/** Ukázková liga a sezóna ze seed.sql (pevná id). */
export const DEMO_LEAGUE_ID = "570bf32e-f1ee-4f08-a3c1-ed062e6b3356";
export const DEMO_SEASON_ID = "74c8523d-1703-42a2-a0c1-ed3cf2228dab";

export const DEMO_SCOPE_ERROR = "Demo účet smí měnit jen ukázková data";

export function isDemoEmail(email: string | null | undefined) {
  return !!email && email.trim().toLowerCase().endsWith(DEMO_DOMAIN);
}

/**
 * Chyba, když demo účet sahá mimo ukázková data, jinak null. `leagueIds` = ligy, do kterých
 * patří měněné záznamy (null = záznam neexistuje), `userEmails` = e-maily měněných účtů.
 * `createsLeague` = zakládá novou ligu/sezónu (mění aktuální sezónu všem), to demo nesmí.
 */
export function demoScopeViolation(
  actorEmail: string,
  target: { leagueIds?: (string | null)[]; userEmails?: (string | null)[]; createsLeague?: boolean },
) {
  if (!isDemoEmail(actorEmail)) return null;
  if (target.createsLeague) return DEMO_SCOPE_ERROR;
  if ((target.leagueIds ?? []).some((id) => id !== DEMO_LEAGUE_ID)) return DEMO_SCOPE_ERROR;
  if ((target.userEmails ?? []).some((email) => !isDemoEmail(email))) return DEMO_SCOPE_ERROR;
  return null;
}

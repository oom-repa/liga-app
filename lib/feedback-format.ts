// Čistá logika zpětné vazby (bez DB a sítě, testy v tests/feedback.test.ts).

export type FeedbackKind = "bug" | "idea" | "impression" | "rating";

export const FEEDBACK_KINDS: Record<Exclude<FeedbackKind, "rating">, string> = {
  bug: "Chyba",
  idea: "Nápad",
  impression: "Dojem",
};

export const CONTEXT_LABELS: Record<string, string> = {
  panel: "Tlačítko Zpětná vazba",
  rozhodci_zapis: "Rozhodčí po odeslání zápisu",
  kapitan_sestava: "Kapitán po uložení sestavy",
  chyba_vysledku: "Chyba ve výsledku zápasu",
  rychly_zapas: "Po rychlém zápase",
  zajem_tym_plus: "Zájem o Tým plus",
  zajem_liga: "Zájem vést celou ligu (rychlý zápas)",
};

export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";
export const APP_LABEL = "liga-app";

/** Údaje přiložené k hlášení (žádný obsah, který uživatel do appky vložil). */
export type FeedbackRecord = {
  kind: FeedbackKind;
  context: string;
  message: string;
  rating: "up" | "down" | null;
  who: string;
  ref: string;
  pageUrl: string;
  appVersion: string;
  userEmail: string | null;
  roles: string;
  userAgent: string;
  viewport: string;
  lastError: string;
  matchId: string | null;
  extra: Record<string, unknown>;
};

/** Normalizace jména z odkazu `?od=jmeno` (do cookie a k hlášení). */
export function cleanRef(value: string | null | undefined) {
  return (value ?? "").trim().slice(0, 60);
}

export function issueTitle(f: FeedbackRecord) {
  const label = f.kind === "rating" ? `Otázka ${f.rating === "up" ? "👍" : f.rating === "down" ? "👎" : ""}`.trim() : FEEDBACK_KINDS[f.kind];
  const where = f.context !== "panel" ? ` · ${CONTEXT_LABELS[f.context] ?? f.context}` : "";
  const text = f.message.replace(/\s+/g, " ").trim();
  const short = text.length > 70 ? `${text.slice(0, 70)}…` : text;
  return `[${label}${where}] ${short || "(bez textu)"}`;
}

export function issueBody(f: FeedbackRecord) {
  const row = (k: string, v: unknown) => (v === null || v === undefined || v === "" ? null : `| ${k} | ${String(v).replace(/\|/g, "\\|").replace(/\n/g, " ")} |`);
  const rows = [
    row("Typ", f.kind === "rating" ? "Odpověď na otázku" : FEEDBACK_KINDS[f.kind]),
    row("Kde", CONTEXT_LABELS[f.context] ?? f.context),
    row("Hodnocení", f.rating === "up" ? "👍" : f.rating === "down" ? "👎" : null),
    row("Kdo (sám uvedl)", f.who),
    row("Odkaz od (?od=)", f.ref),
    row("Stránka", f.pageUrl),
    row("Verze appky", f.appVersion),
    row("Účet", f.userEmail ?? "nepřihlášený"),
    row("Role", f.roles),
    row("Zápas", f.matchId),
    ...Object.entries(f.extra).map(([k, v]) => row(k, v)),
    row("Prohlížeč", f.userAgent),
    row("Okno", f.viewport),
  ].filter(Boolean);
  return [
    f.message.trim() || "_(bez textu)_",
    "",
    "| | |",
    "| --- | --- |",
    ...rows,
    ...(f.lastError ? ["", "**Poslední chyba z konzole**", "", "```", f.lastError.slice(0, 2000), "```"] : []),
  ].join("\n");
}

// Rychlý zápas bez ligy (#1): kdokoli zadá dva týmy, délku poločasu a případně čísla hráčů
// a zapisuje stejným zapisovačem jako rozhodčí v lize. Nic se neukládá do databáze: rozepsaný
// zápis žije v telefonu (localStorage) a hotový výsledek je zakódovaný přímo v odkazu ke sdílení
// (/vysledek?z=…), takže funguje bez účtu a bez migrace. Čistá logika (testy v tests/quick-match.test.ts).
import { scoreFromEvents, type EventType } from "./league.ts";

const TYPES: EventType[] = ["goal", "own_goal", "penalty_goal", "yellow", "red"];
export const MAX_NAME = 40;
export const MAX_PLAYERS = 40;

/** Strana „home“ / „away“ slouží v rychlém zápase zároveň jako id týmu. */
export type QuickSide = "home" | "away";
export type QuickEvent = { minute: number; type: EventType; side: QuickSide; number: number | null };
export type QuickResult = { home: string; away: string; halfMinutes: number; events: QuickEvent[]; playedAt: number };

/** „1, 4, 7-11“ → [1, 4, 7, 8, 9, 10, 11] (čísla 0–99, bez duplicit, seřazená, nejvýš MAX_PLAYERS). */
export function parseNumbers(text: string) {
  const out = new Set<number>();
  for (const part of text.split(/[\s,;]+/).filter(Boolean)) {
    const range = part.match(/^(\d{1,2})-(\d{1,2})$/);
    if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
      for (let n = from; n <= to; n++) out.add(n);
    } else if (/^\d{1,2}$/.test(part)) out.add(Number(part));
  }
  return [...out].sort((a, b) => a - b).slice(0, MAX_PLAYERS);
}

export function quickScore(events: QuickEvent[]) {
  return scoreFromEvents(
    events.map((e) => ({ type: e.type, teamId: e.side })),
    "home",
    "away",
  );
}

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string) {
  const binary = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

/** Výsledek → krátký kód do odkazu (kompaktní pole, base64url). */
export function encodeResult(result: QuickResult) {
  const compact = [
    result.home.slice(0, MAX_NAME),
    result.away.slice(0, MAX_NAME),
    result.halfMinutes,
    Math.round(result.playedAt / 60000),
    result.events.map((e) => [e.minute, TYPES.indexOf(e.type), e.side === "home" ? 0 : 1, e.number]),
  ];
  return toBase64Url(JSON.stringify(compact));
}

/** Kód z odkazu → výsledek; poškozený nebo podvržený kód → null. */
export function decodeResult(code: string | null | undefined): QuickResult | null {
  if (!code || code.length > 8000) return null;
  try {
    const [home, away, halfMinutes, playedMinutes, events] = JSON.parse(fromBase64Url(code));
    if (typeof home !== "string" || typeof away !== "string" || !Array.isArray(events)) return null;
    return {
      home: home.slice(0, MAX_NAME) || "Domácí",
      away: away.slice(0, MAX_NAME) || "Hosté",
      halfMinutes: Number(halfMinutes) || 0,
      playedAt: (Number(playedMinutes) || 0) * 60000,
      events: events.slice(0, 300).flatMap((e: unknown) => {
        if (!Array.isArray(e)) return [];
        const [minute, type, side, number] = e;
        if (!TYPES[type]) return [];
        return [{ minute: Number(minute) || 0, type: TYPES[type], side: side === 1 ? "away" : "home", number: Number.isInteger(number) ? number : null } as QuickEvent];
      }),
    };
  } catch {
    return null;
  }
}

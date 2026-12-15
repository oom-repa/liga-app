"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pushLiveScore, submitMatch } from "@/app/actions";
import { FeedbackQuestion } from "@/components/feedback";
import { EVENT_LABELS, matchMinute, scoreFromEvents, type EventType } from "@/lib/league";
import { useLocalState } from "@/lib/use-local-state";

export type Side = { teamId: string; name: string; players: { id: string; number: number | null; name: string }[]; fromLineup: boolean };
type SideKey = "home" | "away";
type Phase = "pred" | "1" | "pauza" | "2" | "konec" | "odeslano";
type Event = { id: number; minute: number; type: EventType; side: SideKey; playerId: string | null };
type State = { phase: Phase; halfMinutes: number; halfStartedAt: number | null; colors: Record<SideKey, string>; events: Event[]; undos?: number };
/** Rozpracovaná akce: typ události, minuta při ťuknutí a (až je známá) strana. */
type Pick = { type: EventType; minute: number; side?: SideKey };

const PERIOD: Record<Phase, string> = { pred: "", "1": "1. poločas", pauza: "přestávka", "2": "2. poločas", konec: "konec", odeslano: "konec" };
const JERSEYS = ["#dc2626", "#2563eb", "#16a34a", "#facc15", "#f97316", "#7c3aed", "#ffffff", "#111827"];
const LIGHT = new Set(["#facc15", "#ffffff"]);
/** Aktuální čas mimo render (lint react-hooks/purity). */
const timestamp = () => Date.now();
const text = (color: string) => (LIGHT.has(color) ? "#111827" : "#ffffff");

/** Událost předaná při odeslání rychlého zápasu (strana a id hráče ze `Side.players`). */
export type FinishedEvent = { minute: number; type: EventType; side: SideKey; playerId: string | null };

/**
 * Zápis zápasu rozhodčím. Celý stav žije v localStorage (funguje i bez signálu),
 * na server jde jen průběžné skóre pro live (když je síť) a na konci celý zápis.
 * `onFinish` = rychlý zápas bez ligy (app/rychly-zapas): nic se neposílá na server,
 * „Odeslat“ předá události rodiči, který z nich udělá odkaz na výsledek.
 */
export function Recorder({
  matchId,
  halfMinutes,
  home,
  away,
  onFinish,
}: {
  matchId: string;
  halfMinutes: number;
  home: Side;
  away: Side;
  onFinish?: (events: FinishedEvent[], halfMinutes: number) => void;
}) {
  const initial: State = { phase: "pred", halfMinutes, halfStartedAt: null, colors: { home: JERSEYS[0], away: JERSEYS[1] }, events: [] };
  const [state, setState] = useLocalState<State>(onFinish ? `rychly-zapas:${matchId}` : `zapis:${matchId}`, initial);
  const [pick, setPick] = useState<Pick | null>(null);
  const [flash, setFlash] = useState<"yellow" | "red" | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const sides = { home, away };

  useEffect(() => {
    const timer = setInterval(() => setNow(timestamp()), 1000);
    return () => clearInterval(timer);
  }, []);

  const running = state.phase === "1" || state.phase === "2";
  const minute = () => (running && state.halfStartedAt ? matchMinute(state.phase === "1" ? 1 : 2, state.halfStartedAt, timestamp(), state.halfMinutes) : 0);
  const toRecorded = (events: Event[]) => events.map((e) => ({ minute: e.minute, type: e.type, teamId: sides[e.side].teamId, playerId: e.playerId }));
  const score = scoreFromEvents(toRecorded(state.events), home.teamId, away.teamId);

  /** Uloží stav lokálně a pošle průběžné skóre na server (bez sítě se tiše přeskočí). */
  function commit(next: State) {
    setState(next);
    const s = scoreFromEvents(toRecorded(next.events), home.teamId, away.teamId);
    if (!onFinish) pushLiveScore(matchId, { home: s.home, away: s.away, period: PERIOD[next.phase] }).catch(() => {});
  }

  function addEvent(playerId: string | null) {
    if (!pick?.side) return;
    commit({ ...state, events: [...state.events, { id: timestamp(), minute: pick.minute, type: pick.type, side: pick.side, playerId }] });
    setPick(null);
  }

  async function send() {
    setError("");
    if (onFinish) {
      onFinish(
        state.events.map(({ minute, type, side, playerId }) => ({ minute, type, side, playerId })),
        state.halfMinutes,
      );
      return;
    }
    try {
      await submitMatch(matchId, toRecorded(state.events));
      setState({ ...state, phase: "odeslano" });
    } catch {
      setError("Odeslání se nepovedlo (bez signálu?). Zápis je uložený v telefonu – zkuste to znovu.");
    }
  }

  const clock = running && state.halfStartedAt && now ? Math.max(0, now - state.halfStartedAt) : 0;
  const mm = String(Math.floor(clock / 60000) + (state.phase === "2" ? state.halfMinutes : 0)).padStart(2, "0");
  const ss = String(Math.floor(clock / 1000) % 60).padStart(2, "0");

  /* ---------- celoobrazovkové režimy ---------- */

  if (flash) {
    return (
      <button
        data-testid="virtual-card"
        onClick={() => {
          setPick({ type: flash, minute: minute() });
          setFlash(null);
        }}
        className="fixed inset-0 z-50 flex items-end justify-center pb-10 text-xl font-bold"
        style={{ background: flash === "yellow" ? "#facc15" : "#dc2626", color: flash === "yellow" ? "#111827" : "#fff" }}
      >
        Ťukněte a vyberte hráče
      </button>
    );
  }

  if (pick) {
    const side = pick.side;
    return (
      <div className="fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-white p-4">
        <p className="text-center text-xl font-black">
          {EVENT_LABELS[pick.type]} · {pick.minute}&apos;
        </p>
        {!side ? (
          <>
            <p className="text-center">{pick.type === "own_goal" ? "Kdo si dal vlastní gól?" : "Který tým?"}</p>
            {(["home", "away"] as const).map((k) => (
              <BigButton key={k} color={state.colors[k]} onClick={() => setPick({ ...pick, side: k })}>
                {sides[k].name}
              </BigButton>
            ))}
          </>
        ) : (
          <>
            <p className="text-center font-semibold">
              {sides[side].name} {!sides[side].fromLineup && <span className="text-sm font-normal text-slate-500">(bez sestavy – celá soupiska)</span>}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {sides[side].players.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addEvent(p.id)}
                  className="flex aspect-square flex-col items-center justify-center rounded-xl border-4 text-4xl font-black"
                  style={{ borderColor: state.colors[side] }}
                >
                  {p.number ?? "–"}
                  <span className="mt-1 line-clamp-1 text-xs font-medium">{p.name.split(" ").at(-1)}</span>
                </button>
              ))}
            </div>
            <button onClick={() => addEvent(null)} className="rounded-xl border-2 border-slate-300 py-4 text-lg font-semibold">
              Neznámý hráč
            </button>
          </>
        )}
        <button onClick={() => setPick(null)} className="mt-auto rounded-xl bg-slate-200 py-4 text-lg font-bold">
          Zrušit
        </button>
      </div>
    );
  }

  /* ---------- hlavní obrazovka ---------- */

  return (
    <div className="-mx-4 -my-5 flex min-h-[calc(100vh-4rem)] flex-col gap-3 bg-white p-3 select-none">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <TeamLabel name={home.name} color={state.colors.home} />
        <div data-testid="score" className="font-mono text-6xl font-black tabular-nums">
          {score.home}:{score.away}
        </div>
        <TeamLabel name={away.name} color={state.colors.away} />
      </div>
      <p className="text-center text-2xl font-bold">
        {PERIOD[state.phase] || "Před zápasem"} {running && <span className="font-mono">{mm}:{ss}</span>}
      </p>

      {state.phase === "pred" && (
        <div className="grid gap-4">
          <label className="flex items-center justify-between text-lg font-semibold">
            Délka poločasu (min)
            <input
              type="number"
              min={1}
              value={state.halfMinutes}
              onChange={(e) => setState({ ...state, halfMinutes: Number(e.target.value) || 1 })}
              className="input w-24 text-center text-xl"
            />
          </label>
          {(["home", "away"] as const).map((k) => (
            <div key={k}>
              <p className="mb-1 font-semibold">Barva dresů: {sides[k].name}</p>
              <div className="flex flex-wrap gap-2">
                {JERSEYS.map((c) => (
                  <button
                    key={c}
                    aria-label={`barva ${c}`}
                    onClick={() => setState({ ...state, colors: { ...state.colors, [k]: c } })}
                    className={`h-11 w-11 rounded-full border-2 ${state.colors[k] === c ? "ring-4 ring-slate-900 ring-offset-2" : "border-slate-300"}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          ))}
          <BigButton color="#16a34a" onClick={() => commit({ ...state, phase: "1", halfStartedAt: timestamp() })}>
            ▶ Start zápasu
          </BigButton>
        </div>
      )}

      {running && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {(["home", "away"] as const).map((k) => (
              <BigButton key={k} color={state.colors[k]} tall onClick={() => setPick({ type: "goal", side: k, minute: minute() })}>
                GÓL
                <span className="block text-base font-semibold">{sides[k].name}</span>
              </BigButton>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <BigButton color="#facc15" onClick={() => setFlash("yellow")}>
              ŽLUTÁ
            </BigButton>
            <BigButton color="#dc2626" onClick={() => setFlash("red")}>
              ČERVENÁ
            </BigButton>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <SmallButton onClick={() => setPick({ type: "penalty_goal", minute: minute() })}>Gól z penalty</SmallButton>
            <SmallButton onClick={() => setPick({ type: "own_goal", minute: minute() })}>Vlastní gól</SmallButton>
            <SmallButton disabled={!state.events.length} onClick={() => commit({ ...state, events: state.events.slice(0, -1), undos: (state.undos ?? 0) + 1 })}>
              ↶ Zpět
            </SmallButton>
          </div>
          {state.phase === "1" ? (
            <BigButton color="#111827" onClick={() => commit({ ...state, phase: "pauza", halfStartedAt: null })}>
              Konec 1. poločasu
            </BigButton>
          ) : (
            <BigButton color="#111827" onClick={() => commit({ ...state, phase: "konec", halfStartedAt: null })}>
              Konec zápasu
            </BigButton>
          )}
        </>
      )}

      {state.phase === "pauza" && (
        <BigButton color="#16a34a" onClick={() => commit({ ...state, phase: "2", halfStartedAt: timestamp() })}>
          ▶ Start 2. poločasu
        </BigButton>
      )}

      {state.phase === "konec" && (
        <div className="grid gap-3">
          <h2 className="text-xl font-black">Souhrn zápasu</h2>
          <SmallButton disabled={!state.events.length} onClick={() => setState({ ...state, events: state.events.slice(0, -1), undos: (state.undos ?? 0) + 1 })}>
            ↶ Zpět (smazat poslední událost)
          </SmallButton>
          {error && <p className="rounded bg-red-100 p-3 font-semibold text-red-800">{error}</p>}
          <BigButton color="#16a34a" onClick={send}>
            {onFinish ? "Hotovo – odkaz na výsledek" : "Odeslat zápis"}
          </BigButton>
        </div>
      )}

      {state.phase === "odeslano" && (
        <div className="grid gap-3 text-center">
          <p className="text-xl font-bold text-green-700">Zápis odeslán, čeká na schválení organizátorem.</p>
          <Link href={`/zapas/${matchId}`} className="underline">
            Zobrazit zápas
          </Link>
          <FeedbackQuestion
            id={`zapis:${matchId}`}
            question="Stíhal jste zapisovat za hry? Co zdržovalo?"
            placeholder="Co zdržovalo? (nepovinné)"
            context="rozhodci_zapis"
            matchId={matchId}
            extra={{ "Počet událostí": state.events.length, "Použití „zpět“": state.undos ?? 0 }}
          />
        </div>
      )}

      <ol className="divide-y divide-slate-200 text-lg">
        {[...state.events].reverse().map((e) => {
          const player = sides[e.side].players.find((p) => p.id === e.playerId);
          return (
            <li key={e.id} className="flex gap-3 py-2">
              <span className="w-10 font-mono">{e.minute}&apos;</span>
              <span className="h-6 w-2 rounded" style={{ background: state.colors[e.side] }} />
              <span className="font-semibold">{EVENT_LABELS[e.type]}</span>
              <span>{player ? `${player.number ?? ""} ${player.name}` : "neznámý"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function TeamLabel({ name, color }: { name: string; color: string }) {
  return (
    <div className="rounded-lg px-2 py-2 text-base leading-tight font-bold" style={{ background: color, color: text(color), border: "2px solid #111827" }}>
      {name}
    </div>
  );
}

function BigButton({ color, tall, onClick, children }: { color: string; tall?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-2xl border-2 border-slate-900 text-3xl font-black active:scale-95 ${tall ? "py-10" : "py-5"}`}
      style={{ background: color, color: text(color) }}
    >
      {children}
    </button>
  );
}

function SmallButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} className="rounded-xl border-2 border-slate-900 bg-white py-4 text-base font-bold disabled:opacity-40">
      {children}
    </button>
  );
}

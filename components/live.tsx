"use client";

import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { LiveScore } from "@/lib/realtime";

type Source = {
  /** "match=<id>" nebo "season=<id>" */
  query: string;
  initial: LiveScore[];
  realtime: { url: string; sealed: SealedLiveQuery<LiveScore> } | null;
};

type Render = (rows: LiveScore[], connection: string) => React.ReactNode;

/** Živá data: Neon Realtime, nebo záložně obnovování každých 5 s. */
function Live({ source, children }: { source: Source; children: Render }) {
  return source.realtime ? (
    <RealtimeSource source={source} realtime={source.realtime}>
      {children}
    </RealtimeSource>
  ) : (
    <PollingSource source={source}>{children}</PollingSource>
  );
}

function RealtimeSource({ source, realtime, children }: { source: Source; realtime: NonNullable<Source["realtime"]>; children: Render }) {
  const [client] = useState(() => createRealtimeClient({ url: realtime.url }));
  return (
    <RealtimeProvider client={client}>
      <RealtimeRows source={source} realtime={realtime}>
        {children}
      </RealtimeRows>
    </RealtimeProvider>
  );
}

function RealtimeRows({ source, realtime, children }: { source: Source; realtime: NonNullable<Source["realtime"]>; children: Render }) {
  const [sealed] = useState(realtime.sealed); // obnovy jdou přes refreshQuery
  const refreshQuery = useCallback(async () => {
    const res = await fetch(`/api/live?${source.query}`, { method: "POST" });
    return (await res.json()) as SealedLiveQuery<LiveScore>;
  }, [source.query]);
  const { data, status } = useLiveQuery(sealed, { initialData: source.initial, refreshQuery });
  // Když se Realtime do 8 s nespojí nebo selže (např. adresa není v allowed origins),
  // přejdeme na obnovování každých 5 s.
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (status === "live") return;
    const timer = setTimeout(() => setFailed(true), 8000);
    return () => clearTimeout(timer);
  }, [status]);
  if (failed || status === "error") return <PollingSource source={source}>{children}</PollingSource>;
  return children((data as LiveScore[] | undefined) ?? source.initial, "živě");
}

function PollingSource({ source, children }: { source: Source; children: Render }) {
  const [rows, setRows] = useState(source.initial);
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const res = await fetch(`/api/live?${source.query}`, { cache: "no-store" });
      if (res.ok) setRows(await res.json());
    }, 5000);
    return () => clearInterval(timer);
  }, [source.query]);
  return children(rows, "obnova každých 5 s");
}

/** Probíhající zápasy sezóny na úvodní stránce. */
export function LiveMatches({ source, names }: { source: Source; names: Record<string, { home: string; away: string }> }) {
  return (
    <Live source={source}>
      {(rows, connection) => (
        <section className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-red-600" /> Právě se hraje
            <span className="text-xs font-normal text-slate-500">({connection})</span>
          </h2>
          {rows.length === 0 ? (
            <p className="text-slate-500">Teď se nic nehraje.</p>
          ) : (
            <ul className="grid gap-2">
              {rows.map((m) => (
                <li key={m.id}>
                  <Link href={`/zapas/${m.id}`} className="flex items-center gap-3 rounded-lg border border-red-200 bg-white px-4 py-3">
                    <span className="flex-1 text-right font-medium">{names[m.id]?.home ?? "…"}</span>
                    <span className="rounded bg-slate-900 px-3 py-1 font-mono text-xl font-bold text-white">
                      {m.score_home}:{m.score_away}
                    </span>
                    <span className="flex-1 font-medium">{names[m.id]?.away ?? "…"}</span>
                    <span className="text-xs text-red-600">{m.period}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Live>
  );
}

const STATUS: Record<string, string> = { scheduled: "Naplánováno", live: "Živě", finished: "Čeká na schválení", approved: "Konečný výsledek" };

/** Skóre jednoho zápasu v detailu. */
export function LiveScoreboard({ source, home, away }: { source: Source; home: string; away: string }) {
  return (
    <Live source={source}>
      {(rows, connection) => {
        const m = rows[0] ?? source.initial[0];
        return (
          <div className="rounded-xl bg-slate-900 p-4 text-center text-white">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <span className="text-lg font-semibold">{home}</span>
              <span data-testid="score" className="font-mono text-5xl font-black">
                {m.score_home}:{m.score_away}
              </span>
              <span className="text-lg font-semibold">{away}</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              {STATUS[m.status]}
              {m.status === "live" && ` · ${m.period} · ${connection}`}
            </p>
          </div>
        );
      }}
    </Live>
  );
}

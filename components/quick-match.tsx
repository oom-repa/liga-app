"use client";

import Link from "next/link";
import { FeedbackQuestion } from "@/components/feedback";
import { InterestOffer } from "@/components/interest-offer";
import { Recorder, type FinishedEvent, type Side } from "@/components/recorder";
import { ShareButton } from "@/components/share-button";
import { INTEREST_CONTEXTS } from "@/lib/interest";
import { encodeResult, MAX_NAME, parseNumbers } from "@/lib/quick-match";
import { useLocalState } from "@/lib/use-local-state";

type Setup = { id: string; home: string; away: string; halfMinutes: number; homeNumbers: number[]; awayNumbers: number[]; result?: string };

const KEY = "rychly-zapas";

/** Rychlý zápas bez ligy (#1): nastavení → stejný zapisovač jako v lize → odkaz na výsledek ke sdílení. */
export function QuickMatch() {
  const [setup, setSetup] = useLocalState<Setup | null>(KEY, null);

  function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSetup({
      id: Date.now().toString(36),
      home: String(form.get("home")).trim().slice(0, MAX_NAME) || "Domácí",
      away: String(form.get("away")).trim().slice(0, MAX_NAME) || "Hosté",
      halfMinutes: Math.min(90, Math.max(1, Number(form.get("halfMinutes")) || 20)),
      homeNumbers: parseNumbers(String(form.get("homeNumbers") ?? "")),
      awayNumbers: parseNumbers(String(form.get("awayNumbers") ?? "")),
    });
  }

  function reset() {
    if (setup) localStorage.removeItem(`${KEY}:${setup.id}`);
    setSetup(null);
  }

  if (!setup) {
    return (
      <form onSubmit={start} className="grid gap-3">
        <h1 className="text-2xl font-black">Rychlý zápas</h1>
        <p className="text-slate-600">Zapište jakýkoli zápas v mobilu bez ligy a bez organizátora: góly, karty a čas. Po zápase pošlete odkaz na výsledek do týmového chatu.</p>
        <div className="grid grid-cols-2 gap-2">
          <input name="home" required maxLength={MAX_NAME} placeholder="Domácí tým" className="input text-lg" />
          <input name="away" required maxLength={MAX_NAME} placeholder="Hosté" className="input text-lg" />
          <input name="homeNumbers" placeholder="Čísla hráčů (např. 1, 4, 7-11)" className="input text-sm" aria-label="Čísla hráčů domácích (nepovinné)" />
          <input name="awayNumbers" placeholder="Čísla hráčů (nepovinné)" className="input text-sm" aria-label="Čísla hráčů hostů (nepovinné)" />
        </div>
        <label className="flex items-center justify-between font-semibold">
          Délka poločasu (min)
          <input name="halfMinutes" type="number" min={1} max={90} defaultValue={20} className="input w-24 text-center text-lg" />
        </label>
        <p className="text-xs text-slate-500">Bez čísel hráčů zapíšete gól či kartu jen týmu. Zápis zůstává v telefonu i bez signálu.</p>
        <button className="btn-primary py-3 text-lg">Pokračovat k zápisu</button>
      </form>
    );
  }

  if (setup.result) {
    const url = `/vysledek?z=${setup.result}`;
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl font-black">Zápas zapsán</h1>
        <p className="text-lg">
          {setup.home} – {setup.away}
        </p>
        <ShareButton url={url} title={`${setup.home} – ${setup.away}`} text={`Výsledek zápasu ${setup.home} – ${setup.away}:`} />
        <Link href={url} className="text-center underline">
          Zobrazit výsledek
        </Link>
        <FeedbackQuestion id={`rychly:${setup.id}`} question="Stíhal jste zapisovat za hry? Co zdržovalo?" placeholder="Co zdržovalo? (nepovinné)" context="rychly_zapas" />
        <InterestOffer
          context={INTEREST_CONTEXTS.league}
          source="po rychlém zápase"
          title="Chcete tak vést celou ligu?"
          intro="Rozpis, rozhodčí s mobilem, schvalování výsledků a tabulky, které se počítají samy. Nechte nám kontakt a ozveme se."
          buttonLabel="Chceme tak vést naši ligu"
        />
        <button type="button" onClick={reset} className="btn">
          Zapsat další zápas
        </button>
      </div>
    );
  }

  const side = (key: "home" | "away"): Side => ({
    teamId: key,
    name: key === "home" ? setup.home : setup.away,
    players: (key === "home" ? setup.homeNumbers : setup.awayNumbers).map((n) => ({ id: `${key}:${n}`, number: n, name: "" })),
    fromLineup: true,
  });

  function finish(events: FinishedEvent[], halfMinutes: number) {
    const quickEvents = events.map((e) => ({ minute: e.minute, type: e.type, side: e.side, number: e.playerId ? Number(e.playerId.split(":")[1]) : null }));
    const result = encodeResult({ home: setup!.home, away: setup!.away, halfMinutes, events: quickEvents, playedAt: Date.now() });
    setSetup({ ...setup!, result });
  }

  return (
    <div className="grid gap-3">
      <Recorder matchId={setup.id} halfMinutes={setup.halfMinutes} home={side("home")} away={side("away")} onFinish={finish} />
      <button
        type="button"
        onClick={() => confirm("Zahodit rozepsaný zápis a začít znovu?") && reset()}
        className="mt-6 text-sm text-slate-500 underline"
      >
        Zahodit a začít znovu
      </button>
    </div>
  );
}

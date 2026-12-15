import Link from "next/link";
import { InterestOffer } from "@/components/interest-offer";
import { ShareButton } from "@/components/share-button";
import { formatDateTime } from "@/lib/format";
import { INTEREST_CONTEXTS } from "@/lib/interest";
import { EVENT_LABELS } from "@/lib/league";
import { decodeResult, quickScore } from "@/lib/quick-match";

export const metadata = { title: "Výsledek zápasu – Liga" };

/** Veřejný výsledek rychlého zápasu (#1). Celý výsledek je v odkazu (?z=…), nic se nečte z databáze. */
export default async function QuickResultPage({ searchParams }: { searchParams: Promise<{ z?: string }> }) {
  const { z } = await searchParams;
  const result = decodeResult(z);
  if (!result) {
    return (
      <div className="grid gap-3">
        <h1 className="text-2xl font-black">Odkaz na výsledek je neplatný</h1>
        <Link href="/rychly-zapas" className="btn-primary text-center">
          Zapsat vlastní zápas
        </Link>
      </div>
    );
  }
  const score = quickScore(result.events);
  const name = (side: "home" | "away") => (side === "home" ? result.home : result.away);

  return (
    <div className="grid gap-4">
      <p className="text-sm text-slate-500">
        Rychlý zápas{result.playedAt ? ` · ${formatDateTime(new Date(result.playedAt))}` : ""} · 2 × {result.halfMinutes} min
      </p>
      <div className="card grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
        <span className="text-lg font-bold">{result.home}</span>
        <span className="font-mono text-5xl font-black tabular-nums">
          {score.home}:{score.away}
        </span>
        <span className="text-lg font-bold">{result.away}</span>
      </div>

      <section className="card">
        <h2 className="mb-2 font-bold">Průběh</h2>
        {result.events.length ? (
          <ol className="divide-y divide-slate-100 text-sm">
            {result.events.map((e, i) => (
              <li key={i} className={`flex gap-3 py-1.5 ${e.side === "away" ? "flex-row-reverse text-right" : ""}`}>
                <span className="w-8 font-mono text-slate-500">{e.minute}&apos;</span>
                <span>
                  <span className="font-semibold">{EVENT_LABELS[e.type]}</span> {e.number !== null && `č. ${e.number}`}{" "}
                  <span className="text-slate-500">({name(e.side)})</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-slate-500">Bez gólů a karet.</p>
        )}
      </section>

      <ShareButton url={`/vysledek?z=${z}`} title={`${result.home} – ${result.away}`} text={`Výsledek zápasu ${result.home} – ${result.away}:`} />

      <InterestOffer
        context={INTEREST_CONTEXTS.league}
        source="stránka výsledku rychlého zápasu"
        title="Chcete tak vést celou ligu?"
        intro="Tenhle zápis vznikl klikáním v mobilu během hry. Stejně může běžet celá liga: rozpis, rozhodčí s mobilem, schvalování výsledků a tabulky, které se počítají samy."
        buttonLabel="Chceme tak vést naši ligu"
      />
      <Link href="/rychly-zapas" className="text-center underline">
        Zapsat vlastní zápas zdarma
      </Link>
    </div>
  );
}

import { notFound } from "next/navigation";
import { addEvent, approveMatch, deleteEvent } from "../../actions";
import { EventList } from "@/components/event-list";
import { ResultReports } from "@/components/result-reports";
import { EVENT_LABELS } from "@/lib/league";
import { matchDetail, resultReports } from "@/lib/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Schválení zápasu – Liga" };

/** Organizátor zkontroluje zápis, případně ho upraví, a schválí (= započte do tabulky). */
export default async function ApprovePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const detail = await matchDetail((await params).id);
  if (!detail) notFound();
  const { match, events, roster } = detail;
  const reports = await resultReports(match.id);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">
        {match.home} {match.scoreHome}:{match.scoreAway} {match.away}
      </h1>
      <p className="text-slate-600">
        Stav: {match.status === "approved" ? "schváleno (úpravy se hned propíšou do tabulky)" : match.status === "finished" ? "čeká na schválení" : match.status}
      </p>

      <section className="card">
        <h2 className="mb-2 font-bold">Zápis</h2>
        <EventList
          events={events}
          homeTeamId={match.homeTeamId}
          action={(e) => (
            <form action={deleteEvent.bind(null, match.id, e.id)}>
              <button className="text-xs text-red-700" aria-label="Smazat událost">
                ✕
              </button>
            </form>
          )}
        />
        <form action={addEvent.bind(null, match.id)} className="mt-3 grid grid-cols-[4rem_1fr] gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[4rem_1fr_2fr_auto]">
          <input name="minute" type="number" required placeholder="min" className="input" />
          <select name="type" className="input">
            {Object.entries(EVENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select name="player" className="input">
            {[
              [match.homeTeamId, match.home],
              [match.awayTeamId, match.away],
            ].map(([teamId, name]) => (
              <optgroup key={teamId} label={name}>
                <option value={`${teamId}:`}>{name} – neznámý hráč</option>
                {roster
                  .filter((p) => p.teamId === teamId)
                  .map((p) => (
                    <option key={p.id} value={`${teamId}:${p.id}`}>
                      {p.number} {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button className="btn">Přidat událost</button>
        </form>
      </section>

      {reports.length > 0 && (
        <section className="card border-amber-300">
          <h2 className="mb-2 font-bold">Nahlášené chyby ve výsledku</h2>
          <ResultReports reports={reports} viewerEmail={me.email} />
        </section>
      )}

      {match.status !== "approved" && (
        <form action={approveMatch.bind(null, match.id)}>
          <button className="btn-primary w-full py-3 text-lg">Schválit výsledek {match.scoreHome}:{match.scoreAway}</button>
        </form>
      )}
    </div>
  );
}

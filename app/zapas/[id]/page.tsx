import { notFound } from "next/navigation";
import { EventList } from "@/components/event-list";
import { ReportResultLink } from "@/components/feedback";
import { LiveScoreboard } from "@/components/live";
import { formatDateTime } from "@/lib/format";
import { liveSource } from "@/lib/live-source";
import { matchDetail } from "@/lib/queries";

/** Veřejný detail zápasu: živé skóre, průběh (po odeslání zápisu) a sestavy. */
export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = await matchDetail((await params).id);
  if (!detail) notFound();
  const { match, events, lineups, roster } = detail;
  const source = await liveSource({ match: match.id }, [
    { id: match.id, status: match.status, score_home: match.scoreHome, score_away: match.scoreAway, period: match.period },
  ]);
  const lineup = (teamId: string) =>
    lineups.filter((l) => l.teamId === teamId).map((l) => ({ ...l, name: roster.find((p) => p.id === l.playerId)?.name ?? "?" }));

  return (
    <div className="grid gap-4">
      <p className="text-sm text-slate-500">
        {match.round}. kolo · {formatDateTime(match.startsAt)} · {match.place}
      </p>
      <LiveScoreboard source={source} home={match.home} away={match.away} />
      {match.status !== "scheduled" && (
        <p className="-mt-2 text-right">
          <ReportResultLink matchId={match.id} />
        </p>
      )}
      <section className="card">
        <h2 className="mb-2 font-bold">Průběh</h2>
        <EventList events={events} homeTeamId={match.homeTeamId} />
      </section>
      {lineups.length > 0 && (
        <section className="card grid grid-cols-2 gap-4 text-sm">
          {[
            [match.home, match.homeTeamId],
            [match.away, match.awayTeamId],
          ].map(([name, teamId]) => (
            <div key={teamId}>
              <h3 className="mb-1 font-bold">{name}</h3>
              <ul>
                {lineup(teamId).map((p) => (
                  <li key={p.playerId}>
                    <span className="inline-block w-6 font-mono text-slate-500">{p.number}</span> {p.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

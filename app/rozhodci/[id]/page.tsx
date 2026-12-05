import Link from "next/link";
import { notFound } from "next/navigation";
import { Recorder, type Side } from "@/components/recorder";
import { requireRole } from "@/lib/roles";
import { currentSeason, matchDetail } from "@/lib/queries";

export const metadata = { title: "Zápis zápasu – Liga" };

export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireRole("referee");
  const detail = await matchDetail((await params).id);
  if (!detail) notFound();
  const { match, lineups, roster } = detail;
  if (match.refereeId !== user.id) return <p>Tento zápas nemáte přidělený.</p>;
  if (match.status === "finished" || match.status === "approved") {
    return (
      <p>
        Zápis odeslán{match.status === "finished" ? ", čeká na schválení organizátorem" : " a schválen"}.{" "}
        <Link href={`/zapas/${match.id}`} className="underline">
          Zobrazit zápas
        </Link>
      </p>
    );
  }

  const season = await currentSeason();
  // Hráči k výběru: sestava od kapitána, a když chybí, celá soupiska.
  const side = (teamId: string, name: string): Side => {
    const lineup = lineups.filter((l) => l.teamId === teamId);
    const people = lineup.length
      ? lineup.map((l) => ({ id: l.playerId, number: l.number, name: roster.find((p) => p.id === l.playerId)?.name ?? "?" }))
      : roster.filter((p) => p.teamId === teamId).map((p) => ({ id: p.id, number: p.number, name: p.name }));
    return { teamId, name, players: people.sort((a, b) => (a.number ?? 999) - (b.number ?? 999)), fromLineup: lineup.length > 0 };
  };

  return (
    <Recorder
      matchId={match.id}
      halfMinutes={season?.halfMinutes ?? 25}
      home={side(match.homeTeamId, match.home)}
      away={side(match.awayTeamId, match.away)}
    />
  );
}

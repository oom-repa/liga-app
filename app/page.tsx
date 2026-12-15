import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { LiveMatches } from "@/components/live";
import { StandingsTable } from "@/components/standings-table";
import { liveSource } from "@/lib/live-source";
import { currentSeason, seasonMatches, standings } from "@/lib/queries";
import { matches } from "@/lib/schema";

export default async function Home() {
  const season = await currentSeason();
  if (!season) return <p>Liga zatím nemá sezónu. Organizátor ji založí v administraci.</p>;

  const all = await seasonMatches(season.id);
  const live = await seasonMatches(season.id, and(eq(matches.seasonId, season.id), eq(matches.status, "live")));
  const names = Object.fromEntries(all.map((m) => [m.id, { home: m.home, away: m.away }]));
  const source = await liveSource(
    { season: season.id },
    live.map((m) => ({ id: m.id, status: m.status, score_home: m.scoreHome, score_away: m.scoreAway, period: m.period })),
  );
  const tables = await standings(season.id);

  return (
    <div>
      <h1 className="text-2xl font-black">{season.leagueName}</h1>
      <p className="mb-5 text-slate-500">{season.name}</p>

      <LiveMatches source={source} names={names} />

      {tables.map(({ group, rows }) => (
        <section key={group.id} className="card mb-4">
          <h2 className="mb-2 font-bold">{group.name}</h2>
          <StandingsTable rows={rows} />
        </section>
      ))}

      <p className="flex gap-4 text-sm font-medium">
        <Link href="/zapasy" className="underline">
          Výsledky a rozpis
        </Link>
        <Link href="/strelci" className="underline">
          Tabulka střelců
        </Link>
        <Link href="/rychly-zapas" className="underline">
          Zapsat vlastní zápas
        </Link>
      </p>
    </div>
  );
}

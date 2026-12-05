import { MatchList } from "@/components/match-list";
import { currentSeason, seasonGroups, seasonMatches } from "@/lib/queries";

export const metadata = { title: "Výsledky a rozpis – Liga" };

/** Výsledky a rozpis po kolech, rozdělené podle skupin. */
export default async function MatchesPage() {
  const season = await currentSeason();
  if (!season) return null;
  const [matches, groups] = await Promise.all([seasonMatches(season.id), seasonGroups(season.id)]);
  const rounds = [...new Set(matches.map((m) => m.round))];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-black">Výsledky a rozpis</h1>
      {rounds.map((round) => (
        <section key={round} className="card mb-4">
          <h2 className="mb-1 font-bold">{round}. kolo</h2>
          {groups.map((g) => {
            const list = matches.filter((m) => m.round === round && m.groupId === g.id);
            return (
              list.length > 0 && (
                <div key={g.id} className="mt-2">
                  <h3 className="text-xs font-semibold uppercase text-slate-500">{g.name}</h3>
                  <MatchList matches={list} />
                </div>
              )
            );
          })}
        </section>
      ))}
      {rounds.length === 0 && <p className="text-slate-500">Rozpis zatím není.</p>}
    </div>
  );
}

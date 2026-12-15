import { and, eq, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { InterestOffer } from "@/components/interest-offer";
import { MatchList } from "@/components/match-list";
import { db } from "@/lib/db";
import { INTEREST_CONTEXTS, TEAM_PLUS_FEATURES } from "@/lib/interest";
import { playerStats, seasonMatches, teamRoster } from "@/lib/queries";
import { groups, matches, teams } from "@/lib/schema";

export const metadata = { title: "Tým – Liga" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Veřejná stránka týmu: nejbližší zápas, výsledky, střelci, soupiska a nabídka Tým plus (#2). */
export default async function PublicTeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [row] = await db()
    .select({ team: teams, group: groups })
    .from(teams)
    .innerJoin(groups, eq(groups.id, teams.groupId))
    .where(eq(teams.id, id));
  if (!row) notFound();
  const { team, group } = row;

  const [all, roster] = await Promise.all([
    seasonMatches(group.seasonId, and(eq(matches.seasonId, group.seasonId), or(eq(matches.homeTeamId, id), eq(matches.awayTeamId, id)))),
    teamRoster(id),
  ]);
  const stats = roster.length ? await playerStats(group.seasonId, roster.map((p) => p.id)) : [];
  const scorers = stats.filter((p) => p.goals > 0);
  const next = all.find((m) => m.status === "scheduled" || m.status === "live");
  const results = all.filter((m) => m.status === "finished" || m.status === "approved");

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-black">{team.name}</h1>
        <p className="text-slate-500">{group.name}</p>
      </div>

      <section className="card">
        <h2 className="mb-2 font-bold">Nejbližší zápas</h2>
        {next ? <MatchList matches={[next]} /> : <p className="text-slate-500">Žádný naplánovaný zápas.</p>}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Výsledky</h2>
        {results.length ? <MatchList matches={results} /> : <p className="text-slate-500">Zatím žádné odehrané zápasy.</p>}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Střelci týmu</h2>
        {scorers.length ? (
          <table className="table">
            <tbody>
              {scorers.map((p) => (
                <tr key={p.playerId}>
                  <td className="w-8 font-mono text-slate-500">{p.number}</td>
                  <td className="font-medium">{p.name}</td>
                  <td className="text-center font-bold">{p.goals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-slate-500">Zatím nikdo neskóroval.</p>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Soupiska</h2>
        <ul className="grid grid-cols-2 gap-1 text-sm">
          {roster.map((p) => (
            <li key={p.id}>
              <span className="inline-block w-6 font-mono text-slate-500">{p.number}</span> {p.name}
            </li>
          ))}
        </ul>
      </section>

      <InterestOffer
        context={INTEREST_CONTEXTS.teamPlus}
        source="veřejná stránka týmu"
        teamId={team.id}
        teamName={team.name}
        title="Tým plus"
        intro="Chystáme rozšíření pro týmy. Chcete ho pro svůj tým? Dejte nám vědět."
        features={TEAM_PLUS_FEATURES}
        buttonLabel="Chci Tým plus pro náš tým"
      />
    </div>
  );
}

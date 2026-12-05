import { currentSeason, playerStats } from "@/lib/queries";

export const metadata = { title: "Střelci – Liga" };

export default async function ScorersPage() {
  const season = await currentSeason();
  if (!season) return null;
  const scorers = (await playerStats(season.id)).filter((p) => p.goals > 0);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-black">Tabulka střelců</h1>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Hráč</th>
              <th>Tým</th>
              <th className="text-center">Zápasy</th>
              <th className="text-center">Góly</th>
            </tr>
          </thead>
          <tbody>
            {scorers.map((p, i) => (
              <tr key={p.playerId}>
                <td>{i + 1}.</td>
                <td className="font-medium">{p.name}</td>
                <td className="text-slate-600">{p.team}</td>
                <td className="text-center">{p.matches}</td>
                <td className="text-center font-bold">{p.goals}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {scorers.length === 0 && <p className="text-slate-500">Zatím nikdo neskóroval.</p>}
      </div>
    </div>
  );
}

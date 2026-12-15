import Link from "next/link";
import type { StandingRow } from "@/lib/league";

export function StandingsTable({ rows }: { rows: StandingRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>#</th>
          <th>Tým</th>
          <th className="text-center">Z</th>
          <th className="text-center">V</th>
          <th className="text-center">R</th>
          <th className="text-center">P</th>
          <th className="text-center">Skóre</th>
          <th className="text-center">Body</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.teamId}>
            <td>{i + 1}.</td>
            <td className="font-medium">
              <Link href={`/tymy/${r.teamId}`} className="hover:underline">
                {r.name}
              </Link>
            </td>
            <td className="text-center">{r.played}</td>
            <td className="text-center">{r.won}</td>
            <td className="text-center">{r.drawn}</td>
            <td className="text-center">{r.lost}</td>
            <td className="text-center">
              {r.goalsFor}:{r.goalsAgainst}
            </td>
            <td className="text-center font-bold">{r.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

import Link from "next/link";
import { eq } from "drizzle-orm";
import { setAttendance } from "@/app/actions";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { myRoles } from "@/lib/roles";
import { attendanceFor, currentSeason, playerStats, teamUpcoming, type PlayerStats } from "@/lib/queries";
import { players } from "@/lib/schema";

export const metadata = { title: "Hráč – Liga" };

/** Hráč: profil, vlastní statistiky, potvrzení účasti a porovnání s jiným hráčem. */
export default async function PlayerPage({ searchParams }: { searchParams: Promise<{ srovnat?: string }> }) {
  const { playerId } = await myRoles();
  const season = await currentSeason();
  if (!playerId || !season) {
    return <p>Účet zatím není propojený s hráčem. Požádejte organizátora ligy, ať vás propojí se soupiskou.</p>;
  }

  const [player] = await db().select().from(players).where(eq(players.id, playerId));
  const all = await playerStats(season.id);
  const me = all.find((p) => p.playerId === playerId)!;
  const { srovnat } = await searchParams;
  const other = all.find((p) => p.playerId === srovnat);
  const upcoming = await teamUpcoming(player.teamId);
  const att = await attendanceFor(upcoming.map((m) => m.id));
  const rank = [...all].sort((a, b) => b.goals - a.goals).findIndex((p) => p.playerId === playerId) + 1;

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-black">
          <span className="mr-2 rounded bg-slate-900 px-2 text-white">{me.number ?? "–"}</span>
          {me.name}
        </h1>
        <p className="text-slate-600">{me.team}</p>
      </div>

      <section className="card grid grid-cols-4 gap-2 text-center">
        <Stat label="Zápasy" value={me.matches} />
        <Stat label="Góly" value={me.goals} />
        <Stat label="Žluté" value={me.yellow} />
        <Stat label="Červené" value={me.red} />
        <p className="col-span-4 text-sm text-slate-500">
          {me.goals > 0 ? `${rank}. místo v ` : "Zatím bez gólu – "}
          <Link href="/strelci" className="underline">
            tabulce střelců
          </Link>
        </p>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Přijdu na zápas?</h2>
        <ul className="divide-y divide-slate-100">
          {upcoming.map((m) => {
            const status = att.find((a) => a.matchId === m.id && a.playerId === playerId)?.status;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="w-24 text-xs text-slate-500">{formatDateTime(m.startsAt)}</span>
                <span className="flex-1 font-medium">
                  {m.home} – {m.away}
                </span>
                <form action={setAttendance.bind(null, m.id, "yes")}>
                  <button className={status === "yes" ? "btn-primary bg-green-700" : "btn"}>Přijdu</button>
                </form>
                <form action={setAttendance.bind(null, m.id, "no")}>
                  <button className={status === "no" ? "btn-primary bg-red-700" : "btn"}>Nepřijdu</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Porovnání</h2>
        <form className="mb-3 flex gap-2">
          <select name="srovnat" defaultValue={srovnat} className="input">
            <option value="">Vyber hráče…</option>
            {all
              .filter((p) => p.playerId !== playerId)
              .map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.name} ({p.team})
                </option>
              ))}
          </select>
          <button className="btn-primary">Porovnat</button>
        </form>
        {other && <Compare a={me} b={other} />}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-3xl font-black">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function Compare({ a, b }: { a: PlayerStats; b: PlayerStats }) {
  const rows: [string, keyof PlayerStats][] = [
    ["Zápasy", "matches"],
    ["Góly", "goals"],
    ["Žluté", "yellow"],
    ["Červené", "red"],
  ];
  return (
    <table className="table text-center">
      <thead>
        <tr>
          <th className="text-center">{a.name}</th>
          <th />
          <th className="text-center">{b.name}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, key]) => (
          <tr key={key}>
            <td className="font-bold">{a[key]}</td>
            <td className="text-slate-500">{label}</td>
            <td className="font-bold">{b[key]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

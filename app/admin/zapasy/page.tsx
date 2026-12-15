import { sql } from "drizzle-orm";
import { AdminNav } from "../nav";
import { assignReferee, createMatch, generateSchedule } from "../actions";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { currentSeason, seasonGroups, seasonMatches, type AppUser } from "@/lib/queries";
import { requireAdmin } from "@/lib/auth";
import { visibleToDemo } from "@/lib/demo-scope";
import Link from "next/link";

export const metadata = { title: "Rozpis – Liga" };

/** Rozpis zápasů: generování každý s každým, ruční zápas, přidělení rozhodčích. */
export default async function AdminMatchesPage() {
  const me = await requireAdmin();
  const season = await currentSeason();
  if (!season) return <p>Nejdřív založte ligu a sezónu.</p>;
  const [matches, groups] = await Promise.all([seasonMatches(season.id), seasonGroups(season.id)]);
  const { rows } = await db().execute(
    sql`SELECT u.id::text AS id, u.name, u.email FROM neon_auth."user" u JOIN user_roles r ON r.user_id = u.id::text AND r.role = 'referee' ORDER BY u.name`,
  );
  // Demo organizátor vidí v nabídce jen demo rozhodčí (ne skutečné účty).
  const referees = visibleToDemo(me.email, rows as AppUser[]);
  const teams = groups.flatMap((g) => g.teams.map((t) => ({ ...t, group: g.name })));

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">Rozpis a rozhodčí</h1>
      <AdminNav />

      <section className="card">
        <h2 className="mb-2 font-bold">Vygenerovat rozpis skupiny (každý s každým)</h2>
        <form action={generateSchedule.bind(null, season.id)} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <select name="group" className="input" aria-label="Skupina">
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.teams.length} týmů)
              </option>
            ))}
          </select>
          <input name="date" type="date" required className="input" aria-label="Datum 1. kola" />
          <input name="time" type="time" defaultValue="18:00" required className="input" aria-label="Čas prvního zápasu" />
          <input name="place" placeholder="Hřiště" className="input" />
          <input name="firstRound" type="number" defaultValue={1} className="input" aria-label="Číslo prvního kola" />
          <input name="days" type="number" defaultValue={7} className="input" aria-label="Dní mezi koly" />
          <button className="btn-primary col-span-2 sm:col-span-3">Vygenerovat</button>
        </form>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Přidat zápas</h2>
        <form action={createMatch.bind(null, season.id)} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <select name="home" className="input" aria-label="Domácí">
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.group})
              </option>
            ))}
          </select>
          <select name="away" className="input" aria-label="Hosté">
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.group})
              </option>
            ))}
          </select>
          <input name="round" type="number" required placeholder="Kolo" className="input" />
          <input name="date" type="date" required className="input" aria-label="Datum" />
          <input name="time" type="time" required className="input" aria-label="Čas" />
          <input name="place" placeholder="Hřiště" className="input" />
          <button className="btn-primary col-span-2 sm:col-span-3">Přidat</button>
        </form>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Zápasy a rozhodčí</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {matches.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-2 py-2">
              <span className="w-28 text-xs text-slate-500">
                {m.round}. kolo · {formatDateTime(m.startsAt)}
              </span>
              <Link href={`/admin/zapas/${m.id}`} className="flex-1 font-medium">
                {m.home} – {m.away} {m.status !== "scheduled" && `${m.scoreHome}:${m.scoreAway}`}
              </Link>
              <form action={assignReferee.bind(null, m.id)} className="flex gap-1">
                <select name="referee" defaultValue={m.refereeId ?? ""} className="input py-1 text-sm" aria-label="Rozhodčí">
                  <option value="">bez rozhodčího</option>
                  {referees.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name || r.email}
                    </option>
                  ))}
                </select>
                <button className="btn">Uložit</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

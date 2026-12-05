import { and, asc, eq } from "drizzle-orm";
import { becomeOrganizer, assignRole, linkPlayer, removeRole } from "./actions";
import { AdminNav } from "./nav";
import { MatchList } from "@/components/match-list";
import { db } from "@/lib/db";
import { currentSeason, seasonGroups, seasonMatches, usersWithRoles } from "@/lib/queries";
import { myRoles, ROLE_LABELS } from "@/lib/roles";
import { matches, players, teams, userRoles } from "@/lib/schema";

export const metadata = { title: "Organizátor – Liga" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ chyba?: string }> }) {
  const { roles } = await myRoles();
  if (!roles.includes("organizer")) {
    const anyOrganizer = await db().select().from(userRoles).where(eq(userRoles.role, "organizer")).limit(1);
    return (
      <div className="grid gap-3">
        <h1 className="text-2xl font-black">Moje role</h1>
        <p>{roles.length ? roles.map((r) => ROLE_LABELS[r]).join(", ") : "Zatím žádné. Role přiděluje organizátor ligy."}</p>
        {anyOrganizer.length === 0 && (
          <form action={becomeOrganizer}>
            <p className="mb-2 text-sm text-slate-600">Liga zatím nemá organizátora.</p>
            <button className="btn-primary">Stát se organizátorem</button>
          </form>
        )}
      </div>
    );
  }

  const season = await currentSeason();
  const { chyba } = await searchParams;
  const toApprove = season ? await seasonMatches(season.id, and(eq(matches.seasonId, season.id), eq(matches.status, "finished"))) : [];
  const users = await usersWithRoles();
  const teamList = season ? (await seasonGroups(season.id)).flatMap((g) => g.teams) : [];
  const playerList = teamList.length
    ? await db().select({ id: players.id, name: players.name, number: players.number, team: teams.name }).from(players).innerJoin(teams, eq(teams.id, players.teamId)).orderBy(asc(teams.name), asc(players.number))
    : [];

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">Organizátor</h1>
      <AdminNav />
      {chyba && <p className="rounded bg-red-100 p-2 text-red-800">{chyba}</p>}

      <section className="card">
        <h2 className="mb-2 font-bold">Ke schválení</h2>
        {toApprove.length ? <MatchList matches={toApprove} href={(m) => `/admin/zapas/${m.id}`} /> : <p className="text-slate-500">Nic nečeká.</p>}
      </section>

      <section className="card grid gap-3">
        <h2 className="font-bold">Uživatelé a role</h2>
        <table className="table">
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.name} <span className="text-slate-500">{u.email}</span>
                </td>
                <td className="flex flex-wrap gap-1">
                  {u.roles.map((r) => (
                    <form key={r.role} action={removeRole.bind(null, u.id, r.role)}>
                      <button className="rounded bg-slate-100 px-2 py-0.5 text-xs" title="Odebrat roli">
                        {ROLE_LABELS[r.role]}
                        {r.teamId && ` (${teamList.find((t) => t.id === r.teamId)?.name})`} ✕
                      </button>
                    </form>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={assignRole} className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_auto_auto_auto]">
          <input name="email" type="email" required placeholder="E-mail uživatele" className="input" />
          <select name="role" className="input">
            {(["referee", "captain", "organizer"] as const).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <select name="team" className="input" aria-label="Tým (pro kapitána)">
            {teamList.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button className="btn-primary">Přidat roli</button>
        </form>
        <form action={linkPlayer} className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_1fr_auto]">
          <input name="email" type="email" required placeholder="E-mail hráče" className="input" />
          <select name="player" className="input">
            {playerList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.team} – {p.number} {p.name}
              </option>
            ))}
          </select>
          <button className="btn-primary">Propojit s hráčem</button>
        </form>
      </section>
    </div>
  );
}

import { and, asc, eq } from "drizzle-orm";
import { assignRole, linkPlayer, removeRole } from "./actions";
import { AdminNav } from "./nav";
import { MatchList } from "@/components/match-list";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { ResultReports } from "@/components/result-reports";
import { db } from "@/lib/db";
import { contactFor, isDemoEmail, visibleToDemo } from "@/lib/demo-scope";
import { formatDateTime } from "@/lib/format";
import { INTEREST_CONTEXTS, INTEREST_KEYS, summarizeInterest } from "@/lib/interest";
import { currentSeason, interestRows, resultReports, seasonGroups, seasonMatches, usersWithRoles } from "@/lib/queries";
import { myRoles, ROLE_LABELS } from "@/lib/roles";
import { matches, players, teams } from "@/lib/schema";

export const metadata = { title: "Organizátor – Liga" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ chyba?: string }> }) {
  const { user, roles } = await myRoles();
  if (!roles.includes("organizer")) {
    return (
      <div className="grid gap-3">
        <h1 className="text-2xl font-black">Moje role</h1>
        <p>{roles.length ? roles.map((r) => ROLE_LABELS[r]).join(", ") : "Zatím žádné. Role přiděluje organizátor ligy."}</p>
      </div>
    );
  }

  const season = await currentSeason();
  const { chyba } = await searchParams;
  const toApprove = season ? await seasonMatches(season.id, and(eq(matches.seasonId, season.id), eq(matches.status, "finished"))) : [];
  const viewer = user?.email ?? "";
  const demoViewer = isDemoEmail(viewer);
  // Demo organizátor (veřejné tlačítko „Vyzkoušet jako organizátor“) vidí jen demo účty, ne skutečné uživatele.
  const users = visibleToDemo(viewer, await usersWithRoles());
  const reports = await resultReports();
  const interest = await interestRows();
  const interestSummary = summarizeInterest(interest);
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

      <section className="card grid gap-2" data-testid="interest">
        <h2 className="font-bold">Zájem o placenou verzi</h2>
        <p className="flex flex-wrap gap-x-6 gap-y-1">
          <span>
            Tým plus: <b className="text-xl">{interestSummary.teamPlusTeams}</b> {interestSummary.teamPlusTeams === 1 ? "tým" : interestSummary.teamPlusTeams >= 2 && interestSummary.teamPlusTeams <= 4 ? "týmy" : "týmů"}
            <span className="text-sm text-slate-500"> ({interestSummary.teamPlusRequests}× „Chci“)</span>
          </span>
          <span>
            Vést celou ligu (z rychlého zápasu): <b className="text-xl">{interestSummary.league}</b>
          </span>
        </p>
        {interest.length > 0 && (
          <ul className="grid gap-1 text-sm">
            {interest.slice(0, 30).map((r) => (
              <li key={r.id} className="border-t border-slate-100 pt-1">
                <span className="font-medium">{r.context === INTEREST_CONTEXTS.teamPlus ? "Tým plus" : "Liga"}</span>
                {" · "}
                {String(r.extra[INTEREST_KEYS.team] ?? "") || "bez názvu"}
                {" · "}
                {contactFor(viewer, r.who || r.userEmail) || "bez kontaktu"}
                <span className="text-xs text-slate-500">
                  {" · "}
                  {formatDateTime(r.createdAt)}
                  {r.extra[INTEREST_KEYS.source] ? ` · ${String(r.extra[INTEREST_KEYS.source])}` : ""}
                  {isDemoEmail(r.userEmail) && " · z demo účtu"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Nahlášené chyby ve výsledcích</h2>
        <ResultReports reports={reports} linkToMatch viewerEmail={viewer} />
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Demo data</h2>
        <RegenerateDemoButton />
      </section>

      <section className="card grid gap-3">
        <h2 className="font-bold">Uživatelé a role</h2>
        {demoViewer && <p className="text-sm text-slate-500">V demu jsou vidět jen ukázkové účty.</p>}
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
            {(["referee", "captain"] as const).map((r) => (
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

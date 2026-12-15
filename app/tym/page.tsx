import Link from "next/link";
import { eq } from "drizzle-orm";
import { addPlayer, removePlayer, updatePlayer } from "@/app/actions";
import { InterestOffer } from "@/components/interest-offer";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { INTEREST_CONTEXTS, TEAM_PLUS_FEATURES } from "@/lib/interest";
import { requireRole } from "@/lib/roles";
import { attendanceFor, teamRoster, teamUpcoming } from "@/lib/queries";
import { teams } from "@/lib/schema";

export const metadata = { title: "Můj tým – Liga" };

/** Kapitán: soupiska a nadcházející zápasy (sestava, potvrzená účast). */
export default async function TeamPage() {
  const { teamId } = await requireRole("captain");
  if (!teamId) return <p>Kapitán zatím nemá přiřazený tým.</p>;
  const [team] = await db().select().from(teams).where(eq(teams.id, teamId));
  const [roster, upcoming] = await Promise.all([teamRoster(teamId), teamUpcoming(teamId)]);
  const att = await attendanceFor(upcoming.map((m) => m.id));

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-black">{team.name}</h1>
        <Link href={`/tymy/${team.id}`} className="text-sm underline">
          Veřejná stránka týmu
        </Link>
      </div>

      <section className="card">
        <h2 className="mb-2 font-bold">Nadcházející zápasy</h2>
        <ul className="divide-y divide-slate-100">
          {upcoming.map((m) => {
            const yes = att.filter((a) => a.matchId === m.id && a.status === "yes").length;
            const no = att.filter((a) => a.matchId === m.id && a.status === "no").length;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="w-24 text-xs text-slate-500">{formatDateTime(m.startsAt)}</span>
                <span className="flex-1 font-medium">
                  {m.home} – {m.away}
                </span>
                <span className="text-xs text-slate-500">
                  přijde {yes} · nepřijde {no}
                </span>
                <Link href={`/tym/sestava/${m.id}`} className="btn-primary">
                  Sestava
                </Link>
              </li>
            );
          })}
        </ul>
        {upcoming.length === 0 && <p className="text-slate-500">Žádné nadcházející zápasy.</p>}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Soupiska</h2>
        <ul className="grid gap-2">
          {roster.map((p) => (
            <li key={p.id} className="flex gap-2">
              <form action={updatePlayer} className="flex flex-1 gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input name="number" type="number" defaultValue={p.number ?? ""} className="input w-16 text-center" aria-label="Číslo dresu" />
                <input name="name" defaultValue={p.name} required className="input" aria-label="Jméno" />
                <button className="btn">Uložit</button>
              </form>
              <form action={removePlayer.bind(null, p.id)}>
                <button className="btn text-red-700" aria-label={`Odebrat ${p.name}`}>
                  ✕
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addPlayer} className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
          <input name="number" type="number" placeholder="Č." className="input w-16 text-center" />
          <input name="name" required placeholder="Jméno nového hráče" className="input" />
          <button className="btn-primary">Přidat</button>
        </form>
      </section>

      <InterestOffer
        context={INTEREST_CONTEXTS.teamPlus}
        source="sekce kapitána"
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

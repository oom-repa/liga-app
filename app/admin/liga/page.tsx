import { AdminNav } from "../nav";
import { createGroup, createLeagueSeason, importTeams } from "../actions";
import { currentSeason, seasonGroups } from "@/lib/queries";
import { requireRole } from "@/lib/roles";

export const metadata = { title: "Liga – správa" };

/** Liga → sezóna → skupiny → týmy (import po řádcích). */
export default async function AdminLeaguePage() {
  await requireRole("organizer");
  const season = await currentSeason();
  const groups = season ? await seasonGroups(season.id) : [];

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">Liga, skupiny, týmy</h1>
      <AdminNav />
      {season && (
        <p>
          Aktuální sezóna: <strong>{season.leagueName}</strong> – {season.name} (poločas {season.halfMinutes} min)
        </p>
      )}

      {season && (
        <>
          {groups.map((g) => (
            <section key={g.id} className="card">
              <h2 className="mb-1 font-bold">{g.name}</h2>
              <p className="mb-2 text-sm text-slate-600">{g.teams.map((t) => t.name).join(", ") || "Bez týmů"}</p>
              <form action={importTeams.bind(null, g.id)} className="grid gap-2">
                <textarea name="names" rows={3} placeholder="Import týmů – jeden název na řádek" className="input" />
                <button className="btn">Přidat týmy</button>
              </form>
            </section>
          ))}
          <form action={createGroup.bind(null, season.id)} className="card flex gap-2">
            <input name="name" required placeholder="Název nové skupiny" className="input" />
            <button className="btn-primary">Přidat skupinu</button>
          </form>
        </>
      )}

      <section className="card">
        <h2 className="mb-2 font-bold">Nová liga / sezóna</h2>
        <p className="mb-2 text-sm text-slate-500">Nová sezóna se stane aktuální (veřejné stránky ukazují aktuální sezónu).</p>
        <form action={createLeagueSeason} className="grid gap-2 sm:grid-cols-[2fr_1fr_6rem_auto]">
          <input name="league" required defaultValue={season?.leagueName} placeholder="Název ligy" className="input" />
          <input name="season" required placeholder="Sezóna, např. Jaro 2027" className="input" />
          <input name="halfMinutes" type="number" defaultValue={25} className="input" aria-label="Délka poločasu" />
          <button className="btn-primary">Založit</button>
        </form>
      </section>
    </div>
  );
}

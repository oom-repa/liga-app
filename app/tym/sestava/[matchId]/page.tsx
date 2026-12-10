import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { saveLineup } from "@/app/actions";
import { FeedbackQuestion } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { attendanceFor, teamRoster, withTeamNames } from "@/lib/queries";
import { matchLineups, matches } from "@/lib/schema";

export const metadata = { title: "Sestava – Liga" };

/** Kapitán nakliká sestavu ze soupisky; čísla dresů jsou předvyplněná. */
export default async function LineupPage({
  params,
  searchParams,
}: {
  params: Promise<{ matchId: string }>;
  searchParams: Promise<{ ulozeno?: string }>;
}) {
  const { teamId } = await requireRole("captain");
  const { matchId } = await params;
  const { ulozeno } = await searchParams;
  const [row] = await db().select().from(matches).where(eq(matches.id, matchId));
  if (!row || !teamId || ![row.homeTeamId, row.awayTeamId].includes(teamId)) notFound();
  const [match] = await withTeamNames([row]);
  const roster = await teamRoster(teamId);
  const saved = await db().select().from(matchLineups).where(and(eq(matchLineups.matchId, matchId), eq(matchLineups.teamId, teamId)));
  const att = await attendanceFor([matchId]);
  const status = (playerId: string) => att.find((a) => a.playerId === playerId)?.status;
  // Bez uložené sestavy předvybereme ty, kdo potvrdili účast.
  const checked = (playerId: string) => (saved.length ? saved.some((l) => l.playerId === playerId) : status(playerId) === "yes");

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-black">Sestava</h1>
        <p className="text-slate-600">
          {match.home} – {match.away} · {formatDateTime(match.startsAt)} · {match.place}
        </p>
        {saved.length > 0 && <p className="text-sm text-green-700">Sestava uložena ({saved.length} hráčů).</p>}
      </div>
      {ulozeno && saved.length > 0 && (
        <FeedbackQuestion
          id={`sestava:${matchId}`}
          question="Šlo vám skládání sestavy dobře?"
          context="kapitan_sestava"
          matchId={matchId}
          extra={{ "Hráčů v sestavě": saved.length }}
        />
      )}
      <form action={saveLineup.bind(null, matchId)} className="card grid gap-1">
        {roster.map((p) => (
          <label key={p.id} className="flex items-center gap-3 rounded-lg px-1 py-2 text-lg has-[:checked]:bg-green-50">
            <input type="checkbox" name={`p-${p.id}`} defaultChecked={checked(p.id)} className="h-7 w-7" />
            <input
              type="number"
              name={`n-${p.id}`}
              defaultValue={saved.find((l) => l.playerId === p.id)?.number ?? p.number ?? ""}
              className="input w-16 text-center"
              aria-label={`Číslo ${p.name}`}
            />
            <span className="flex-1">{p.name}</span>
            <span className="text-sm">{status(p.id) === "yes" ? "✅ přijde" : status(p.id) === "no" ? "❌ nepřijde" : ""}</span>
          </label>
        ))}
        <SubmitButton className="btn-primary mt-3 py-3 text-lg">Uložit sestavu</SubmitButton>
      </form>
    </div>
  );
}

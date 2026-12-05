import { and, asc, eq, inArray } from "drizzle-orm";
import { MatchList } from "@/components/match-list";
import { pragueDay } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { withTeamNames } from "@/lib/queries";
import { db } from "@/lib/db";
import { matches } from "@/lib/schema";

export const metadata = { title: "Rozhodčí – Liga" };

/** Moje zápasy: dnešní nahoře, pak ostatní neodeslané. */
export default async function RefereePage() {
  const { user } = await requireRole("referee");
  const rows = await db()
    .select()
    .from(matches)
    .where(and(eq(matches.refereeId, user.id), inArray(matches.status, ["scheduled", "live"])))
    .orderBy(asc(matches.startsAt));
  const list = await withTeamNames(rows);
  const today = pragueDay(new Date());
  const todays = list.filter((m) => pragueDay(m.startsAt) === today);
  const others = list.filter((m) => pragueDay(m.startsAt) !== today);
  const href = (m: { id: string }) => `/rozhodci/${m.id}`;

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">Moje zápasy dnes</h1>
      <div className="card">{todays.length ? <MatchList matches={todays} href={href} /> : <p className="text-slate-500">Dnes nepískáte.</p>}</div>
      {others.length > 0 && (
        <>
          <h2 className="font-bold">Další přidělené zápasy</h2>
          <div className="card">
            <MatchList matches={others} href={href} />
          </div>
        </>
      )}
    </div>
  );
}

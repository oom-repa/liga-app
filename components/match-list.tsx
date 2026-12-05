import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { MatchRow } from "@/lib/queries";

/** Řádky zápasů: čas, týmy, skóre (u odehraných) a stav. */
export function MatchList({ matches, href = (m) => `/zapas/${m.id}` }: { matches: MatchRow[]; href?: (m: MatchRow) => string }) {
  return (
    <ul className="divide-y divide-slate-100">
      {matches.map((m) => (
        <li key={m.id}>
          <Link href={href(m)} className="grid grid-cols-[5.5rem_1fr_auto_1fr] items-center gap-2 py-2 text-sm">
            <span className="text-xs text-slate-500">{formatDateTime(m.startsAt)}</span>
            <span className="text-right font-medium">{m.home}</span>
            <span
              className={`min-w-12 rounded px-2 py-0.5 text-center font-mono font-bold ${
                m.status === "live" ? "bg-red-600 text-white" : m.status === "scheduled" ? "text-slate-400" : "bg-slate-100"
              }`}
            >
              {m.status === "scheduled" ? "–:–" : `${m.scoreHome}:${m.scoreAway}`}
            </span>
            <span className="font-medium">
              {m.away}
              {m.status === "finished" && <span className="ml-1 text-xs text-amber-600">(neschváleno)</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

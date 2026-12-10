import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { Feedback } from "@/lib/schema";

/** Hlášení „chyba ve výsledku“ z veřejné stránky zápasu (pro organizátora). */
export function ResultReports({ reports, linkToMatch }: { reports: Feedback[]; linkToMatch?: boolean }) {
  if (!reports.length) return <p className="text-slate-500">Žádná hlášení.</p>;
  return (
    <ul className="grid gap-2 text-sm">
      {reports.map((r) => (
        <li key={r.id} className="border-t border-slate-100 pt-2 first:border-0 first:pt-0">
          <p>{r.message}</p>
          <p className="text-xs text-slate-500">
            {formatDateTime(r.createdAt)} · {r.who || r.userEmail || "anonym"}
            {r.ref && ` (od: ${r.ref})`}
            {linkToMatch && r.matchId && (
              <>
                {" · "}
                <Link href={`/admin/zapas/${r.matchId}`} className="underline">
                  zápas
                </Link>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

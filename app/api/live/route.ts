import { pool } from "@/lib/db";
import { liveQuerySql, scopeFromUrl, sealLiveScores } from "@/lib/realtime";

// Veřejné: skóre je veřejné, přihlášení není potřeba.

/** Záložní režim: aktuální skóre (obnovování každých 5 s). ?match=id nebo ?season=id */
export async function GET(request: Request) {
  const scope = scopeFromUrl(request.url);
  if (!scope) return Response.json({ error: "Chybí match nebo season" }, { status: 400 });
  const [text, params] = liveQuerySql(scope);
  const { rows } = await pool().query(text, params); // stejný dotaz jako živý
  return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
}

/** Obnoví zapečetěný živý dotaz (vyprší po minutě). */
export async function POST(request: Request) {
  const scope = scopeFromUrl(request.url);
  if (!scope) return Response.json({ error: "Chybí match nebo season" }, { status: 400 });
  return Response.json(await sealLiveScores(scope), { headers: { "Cache-Control": "no-store" } });
}

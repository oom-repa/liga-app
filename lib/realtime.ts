import { createRealtime, rawSql } from "@neon/realtime/server";

/** Řádek živého skóre – jen sloupce, které se během zápasu mění. */
export type LiveScore = { id: string; status: string; score_home: number; score_away: number; period: string };

/** Co sledujeme: jeden zápas, nebo všechny právě hrané zápasy sezóny. */
export type LiveScope = { match: string } | { season: string };

let instance: ReturnType<typeof createRealtime> | undefined;

function realtime() {
  instance ??= createRealtime({
    secret: process.env.NEON_REALTIME_SECRET!,
    db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
  });
  return instance;
}

const COLUMNS = "id, status, score_home, score_away, period";

export function liveQuerySql(scope: LiveScope): [string, string[]] {
  return "match" in scope
    ? [`SELECT ${COLUMNS} FROM matches WHERE id = $1::uuid`, [scope.match]]
    : [`SELECT ${COLUMNS} FROM matches WHERE season_id = $1::uuid AND status = 'live'`, [scope.season]];
}

/** Zapečetěný živý dotaz (veřejně čitelné skóre). */
export function sealLiveScores(scope: LiveScope) {
  const [text, params] = liveQuerySql(scope);
  return realtime().seal({ query: rawSql<LiveScore>(text, params) });
}

/** "realtime" (výchozí) nebo "poll" = záložní obnovování každých 5 s. */
export function liveMode() {
  return process.env.LIVE_MODE === "poll" || !process.env.NEON_REALTIME_SECRET ? "poll" : "realtime";
}

export function scopeFromUrl(url: string): LiveScope | null {
  const params = new URL(url).searchParams;
  const match = params.get("match");
  const season = params.get("season");
  return match ? { match } : season ? { season } : null;
}

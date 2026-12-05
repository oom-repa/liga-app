import type { LiveScope, LiveScore } from "./realtime";
import { liveMode, sealLiveScores } from "./realtime";

/** Data pro klientské komponenty živého skóre (počáteční řádky + zapečetěný dotaz). */
export async function liveSource(scope: LiveScope, initial: LiveScore[]) {
  const query = "match" in scope ? `match=${scope.match}` : `season=${scope.season}`;
  const realtime = liveMode() === "realtime" ? { url: process.env.NEON_REALTIME_URL!, sealed: await sealLiveScores(scope) } : null;
  return { query, initial, realtime };
}

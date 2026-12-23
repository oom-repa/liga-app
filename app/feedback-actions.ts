"use server";

import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { APP_LABEL, cleanRef, DEFAULT_FEEDBACK_REPO, issueBody, issueTitle, type FeedbackKind, type FeedbackRecord } from "@/lib/feedback-format";
import { myRoles, ROLE_LABELS } from "@/lib/roles";
import { feedback } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS, takeFeedbackSlot } from "@/lib/feedback-limit";

export type FeedbackInput = {
  kind: FeedbackKind;
  context?: string;
  message?: string;
  rating?: "up" | "down" | null;
  who?: string;
  pageUrl: string;
  userAgent: string;
  viewport: string;
  lastError?: string;
  matchId?: string | null;
  extra?: Record<string, unknown>;
};

const cut = (v: string | undefined, n: number) => (v ?? "").slice(0, n);

/**
 * Uloží zpětnou vazbu do tabulky feedback a založí issue v soukromém repu se zpětnou vazbou.
 * Token (FEEDBACK_GITHUB_TOKEN) zůstává na serveru; bez něj se hlášení jen uloží do DB.
 */
export async function sendFeedback(input: FeedbackInput) {
  const { user, roles } = await myRoles();
  const limited = await takeFeedbackSlot(db(), await headers(), user?.id);
  if (limited) return { ok: false as const, error: limited };
  const record: FeedbackRecord = {
    kind: input.kind,
    context: cut(input.context, 40) || "panel",
    message: cut(input.message, 5000),
    rating: input.rating ?? null,
    who: cut(input.who, 120),
    ref: cleanRef((await cookies()).get("od")?.value),
    pageUrl: cut(input.pageUrl, 500),
    appVersion: (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.APP_VERSION ?? "dev").slice(0, 12),
    userEmail: user?.email ?? null,
    roles: roles.map((r) => ROLE_LABELS[r]).join(", "),
    userAgent: cut(input.userAgent, 400),
    viewport: cut(input.viewport, 40),
    lastError: cut(input.lastError, 2000),
    matchId: input.matchId || null,
    extra: input.extra ?? {},
  };

  const [row] = await db()
    .insert(feedback)
    .values({ ...record, userId: user?.id ?? null })
    .returning({ id: feedback.id });

  const issueUrl = await createIssue(record).catch((e) => {
    console.error("zpětná vazba: issue se nepodařilo založit", e);
    return null;
  });
  if (issueUrl) await db().update(feedback).set({ issueUrl }).where(eq(feedback.id, row.id));
  return { ok: true as const };
}

async function createIssue(record: FeedbackRecord) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": APP_LABEL,
    },
    body: JSON.stringify({ title: issueTitle(record), body: issueBody(record), labels: [APP_LABEL] }),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { html_url: string }).html_url;
}

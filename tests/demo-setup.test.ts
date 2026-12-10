import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNT_LIST, ensureDemoAccounts, productionOrigin } from "../lib/demo-setup.mjs";

type Call = { url: string; init: RequestInit };

function fakeDb(existing: string[]) {
  const queries: string[] = [];
  return {
    queries,
    async query(text: string) {
      queries.push(text);
      return { rows: text.startsWith("SELECT") ? existing.map((email) => ({ email })) : [] };
    },
  };
}

function fakeFetch(status = 200) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response("{}", { status });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

test("založí jen chybějící demo účty přes sign-up/email a označí je jako ověřené", async () => {
  const db = fakeDb(["rozhodci@liga-app-demo.cz", "organizator@liga-app-demo.cz"]);
  const f = fakeFetch();
  const created = await ensureDemoAccounts(db, {
    authBaseUrl: "https://auth.example/neondb/auth/",
    password: "heslo-123456",
    origin: "https://liga.example",
    fetchImpl: f.impl,
  });
  assert.deepEqual(created, ["kapitan@liga-app-demo.cz", "hrac@liga-app-demo.cz"]);
  assert.equal(f.calls.length, 2);
  assert.equal(f.calls[0].url, "https://auth.example/neondb/auth/sign-up/email");
  assert.equal((f.calls[0].init.headers as Record<string, string>).Origin, "https://liga.example");
  assert.deepEqual(JSON.parse(String(f.calls[0].init.body)), {
    email: "kapitan@liga-app-demo.cz",
    password: "heslo-123456",
    name: "Karel Dřevák",
  });
  assert.ok(db.queries.some((q) => q.includes('"emailVerified" = true')));
  assert.equal(db.queries.filter((q) => q.includes("SET name = $1")).length, DEMO_ACCOUNT_LIST.length);
});

test("když účty existují, nic nezakládá (idempotentní)", async () => {
  const db = fakeDb(DEMO_ACCOUNT_LIST.map((a) => a.email));
  const f = fakeFetch();
  const created = await ensureDemoAccounts(db, { authBaseUrl: "https://a", password: "heslo-123456", fetchImpl: f.impl });
  assert.deepEqual(created, []);
  assert.equal(f.calls.length, 0);
});

test("422 (účet už mezitím vznikl) nevadí, jiná chyba ano", async () => {
  await ensureDemoAccounts(fakeDb([]), { authBaseUrl: "https://a", password: "heslo-123456", fetchImpl: fakeFetch(422).impl });
  await assert.rejects(
    ensureDemoAccounts(fakeDb([]), { authBaseUrl: "https://a", password: "heslo-123456", fetchImpl: fakeFetch(403).impl }),
    /HTTP 403/,
  );
});

test("bez NEON_AUTH_BASE_URL nebo s krátkým DEMO_PASSWORD skončí chybou", async () => {
  await assert.rejects(ensureDemoAccounts(fakeDb([]), { password: "heslo-123456" }), /NEON_AUTH_BASE_URL/);
  await assert.rejects(ensureDemoAccounts(fakeDb([]), { authBaseUrl: "https://a", password: "kratke" }), /DEMO_PASSWORD/);
});

test("produkční adresa z VERCEL_PROJECT_PRODUCTION_URL", () => {
  assert.equal(productionOrigin({ VERCEL_PROJECT_PRODUCTION_URL: "liga.example" }), "https://liga.example");
  assert.equal(productionOrigin({}), undefined);
});

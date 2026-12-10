import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanRef, issueBody, issueTitle, type FeedbackRecord } from "../lib/feedback-format.ts";

const base: FeedbackRecord = {
  kind: "rating",
  context: "rozhodci_zapis",
  message: "Nestíhal jsem vybrat číslo hráče",
  rating: "down",
  who: "",
  ref: "jan",
  pageUrl: "https://example.test/rozhodci/1",
  appVersion: "abc123",
  userEmail: "rozhodci@liga-app-demo.cz",
  roles: "Rozhodčí",
  userAgent: "Test",
  viewport: "390×844",
  lastError: "",
  matchId: "m1",
  extra: { "Počet událostí": 7, "Použití „zpět“": 2 },
};

test("issue z otázky rozhodčímu nese hodnocení a počet událostí", () => {
  assert.match(issueTitle(base), /^\[Otázka 👎 · Rozhodčí po odeslání zápisu\] Nestíhal/);
  const body = issueBody(base);
  assert.match(body, /\| Počet událostí \| 7 \|/);
  assert.match(body, /\| Použití „zpět“ \| 2 \|/);
  assert.match(body, /\| Odkaz od \(\?od=\) \| jan \|/);
  assert.doesNotMatch(body, /Poslední chyba/);
});

test("chyba z panelu bez textu a s chybou z konzole", () => {
  const f: FeedbackRecord = { ...base, kind: "bug", context: "panel", message: "", rating: null, extra: {}, lastError: "TypeError: x" };
  assert.equal(issueTitle(f), "[Chyba] (bez textu)");
  assert.match(issueBody(f), /TypeError: x/);
});

test("jméno z ?od= se ořízne", () => {
  assert.equal(cleanRef("  pepa "), "pepa");
  assert.equal(cleanRef(undefined), "");
  assert.equal(cleanRef("x".repeat(100)).length, 60);
});

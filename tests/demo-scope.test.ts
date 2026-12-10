import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNT_LIST, DEMO_EMAIL } from "../lib/demo-account.ts";
import { DEMO_LEAGUE_ID, DEMO_SCOPE_ERROR, demoScopeViolation, isDemoEmail } from "../lib/demo-scope.ts";

const demo = DEMO_EMAIL;
const realLeague = "11111111-1111-4111-8111-111111111111";

test("všechny demo účty jsou v demo doméně, skutečné ne", () => {
  for (const account of DEMO_ACCOUNT_LIST) assert.equal(isDemoEmail(account.email), true);
  assert.equal(isDemoEmail("jan@firma.cz"), false);
  assert.equal(isDemoEmail("liga-app-demo.cz@firma.cz"), false);
  assert.equal(isDemoEmail(null), false);
});

test("demo organizátor smí měnit ukázkovou ligu a demo účty", () => {
  assert.equal(demoScopeViolation(demo, { leagueIds: [DEMO_LEAGUE_ID, DEMO_LEAGUE_ID] }), null);
  assert.equal(demoScopeViolation(demo, { userEmails: [DEMO_ACCOUNT_LIST[0].email] }), null);
  assert.equal(demoScopeViolation(demo, {}), null);
});

test("demo organizátor nesmí měnit skutečné zápasy, týmy ani účty", () => {
  assert.equal(demoScopeViolation(demo, { leagueIds: [realLeague] }), DEMO_SCOPE_ERROR);
  assert.equal(demoScopeViolation(demo, { leagueIds: [DEMO_LEAGUE_ID, realLeague] }), DEMO_SCOPE_ERROR);
  assert.equal(demoScopeViolation(demo, { leagueIds: [null] }), DEMO_SCOPE_ERROR); // neexistující záznam
  assert.equal(demoScopeViolation(demo, { userEmails: ["jan@firma.cz"] }), DEMO_SCOPE_ERROR);
  assert.equal(demoScopeViolation(demo, { userEmails: [null] }), DEMO_SCOPE_ERROR);
  assert.equal(demoScopeViolation(demo, { createsLeague: true }), DEMO_SCOPE_ERROR);
});

test("skutečný organizátor není omezený", () => {
  assert.equal(demoScopeViolation("jan@firma.cz", { leagueIds: [realLeague], userEmails: ["eva@firma.cz"], createsLeague: true }), null);
});

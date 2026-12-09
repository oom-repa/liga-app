import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNT_LIST, DEMO_EMAIL, findDemoAccount, isDemoAccountEmail, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo1–demo4 = rozhodčí, kapitán, hráč, organizátor (poslední)", () => {
  assert.deepEqual(
    DEMO_ACCOUNT_LIST.map((a) => [a.login, a.label]),
    [["demo1", "rozhodčí"], ["demo2", "kapitán"], ["demo3", "hráč"], ["demo4", "organizátor"]],
  );
  assert.equal(DEMO_EMAIL, "organizator@liga-app-demo.cz");
});

test("demoN / demo se přeloží na demo účet dané role", () => {
  for (const account of DEMO_ACCOUNT_LIST) {
    assert.deepEqual(resolveDemoLogin(account.login, "demo", "tajne-heslo"), { email: account.email, password: "tajne-heslo" });
  }
  assert.deepEqual(resolveDemoLogin(" Demo1 ", "demo", "x"), { email: "rozhodci@liga-app-demo.cz", password: "x" });
});

test("alias demo / demo = organizátor (zpětná kompatibilita)", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
  assert.equal(findDemoAccount("demo")?.login, "demo4");
});

test("ostatní přihlášení, špatné heslo i chybějící DEMO_PASSWORD projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo1", "spatne", "x"), { email: "demo1", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo5", "demo", "x"), { email: "demo5", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-rozhodci", "demo", "x"), { email: "demo-rozhodci", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", undefined), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("isDemoAccountEmail pozná jen e-maily demo účtů", () => {
  assert.equal(isDemoAccountEmail("KAPITAN@liga-app-demo.cz"), true);
  assert.equal(isDemoAccountEmail("jiny@liga-app-demo.cz"), false);
  assert.equal(isDemoAccountEmail(null), false);
});

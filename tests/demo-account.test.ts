import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoLoginName, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("tlačítka „Vyzkoušet jako …“ se přeloží na demo účet dané role", () => {
  assert.deepEqual(resolveDemoLogin(demoLoginName("rozhodci"), "demo", "x"), { email: DEMO_ACCOUNTS.rozhodci.email, password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-kapitan", "demo", "x"), { email: "kapitan@liga-app-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-hrac", "demo", "x"), { email: "hrac@liga-app-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-organizator", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-neznamy", "demo", "x"), { email: "demo-neznamy", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-toString", "demo", "x"), { email: "demo-toString", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-rozhodci", "spatne", "x"), { email: "demo-rozhodci", password: "spatne" });
});

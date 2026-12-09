import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DEMO_ACCOUNT_LIST, DEMO_EMAIL, findDemoAccount, isDemoAccountEmail, resolveDemoLogin } from "../lib/demo-account.ts";

test("personalizované demo účty: jeden na roli, organizátor poslední", () => {
  assert.deepEqual(
    DEMO_ACCOUNT_LIST.map((a) => [a.login, a.label, a.name]),
    [
      ["rozhodci.milan", "rozhodčí Milan", "Milan Píšťalka"],
      ["kapitan.karel", "kapitán Karel", "Karel Dřevák"],
      ["hrac.petr", "hráč Petr", "Petr Faulík"],
      ["organizator", "organizátor", "Organizátor ligy"],
    ],
  );
  assert.equal(DEMO_EMAIL, "organizator@liga-app-demo.cz");
  for (const account of DEMO_ACCOUNT_LIST) assert.match(account.login, /^[a-z]+(\.[a-z]+)?$/);
});

test("přihlašovací jméno se přeloží na demo účet dané role", () => {
  for (const account of DEMO_ACCOUNT_LIST) {
    assert.deepEqual(resolveDemoLogin(account.login, "demo", "tajne-heslo"), { email: account.email, password: "tajne-heslo" });
  }
  assert.deepEqual(resolveDemoLogin(" Hrac.Petr ", "demo", "x"), { email: "hrac@liga-app-demo.cz", password: "x" });
});

test("skryté aliasy demo1–demo4 a demo fungují dál", () => {
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "x"), { email: "rozhodci@liga-app-demo.cz", password: "x" });
  assert.equal(findDemoAccount("demo2")?.login, "kapitan.karel");
  assert.equal(findDemoAccount("demo3")?.login, "hrac.petr");
  assert.equal(findDemoAccount("demo4")?.login, "organizator");
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
  assert.equal(findDemoAccount("demo")?.login, "organizator");
});

test("ostatní přihlášení, špatné heslo i chybějící DEMO_PASSWORD projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("hrac.petr", "spatne", "x"), { email: "hrac.petr", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("hrac.pavel", "demo", "x"), { email: "hrac.pavel", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo5", "demo", "x"), { email: "demo5", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-rozhodci", "demo", "x"), { email: "demo-rozhodci", password: "demo" });
  assert.deepEqual(resolveDemoLogin("hrac.petr", "demo", undefined), { email: "hrac.petr", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("isDemoAccountEmail pozná jen e-maily demo účtů", () => {
  assert.equal(isDemoAccountEmail("KAPITAN@liga-app-demo.cz"), true);
  assert.equal(isDemoAccountEmail("jiny@liga-app-demo.cz"), false);
  assert.equal(isDemoAccountEmail(null), false);
});

test("hráč a kapitán jsou v soupisce seed.sql a demo-roles.sql pod svými jmény", () => {
  const seed = readFileSync(new URL("../seed.sql", import.meta.url), "utf8");
  const roles = readFileSync(new URL("../demo-roles.sql", import.meta.url), "utf8");
  for (const login of ["kapitan.karel", "hrac.petr"]) {
    const name = findDemoAccount(login)!.name;
    assert.match(seed, new RegExp(`'444841be-5dbc-4bdd-a643-e94d6fc37cd4', '${name}', \\d+\\)`));
    assert.ok(roles.includes(`SET name = '${name}'`));
  }
  assert.match(seed, /'fff726bd-fa41-41bd-a35a-5055b0f8dafe', '444841be-5dbc-4bdd-a643-e94d6fc37cd4', 'Petr Faulík', 10\)/);
  assert.ok(roles.includes("'fff726bd-fa41-41bd-a35a-5055b0f8dafe'"));
});

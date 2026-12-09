/**
 * Demo přístup pro zájemce. Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server
 * (app/api/auth/[...path]/route.ts) přihlašovací jméno „demo“ / „demo-<role>“ s heslem „demo“
 * přeloží na skutečný demo účet s fiktivními daty. Všechny demo účty mají stejné heslo,
 * které je jen v env `DEMO_PASSWORD`, v kódu není.
 */
export const DEMO_LOGIN = "demo";

export const DEMO_ACCOUNTS = {
  rozhodci: { label: "rozhodčí", email: "rozhodci@liga-app-demo.cz", home: "/rozhodci" },
  kapitan: { label: "kapitán", email: "kapitan@liga-app-demo.cz", home: "/tym" },
  hrac: { label: "hráč", email: "hrac@liga-app-demo.cz", home: "/hrac" },
  organizator: { label: "organizátor", email: "organizator@liga-app-demo.cz", home: "/admin" },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

/** Samotné „demo“ = organizátor (původní chování). */
export const DEMO_EMAIL = DEMO_ACCOUNTS.organizator.email;

/** Přihlašovací jméno tlačítka „Vyzkoušet jako …“. */
export function demoLoginName(role: DemoRole) {
  return `${DEMO_LOGIN}-${role}`;
}

function demoEmail(login: string) {
  if (login === DEMO_LOGIN) return DEMO_EMAIL;
  const role = login.startsWith(`${DEMO_LOGIN}-`) ? login.slice(DEMO_LOGIN.length + 1) : "";
  return Object.hasOwn(DEMO_ACCOUNTS, role) ? DEMO_ACCOUNTS[role as DemoRole].email : null;
}

/** `demo` / `demo` (nebo `demo-rozhodci` / `demo` apod.) → e-mail demo účtu a `demoPassword`; jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const target = demoEmail(email.trim().toLowerCase());
  if (demoPassword && target && password === DEMO_LOGIN) {
    return { email: target, password: demoPassword };
  }
  return { email, password };
}

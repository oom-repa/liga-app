import { DEMO_ACCOUNT_LIST } from "./demo-setup.mjs";

/**
 * Demo přístup pro zájemce: personalizovaná přihlašovací jména `rozhodci.milan`, `kapitan.karel`,
 * `hrac.petr`, `organizator` (skryté aliasy `demo1`–`demo4` a `demo`), heslo „demo“. Neon Auth chce
 * e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts) jméno přeloží
 * na technický e-mail demo účtu a heslo na env `DEMO_PASSWORD` (v kódu není). Účty zakládá
 * automaticky build a pojistka při prvním přihlášení (lib/demo-setup.mjs).
 */
export const DEMO_LOGIN = "demo";
export const DEMO_PASSWORD_INPUT = "demo";

export { DEMO_ACCOUNT_LIST };
export type DemoAccount = (typeof DEMO_ACCOUNT_LIST)[number];

/** Organizátor (provozovatel) = poslední demo účet. */
export const DEMO_ORGANIZER = DEMO_ACCOUNT_LIST[DEMO_ACCOUNT_LIST.length - 1];
/** Samotné „demo“ = organizátor (zpětná kompatibilita, na stránce se neukazuje). */
export const DEMO_EMAIL = DEMO_ORGANIZER.email;

/** Je e-mail některý z demo účtů? */
export function isDemoAccountEmail(email: string | null | undefined) {
  const address = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNT_LIST.some((account) => account.email === address);
}

/** Demo účet podle přihlašovacího jména (`hrac.petr`…, skrytý alias `demo1`… nebo `demo`), jinak null. */
export function findDemoAccount(login: string) {
  const name = login.trim().toLowerCase();
  if (name === DEMO_LOGIN) return DEMO_ORGANIZER;
  return (
    DEMO_ACCOUNT_LIST.find((account) => account.login === name || (account.aliases as readonly string[]).includes(name)) ?? null
  );
}

/** `hrac.petr` / `demo` (i aliasy `demo1`…, `demo`) → e-mail demo účtu a `demoPassword`; jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = findDemoAccount(email);
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}

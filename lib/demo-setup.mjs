// Automatické založení demo účtů v Neon Auth (Managed Better Auth). Sdílí ho build
// (scripts/demo-setup.mjs, krok `vercel-build`) a pojistka při prvním demo přihlášení
// (app/api/auth/[...path]/route.ts). Čisté JS, aby ho šlo spustit přímo v Node při buildu.
//
// Cesta: oficiální endpoint `<NEON_AUTH_BASE_URL>/sign-up/email` volaný ze serveru. Heslo tak
// zahashuje sám Neon Auth (žádné ruční zápisy hashů do schématu neon_auth). Požadavek nemá
// cookies, takže ho Better Auth nekontroluje proti trusted domains; Origin přesto posíláme
// (produkční adresa appky), kdyby ho Neon vyžadoval. Kdyby Neon Auth vyžadoval ověření e-mailu,
// účty se hned po založení označí jako ověřené (`emailVerified`), adresy demo účtů jsou fiktivní.

/**
 * Demo účty: přihlašovací jméno `demoN` = jedna role. demo1 = rozhodčí (jádro appky),
 * poslední číslo = organizátor (provozovatel). Heslo pro všechny „demo“, server ho přeloží
 * na env DEMO_PASSWORD. E-maily jsou technické, uživatel je nevidí ani nezadává.
 */
export const DEMO_ACCOUNT_LIST = /** @type {const} */ ([
  { login: "demo1", role: "rozhodci", label: "rozhodčí", email: "rozhodci@liga-app-demo.cz", home: "/rozhodci" },
  { login: "demo2", role: "kapitan", label: "kapitán", email: "kapitan@liga-app-demo.cz", home: "/tym" },
  { login: "demo3", role: "hrac", label: "hráč", email: "hrac@liga-app-demo.cz", home: "/hrac" },
  { login: "demo4", role: "organizator", label: "organizátor", email: "organizator@liga-app-demo.cz", home: "/admin" },
]);

/** Better Auth v Neon Auth chce heslo aspoň 8 znaků. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Založí chybějící demo účty a označí je jako ověřené. Idempotentní: existující účty nechá být.
 * `db` = cokoli s metodou `query(text, params)` (pg Client i Pool). Vrátí e-maily nově založených účtů.
 *
 * @param {{ query: (text: string, params?: unknown[]) => Promise<{ rows: any[] }> }} db
 * @param {{ authBaseUrl?: string, password?: string, origin?: string, fetchImpl?: typeof fetch }} options
 */
export async function ensureDemoAccounts(db, { authBaseUrl, password, origin, fetchImpl = fetch }) {
  if (!authBaseUrl) throw new Error("Chybí NEON_AUTH_BASE_URL");
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`DEMO_PASSWORD chybí nebo má méně než ${MIN_PASSWORD_LENGTH} znaků`);
  }
  const emails = DEMO_ACCOUNT_LIST.map((account) => account.email);
  const { rows } = await db.query(`SELECT lower(email) AS email FROM neon_auth."user" WHERE lower(email) = ANY($1)`, [emails]);
  const existing = new Set(rows.map((row) => row.email));
  const created = [];

  for (const account of DEMO_ACCOUNT_LIST.filter((a) => !existing.has(a.email))) {
    const response = await fetchImpl(`${authBaseUrl.replace(/\/+$/, "")}/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) },
      body: JSON.stringify({ email: account.email, password, name: `Demo ${account.label}` }),
    });
    // 422 = účet mezitím založil souběžný požadavek.
    if (!response.ok && response.status !== 422) {
      const text = await response.text().catch(() => "");
      throw new Error(`Založení ${account.login} selhalo: HTTP ${response.status} ${text.slice(0, 200)}`);
    }
    created.push(account.email);
  }

  // Kdyby Neon Auth vyžadoval ověření e-mailu, demo účty by se nepřihlásily. Fiktivní adresy proto ověříme rovnou.
  // Když by zápis do neon_auth nebyl povolený, jen to zalogujeme (bez povinného ověření není potřeba).
  await db
    .query(`UPDATE neon_auth."user" SET "emailVerified" = true WHERE lower(email) = ANY($1) AND NOT "emailVerified"`, [emails])
    .catch((error) => console.warn("demo-setup: emailVerified se nepodařilo nastavit:", error.message));
  return created;
}

/**
 * Produkční adresa appky pro hlavičku Origin při buildu na Vercelu (systémová proměnná).
 * @param {Record<string, string | undefined>} env
 */
export function productionOrigin(env = process.env) {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}` : undefined;
}

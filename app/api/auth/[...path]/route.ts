import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { pool } from "@/lib/db";
import { resolveDemoLogin } from "@/lib/demo-account";
import { applyDemoRoles, refreshDemoDataIfStale } from "@/lib/demo-reset";
import { ensureDemoAccounts } from "@/lib/demo-setup.mjs";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

/** Kopie požadavku s jiným JSON tělem (tělo originálu jde přečíst jen jednou). */
function withBody(request: Request, body: unknown) {
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return new Request(request.url, { method: "POST", headers, body: JSON.stringify(body) });
}

export async function POST(request: Request, context: Context) {
  // Registrace jen pro e-maily z env ALLOWED_EMAILS; přihlášení existujících účtů beze změny.
  const { path } = await context.params;
  if (path.join("/").endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    if (!isEmailAllowed(String(body.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  // Přihlášení „hrac.petr“ / „demo“ apod. (i skryté aliasy „demo1“…) přeložíme na demo účet; heslo je jen v env DEMO_PASSWORD.
  if (path.join("/").endsWith("sign-in/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DEMO_PASSWORD);
    if (login.email !== body.email) {
      // Jednou denně obnovit demo data, ať má demo rozhodčí vždy zápas „dnes“ (lib/demo-reset.ts).
      await refreshDemoDataIfStale().catch((error) => console.error("demo-reset", error));
      const demoBody = { ...body, ...login };
      const response = await auth().handler().POST(withBody(request, demoBody), context);
      if (response.ok) return response;
      // Pojistka: demo účet ještě neexistuje (build ho nestihl založit) → založit, přidělit role a znovu přihlásit.
      try {
        await ensureDemoAccounts(pool(), {
          authBaseUrl: process.env.NEON_AUTH_BASE_URL,
          password: process.env.DEMO_PASSWORD,
          origin: request.headers.get("origin") ?? new URL(request.url).origin,
        });
        await applyDemoRoles();
      } catch (error) {
        console.error("demo-setup", error);
        return response;
      }
      return auth().handler().POST(withBody(request, demoBody), context);
    }
  }
  return auth().handler().POST(request, context);
}

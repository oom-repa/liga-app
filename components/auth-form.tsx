"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNT_LIST, DEMO_PASSWORD_INPUT, type DemoAccount } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function showError(e: unknown) {
    const message = (e as { message?: string } | null)?.message ?? "";
    setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
    setPending(false);
  }

  // „Vyzkoušet jako …“: přihlášení demo účtem dané role (server přeloží na skutečný účet) a rovnou na jeho stránku.
  async function tryAs(account: DemoAccount) {
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: account.login, password: DEMO_PASSWORD_INPUT });
      if (error) throw error;
      window.location.replace(account.home);
    } catch (e) {
      showError(e);
    }
  }

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      showError(e);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {/* Při přihlášení type="text", aby prošlo i jméno „hrac.petr“ (na demo účet ho přeloží server). */}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoCapitalize="none"
        placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo jméno"}
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
        minLength={mode === "sign-up" ? 8 : undefined}
        required
        className="input"
      />
      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-in" && (
        <div className="mt-4 grid gap-2 border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-500">Bez registrace, s ukázkovými daty (obnovují se každý den):</p>
          {DEMO_ACCOUNT_LIST.map((account) => (
            <button
              key={account.login}
              type="button"
              disabled={pending}
              onClick={() => tryAs(account)}
              className="btn flex items-center justify-between py-2.5 text-base"
            >
              <span className="flex flex-col items-start text-left">
                <span>Vyzkoušet jako {account.label}</span>
                <span className="text-xs text-slate-500">{account.description}</span>
              </span>
              <span className="text-sm text-slate-400">{account.login}</span>
            </button>
          ))}
          <Link href="/o-demu" className="text-sm font-medium underline">
            O tomto demu: co funguje, co je simulované a jak ho předvést
          </Link>
          <p className="text-xs text-slate-400">
            Nebo ručně: jméno {DEMO_ACCOUNT_LIST.map((a) => a.login).join(", ")}, heslo {DEMO_PASSWORD_INPUT}
          </p>
        </div>
      )}
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-slate-500">
          Už mám účet
        </Link>
      ) : (
        <Link href="/auth/sign-up" className="text-sm text-slate-500">
          Nemám účet – registrace
        </Link>
      )}
    </form>
  );
}

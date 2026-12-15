import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { FeedbackWidget } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import { myRoles } from "@/lib/roles";
import "./globals.css";

export const metadata: Metadata = { title: "Liga – výsledky, tabulky, zápis zápasu", applicationName: "Liga" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f172a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { user, roles } = await myRoles();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="text-lg font-black">
              ⚽ Liga
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
              <Link href="/zapasy">Zápasy</Link>
              <Link href="/strelci">Střelci</Link>
              <Link href="/rychly-zapas">Rychlý zápas</Link>
              {roles.includes("referee") && <Link href="/rozhodci">Rozhodčí</Link>}
              {roles.includes("captain") && <Link href="/tym">Můj tým</Link>}
              {user && <Link href="/hrac">Hráč</Link>}
              {user && <Link href="/admin">{roles.includes("organizer") ? "Organizátor" : "Role"}</Link>}
              <Link href="/o-demu" className="text-slate-500">
                O demu
              </Link>
            </nav>
            <span className="ml-auto text-sm">
              {user ? (
                <span className="flex gap-3">
                  <span className="text-slate-500">{user.email}</span>
                  <SignOutButton />
                </span>
              ) : (
                <Link href="/auth/sign-in">Přihlásit</Link>
              )}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-5 pb-16">{children}</main>
        <FeedbackWidget />
      </body>
    </html>
  );
}

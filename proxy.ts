import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Veřejné bez přihlášení: tabulky, zápasy, střelci, detail zápasu, popis dema, stránka týmu, živé skóre, health, manifest.
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/zapasy", "/zapas", "/strelci", "/o-demu", "/tymy", "/api/live", "/api/health", "/manifest.webmanifest", "/api/neon-auth-webhook"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};

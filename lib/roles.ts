import { and, eq } from "drizzle-orm";
import { currentUser, isAdmin, requireUser } from "./auth";
import { db } from "./db";
import { ensureDemoData } from "./demo-data";
import { teamMembers, userRoles, type Role } from "./schema";

// Oprávnění (v původním zadání RLS) se vynucují tady na serveru.
// Organizátor = e-mail v env ADMIN_EMAILS (requireAdmin v lib/auth.ts); ostatní role jsou v tabulce user_roles.

export const ROLE_LABELS: Record<Role, string> = {
  organizer: "Organizátor",
  referee: "Rozhodčí",
  captain: "Kapitán",
  player: "Hráč",
};

/** Role přihlášeného uživatele (prázdné pro nepřihlášeného). */
export async function myRoles() {
  const user = await currentUser();
  if (!user) return { user: null, roles: [] as Role[], captainTeamId: null, playerId: null };
  let rows = await db().select().from(userRoles).where(eq(userRoles.userId, user.id));
  let [member] = await db().select().from(teamMembers).where(eq(teamMembers.userId, user.id));
  if (rows.length === 0 && !member) {
    // Nový uživatel bez role: výchozí ukázkové role (lib/demo-data.ts).
    await ensureDemoData(user.id);
    rows = await db().select().from(userRoles).where(eq(userRoles.userId, user.id));
    [member] = await db().select().from(teamMembers).where(eq(teamMembers.userId, user.id));
  }
  return {
    user,
    roles: [
      ...(isAdmin(user) ? (["organizer"] as Role[]) : []),
      ...rows.map((r) => r.role).filter((r) => r !== "organizer"),
    ],
    captainTeamId: rows.find((r) => r.role === "captain")?.teamId ?? null,
    playerId: member?.playerId ?? null,
  };
}

/** Přihlášený uživatel s danou rolí; jinak chyba. */
export async function requireRole(role: Exclude<Role, "organizer">) {
  const user = await requireUser();
  const [row] = await db()
    .select()
    .from(userRoles)
    .where(and(eq(userRoles.userId, user.id), eq(userRoles.role, role)));
  if (!row) throw new Error(`Chybí role ${ROLE_LABELS[role]}`);
  return { user, teamId: row.teamId };
}

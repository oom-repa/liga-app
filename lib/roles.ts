import { and, eq } from "drizzle-orm";
import { currentUser, requireUser } from "./auth";
import { db } from "./db";
import { teamMembers, userRoles, type Role } from "./schema";

// Oprávnění (v původním zadání RLS) se vynucují tady na serveru.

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
  const rows = await db().select().from(userRoles).where(eq(userRoles.userId, user.id));
  const [member] = await db().select().from(teamMembers).where(eq(teamMembers.userId, user.id));
  return {
    user,
    roles: rows.map((r) => r.role),
    captainTeamId: rows.find((r) => r.role === "captain")?.teamId ?? null,
    playerId: member?.playerId ?? null,
  };
}

/** Přihlášený uživatel s danou rolí; jinak chyba. */
export async function requireRole(role: Role) {
  const user = await requireUser();
  const [row] = await db()
    .select()
    .from(userRoles)
    .where(and(eq(userRoles.userId, user.id), eq(userRoles.role, role)));
  if (!row) throw new Error(`Chybí role ${ROLE_LABELS[role]}`);
  return { user, teamId: row.teamId };
}

import { boolean, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const leagues = pgTable("leagues", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seasons = pgTable("seasons", {
  id: uuid("id").primaryKey().defaultRandom(),
  leagueId: uuid("league_id").notNull(),
  name: text("name").notNull(),
  halfMinutes: integer("half_minutes").notNull().default(25),
  isCurrent: boolean("is_current").notNull().default(true),
});

export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  seasonId: uuid("season_id").notNull(),
  name: text("name").notNull(),
});

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull(),
  name: text("name").notNull(),
});

export const players = pgTable("players", {
  id: uuid("id").primaryKey().defaultRandom(),
  teamId: uuid("team_id").notNull(),
  name: text("name").notNull(),
  number: integer("number"),
  active: boolean("active").notNull().default(true),
});

export const teamMembers = pgTable("team_members", {
  userId: text("user_id").primaryKey(),
  playerId: uuid("player_id").notNull(),
});

export const matches = pgTable("matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  seasonId: uuid("season_id").notNull(),
  groupId: uuid("group_id").notNull(),
  round: integer("round").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  place: text("place").notNull().default(""),
  homeTeamId: uuid("home_team_id").notNull(),
  awayTeamId: uuid("away_team_id").notNull(),
  refereeId: text("referee_id"),
  status: text("status", { enum: ["scheduled", "live", "finished", "approved"] }).notNull().default("scheduled"),
  scoreHome: integer("score_home").notNull().default(0),
  scoreAway: integer("score_away").notNull().default(0),
  period: text("period").notNull().default(""),
});

export const matchLineups = pgTable(
  "match_lineups",
  {
    matchId: uuid("match_id").notNull(),
    teamId: uuid("team_id").notNull(),
    playerId: uuid("player_id").notNull(),
    number: integer("number"),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.playerId] })],
);

export const matchEvents = pgTable("match_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchId: uuid("match_id").notNull(),
  minute: integer("minute").notNull(),
  type: text("type", { enum: ["goal", "own_goal", "penalty_goal", "yellow", "red"] }).notNull(),
  teamId: uuid("team_id").notNull(),
  playerId: uuid("player_id"),
});

export const attendance = pgTable(
  "attendance",
  {
    matchId: uuid("match_id").notNull(),
    playerId: uuid("player_id").notNull(),
    status: text("status", { enum: ["yes", "no"] }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.playerId] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: text("user_id").notNull(),
    role: text("role", { enum: ["organizer", "referee", "captain", "player"] }).notNull(),
    teamId: uuid("team_id"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.role] })],
);

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind", { enum: ["bug", "idea", "impression", "rating"] }).notNull(),
  context: text("context").notNull().default("panel"),
  message: text("message").notNull().default(""),
  rating: text("rating", { enum: ["up", "down"] }),
  who: text("who").notNull().default(""),
  ref: text("ref").notNull().default(""),
  pageUrl: text("page_url").notNull().default(""),
  appVersion: text("app_version").notNull().default(""),
  userId: text("user_id"),
  userEmail: text("user_email"),
  roles: text("roles").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  viewport: text("viewport").notNull().default(""),
  lastError: text("last_error").notNull().default(""),
  matchId: uuid("match_id"),
  extra: jsonb("extra").$type<Record<string, unknown>>().notNull().default({}),
  issueUrl: text("issue_url"),
});

export type Match = typeof matches.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Role = (typeof userRoles.$inferSelect)["role"];

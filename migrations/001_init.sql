-- Liga app: jedna liga (fotbal), sezóny, skupiny, týmy, zápasy a jejich zápis.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.

CREATE TABLE leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES leagues(id),
  name text NOT NULL,
  half_minutes integer NOT NULL DEFAULT 25,
  is_current boolean NOT NULL DEFAULT true
);

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons(id),
  name text NOT NULL
);

CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id),
  name text NOT NULL
);

CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id),
  name text NOT NULL,
  number integer,
  active boolean NOT NULL DEFAULT true
);

-- Propojení přihlášeného uživatele s hráčem (hráč vidí svůj profil a potvrzuje účast).
CREATE TABLE team_members (
  user_id text PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players(id)
);

CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons(id),
  group_id uuid NOT NULL REFERENCES groups(id),
  round integer NOT NULL,
  starts_at timestamptz NOT NULL,
  place text NOT NULL DEFAULT '',
  home_team_id uuid NOT NULL REFERENCES teams(id),
  away_team_id uuid NOT NULL REFERENCES teams(id),
  referee_id text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'finished', 'approved')),
  score_home integer NOT NULL DEFAULT 0,
  score_away integer NOT NULL DEFAULT 0,
  -- průběh pro live skóre: '1. poločas', 'přestávka', '2. poločas', 'konec'
  period text NOT NULL DEFAULT ''
);
CREATE INDEX matches_season_idx ON matches (season_id, round);

CREATE TABLE match_lineups (
  match_id uuid NOT NULL REFERENCES matches(id),
  team_id uuid NOT NULL REFERENCES teams(id),
  player_id uuid NOT NULL REFERENCES players(id),
  number integer,
  PRIMARY KEY (match_id, player_id)
);

CREATE TABLE match_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id),
  minute integer NOT NULL,
  type text NOT NULL CHECK (type IN ('goal', 'own_goal', 'penalty_goal', 'yellow', 'red')),
  -- tým hráče, který událost způsobil (u vlastního gólu tedy tým, který gól dostal)
  team_id uuid NOT NULL REFERENCES teams(id),
  player_id uuid REFERENCES players(id)
);
CREATE INDEX match_events_match_idx ON match_events (match_id);

CREATE TABLE attendance (
  match_id uuid NOT NULL REFERENCES matches(id),
  player_id uuid NOT NULL REFERENCES players(id),
  status text NOT NULL CHECK (status IN ('yes', 'no')),
  PRIMARY KEY (match_id, player_id)
);

-- Role: organizer (celá liga), referee, captain (team_id), player (přes team_members).
CREATE TABLE user_roles (
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('organizer', 'referee', 'captain', 'player')),
  team_id uuid REFERENCES teams(id),
  PRIMARY KEY (user_id, role)
);

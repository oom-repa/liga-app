-- Zpětná vazba z appky (tlačítko „Zpětná vazba“, otázky po akcích, „chyba ve výsledku“).
-- Kopie jde i jako issue do soukromého repa se zpětnou vazbou (env FEEDBACK_GITHUB_TOKEN).

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- bug = Chyba, idea = Nápad, impression = Dojem, rating = odpověď na otázku (palec)
  kind text NOT NULL CHECK (kind IN ('bug', 'idea', 'impression', 'rating')),
  -- kde vznikla: panel, rozhodci_zapis, kapitan_sestava, chyba_vysledku
  context text NOT NULL DEFAULT 'panel',
  message text NOT NULL DEFAULT '',
  rating text CHECK (rating IN ('up', 'down')),
  who text NOT NULL DEFAULT '',
  -- ?od=jmeno z odkazu pro konkrétního člověka
  ref text NOT NULL DEFAULT '',
  page_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '',
  user_id text,
  user_email text,
  roles text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  last_error text NOT NULL DEFAULT '',
  match_id uuid REFERENCES matches(id),
  -- doplňující údaje (např. počet událostí a použití „zpět“ u zápisu)
  extra jsonb NOT NULL DEFAULT '{}',
  issue_url text
);
CREATE INDEX feedback_created_idx ON feedback (created_at DESC);
CREATE INDEX feedback_match_idx ON feedback (match_id) WHERE match_id IS NOT NULL;

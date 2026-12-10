-- Role pro demo účty rozhodci.milan, kapitan.karel, hrac.petr, organizator (lib/demo-setup.mjs). Spouští se automaticky: při buildu po seed.sql
-- a založení účtů (scripts/demo-setup.mjs), po automatickém založení účtu při přihlášení a při denní obnově
-- demo dat (lib/demo-reset.ts). Idempotentní; přiřadí rozhodčího k zápasům 2. a 3. kola ukázkové sezóny.
-- Organizátora neurčuje DB: demo organizátor je natvrdo v isAdmin (lib/auth.ts), ostatní v env ADMIN_EMAILS.
INSERT INTO user_roles (user_id, role)
SELECT id::text, 'referee' FROM neon_auth."user" WHERE email IN ('rozhodci@liga-app-demo.cz', 'organizator@liga-app-demo.cz')
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role, team_id)
SELECT u.id::text, 'captain', t.id FROM neon_auth."user" u, teams t
WHERE u.email = 'kapitan@liga-app-demo.cz' AND t.name = 'FC Dřevěné Nohy'
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role)
SELECT id::text, 'player' FROM neon_auth."user" WHERE email = 'hrac@liga-app-demo.cz'
ON CONFLICT DO NOTHING;

-- Soupiska odpovídá demo účtům (seed.sql vkládá s ON CONFLICT DO NOTHING, starší data se tu přejmenují;
-- denní obnova tak vrátí i jména, která demo kapitán změnil). Jen ukázkoví hráči podle pevného id.
UPDATE players SET name = 'Karel Dřevák' WHERE id = 'bf2f1336-e183-4d53-a205-631d0668bb8c' AND name <> 'Karel Dřevák';
UPDATE players SET name = 'Cyril Hlavička' WHERE id = '7c5fe459-a4ef-409b-a542-7795e872fe73' AND name <> 'Cyril Hlavička';
UPDATE players SET name = 'Petr Faulík' WHERE id = 'fff726bd-fa41-41bd-a35a-5055b0f8dafe' AND name <> 'Petr Faulík';

-- hrac.petr = č. 10 Petr Faulík (FC Dřevěné Nohy).
INSERT INTO team_members (user_id, player_id)
SELECT u.id::text, 'fff726bd-fa41-41bd-a35a-5055b0f8dafe' FROM neon_auth."user" u
WHERE u.email = 'hrac@liga-app-demo.cz' AND EXISTS (SELECT 1 FROM players WHERE id = 'fff726bd-fa41-41bd-a35a-5055b0f8dafe')
ON CONFLICT (user_id) DO UPDATE SET player_id = EXCLUDED.player_id;

UPDATE matches SET referee_id = (SELECT id::text FROM neon_auth."user" WHERE email = 'rozhodci@liga-app-demo.cz')
WHERE season_id = '74c8523d-1703-42a2-a0c1-ed3cf2228dab' AND round IN (2, 3) AND referee_id IS NULL; -- jen ukázková sezóna

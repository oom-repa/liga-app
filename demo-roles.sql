-- Role pro demo účty demo1–demo4 (lib/demo-setup.mjs). Spouští se automaticky: při buildu po seed.sql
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

INSERT INTO team_members (user_id, player_id)
SELECT u.id::text, p.id FROM neon_auth."user" u, players p JOIN teams t ON t.id = p.team_id
WHERE u.email = 'hrac@liga-app-demo.cz' AND t.name = 'FC Dřevěné Nohy' AND p.number = 10
ON CONFLICT DO NOTHING;

UPDATE matches SET referee_id = (SELECT id::text FROM neon_auth."user" WHERE email = 'rozhodci@liga-app-demo.cz')
WHERE season_id = '74c8523d-1703-42a2-a0c1-ed3cf2228dab' AND round IN (2, 3) AND referee_id IS NULL; -- jen ukázková sezóna

-- Role pro demo účty (fiktivní). Spustit PO registraci účtů
-- organizator@ / rozhodci@ / kapitan@ / hrac@liga-app-demo.cz a PO seed.sql.
-- Idempotentní; přiřadí rozhodčího k zápasům 2. a 3. kola ukázkové sezóny (jiná data nemění). Spouští ho i denní obnova demo dat (lib/demo-reset.ts).
-- Organizátora neurčuje DB, ale env ADMIN_EMAILS (na Vercelu organizator@liga-app-demo.cz).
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

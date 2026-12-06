# Liga app (Hanspaulka a další amatérské ligy)

Prototyp digitalizace amatérské fotbalové ligy: rozhodčí zapisuje zápas naklikáním v mobilu, kapitán nakliká sestavu, organizátor schvaluje výsledky a veřejnost vidí tabulky, střelce a live skóre. MVP = jedna liga. Zadání: [Trello](https://trello.com/c/Tg02ARsM).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Realtime (živý dotaz na skóre; záložně obnovování každých 5 s přes `LIVE_MODE=poll`). Hosting Vercel (`fra1`), záložně `Dockerfile`.

## Role

| Role | Kde | Co dělá |
| --- | --- | --- |
| Veřejnost | `/`, `/zapasy`, `/strelci`, `/zapas/[id]` | tabulky skupin, výsledky a rozpis po kolech, střelci, live skóre |
| Rozhodčí | `/rozhodci` | moje zápasy → zápis: start, poločasy, gól, karty (virtuální karta přes celý displej), penalta, vlastní gól, zpět, odeslat |
| Kapitán | `/tym` | soupiska, sestava na zápas, přehled potvrzené účasti |
| Hráč | `/hrac` | profil, statistiky, přijdu/nepřijdu, porovnání s jiným hráčem |
| Organizátor | `/admin` | schválení a úprava zápisu, role uživatelů, rozpis (generátor každý s každým), rozhodčí, liga/sezóna/skupiny/týmy |

Organizátorem je jen účet, jehož e-mail je v env `ADMIN_EMAILS` (čárkami oddělený seznam). Ostatní role (rozhodčí, kapitán, hráč) jsou v tabulce `user_roles` a přiděluje je organizátor podle e-mailu. Oprávnění se kontrolují na serveru (`app/actions.ts`, `app/admin/actions.ts`, `lib/roles.ts`); RLS v DB není (Realtime s ním nefunguje).

Rozepsaný zápis žije v `localStorage` telefonu (přežije výpadek signálu i zavření prohlížeče). Na server jde průběžně jen skóre pro live a po konci zápasu celý zápis; tabulka se počítá jen ze schválených zápasů.

## Struktura

- `app/` – stránky, server actions, `app/api/live` (živé skóre: GET = záložní obnovování, POST = zapečetěný živý dotaz), `app/api/health`
- `components/recorder.tsx` – zápis zápasu rozhodčím
- `lib/league.ts` – čistá logika: skóre z událostí, tabulka, rozpis každý s každým (testy v `tests/`)
- `lib/queries.ts`, `lib/schema.ts`, `lib/db.ts` – databáze; `lib/auth.ts`, `lib/roles.ts` – přihlášení a role; `lib/realtime.ts` – Realtime
- `migrations/*.sql` + `scripts/migrate.mjs` – migrace; `seed.sql` – fiktivní liga (2 skupiny, 8 týmů, 3 kola, 2 odehrané zápasy); `demo-roles.sql` – role demo účtů

Vyzkoušení: na přihlašovací stránce jméno `demo` a heslo `demo` – server je přeloží na demo účet `organizator@liga-app-demo.cz` s fiktivními daty (`lib/demo-account.ts`), jeho heslo je v env `DEMO_PASSWORD`. Kdo nemá žádnou roli, dostane po přihlášení ukázkové role kapitána FC Dřevěné Nohy a hráče č. 10 téhož týmu (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

Demo účty (`organizator@`, `rozhodci@`, `kapitan@`, `hrac@liga-app-demo.cz`): zaregistrovat v appce, pak `npm run db:seed -- demo-roles.sql`.

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build` (migrace + build, migrace jen pro produkci), proměnné z `.env.example` jako *sensitive*. V Neonu musí být produkční adresa v *Auth → trusted domains* a v *Realtime → allowed origins*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

# Liga app (Hanspaulka a další amatérské ligy)

Prototyp digitalizace amatérské fotbalové ligy: rozhodčí zapisuje zápas naklikáním v mobilu, kapitán nakliká sestavu, organizátor schvaluje výsledky a veřejnost vidí tabulky, střelce a live skóre. MVP = jedna liga.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Realtime (živý dotaz na skóre; záložně obnovování každých 5 s přes `LIVE_MODE=poll`). Hosting Vercel (`fra1`), záložně `Dockerfile`.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Amatérské fotbalové ligy běží na papíře: rozhodčí píše góly a čas ručně a karty většinou neeviduje, kapitán píše sestavu na papír, organizátor všechno přepisuje. Weby lig s výsledky jsou pomalé a neaktuální. Obdobný systém pro registrovaný fotbal existuje, ale je sotva použitelný.

### Pro koho
Organizátoři lig, rozhodčí, kapitáni a hráči; veřejnost bez přihlášení.

### Co má appka dělat
- Rozhodčí je jádro a začíná se u něj: seznam dnešních zápasů, zápis klikáním. Start a běžící čas s poločasy, gól jedním klikem s výběrem čísla hráče ze sestavy a automatickým časem, stejně žlutá a červená, „virtuální karta“ (celý displej zežloutne nebo zčervená), ruční barvy dresů, vlastní gól, penalta, vrácení poslední události, konec zápasu a odeslání.
- Kapitán: soupiska (jméno, číslo), sestava na zápas zaškrtáním s předvyplněnými čísly, přehled potvrzené účasti.
- Hráč: profil, potvrzení účasti (přijdu, nepřijdu), vlastní statistiky, tabulka střelců.
- Organizátor: liga, sezóna, skupiny, týmy, rozpis, přidělení rozhodčích, schvalování zápisů a oprava výsledku. Do tabulky se počítají jen schválené zápasy.
- Veřejnost: tabulky, výsledky kol, rozpis, živé skóre, střelci.
- Rozepsaný zápis žije v telefonu a přežije výpadek signálu i obnovení stránky.
- Režim rozhodčího: obří tlačítka, vysoký kontrast, použitelné venku na slunci jednou rukou.

### Co záměrně není v rozsahu
- Platby a placené verze, reklama, chat, oznámení a e-maily, sociální sítě, jiné sporty, nativní appka. Rozsah je jedna liga a fotbal.

### Hotovo, když
1. Rozhodčí odpíská celý zápas jen klikáním a odešle.
2. Organizátor zápis schválí a tabulka i střelci se hned přepočítají.
3. Kapitán nakliká sestavu z telefonu.
4. Nepřihlášený návštěvník vidí živé skóre a tabulku.

### Kde je potenciál a co má prototyp ověřit
- Odlišení: zápis rozhodčím a virtuální karta. Velké nástroje pro týmy a ligy umějí registrace, platby a komunikaci, tohle ne.
- Ligy samy platit nebudou; organizátoři jsou často dobrovolníci bez rozpočtu a papír s tabulkou funguje zdarma.
- Nejreálnější výdělek je předplatné pro týmy (platí se ze společné kasy), ne od jednotlivých hráčů. Další možnosti: licence pro svaz, reklama.
- Postup: vyzkoušet naostro ve vlastním týmu, pak pilot s jednou malou ligou nebo skupinou zdarma na sezónu, teprve potom jednat se svazem o náhradě jeho systému.
- Ověřit: stíhá rozhodčí zapisovat za hry? Stojí o to týmy?

### Rizika a hranice
- Malý trh, zákazník bez peněz, podpora o víkendech při zápasech.
- Svaz si může nechat udělat vlastní řešení.
- Spíš projekt z nadšení než byznys, dokud na pilot nekývne velká liga.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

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

Vyzkoušení: na přihlašovací stránce tlačítka „Vyzkoušet jako rozhodčí / kapitán / hráč / organizátor“ přihlásí příslušný demo účet (`rozhodci@`, `kapitan@`, `hrac@`, `organizator@liga-app-demo.cz`) a otevřou jeho stránku; ručně jde i jméno `demo` a heslo `demo` (= organizátor). Server přihlašovací jména `demo` / `demo-<role>` přeloží na demo účty s fiktivními daty (`lib/demo-account.ts`); všechny demo účty mají stejné heslo z env `DEMO_PASSWORD`. Při prvním demo přihlášení dne se zápasy ukázkové sezóny obnoví ze `seed.sql` a `demo-roles.sql` (`lib/demo-reset.ts`), takže demo rozhodčí má vždy zápasy „dnes“ (2. kolo) a zápis jde hned vyzkoušet a pak jako organizátor schválit. Demo účty jsou veřejné, proto demo organizátor smí na serveru měnit jen ukázkovou ligu ze seedu a demo účty (`lib/demo-scope.ts`, `lib/demo-guard.ts`); ostatní data jen čte. Kdo nemá žádnou roli, dostane po přihlášení ukázkové role kapitána FC Dřevěné Nohy a hráče č. 10 téhož týmu (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

Demo účty (`organizator@`, `rozhodci@`, `kapitan@`, `hrac@liga-app-demo.cz`): zaregistrovat v appce, všechny se stejným heslem jako v env `DEMO_PASSWORD`, pak `npm run db:seed -- demo-roles.sql`.

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build` (migrace + build, migrace jen pro produkci), proměnné z `.env.example` jako *sensitive*. V Neonu musí být produkční adresa v *Auth → trusted domains* a v *Realtime → allowed origins*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

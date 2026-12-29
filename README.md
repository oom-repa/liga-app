# Liga app (Hanspaulka a další amatérské ligy)

**Běží na:** https://liga-app-umber.vercel.app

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

## Demo

Stejný text je v appce na stránce **O tomto demu** (`/o-demu`, odkaz v hlavičce a na přihlašovací stránce; `app/o-demu/page.tsx`). Při změně upravit obojí.

**K čemu appka slouží.** Amatérské fotbalové ligy dnes běží na papíře. Tady rozhodčí zapisuje zápas naklikáním v mobilu, kapitán nakliká sestavu, organizátor jedním klikem schválí výsledek a veřejnost hned vidí tabulky, střelce a živé skóre.

**Role.** Veřejnost (bez přihlášení): tabulky, výsledky a rozpis, střelci, živé skóre. Demo účty (heslo „demo“, nebo tlačítka „Vyzkoušet jako …“ na přihlašovací stránce): rozhodčí Milan (`rozhodci.milan`) – zápis zápasu v mobilu; kapitán Karel (`kapitan.karel`) – soupiska a sestava FC Dřevěné Nohy; hráč Petr (`hrac.petr`) – účast a statistiky; organizátor (`organizator`) – schvalování zápisů, rozpis, role.

**Co opravdu funguje**
- Zápis zápasu rozhodčím v mobilu: start, poločasy a běžící čas, gól jedním klikem s výběrem čísla hráče, žlutá a červená s „virtuální kartou“ přes celý displej, penalta, vlastní gól, vrácení poslední události, odeslání.
- Rozepsaný zápis je uložený v telefonu a přežije výpadek signálu i obnovení stránky.
- Živé skóre pro veřejnost během zápasu (bez přihlášení).
- Schválení zápisu organizátorem, oprava výsledku a okamžitý přepočet tabulky a střelců.
- Kapitán: soupiska a sestava na zápas zaškrtáním, přehled potvrzené účasti.
- Hráč: přijdu / nepřijdu, vlastní statistiky a porovnání s jiným hráčem.
- Organizátor: rozpis každý s každým, přidělení rozhodčích, skupiny, týmy a role.
- Rychlý zápas bez ligy pro kohokoli i bez účtu: dva týmy, délka poločasu, volitelně čísla hráčů, stejný zapisovač a po zápase odkaz na výsledek ke sdílení.
- Veřejná stránka týmu (klik na tým v tabulce): nejbližší zápas, výsledky, střelci a soupiska.
- Tlačítko „Zpětná vazba“ na každé stránce – hlášení opravdu dojde autorovi.

**Co je simulované nebo zatím chybí**
- Liga, týmy, hráči i výsledky jsou vymyšlené.
- Demo účty sdílí všichni návštěvníci; co kdo změní, uvidí i ostatní, dokud se data neobnoví.
- Zápasy ukázkové sezóny se každý den samy vrátí do výchozího stavu: 1. kolo je odehrané před týdnem, 2. kolo se hraje dnes, 3. kolo za týden. Organizátor může demo kdykoli vrátit do výchozího stavu tlačítkem „Přegenerovat demo data“.
- Registrace je jen pro pozvané; na vyzkoušení stačí tlačítka „Vyzkoušet jako …“.
- Appka neposílá e-maily ani oznámení a neřeší platby.
- Výsledek rychlého zápasu se neukládá na server: je celý zakódovaný v odkazu ke sdílení. Tlačítko „Chceme tak vést naši ligu“ jen uloží kontakt.
- Nabídka „Tým plus“ (na veřejné stránce týmu a u kapitána) je zatím jen ukázka: tlačítko „Chci“ uloží zájem a kontakt, funkce samotné ještě nejsou.

**Ukázka za pět minut**
1. Bez přihlášení otevřete úvodní stránku: tabulky skupin, výsledky kol a střelci.
2. Na přihlašovací stránce klikněte na „Vyzkoušet jako rozhodčí Milan“, otevřete dnešní zápas a odpískejte ho: Start, pár gólů, žlutá karta, konec poločasu, 2. poločas, konec, Odeslat. Živé skóre mezitím ukazuje stránka zápasu v jiném okně.
3. Odhlaste se a zkuste „Vyzkoušet jako organizátor“: v části „Ke schválení“ otevřete odeslaný zápas a schvalte ho. Tabulka a střelci se hned přepočítají.
4. „Vyzkoušet jako kapitán Karel“: v „Můj tým“ nastavte sestavu na příští zápas.
5. „Vyzkoušet jako hráč Petr“: potvrďte účast a podívejte se na své statistiky.

## Role

| Role | Kde | Co dělá |
| --- | --- | --- |
| Veřejnost | `/`, `/zapasy`, `/strelci`, `/zapas/[id]`, `/tymy/[id]` | tabulky skupin, výsledky a rozpis po kolech, střelci, live skóre, stránka týmu s nabídkou Tým plus |
| Kdokoli (i bez účtu) | `/rychly-zapas`, `/vysledek?z=…` | rychlý zápas bez ligy: dva týmy, délka poločasu, volitelně čísla hráčů → stejný zapisovač → odkaz na výsledek ke sdílení s výzvou „chcete tak vést celou ligu?“ |
| Rozhodčí | `/rozhodci` | moje zápasy → zápis: start, poločasy, gól, karty (virtuální karta přes celý displej), penalta, vlastní gól, zpět, odeslat |
| Kapitán | `/tym` | soupiska, sestava na zápas, přehled potvrzené účasti |
| Hráč | `/hrac` | profil, statistiky, přijdu/nepřijdu, porovnání s jiným hráčem |
| Organizátor | `/admin` | schválení a úprava zápisu, role uživatelů, rozpis (generátor každý s každým), rozhodčí, liga/sezóna/skupiny/týmy |

Organizátorem je jen účet, jehož e-mail je v env `ADMIN_EMAILS` (čárkami oddělený seznam). Ostatní role (rozhodčí, kapitán, hráč) jsou v tabulce `user_roles` a přiděluje je organizátor podle e-mailu. Oprávnění se kontrolují na serveru (`app/actions.ts`, `app/admin/actions.ts`, `lib/roles.ts`); RLS v DB není (Realtime s ním nefunguje).

Rozepsaný zápis žije v `localStorage` telefonu (přežije výpadek signálu i zavření prohlížeče). Na server jde průběžně jen skóre pro live a po konci zápasu celý zápis; tabulka se počítá jen ze schválených zápasů.

## Zpětná vazba

Tlačítko „Zpětná vazba“ je na každé stránce (i pro nepřihlášené): typ Chyba / Nápad / Dojem, text (s diktováním) a nepovinné „Kdo jste“. Samo se přiloží adresa stránky, verze (commit), účet a role, prohlížeč, velikost okna a poslední chyba z konzole. Otázky ve správnou chvíli (palec + nepovinná věta, nejvýš jednou za návštěvu): rozhodčí po odeslání zápisu (s počtem událostí a použití „zpět“), kapitán po uložení sestavy. Na veřejné stránce zápasu je odkaz „Chyba ve výsledku?“ – hlášení vidí organizátor v `/admin` a u zápasu. Odkaz `?od=jmeno` se uloží do cookie a přidá ke všemu, co ten člověk pošle.

Ukládá se do tabulky `feedback` (`migrations/002_feedback.sql`) a s env `FEEDBACK_GITHUB_TOKEN` se zároveň založí issue v soukromém repu `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `liga-app`. Token zůstává na serveru (`app/feedback-actions.ts`), UI je v `components/feedback.tsx`.

## Rychlý zápas bez ligy

`/rychly-zapas` (odkaz v hlavičce a na úvodní stránce, bez přihlášení): dva názvy týmů, délka poločasu a volitelně čísla hráčů (`1, 4, 7-11`), pak stejný zapisovač jako u rozhodčího v lize (`components/recorder.tsx` s `onFinish`). Nic nejde na server: rozepsaný zápis je v `localStorage`, hotový výsledek je zakódovaný přímo v odkazu `/vysledek?z=…` (`lib/quick-match.ts`), takže nepotřebuje účet ani migraci. Na konci tlačítko „Sdílet výsledek“ (sdílení v mobilu / kopie odkazu), otázka „Stíhal jste zapisovat?“ a výzva „Chcete tak vést celou ligu?“, jejíž kontakty se uloží jako zájem (kontext `zajem_liga`, počet vidí organizátor v `/admin`). Odkaz s výsledkem jde teoreticky upravit ručně; pro sdílení v týmu to nevadí.

## Ověření zájmu (Tým plus)

Na veřejné stránce týmu (`/tymy/[id]`, odkaz z tabulky) a v sekci kapitána (`/tym`) je nabídka „Tým plus“ se třemi chystanými funkcemi (docházka s připomínkami, automatický příspěvek s výsledkem, vlastní stránka týmu) a tlačítkem „Chci“ (fake door, `components/interest-offer.tsx`). Zájem s názvem týmu a kontaktem se uloží do tabulky `feedback` (kontext `zajem_tym_plus`, bez nové migrace) a jako ostatní zpětná vazba jde i do repa se zpětnou vazbou. Organizátor v `/admin` vidí v sekci „Zájem o placenou verzi“ počet týmů, které projevily zájem, a seznam zájemců (demo organizátorovi se kontakty maskují). Cena v appce zatím není.

## Struktura

- `app/` – stránky, server actions, `app/api/live` (živé skóre: GET = záložní obnovování, POST = zapečetěný živý dotaz), `app/api/health`
- `components/recorder.tsx` – zápis zápasu rozhodčím
- `lib/league.ts` – čistá logika: skóre z událostí, tabulka, rozpis každý s každým (testy v `tests/`)
- `lib/queries.ts`, `lib/schema.ts`, `lib/db.ts` – databáze; `lib/auth.ts`, `lib/roles.ts` – přihlášení a role; `lib/realtime.ts` – Realtime
- `migrations/*.sql` + `scripts/migrate.mjs` – migrace; `seed.sql` – fiktivní liga (2 skupiny, 8 týmů, 3 kola, 2 odehrané zápasy); `demo-roles.sql` – role demo účtů

Vyzkoušení (demo): na přihlašovací stránce tlačítka „Vyzkoušet jako …“ (role, jméno a přihlašovací jméno), ručně jméno z tabulky a heslo `demo`:

| Jméno | Role (jméno v appce) | Stránka |
| --- | --- | --- |
| `rozhodci.milan` | rozhodčí Milan Píšťalka | `/rozhodci` |
| `kapitan.karel` | kapitán FC Dřevěné Nohy Karel Dřevák (č. 4 v soupisce) | `/tym` |
| `hrac.petr` | hráč Petr Faulík (č. 10 FC Dřevěné Nohy) | `/hrac` |
| `organizator` | organizátor ligy | `/admin` |

Na každou roli je jeden účet. Skryté aliasy (na stránce se neukazují): `demo1`–`demo4` (ve stejném pořadí) a `demo` / `demo` pro organizátora. Server jméno přeloží na technický e-mail demo účtu (`rozhodci@`, `kapitan@`, `hrac@`, `organizator@liga-app-demo.cz`, uživatel ho nevidí) a heslo na env `DEMO_PASSWORD` (`lib/demo-account.ts`, seznam účtů v `lib/demo-setup.mjs`). Zobrazovaná jména nastaví build i u dříve založených účtů; jména v soupisce srovná `demo-roles.sql`. Demo organizátor je organizátorem natvrdo v kódu (`isAdmin` v `lib/auth.ts`), ne přes `ADMIN_EMAILS`.

Demo účty i data vznikají samy, nic se nespouští ručně:
- **Build** (`vercel-build`, po migracích, jen produkce): `scripts/demo-setup.mjs` nahraje `seed.sql`, založí chybějící demo účty, nastaví jim zobrazovaná jména a přidělí role (`demo-roles.sql`). Vše idempotentní. Účty zakládá `lib/demo-setup.mjs` oficiálním endpointem Neon Auth `<NEON_AUTH_BASE_URL>/sign-up/email` volaným ze serveru (heslo hashuje Neon Auth sám; Origin = produkční adresa z `VERCEL_PROJECT_PRODUCTION_URL`) a pak je v `neon_auth."user"` označí jako ověřené, kdyby Neon Auth vyžadoval ověření e-mailu. Chyba v tomto kroku nasazení nezastaví.
- **Pojistka při přihlášení:** když demo přihlášení selže, protože účet chybí, `app/api/auth/[...path]` účet založí stejnou cestou, přidělí role a přihlásí znovu.

**Přegenerovat demo data:** tlačítko v `/admin` (sekce „Demo data“) a na `/o-demu` (jen pro organizátora, i demo organizátora) po potvrzení smaže všechno v ukázkové lize (zápasy, zápisy, sestavy, účast, skupiny, týmy, soupisky) a role demo účtů, nahraje znovu `seed.sql` (data i název sezóny podle dneška), založí chybějící demo účty a přidělí role (`regenerateDemoData` v `lib/demo-reset.ts`). Skutečné ligy a účty se nemění. Automatické testy jsou jen jednotkové bez databáze, demo data tedy nezanechávají; `tests/seed.test.ts` hlídá, že seed neobsahuje testovací zbytky ani pevná data.

Při prvním demo přihlášení dne se zápasy ukázkové sezóny obnoví ze `seed.sql` a `demo-roles.sql` (`lib/demo-reset.ts`), takže demo rozhodčí má vždy zápasy „dnes“ (2. kolo) a zápis jde hned vyzkoušet a pak jako organizátor schválit. Demo organizátor smí na serveru měnit jen ukázkovou ligu ze seedu a demo účty (`lib/demo-scope.ts`, `lib/demo-guard.ts`); ostatní data jen čte. Skutečné účty demo organizátor nevidí: v „Uživatelé a role“ a v nabídce rozhodčích jsou jen demo účty a kontakty z hlášení se mu maskují (`visibleToDemo`, `contactFor` v `lib/demo-scope.ts`). Kdo nemá žádnou roli, dostane po přihlášení ukázkové role kapitána FC Dřevěné Nohy a hráče č. 10 téhož týmu (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:demo   # seed + demo účty + role (na Vercelu běží samo při buildu)
npm run dev
npm test && npm run lint && npm run build
```

Demo účty (`rozhodci.milan`, `kapitan.karel`, `hrac.petr`, `organizator`) se zakládají samy (viz výše); potřebují jen env `NEON_AUTH_BASE_URL` a `DEMO_PASSWORD` (aspoň 8 znaků).

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build` (migrace + demo seed a účty + build; databázi mění jen produkční build), proměnné z `.env.example` jako *sensitive*. V Neonu musí být produkční adresa v *Auth → trusted domains* a v *Realtime → allowed origins*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

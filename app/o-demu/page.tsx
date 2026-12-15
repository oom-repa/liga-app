import Link from "next/link";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { DEMO_ACCOUNT_LIST } from "@/lib/demo-account";
import { myRoles } from "@/lib/roles";

export const metadata = { title: "O tomto demu – Liga" };

// Popis dema pro člověka, který ho nestavěl: co appka dělá, role, co funguje, co je simulované
// a postup ukázky. Stejný text je v README (sekce „Demo“) – při změně upravit obojí.

const WORKS = [
  "Zápis zápasu rozhodčím v mobilu: start, poločasy a běžící čas, gól jedním klikem s výběrem čísla hráče, žlutá a červená s „virtuální kartou“ přes celý displej, penalta, vlastní gól, vrácení poslední události, odeslání.",
  "Rozepsaný zápis je uložený v telefonu a přežije výpadek signálu i obnovení stránky.",
  "Živé skóre pro veřejnost během zápasu (bez přihlášení).",
  "Schválení zápisu organizátorem, oprava výsledku a okamžitý přepočet tabulky a střelců.",
  "Kapitán: soupiska a sestava na zápas zaškrtáním, přehled potvrzené účasti.",
  "Hráč: přijdu / nepřijdu, vlastní statistiky a porovnání s jiným hráčem.",
  "Organizátor: rozpis každý s každým, přidělení rozhodčích, skupiny, týmy a role.",
  "Rychlý zápas bez ligy pro kohokoli i bez účtu: dva týmy, délka poločasu, volitelně čísla hráčů, stejný zapisovač a po zápase odkaz na výsledek ke sdílení.",
  "Veřejná stránka týmu (klik na tým v tabulce): nejbližší zápas, výsledky, střelci a soupiska.",
  "Tlačítko „Zpětná vazba“ na každé stránce – hlášení opravdu dojde autorovi.",
];

const SIMULATED = [
  "Liga, týmy, hráči i výsledky jsou vymyšlené.",
  "Demo účty sdílí všichni návštěvníci; co kdo změní, uvidí i ostatní, dokud se data neobnoví.",
  "Zápasy ukázkové sezóny se každý den samy vrátí do výchozího stavu: 1. kolo je odehrané před týdnem, 2. kolo se hraje dnes, 3. kolo za týden. Organizátor může demo kdykoli vrátit do výchozího stavu tlačítkem „Přegenerovat demo data“.",
  "Registrace je jen pro pozvané; na vyzkoušení stačí tlačítka „Vyzkoušet jako …“.",
  "Appka neposílá e-maily ani oznámení a neřeší platby.",
  "Výsledek rychlého zápasu se neukládá na server: je celý zakódovaný v odkazu ke sdílení. Tlačítko „Chceme tak vést naši ligu“ jen uloží kontakt.",
  "Nabídka „Tým plus“ (na veřejné stránce týmu a u kapitána) je zatím jen ukázka: tlačítko „Chci“ uloží zájem a kontakt, funkce samotné ještě nejsou.",
];

const STEPS = [
  "Bez přihlášení otevřete úvodní stránku: tabulky skupin, výsledky kol a střelci.",
  "Na přihlašovací stránce klikněte na „Vyzkoušet jako rozhodčí Milan“, otevřete dnešní zápas a odpískejte ho: Start, pár gólů, žlutá karta, konec poločasu, 2. poločas, konec, Odeslat. Živé skóre mezitím ukazuje stránka zápasu v jiném okně.",
  "Odhlaste se a zkuste „Vyzkoušet jako organizátor“: v části „Ke schválení“ otevřete odeslaný zápas a schvalte ho. Tabulka a střelci se hned přepočítají.",
  "„Vyzkoušet jako kapitán Karel“: v „Můj tým“ nastavte sestavu na příští zápas.",
  "„Vyzkoušet jako hráč Petr“: potvrďte účast a podívejte se na své statistiky.",
];

export default async function AboutDemoPage() {
  const { roles } = await myRoles();
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">O tomto demu</h1>

      <section className="card grid gap-2">
        <h2 className="font-bold">K čemu appka slouží</h2>
        <p>
          Amatérské fotbalové ligy dnes běží na papíře. Tady rozhodčí zapisuje zápas naklikáním v mobilu, kapitán nakliká sestavu,
          organizátor jedním klikem schválí výsledek a veřejnost hned vidí tabulky, střelce a živé skóre.
        </p>
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Role</h2>
        <ul className="grid gap-1 text-sm">
          <li>
            <b>Veřejnost</b> (bez přihlášení): tabulky, výsledky a rozpis, střelci, živé skóre.
          </li>
          {DEMO_ACCOUNT_LIST.map((account) => (
            <li key={account.login}>
              <b>{account.label}</b> (přihlašovací jméno <code>{account.login}</code>): {account.description}.
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-500">Heslo všech demo účtů je „demo“, nejrychlejší jsou tlačítka „Vyzkoušet jako …“ na přihlašovací stránce.</p>
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Co opravdu funguje</h2>
        <ul className="list-disc pl-5 text-sm">
          {WORKS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Co je simulované nebo zatím chybí</h2>
        <ul className="list-disc pl-5 text-sm">
          {SIMULATED.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Ukázka za pět minut</h2>
        <ol className="list-decimal pl-5 text-sm">
          {STEPS.map((item) => (
            <li key={item} className="mb-1">
              {item}
            </li>
          ))}
        </ol>
        <Link href="/auth/sign-in" className="btn-primary text-center">
          Na přihlášení a „Vyzkoušet jako …“
        </Link>
      </section>

      <section className="card grid gap-2">
        <h2 className="font-bold">Vrátit demo do výchozího stavu</h2>
        {roles.includes("organizer") ? (
          <RegenerateDemoButton />
        ) : (
          <p className="text-sm text-slate-500">
            Po ukázce smaže všechny změny a nahraje výchozí data tlačítko „Přegenerovat demo data“. Vidí ho organizátor (stačí „Vyzkoušet jako
            organizátor“) tady a v administraci.
          </p>
        )}
      </section>
    </div>
  );
}

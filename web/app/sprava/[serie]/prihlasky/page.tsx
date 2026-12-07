import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { Vypadek } from "@/app/vypadek";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { okamzik } from "@/app/datum";
import { nactiSerii } from "@/lib/api";
import {
  NAZEV_STAVU,
  nactiPrihlaskyRocniku,
  type PrihlaskaRocniku,
  type StavPrihlasky,
} from "@/lib/prihlasky-rocniku";
import {
  prejmenujLodAkce,
  prepniPrihlaskuAkce,
  rozhodniPrevzetiAkce,
  vratPredaniAkce,
  vyndejPrihlaskuAkce,
} from "./akce";

// Odpověď závisí na tom, kdo se ptá, a mění se po každém úkonu.
export const dynamic = "force-dynamic";

export const metadata = { title: "Přihlášky ročníku" };

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<{ chyba?: string; stav?: string }>;
};

const HOTOVO: Record<string, string> = {
  Schvalena: "Loď je v poháru. Do pořadí se počítá od teď.",
  KDoplneni: "Přihláška je vrácená k doplnění. Kapitán ji zatím v aplikaci nevidí — řekni mu to sám (e-mail je u lodi).",
  Odmitnuta: "Přihláška je odmítnutá.",
  Deaktivovana: "Loď je deaktivovaná. Z pořadí zmizela, výsledky zůstaly uložené.",
  vyndano: "Loď je vyndaná z poháru. Loď sama zůstala, jen už v ročníku není.",
  predano: "Loď je předaná na účet žadatele. Je teď její majitel.",
  nepredano: "Převzetí je zamítnuté. Loď zůstala, komu patřila.",
  predanoSchvaleno: "Loď je předaná na účet žadatele a je v poháru.",
  vraceno: "Předání je vrácené. Loď patří zase předchozímu majiteli.",
  prejmenovano: "Jméno a plachta jsou uložené. Minulé ročníky si nechaly ty dřívější.",
};

/** Skupiny na obrazovce v pořadí, v jakém je posílá server. */
const SKUPINY: { stav: StavPrihlasky; nadpis: string; prazdno?: string }[] = [
  { stav: "Ceka", nadpis: "Čeká na schválení", prazdno: "Nic nečeká." },
  { stav: "KDoplneni", nadpis: "Vráceno k doplnění" },
  { stav: "Schvalena", nadpis: "V poháru" },
  { stav: "Deaktivovana", nadpis: "Deaktivované" },
  { stav: "Odmitnuta", nadpis: "Odmítnuté" },
];

/** „1 loď · 2 lodě · 5 lodí". */
const lodi = (n: number) => `${n} ${n === 1 ? "loď" : n >= 2 && n <= 4 ? "lodě" : "lodí"}`;

/**
 * Který úkon s jakou větou. Věta říká <b>následek</b>, ne co tlačítko dělá
 * — to už říká jeho nápis. Kroky, které něco berou (odmítnutí, deaktivace),
 * stojí za druhým klepnutím; schválení ne, to je běžná práce fronty.
 */
function ukon(z: StavPrihlasky, na: StavPrihlasky, lod: string) {
  switch (na) {
    case "Schvalena":
      return z === "Deaktivovana"
        ? {
            napis: `Aktivovat ${lod}`,
            veta: "Loď se vrátí do pořadí i se svými výsledky. Body ostatních lodí se přepočítají.",
            potvrdit: false,
          }
        : z === "Odmitnuta"
          ? {
              napis: `Přesto schválit ${lod}`,
              veta: "Odmítnutí se ruší. Loď i kapitán jsou schválení a výsledky se začnou počítat.",
              potvrdit: false,
            }
          : {
              napis: `Schválit ${lod}`,
              veta: "Loď i kapitán se schvalují naráz. Loď se objeví v ročníku a výsledky se jí počítají do pořadí.",
              potvrdit: false,
            };
    case "KDoplneni":
      return {
        napis: `Vrátit ${lod} k doplnění`,
        veta: "Kapitán vrácení ani důvod zatím v aplikaci nevidí — řekni mu to sám. Do té doby loď v poháru nejede.",
        potvrdit: true,
      };
    case "Odmitnuta":
      return {
        napis: `Odmítnout ${lod}`,
        veta: "Loď do poháru nepůjde a nepůjde ji přihlásit ani na regatu. Vrátit to jde pozdějším schválením.",
        potvrdit: true,
      };
    case "Deaktivovana":
      return {
        napis: `Deaktivovat ${lod}`,
        veta: "Loď zmizí z pořadí ročníku a lodě za ní se posunou — body se přepočítají. Výsledky zůstanou uložené a aktivací se vrátí.",
        potvrdit: true,
      };
    default:
      return { napis: lod, veta: "", potvrdit: false };
  }
}

/**
 * <b>Přihlášky ročníku</b> — které lodě jedou v poháru a které na to čekají.
 *
 * Loď s kapitánem se schvaluje jedním úkonem (`VSTUP-LODI.md`). Přihláškou
 * z webu přijde jako čekající; zapsáním na regatu u stolu se schválí sama.
 * Tady se fronta vyřizuje a tady se loď deaktivuje nebo vyndá.
 *
 * <b>Co rozhodl rozhodčí, pořadatel nepřepíše.</b> Server mu takové kroky
 * nepošle a místo nich tu stojí věta, proč ne — zmizelé tlačítko by si
 * člověk vyložil jako vlastní chybu.
 */
export default async function PrihlaskyRocnikuStranka({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const { chyba, stav: hotovo } = await searchParams;

  const { stav, data } = await nactiPrihlaskyRocniku(serie);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Přihlášky ročníku</h1>
    </>
  );

  if (stav === "vypadek") {
    return (
      <>
        {hlava}
        {chyba && (
          <p className="hlaska chyba" role="alert">
            {chyba}
          </p>
        )}
        <Vypadek />
      </>
    );
  }

  if (stav === "neni") notFound();

  if (stav === "neprihlasen" || stav === "odmitnut") {
    return (
      <>
        {hlava}
        <p className="prazdno">
          {stav === "odmitnut" ? (
            <>
              Přihlášení vypršelo. <Link href="/prihlaseni">Přihlas se znovu</Link>.
            </>
          ) : (
            <>
              Přihlášky uvidíš po <Link href="/prihlaseni">přihlášení</Link>.
            </>
          )}
        </p>
      </>
    );
  }

  if (stav === "nesmi" || !data) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášky ročníku vyřizuje rozhodčí a pořadatel celého ročníku. Pověření k jedné regatě na
          ně nedosáhne — přihlášky své regaty najdeš v{" "}
          <Link href={`/sprava/${serie}/kalendar`}>kalendáři</Link>.
        </p>
      </>
    );
  }

  const podleStavu = (s: StavPrihlasky) => data.lode.filter((l) => l.stav === s);
  // Kategorie ročníku k výběru při schválení. Když se nenačtou, schvaluje
  // se v navržené kategorii a výběr se nenabídne.
  const kategorie = (await nactiSerii(serie).catch(() => null))?.kategorie.map((k) => k.nazev) ?? [];
  const rozhodci = data.role === "Rozhodci";

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="prihlasky" />
      <NadpisRocniku
        serie={serie}
        tab="prihlasky"
        podtitulek={
          <>
            <span className="stitek">čeká {data.ceka}</span>{" "}
            <span className="stitek">k doplnění {data.kDoplneni}</span>
          </>
        }
      />

      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      {hotovo && HOTOVO[hotovo] && (
        <p className="hlaska" role="status">
          {HOTOVO[hotovo]}
        </p>
      )}

      {/* Do pošty (ZAVER bod 13): jedna věta nad frontou místo štítku
          u každé lodi. Až pošta poběží, věta zmizí a schválení bude
          chtít potvrzený e-mail. */}
      <p className="hlaska" role="note">
        Pošta zatím nechodí. Schval toho, koho znáš nebo komu jsi zavolal.
      </p>
      <p className="poznamka">
        Do pořadí se počítá jen loď v poháru. Vyndat z poháru jde jen loď bez výsledků a trestů; tu,
        která už jela, dostane z pořadí deaktivace.{" "}
        {rozhodci
          ? "Jako rozhodčí můžeš změnit cokoliv, i to, co rozhodl pořadatel."
          : "Co rozhodl rozhodčí, změnit nemůžeš — to zůstává na něm."}
      </p>

      {data.lode.length === 0 ? (
        <p className="prazdno">
          V ročníku zatím není žádná přihláška. Lodě se přihlašují samy z webu, nebo je zapíše
          pořadatel u regaty v <Link href={`/sprava/${serie}/kalendar`}>kalendáři</Link>.
        </p>
      ) : (
        SKUPINY.map(({ stav: s, nadpis, prazdno }) => {
          const lode = podleStavu(s);
          if (lode.length === 0 && !prazdno) return null;
          return (
            <section key={s}>
              <h2>
                {nadpis} <span className="detail">{lodi(lode.length)}</span>
              </h2>
              {lode.length === 0 ? (
                <p className="prazdno">{prazdno}</p>
              ) : (
                <ul className="seznam prihlasky-rocniku">
                  {lode.map((l) => (
                    <Radek key={l.id} p={l} serie={serie} rozhodci={rozhodci} kategorie={kategorie} />
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </>
  );
}

/** Jedna loď, její stav a úkony, které server nabídl. */
function Radek({
  p,
  serie,
  rozhodci,
  kategorie,
}: {
  p: PrihlaskaRocniku;
  serie: string;
  rozhodci: boolean;
  kategorie: string[];
}) {
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="prihlaska" value={p.id} />
    </>
  );

  const zamceno = !rozhodci && p.rozhodlRozhodci && p.moznosti.length === 0;

  return (
    <li id={`p-${p.id}`}>
      <b>{p.lod}</b>
      {p.cisloPlachty && <span className="detail"> {p.cisloPlachty}</span>}{" "}
      <span className="stitek">{p.kategorie}</span>{" "}
      <span className="stitek">{NAZEV_STAVU[p.stav]}</span>
      {p.rozhodlRozhodci && (
        <>
          {" "}
          <span className="stitek">rozhodl rozhodčí</span>
        </>
      )}
      <span className="detail">
        {" "}
        {(p.drive ?? []).length > 0 && `dříve ${(p.drive ?? []).join(", ")} · `}
        {p.majitel}
        {p.typ && `, ${p.typ}`}
        {p.zmeneno && ` · změněno ${okamzik(p.zmeneno)}`}
      </span>
      {/* U čekající lodi je „důvod“ oprava od kapitána: co změnil a vzkaz
          (ZAVER bod 3). */}
      {p.duvod && (
        <p className="poznamka">
          {p.stav === "Ceka" ? "Od kapitána" : "Důvod"}: {p.duvod}
        </p>
      )}
      {/* Loď z registrace patří účtu. Nepotvrzený e-mail znamená, že účet
          mohl založit kdokoliv na cizí adresu — rozhodčí to při schválení
          potřebuje vědět. Bez účtu (zapsaná ve správě, z importu) nic. */}
      {/* Žádost o převzetí lodi, která už v poháru jela (PrevzetiLodi.cs).
          Rozhodčí vidí dosavadního majitele nahoře v řádku a žadatele tady. */}
      {p.prevzeti && <Prevzeti p={p} serie={serie} rozhodci={rozhodci} kategorie={kategorie} />}
      {/* Vrátit předání (ZAVER bod 4): jen rozhodčí, jen poslední předání. */}
      {p.predani && (
        <div className="stavy">
          <p className="poznamka">
            Předáno {okamzik(p.predani.kdy)}: {p.predani.od} → {p.predani.komu}.
          </p>
          <DruheKlepnuti
            shrnuti="Vrátit předání…"
            veta={`${p.predani.od} dostane loď zpátky a ${p.predani.komu} k ní ztratí přístup. Klíče zrušené předáním se neobnoví, telefony se spárují znovu.`}
            tlacitko="Vrátit předání"
            akce={vratPredaniAkce}
            nebezpecne={false}
          >
            {skryte}
          </DruheKlepnuti>
        </div>
      )}
      {p.telefon && (
        <p className="poznamka">
          Telefon: <a href={`tel:${p.telefon.replace(/\s+/g, "")}`}>{p.telefon}</a>
        </p>
      )}
      {p.ucet && (
        <p className="poznamka">
          Účet {p.ucet.email ?? "bez e-mailu"}
          {p.ucet.emailOvereno === true && " · e-mail potvrzený"}
          {p.ucet.emailOvereno === false && " · e-mail zatím nepotvrzený, účet mohl založit kdokoliv"}
          {p.ucet.emailOvereno == null && " · potvrzení e-mailu neznámé (přihlásí se znovu, ukáže se)"}
        </p>
      )}
      {zamceno && <p className="poznamka">O téhle lodi rozhodl rozhodčí. Změnit to může jen on.</p>}
      <div className="stavy">
        {/* Vrátit k doplnění: kapitán důvod uvidí doslova v Mých lodích
            a přihlášku tam opraví a pošle znovu (konzilium vstup kapitána,
            ZAVER bod 3). */}
        {/* Dokud převzetí čeká, samostatné Schválit se nenabízí: schvaluje
            se spolu s předáním (ZAVER bod 5). */}
        {p.moznosti.filter((na) => !(p.prevzeti && na === "Schvalena")).map((na) => {
          const u = ukon(p.stav, na, p.lod);
          const duvod = na === "KDoplneni" || na === "Odmitnuta";
          const pole = (
            <>
              {skryte}
              <input type="hidden" name="stav" value={na} />
              {/* Kategorii kapitán navrhl; schválením ji rozhodčí potvrdí,
                  nebo změní (Filip, 5. 12. 2026). */}
              {na === "Schvalena" &&
                (p.stav === "Ceka" || p.stav === "KDoplneni") &&
                kategorie.length > 1 && (
                  <label>
                    Kategorie (navrhl kapitán)
                    <select name="kategorie" defaultValue={p.kategorie}>
                      {kategorie.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              {(duvod || na === "Deaktivovana") && (
                <label>
                  {duvod ? "Důvod (kapitán ho uvidí doslova v Mých lodích)" : "Důvod (nepovinný)"}
                  <textarea name="duvod" maxLength={500} required={duvod} rows={2} />
                </label>
              )}
            </>
          );

          // Vrácení k doplnění je vratné a nic nebere, proto bez červené.
          return u.potvrdit ? (
            <DruheKlepnuti
              key={na}
              shrnuti={`${u.napis.replace(` ${p.lod}`, "")}…`}
              veta={u.veta}
              tlacitko={u.napis}
              akce={prepniPrihlaskuAkce}
              nebezpecne={na !== "KDoplneni"}
            >
              {pole}
            </DruheKlepnuti>
          ) : (
            <form key={na} action={prepniPrihlaskuAkce} className="s-vetou">
              {pole}
              <p className="poznamka">{u.veta}</p>
              <button type="submit">{u.napis}</button>
            </form>
          );
        })}

        {/* Přejmenování a plachta (ZAVER bod 11): jen rozhodčí, bez
            slučování. Minulé ročníky si jméno nechají (historie podle
            ročníku), proto stačí obyčejné druhé klepnutí bez červené. */}
        {rozhodci && (
          <DruheKlepnuti
            shrnuti="Jméno a plachta…"
            veta="Loď ponese nové jméno a plachtu celý tenhle ročník, i ve výsledcích odjetých regat. Minulé ročníky si nechají jméno, pod kterým se jelo. Do sešitu ji pak zapiš novým jménem, jinak ji import založí znovu."
            tlacitko="Uložit jméno a plachtu"
            akce={prejmenujLodAkce}
            nebezpecne={false}
          >
            {skryte}
            <label>
              Jméno lodi
              <input name="nazev" defaultValue={p.lod} maxLength={120} required />
            </label>
            <label>
              Číslo plachty
              <input name="cisloPlachty" defaultValue={p.cisloPlachty ?? ""} maxLength={20} />
            </label>
          </DruheKlepnuti>
        )}

        {p.smiVyndat ? (
          <DruheKlepnuti
            shrnuti="Vyndat z poháru…"
            veta="Přihláška i zápisy na regaty ročníku zmizí, jako by tu loď nikdy nebyla. Loď sama a její posádka zůstanou. Vrátit to nejde — kdo si není jistý, ať loď raději deaktivuje."
            tlacitko={`Vyndat ${p.lod} z poháru`}
            akce={vyndejPrihlaskuAkce}
          >
            {skryte}
          </DruheKlepnuti>
        ) : null}
      </div>
    </li>
  );
}

/**
 * Žádost o převzetí lodi (PrevzetiLodi.cs, ZAVER body 4 a 5). Rozhodčí
 * vidí žadatele, dosavadního majitele i jeho účet a jedním úkonem loď
 * předá a schválí. Loď, jejíž majitel má účet, předává jen rozhodčí;
 * pořadatel místo tlačítka vidí, na koho se čeká.
 */
function Prevzeti({
  p,
  serie,
  rozhodci,
  kategorie,
}: {
  p: PrihlaskaRocniku;
  serie: string;
  rozhodci: boolean;
  kategorie: string[];
}) {
  const z = p.prevzeti!;
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="prihlaska" value={p.id} />
    </>
  );
  const cekajici = p.stav === "Ceka" || p.stav === "KDoplneni";
  const jenRozhodci = Boolean(p.ucet) && !rozhodci;
  const ztrati = p.ucet
    ? `${p.majitel} a kapitáni k ní ztratí přístup a jejich telefony přestanou posílat polohu.`
    : "Dosavadní majitel zůstane ve výsledcích minulých let.";

  return (
    <div className="hlaska" role="status">
      <p style={{ margin: 0 }}>
        <b>{z.kdo}</b> žádá o převzetí lodi ({z.email ?? "bez e-mailu"}
        {z.emailOvereno === true && ", e-mail potvrzený"}
        {z.emailOvereno === false && ", e-mail zatím nepotvrzený"}
        ). Dosavadní majitel: {p.majitel}
        {p.ucet ? `, má účet (${p.ucet.email ?? "bez e-mailu"})` : ", bez účtu"}.
      </p>
      {z.poznamka && <p className="poznamka">„{z.poznamka}“</p>}
      {jenRozhodci ? (
        <p className="poznamka">Loď má majitele s účtem, rozhoduje rozhodčí.</p>
      ) : (
        <div className="stavy">
          <DruheKlepnuti
            shrnuti={cekajici ? "Předat a schválit…" : "Předat loď žadateli…"}
            veta={`${z.kdo} dostane loď ${p.lod}${cekajici ? " a pojede s ní pohár ve vybrané kategorii" : ""}. ${ztrati} Posádka zůstane.`}
            tlacitko={cekajici ? "Předat a schválit" : "Předat loď"}
            akce={rozhodniPrevzetiAkce}
            nebezpecne={false}
          >
            {skryte}
            <input type="hidden" name="prijmout" value="1" />
            {cekajici && <input type="hidden" name="schvalit" value="1" />}
            {cekajici && kategorie.length > 1 && (
              <label>
                Kategorie (navrhl žadatel)
                <select name="kategorie" defaultValue={p.kategorie}>
                  {kategorie.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </DruheKlepnuti>
          <form action={rozhodniPrevzetiAkce}>
            {skryte}
            <input type="hidden" name="prijmout" value="0" />
            <button type="submit" className="tlacitko druhotne">
              Zamítnout převzetí
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

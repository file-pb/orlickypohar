import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { PruhRocniku } from "@/app/sprava/pruh-rocniku";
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
import { NAZEV_ROLE, NAZEV_ROLE_KOHO } from "@/lib/pripojeni";
import {
  PUVOD,
  nactiLod,
  nactiLode,
  type LodDetail,
  type LodSpravy,
  type RoleKLodi,
  type VazbaSpravy,
  type ZmenaRole,
} from "@/lib/lode-sprava";
import { nactiPrehled, type Stav, type Ucet } from "@/lib/sprava";
import {
  prejmenujLodAkce,
  prepniPrihlaskuAkce,
  rozhodniPrevzetiAkce,
  vratPredaniAkce,
  vyndejPrihlaskuAkce,
} from "../../prihlasky/akce";
import {
  odeberVazbuAkce,
  potvrdRoliAkce,
  pujcovniAkce,
  urciKapitanaAkce,
  zmenKategoriiAkce,
  zmenRoliAkce,
} from "../akce";
import { StitekKapitana } from "@/app/sprava/stitek-kapitana";
import { adresaDetailuLodi } from "@/lib/detail-lodi";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá, a mění se po každém úkonu.
export const dynamic = "force-dynamic";

export const metadata = { title: "Detail lodi" };

type Parametry = {
  params: Promise<{ serie: string; lod: string }>;
  searchParams: Promise<{ chyba?: string; stav?: string }>;
};

/** Hlášky po úkonu. První část patří přihlášce ročníku, druhá kapitánům. */
const HOTOVO: Record<string, string> = {
  Schvalena: "Loď je v poháru. Do pořadí se počítá od teď.",
  KDoplneni: "Přihláška je vrácená k doplnění. Kapitán ji zatím v aplikaci nevidí — řekni mu to sám (e-mail je u lodi).",
  Odmitnuta: "Přihláška je odmítnutá.",
  Deaktivovana: "Loď je deaktivovaná. Z pořadí zmizela, výsledky zůstaly uložené.",
  predano: "Loď je předaná na účet žadatele. Je teď její majitel.",
  nepredano: "Převzetí je zamítnuté. Loď zůstala, komu patřila.",
  predanoSchvaleno: "Loď je předaná na účet žadatele a je v poháru.",
  vraceno: "Předání je vrácené. Loď patří zase předchozímu majiteli.",
  prejmenovano: "Jméno a plachta jsou uložené. Minulé ročníky si nechaly ty dřívější.",
  kapitan: "Kapitán je určený.",
  potvrzeno: "Role je potvrzená. Párování podle e-mailu do ní už nesáhne.",
  pujcovni: "Loď je půjčovní. Stálé klíče, kapitán i posádka jsou odebrané.",
  soukroma: "Značka půjčovní je sundaná. Nic odebraného se nevrátilo.",
  role: "Role je změněná.",
  odebrano: "Vazba je odebraná. Párování podle e-mailu ji nevrátí.",
  kategorie: "Loď je přeřazená. Pořadí obou kategorií je přepočítané.",
};

/** Role, které jde vazbě nastavit. Majitele určuje vlastnictví lodi, ne tahle obrazovka. */
const ROLE_K_NASTAVENI: RoleKLodi[] = ["Kapitan", "Posadka", "Fanousek"];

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

/** Kapitánská část detailu: data, nebo proč chybí. 403 ji jen schová. */
type Kapitanstvi = {
  stav: Stav;
  lod?: LodSpravy;
  detail?: LodDetail;
  ucty: Ucet[];
};

/**
 * <b>Detail lodi</b> na vlastní adrese `/sprava/{ročník}/lode/{id}`
 * (NA9-3, Filip 15. 12. 2026). Do té doby se rozbaloval v tabu *Lodě*;
 * tab zmizel, protože přihlášky se vyřizují v okně regaty (PL6). Sem vede
 * *Detail lodi* z pořadí poháru a z Lodí ročníku, karta „Ročník · na tahu
 * jsi ty" v Kalendáři a odkazy z trackeru.
 *
 * <b>Detail stojí na API přihlášek</b> a o každém tlačítku rozhoduje
 * odpověď API, ne výpočet práv ve webu. Kapitány pouští API jen správci;
 * pořadateli a rozhodčímu vrátí 403 a ta schová jen kapitánský oddíl,
 * ne stránku — kdyby detail stál na kapitánském API, rozhodčí by potichu
 * přišel o schvalování i deaktivaci.
 *
 * <b>Co rozhodl rozhodčí, pořadatel nepřepíše.</b> Server mu takové kroky
 * nepošle a místo nich tu stojí věta, proč ne — zmizelé tlačítko by si
 * člověk vyložil jako vlastní chybu.
 *
 * <b>Kapitána určuje správce, ne připojovací kód.</b> Do 5. 10. 2026 ho
 * dostal první, kdo kód zadal, a opravit to nešlo ničím mimo databázi.
 */
export default async function DetailLodi({ params, searchParams }: Parametry) {
  const { serie, lod: lodZAdresy } = await params;
  const { chyba, stav: hotovo } = await searchParams;
  const lodId = Number(lodZAdresy);
  const sem = adresaDetailuLodi(serie, lodId);

  const [{ stav, data }, kapitani] = await Promise.all([
    nactiPrihlaskyRocniku(serie),
    nactiLode(serie),
  ]);

  const p = data?.lode.find((l) => l.lodId === lodId);
  const drobky = <Drobecky cesta={drobeckySpravy(serie, [{ text: p?.lod ?? "Detail lodi" }])} />;

  const hlasky = (
    <>
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      {!chyba && hotovo && HOTOVO[hotovo] && (
        <p className="hlaska hotovo" role="status">
          {HOTOVO[hotovo]}
        </p>
      )}
    </>
  );

  // Výpadek nesmí spolknout výsledek zápisu: když se nepovede načíst
  // loď, ale akce něco vzkázala, musí to být vidět nad výpadkem.
  if (stav === "vypadek")
    return (
      <>
        {drobky}
        {hlasky}
        <Vypadek />
      </>
    );

  if (stav === "neni") notFound();

  if (stav === "neprihlasen" || stav === "odmitnut" || stav === "nesmi" || !data)
    return (
      <>
        {drobky}
        <h1>Detail lodi</h1>
        <p className="prazdno">
          {stav === "odmitnut" ? (
            <>
              Přihlášení vypršelo. <Link href={prihlaseniZpet(sem)}>Přihlas se znovu</Link>.
            </>
          ) : stav === "neprihlasen" ? (
            <>
              Detail lodi uvidíš po <Link href={prihlaseniZpet(sem)}>přihlášení</Link>.
            </>
          ) : (
            <>
              Detail lodi vidí rozhodčí a pořadatel ročníku. Přihlášky své regaty najdeš v jejím okně v tabu{" "}
              <Link href={`/sprava/${serie}`}>Kalendář</Link>.
            </>
          )}
        </p>
      </>
    );

  if (!p)
    return (
      <>
        {drobky}
        <PruhRocniku serie={serie} />
        <h1>Detail lodi</h1>
        {hlasky}
        <p className="prazdno">
          Tahle loď v ročníku není. Ty, které v něm jsou, najdeš v{" "}
          <Link href={`/serie/${serie}/lode`}>Lodích ročníku</Link>.
        </p>
      </>
    );

  // Kategorie ročníku k výběru při schválení. Když se nenačtou, schvaluje
  // se v navržené kategorii a výběr se nenabídne.
  const kategorie = (await nactiSerii(serie).catch(() => null))?.kategorie.map((k) => k.nazev) ?? [];

  // Účty vydává přehled oprávnění, protože je chrání tatáž role správce.
  let kapitanstvi: Kapitanstvi;
  const lod = (kapitani.data ?? []).find((l) => l.lodId === lodId);
  if (kapitani.stav !== "ok" || !lod) {
    kapitanstvi = { stav: kapitani.stav === "ok" ? "neni" : kapitani.stav, ucty: [] };
  } else {
    const [detail, prehled] = await Promise.all([nactiLod(serie, lodId), nactiPrehled(serie)]);
    kapitanstvi = { stav: detail.stav, lod, detail: detail.data, ucty: prehled.prehled?.ucty ?? [] };
  }

  return (
    <>
      {drobky}
      <PruhRocniku serie={serie} />
      <div className="radek-nadpisu vybrany-ukon" data-ukon="lode" data-patro="rocnik">
        <h1>
          <span className="nadpis-ukonu">{p.lod}</span>
        </h1>
        <p className="podtitulek">
          <span className="stitek">{p.kategorie}</span> <span className="stitek">{NAZEV_STAVU[p.stav]}</span>
          {p.prevzeti && <span className="stitek">žádá o převzetí</span>}
          {p.rozhodlRozhodci && <span className="stitek">rozhodl rozhodčí</span>}
          {lod && <StitekKapitana lod={lod} />}
        </p>
      </div>
      {hlasky}
      <Detail p={p} serie={serie} rozhodci={data.role === "Rozhodci"} kategorie={kategorie} kapitanstvi={kapitanstvi} />
    </>
  );
}

/**
 * Dlaždice detailu: loď, její přihláška do poháru, kdo k ní patří, jméno
 * a plachta a nakonec „Co se nedá vrátit". Pořadí jde od běžné práce
 * k nevratné.
 */
function Detail({
  p,
  serie,
  rozhodci,
  kategorie,
  kapitanstvi,
}: {
  p: PrihlaskaRocniku;
  serie: string;
  rozhodci: boolean;
  kategorie: string[];
  kapitanstvi: Kapitanstvi;
}) {
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="prihlaska" value={p.id} />
      <input type="hidden" name="lod" value={p.lodId} />
    </>
  );

  const zamceno = !rozhodci && p.rozhodlRozhodci && p.moznosti.length === 0;
  const k = kapitanstvi.stav === "ok" && kapitanstvi.lod && kapitanstvi.detail ? kapitanstvi : undefined;
  const vazby = k?.detail?.lod.vazby ?? [];
  const prerazeni = k && k.detail!.kategorie.length >= 2;

  return (
    <div className="detail-lodi-dlazdice">
      <section className="dlazdice-lodi">
        <h2>Loď</h2>
        <p>
          <b>{p.lod}</b>
          {p.cisloPlachty && ` · ${p.cisloPlachty}`}
          {p.typ && ` · ${p.typ}`}
        </p>
        {p.znak && <p className="detail">Znak: {p.znak}</p>}
        <p className="detail">
          Majitel {p.majitel}
          {(p.drive ?? []).length > 0 && ` · dříve ${(p.drive ?? []).join(", ")}`}
          {p.zmeneno && ` · změněno ${okamzik(p.zmeneno)}`}
        </p>
        {p.telefon && (
          <p className="poznamka">
            Telefon: <a href={`tel:${p.telefon.replace(/\s+/g, "")}`}>{p.telefon}</a>
          </p>
        )}
        {/* Loď z registrace patří účtu. Nepotvrzený e-mail znamená, že účet
            mohl založit kdokoliv na cizí adresu — rozhodčí to při schválení
            potřebuje vědět. Bez účtu (zapsaná ve správě, z importu) nic. */}
        {p.ucet && (
          <p className="poznamka">
            Účet {p.ucet.email ?? "bez e-mailu"}
            {p.ucet.emailOvereno === true && " · e-mail potvrzený"}
            {p.ucet.emailOvereno === false && " · e-mail zatím nepotvrzený, účet mohl založit kdokoliv"}
            {p.ucet.emailOvereno == null && " · potvrzení e-mailu neznámé (přihlásí se znovu, ukáže se)"}
          </p>
        )}
      </section>

      <section className="dlazdice-lodi">
        <h2>Přihláška do poháru</h2>
        {/* Do pošty (ZAVER bod 13): až poběží, věta zmizí a schválení bude
            chtít potvrzený e-mail. */}
        {p.stav === "Ceka" && p.moznosti.includes("Schvalena") && (
          <p className="poznamka">Pošta zatím nechodí. Schval toho, koho znáš nebo komu jsi zavolal.</p>
        )}
        {/* U čekající lodi je „důvod“ oprava od kapitána: co změnil a vzkaz
            (ZAVER bod 3). */}
        {p.duvod && (
          <p className="poznamka">
            {p.stav === "Ceka" ? "Od kapitána" : "Důvod"}: {p.duvod}
          </p>
        )}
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
        </div>
      </section>

      {/* Kapitánský oddíl vidí jen ten, koho kapitánské API pustí. 403 ho
          schová celý a bez věty: pořadatel ani rozhodčí kapitány nikdy
          neviděli a věta „sem nesmíš" by nic neřekla. Výpadek se ale
          říct musí, jinak by vypadal jako loď bez posádky. */}
      {kapitanstvi.stav === "vypadek" && (
        <p className="poznamka">Kdo k lodi patří, se teď nepodařilo načíst. Zkus stránku znovu.</p>
      )}
      {k && <Kapitani serie={serie} lod={k.lod!} detail={k.detail!} ucty={k.ucty} />}

      {rozhodci && (
        <section className="dlazdice-lodi">
          <h2>Přejmenovat · plachta</h2>
          <div className="stavy">
            {/* Přejmenování a plachta (ZAVER bod 11): jen rozhodčí, bez
                slučování. Minulé ročníky si jméno nechají (historie podle
                ročníku), proto stačí obyčejné druhé klepnutí bez červené. */}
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
          </div>
        </section>
      )}

      {/* <b>Co se nedá vrátit</b> (bod 4): poslední oddíl, každý úkon za
          druhým klepnutím. Vratná deaktivace zůstává mezi stavy přihlášky. */}
      {(p.smiVyndat || vazby.length > 0 || prerazeni || (k && !k.lod!.pujcovni)) && (
        <section className="dlazdice-lodi nevratne">
          <h2>Co se nedá vrátit</h2>
          <div className="stavy">
            {p.smiVyndat && (
              <DruheKlepnuti
                shrnuti="Vyndat z poháru…"
                veta="Přihláška i zápisy na regaty ročníku zmizí, jako by tu loď nikdy nebyla. Loď sama a její posádka zůstanou. Vrátit to nejde — kdo si není jistý, ať loď raději deaktivuje."
                tlacitko={`Vyndat ${p.lod} z poháru`}
                akce={vyndejPrihlaskuAkce}
              >
                {skryte}
              </DruheKlepnuti>
            )}

            {/* Odebranou vazbu párování podle e-mailu nevrátí
                (`KapitanstviEndpoints.OdeberVazbuAsync`), takže omyl jedním
                klepnutím nespravíš (konzilium nad revizí webu, bod 6). */}
            {vazby.map((v) => (
              <DruheKlepnuti
                key={v.id}
                shrnuti={`Odebrat ${v.kdo}…`}
                veta={`${v.kdo} přestane patřit k lodi a neuvidí ji v Mých lodích. Zpátky ho vrátí jen nový kód nebo nárok — e-mail už ne.`}
                tlacitko={`Opravdu odebrat ${v.kdo} od lodi ${p.lod}`}
                akce={odeberVazbuAkce}
              >
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="lod" value={p.lodId} />
                <input type="hidden" name="vazba" value={v.id} />
              </DruheKlepnuti>
            ))}

            {/* Značka půjčovní lodi (konzilium půjčovní lodi, bod 4): úklid
                v téže transakci odebere trvalý přístup a sundání ho nevrátí. */}
            {k && !k.lod!.pujcovni && (
              <DruheKlepnuti
                shrnuti="Označit jako půjčovní…"
                veta="Půjčovní loď jede každou regatu s jinou posádkou. Stálé klíče, kapitán, posádka, připojovací kódy i čekající žádosti od lodi hned zmizí a posádka pak dostane QR na regatu. Sundání značky nic z toho nevrátí."
                tlacitko={`Označit ${p.lod} jako půjčovní`}
                akce={pujcovniAkce}
              >
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="lod" value={p.lodId} />
                <input type="hidden" name="pujcovni" value="ano" />
              </DruheKlepnuti>
            )}

            {/* Přeřazení přepočítá body obou kategorií, i soupeřům. Dřív
                to hlídalo zaškrtávací pole; druhé klepnutí s větou následku
                je totéž potvrzení, proto `vim` jde skrytě — akce ho dál
                vyžaduje, kdyby formulář poslal kdokoliv jiný. */}
            {prerazeni && (
              <DruheKlepnuti
                shrnuti="Přeřadit do jiné kategorie…"
                veta="Loď jede celý rok v jedné kategorii. Přeřazení přepočítá body ve staré i nové kategorii — změní pořadí i soupeřům."
                tlacitko={`Přeřadit ${p.lod}`}
                akce={zmenKategoriiAkce}
              >
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="lod" value={p.lodId} />
                <input type="hidden" name="vim" value="ano" />
                <label>
                  Kategorie, ve které loď jede
                  <select
                    name="kategorie"
                    defaultValue={String(k!.detail!.kategorie.find((x) => x.nazev === k!.lod!.kategorie)?.id ?? "")}
                  >
                    {k!.detail!.kategorie.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nazev}
                      </option>
                    ))}
                  </select>
                </label>
              </DruheKlepnuti>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** Kdo k lodi patří, určení kapitána a historie rolí. Jen pro správce. */
function Kapitani({
  serie,
  lod,
  detail,
  ucty,
}: {
  serie: string;
  lod: LodSpravy;
  detail: LodDetail;
  ucty: Ucet[];
}) {
  // Účty, které k lodi ještě nepatří. Kapitánem jde určit i někoho, kdo se
  // nepřipojil kódem — to je ta nouzová páka pro loď bez jediné vazby.
  const uLodi = new Set(detail.lod.vazby.map((v) => v.uzivatelId));
  const ostatni = ucty.filter((u) => !uLodi.has(u.id));

  return (
    <section className="dlazdice-lodi">
      <h2>Kapitáni a posádka</h2>
      {detail.lod.vazby.length === 0 ? (
        <p className="prazdno">
          K lodi nepatří nikdo. Urči kapitána níž, nebo nech posádku připojit
          se kódem, který vystavíš u lodi v přihláškách regaty
          (<Link href={`/sprava/${serie}`}>Kalendář</Link> → regata → Přihlášky).
          Jak se posádka připojuje, je v{" "}
          <Link href="/napoveda#posadka">nápovědě</Link>.
        </p>
      ) : (
        <ul className="seznam">
          {detail.lod.vazby.map((v) => (
            <Vazba key={v.id} vazba={v} serie={serie} lodId={lod.lodId} />
          ))}
        </ul>
      )}

      {lod.pujcovni && (
        <div className="stavy">
          <p className="poznamka">
            Půjčovní loď
            {lod.pujcovniZmenil && ` · značku dal ${lod.pujcovniZmenil}`}
            {lod.pujcovniZmenenoV && ` ${okamzik(lod.pujcovniZmenenoV)}`}. Posádka dostane QR na
            regatu u prezence.
          </p>
          <DruheKlepnuti
            shrnuti="Sundat značku půjčovní…"
            veta="Loď bude zase soukromá. Odebrané klíče a vazby se nevrátí, telefony se spárují znovu."
            tlacitko={`Sundat značku u ${lod.nazev}`}
            akce={pujcovniAkce}
            nebezpecne={false}
          >
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="lod" value={lod.lodId} />
            <input type="hidden" name="pujcovni" value="ne" />
          </DruheKlepnuti>
        </div>
      )}

      {!lod.pujcovni && <h3>Určit kapitána</h3>}
      {lod.pujcovni ? null : ostatni.length === 0 ? (
        <p className="prazdno">
          Všechny přihlášené účty už k lodi patří. Kapitána urči u konkrétního
          člověka výš.
        </p>
      ) : (
        <form action={urciKapitanaAkce} className="formular">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="lod" value={lod.lodId} />
          <label>
            Účet, který k lodi ještě nepatří
            <select name="uzivatel" defaultValue="">
              <option value="">Vyber účet…</option>
              {ostatni.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.zobrazovane}
                  {u.email ? ` · ${u.email}` : ""}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Určit kapitánem</button>
          <p className="poznamka">
            Vazba vznikne jako určená správcem. Dosavadní kapitán spadne na
            posádku, majitel zůstane majitelem.
          </p>
        </form>
      )}

      {detail.kategorie.length < 2 && (
        <p className="poznamka">
          Ročník má jedinou kategorii ({lod.kategorie}), takže přeřazovat není
          kam. Kategorie se zakládají nahráním ročníku.
        </p>
      )}

      {detail.zmeny.length > 0 && (
        <>
          <h3>Historie rolí</h3>
          <ul className="seznam">
            {detail.zmeny.map((z, i) => (
              <li key={i}>
                <Zmena zmena={z} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * Jeden člověk u lodi i s tím, odkud se tam vzal a co s ním jde dělat.
 * Odebrání je v oddílu „Co se nedá vrátit".
 */
function Vazba({ vazba, serie, lodId }: { vazba: VazbaSpravy; serie: string; lodId: number }) {
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="lod" value={lodId} />
      <input type="hidden" name="vazba" value={vazba.id} />
    </>
  );

  const odpovedny = vazba.role === "Kapitan" || vazba.role === "Majitel";

  return (
    <li>
      <b>{vazba.kdo}</b>
      {vazba.email && <span className="detail"> {vazba.email}</span>}{" "}
      <span className="stitek">{NAZEV_ROLE[vazba.role]}</span>
      {vazba.keKontrole && <span className="stitek">ke kontrole</span>}
      <span className="detail">
        {" "}
        {PUVOD[vazba.puvod]}, {okamzik(vazba.vzniklaV)}
        {vazba.roleUrcenaRucne && vazba.roleUrcenaV && (
          <>
            {" · roli určil "}
            {vazba.roleUrcil ?? "správce"} {okamzik(vazba.roleUrcenaV)}
          </>
        )}
      </span>

      <span className="radkove">
        {/* Potvrzení kapitána, kterého kdysi udělal kód: role se nemění,
            mění se to, že za ni od teď stojí správce. */}
        {vazba.keKontrole && (
          <form action={potvrdRoliAkce} className="radkove">
            {skryte}
            <input type="hidden" name="role" value={vazba.role} />
            <button type="submit">Potvrdit {NAZEV_ROLE_KOHO[vazba.role]}</button>
          </form>
        )}

        {!odpovedny && (
          <form action={urciKapitanaAkce} className="radkove">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="lod" value={lodId} />
            <input type="hidden" name="uzivatel" value={vazba.uzivatelId} />
            <button type="submit">Určit kapitánem</button>
          </form>
        )}

        <form action={zmenRoliAkce} className="radkove">
          {skryte}
          <label>
            <span className="skryte">Role {vazba.kdo}</span>
            <select name="role" defaultValue={vazba.role}>
              {ROLE_K_NASTAVENI.map((r) => (
                <option key={r} value={r}>
                  {NAZEV_ROLE[r]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Změnit roli</button>
        </form>
      </span>
    </li>
  );
}

/** Jedna změna v historii. Prázdná role znamená vznik nebo odebrání vazby. */
function Zmena({ zmena }: { zmena: ZmenaRole }) {
  const odkud = zmena.predchozi ? NAZEV_ROLE[zmena.predchozi] : null;
  const kam = zmena.nova ? NAZEV_ROLE[zmena.nova] : null;

  return (
    <>
      <b>{zmena.kdo}</b>{" "}
      <span className="stitek">
        {odkud && kam ? `${odkud} → ${kam}` : kam ? `nově ${kam}` : "vazba odebraná"}
      </span>
      <span className="detail">
        {" "}
        {zmena.zmenil ?? "neznámý účet"}, {okamzik(zmena.zmenenoV)}
      </span>
    </>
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
      <input type="hidden" name="lod" value={p.lodId} />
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

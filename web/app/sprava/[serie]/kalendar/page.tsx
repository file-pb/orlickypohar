import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { StavVRamu, tridaRamu } from "@/app/stav";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { StavRegaty } from "@/app/sprava/stav-regaty";
import {
  jeKrokVpred,
  nactiKalendar,
  nazevPrechodu,
  prechod,
  VYHODNOCENI,
  type DruhZastavky,
  type StavZavodu,
  type Vyhodnoceni,
  type ZastavkaRadek,
} from "@/lib/kalendar";
import { nactiRocnik } from "@/lib/rocnik";
import { nactiJa } from "@/lib/ja";
import { polozkyZastavky, prava, type Udelena } from "@/lib/co-smim";
import { publikaceAkce, publikaceRocnikuAkce, stavAkce, ulozAkce, zalozAkce } from "./akce";
import { nactiRozepsany, type Rozepsany } from "./rozepsany";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Kalendář — správa" };

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<{
    chyba?: string;
    stav?: string;
    co?: string;
    nastav?: StavZavodu;
    druh?: string;
    kde?: string;
  }>;
};

/**
 * Kalendář ročníku: zakládání regat, termíny a stavy.
 *
 * <b>Celé serverové a bez javascriptu</b> — formulář odešle prohlížeč,
 * odpověď je nová stránka. Chodí se sem zřídka a často z telefonu na břehu;
 * hydratovat kvůli pár polím celou obrazovku nemá co vrátit.
 *
 * <b>Nabídku tlačítek určuje API, ne tahle stránka.</b> Každý řádek nese
 * seznam stavů, do kterých ho ten konkrétní člověk může posunout — pravidla
 * přechodů i oprávnění žijí na serveru a druhá kopie tady by se při první
 * změně rozešla.
 */
export default async function SpravaKalendare({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const zpravy = await searchParams;

  const [{ stav, prehled }, { rocnik }, { ja }] = await Promise.all([
    nactiKalendar(serie),
    nactiRocnik(serie),
    nactiJa(),
  ]);
  // Odkazy u regaty se nabízejí podle práv, ne všem stejně — kalendář vidí
  // i pořadatel jediné zastávky a u cizích regat by to byly slepé odkazy.
  const udelena = prava(ja);
  // Odmítnutý formulář se vrátí vyplněný — jen s chybou, jinak je cookie stará.
  const rozepsany = zpravy.chyba ? await nactiRozepsany(serie) : null;
  const chybaUZavodu = rozepsany?.zavod && zpravy.kde === rozepsany.zavod ? rozepsany.zavod : null;

  // Výpadek nesmí spolknout výsledek zápisu: když se nepovede načíst
  // kalendář, ale akce něco vzkázala, musí to být vidět nad výpadkem.
  if (stav === "vypadek") {
    return (
      <>
        {zpravy.chyba && (
          <p className="hlaska chyba" role="alert">
            {zpravy.chyba}
          </p>
        )}
        <Vypadek />
      </>
    );
  }
  if (stav === "neni") notFound();

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Kalendář — správa</h1>
    </>
  );

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu kalendáře se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/kalendar`)}>přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href={prihlaseniZpet(`/sprava/${serie}/kalendar`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          Ke kalendáři tu nemáš přístup — o roli požádej správce ročníku. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );

  // Komunitní akce mají vlastní tab. Druh se nosí v adrese, ať se dá na
  // tab poslat odkaz a přesměrování po zápisu na něm zůstane.
  const naAkcich = zpravy.druh === "akce";
  const druh: DruhZastavky = naAkcich ? "Akce" : "Pohar";
  const zastavky = prehled.zastavky.filter((z) => (z.druh ?? "Pohar") === druh);

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="kalendar" />
      <NadpisRocniku serie={serie} nazevRocniku={prehled.serieNazev} tab="kalendar" />

      <nav className="taby" aria-label="Kalendář">
        <Link href={`/sprava/${serie}/kalendar`} aria-current={naAkcich ? undefined : "page"}>
          Pohár
        </Link>
        <Link href={`/sprava/${serie}/kalendar?druh=akce`} aria-current={naAkcich ? "page" : undefined}>
          Komunitní akce
        </Link>
      </nav>

      {zpravy.chyba && !chybaUZavodu && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {hotovo(zpravy.stav, zpravy.co, zpravy.nastav, druh)}
        </p>
      )}

      {/* Publikace celého ročníku. Stojí tady, protože kalendář je jediná
          celoroční obrazovka — a hlavně proto, že nepublikovaný ročník
          schová i regaty, které jsou samy publikované. Bez tohohle řádku
          by se hledalo, proč je web prázdný (Filip, 23. 9. 2026). */}
      {rocnik && (
        /* `div`, ne `p`: uvnitř odstavce nesmí být formulář a prohlížeč
           ho z něj vytáhne ven. React pak při hydrataci našel jiný strom,
           než odeslal server, a obrazovku překreslil od začátku — klik do
           rozbaleného řádku uskočil, protože se detail zavřel. */
        <div className={`hlaska ${rocnik.publikovano ? "" : "chyba"}`} role="status">
          <b>Ročník je {rocnik.publikovano ? "venku" : "skrytý"}.</b>{" "}
          {rocnik.publikovano
            ? "Veřejné stránky ho ukazují i s publikovanými regatami."
            : "Veřejné stránky ho neukazují vůbec — ani regaty a výsledky, které jsou samy publikované."}{" "}
          {!rocnik.publikovano && !rocnik.smiPublikovat && (
            <>
              <Link href="/napoveda#proc-neni-venku">Proč web nic neukazuje</Link>{" "}
            </>
          )}
          {/* <b>Skrýt ročník chce druhé klepnutí, pustit ven ne</b>
              (konzilium nad revizí webu, bod 6 a slovník z bodu 8). Skrytý
              ročník schová i zveřejněné regaty a výsledky — omyl ubere
              veřejnosti celý web a tady na obrazovce není vidět vůbec. */}
          {rocnik.smiPublikovat && !rocnik.publikovano && (
            <form action={publikaceRocnikuAkce} className="radkove">
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="publikovano" value="ano" />
              <button type="submit" className="maly">Pustit ročník ven</button>
            </form>
          )}
          {rocnik.smiPublikovat && rocnik.publikovano && (
            <DruheKlepnuti
              shrnuti="Skrýt ročník…"
              veta="Veřejné stránky přestanou ukazovat celý ročník — kalendář, výsledky i průběžné pořadí, i regaty, které jsou samy zveřejněné. Zpátky ho pustíš tímtéž místem."
              tlacitko={`Opravdu skrýt ročník ${prehled.serieNazev}`}
              akce={publikaceRocnikuAkce}
            >
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="publikovano" value="ne" />
            </DruheKlepnuti>
          )}
        </div>
      )}

      {prehled.smiZalozit && (
        /* <b>Zakládání se sbaluje</b> (konzilium, bod 14). Scénář E5 je
           práce v seznamu regat pod tím a trvale rozbalený formulář při ní
           zabíral půlku šířky. Rozbalené zůstává, dokud ročník nemá jedinou
           regatu — tehdy je zakládání to jediné, proč sem člověk přišel.

           Závěr konzilia říkal „srovnat podle článků". To neplatí: `Nový
           článek` je pořád `h2` úplně stejně jako tady (ověřeno 16. 11.
           2026). Vzorem je proto přihlašování lodí, kde
           `details.uprava-samostatna` dělá totéž a má hotové CSS.

           <b>Po chybě se otevírá zpátky</b> — podle `kde=zalozeni` v adrese.
           Samotná `chyba` se na to použít nedá: tu samou nese i úprava
           termínu jiné regaty, která se zakládání netýká. Bez toho by se
           formulář po odmítnutí sbalil i s chybou, kterou má člověk
           opravit. */
        <details className="uprava-samostatna" open={zastavky.length === 0 || zpravy.kde === "zalozeni"}>
          <summary>{naAkcich ? "Nová akce" : "Nová regata"}</summary>
          {/* Jen název a termín jsou povinné. Nová regata je vždycky
              plánovaná a nezveřejněná — potvrdit termín i pustit ji ven
              jsou dvě další rozhodnutí. */}
          <form action={zalozAkce} className="formular dvojice">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zpet" value={naAkcich ? "akce" : ""} />
            <Pole akce={naAkcich} rozepsane={rozepsany?.zavod === "" ? rozepsany.pole : undefined} />
            <button type="submit">
              {naAkcich ? "Založit akci" : "Založit do předběžného kalendáře"}
            </button>
            <p className="poznamka">
              {naAkcich
                ? "Akce vznikne jako plánovaná a veřejnost ji zatím neuvidí. Do poháru se nepočítá a nemá výsledky ani přihlášky lodí; psát se k ní dá jako k regatě."
                : "Regata vznikne jako plánovaná a veřejnost ji zatím neuvidí."}{" "}
              <Link href="/napoveda#vypsat-regatu">Co přijde potom</Link>
            </p>
          </form>
        </details>
      )}

      <h2>{naAkcich ? "Akce" : "Regaty"}</h2>
      {zastavky.length === 0 ? (
        <p className="prazdno">
          {naAkcich ? "Ročník zatím nemá jedinou komunitní akci." : "Ročník zatím nemá jedinou regatu."}{" "}
          Zakládá je rozhodčí ročníku formulářem výš; celý postup od termínu
          po vypsání je v{" "}
          <Link href="/napoveda#vypsat-regatu">nápovědě</Link>.
        </p>
      ) : (
        <ul className="seznam">
          {zastavky.map((z) => (
            <li key={z.slug}>
              <Zastavka
                serie={serie}
                zastavka={z}
                udelena={udelena}
                chyba={chybaUZavodu === z.slug ? { text: zpravy.chyba!, pole: rozepsany!.pole } : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * Pole regaty. Tentýž tvar při zakládání i úpravě — jsou to tytéž údaje
 * a dva různé formuláře by se rozešly v tom, co je povinné.
 */
function Pole({
  zastavka,
  akce,
  rozepsane,
}: {
  zastavka?: ZastavkaRadek;
  akce?: boolean;
  /** Co člověk napsal, než to API odmítlo — má přednost před uloženým. */
  rozepsane?: Rozepsany["pole"];
}) {
  const v = <T,>(klic: string, ulozeno: T) => (rozepsane ? rozepsane[klic] : ulozeno);
  return (
    <>
      <label className="siroke">
        Název
        <input
          name="nazev"
          required
          maxLength={120}
          defaultValue={v("nazev", zastavka?.nazev)}
          placeholder={akce ? "Setkání u Radavy" : "Radavská regata"}
        />
        {zastavka && (
          <span className="poznamka">
            Adresa zůstane <code>{zastavka.slug}</code> — odkaz už mohl někam odejít.
          </span>
        )}
      </label>

      <label>
        Termín
        <input type="date" name="datum" required defaultValue={v("datum", zastavka?.datum)} />
      </label>

      <label className="siroke">
        Pořadatel
        <input
          name="poradatel"
          maxLength={120}
          defaultValue={v("poradatel", zastavka?.poradatel ?? undefined)}
          placeholder="YC Písek"
        />
      </label>

      {/* <b>Tři pole na očích, zbytek v rozbalení</b> (revize webu, 7-psycholog
          bod 8): zakládání termínu chtělo deset odpovědí dřív, než bylo na
          co odpovídat, a úprava termínu dávala koeficient pod prst každému,
          kdo jen posouvá datum. Výchozí hodnoty zůstávají; po chybě se
          rozbalení otevře, ať je vidět, co se vrátilo. */}
      <details className="pravidla-regaty" open={!!rozepsane}>
        <summary>{akce ? "Další údaje" : "Další údaje a pravidla regaty"}</summary>
        <div className="pravidla-regaty-pole">
          <label>
            Poslední den
            <input type="date" name="datumKonce" defaultValue={v("datumKonce", zastavka?.datumKonce ?? undefined)} />
            <span className="poznamka">Jen u vícedenní regaty.</span>
          </label>

          <label>
            Typ
            <input
              name="typ"
              maxLength={60}
              defaultValue={v("typ", zastavka?.typ ?? undefined)}
              placeholder="okruhový, vytrvalostní, Izolepa"
            />
          </label>

          {/* Akce se nevyhodnocuje, nemá výsledky — volba by u ní nic
              neznamenala. */}
          {!akce && (
            <label>
              Vyhodnocení
              <select name="vyhodnoceni" defaultValue={v("vyhodnoceni", zastavka?.vyhodnoceni ?? "PoKategoriich")}>
                {(Object.keys(VYHODNOCENI) as Vyhodnoceni[]).map((v) => (
                  <option key={v} value={v} title={VYHODNOCENI[v].popis}>
                    {VYHODNOCENI[v].stitek}
                  </option>
                ))}
              </select>
              <span className="poznamka">
                Do poháru jdou body vždycky po kategoriích. Tohle rozhoduje jen o tom,
                jaké tabulky regata vyhlásí. Jak se body počítají, je{" "}
                <Link href="/pravidla">v pravidlech</Link>.
              </span>
            </label>
          )}

          {/* Počty do poháru. Do 16. 10. 2026 je nesl jen import ročníku, takže
              regata vypsaná klikáním měla navždy škrty 0 a koeficient 1,0 —
              u okruhové regaty je přitom obvyklý jeden škrt. Akce se do poháru
              nepočítá, takže se u ní neptáme. */}
          {!akce && (
            <>
              <label>
                Škrtá se nejhorších rozjížděk
                <input
                  type="number"
                  name="pocetSkrtu"
                  min={0}
                  max={20}
                  step={1}
                  defaultValue={v("pocetSkrtu", zastavka?.pocetSkrtu ?? 0)}
                />
                <span className="poznamka">
                  Kolik nejhorších rozjížděk se lodi škrtá ve výsledku regaty.
                  Okruhový závod typicky 1, vytrvalostní 0.
                </span>
              </label>

              <label>
                Koeficient do poháru
                <input
                  type="number"
                  name="koeficientDoSerie"
                  min={0.1}
                  max={10}
                  step={0.1}
                  defaultValue={v("koeficientDoSerie", zastavka?.koeficientDoSerie ?? 1)}
                />
                <span className="poznamka">
                  Váha regaty v ročníku, běžně 1. Dvojka znamená dvojnásobné body.
                </span>
              </label>

              {/* <b>Výběr, ne zaškrtávátko.</b> Nezaškrtnuté políčko se
                  neodešle vůbec a tenhle formulář má prázdno znamenat
                  „neměnit" — vypnutí procesního děje by tedy nešlo uložit. */}
              {/* <b>Nová regata začíná se zapnutým</b> (Filip, 27. 10. 2026).
                  Tabule v hospodě jinak celý závod v cíli nic neukáže a na
                  konci přijde jediná karta, že jsou výsledky venku — a to je
                  přesně ta chvíle, kvůli které se na tabuli kouká. Existující
                  regata si drží, co má: přepsat pořadateli nastavení při
                  úpravě termínu by bylo horší než konzervativní výchozí
                  hodnota. */}
              <label>
                Kdy ukazovat předběžné výsledky
                <select
                  name="procesniDej"
                  defaultValue={v("procesniDej", (zastavka ? zastavka.procesniDej : true) ? "ano" : "ne")}
                >
                  <option value="ne">Až rozjížďka dojede</option>
                  <option value="ano">Hned, i během rozjížďky</option>
                </select>
                <span className="poznamka">
                  Dojetá rozjížďka jde ven sama jako předběžná. Se zapnutým
                  přepínačem jsou na tabuli a na stránce regaty vidět i dojezdy
                  rozjížďky, která se ještě jede — taky jako předběžné. Do poháru
                  jdou výsledky až uznané.
                </span>
              </label>

              {/* <b>Spor dvou zadání, uzavřený přepínačem</b> (Filip,
                  21. 11. 2026). Miloš: *„úpravu výsledků smí provést pouze
                  rozhodčí"*; Filip 16. 10.: *„pořadatel, dokud je zápis
                  otevřený"*. Výchozí je Milošova věta — u nové i u existující
                  regaty, protože sloupec vznikl s `false`. Platí to na zápis
                  dojezdů odevšad, z webu i z appky; úkony u vody (velení,
                  procedura, start, konec) pořadateli zůstávají. */}
              <label>
                Dojezdy smí zapisovat
                <select
                  name="poradatelZapisujeVysledky"
                  defaultValue={v("poradatelZapisujeVysledky", zastavka?.poradatelZapisujeVysledky ? "ano" : "ne")}
                >
                  <option value="ne">Jen rozhodčí a pomocníci u vody</option>
                  <option value="ano">I pořadatel regaty</option>
                </select>
                <span className="poznamka">
                  Týká se zápisu dojezdů z cíle, z webu i z appky. Velení,
                  startovní proceduru a konec rozjížďky pořadatel smí tak jako
                  tak; správce ročníku a pomocník zaškrtnutý rozhodčím taky.
                </span>
              </label>

              {/* <b>Uznat smí i pořadatel, jen kde se to povolí</b> (Filip,
                  4. 12. 2026: *„Miloš nad tím má rád přehled, takže ne
                  defaultně"*). Výběr, ne zaškrtávátko — ze stejného důvodu jako
                  procesní děj výš. */}
              <label>
                Výsledky smí uznat
                <select
                  name="poradatelUznava"
                  defaultValue={v("poradatelUznava", zastavka?.poradatelUznava ? "ano" : "ne")}
                >
                  <option value="ne">Jen rozhodčí ročníku a správce</option>
                  <option value="ano">Výsledky smí uznat i pořadatel</option>
                </select>
                <span className="poznamka">
                  Uznáním jdou výsledky regaty do pořadí poháru a závodníkům
                  přijde upozornění. Hodí se u regat, které startuje pořadatel
                  bez rozhodčího.
                </span>
              </label>
            </>
          )}
        </div>
      </details>
    </>
  );
}

function Zastavka({
  serie,
  zastavka,
  udelena,
  chyba,
}: {
  serie: string;
  zastavka: ZastavkaRadek;
  udelena: Udelena[];
  /** Odmítnutá úprava téhle regaty: hláška a co v ní bylo napsané. */
  chyba?: { text: string; pole: Rozepsany["pole"] };
}) {
  const zrusena = zastavka.stav === "Zruseny";
  const akce = zastavka.druh === "Akce";
  const zpet = akce ? "akce" : "";
  // <b>Karta nese stav, krok vpřed a jeden odkaz</b> (konzilium nad revizí
  // webu, 27. 11. 2026, bod 1). Sedm odkazů na agendy, které tu stály,
  // zdvojovalo pruh dlaždic v okně regaty; kroky zpět se odstěhovaly tamtéž
  // do oddílu „Stav regaty" (bod 2), kde se nedají splést s vedlejší kartou.
  //
  // Odkaz dostane jen ten, kdo v okně regaty něco najde — kalendář vidí
  // i pořadatel jediné zastávky a u cizích regat by vedl naprázdno.
  // Komunitní akce okno nemá: výsledky ani přihlášky se u ní nevedou
  // a API je odmítne.
  const maOkno = !akce && polozkyZastavky(udelena, serie, zastavka.slug).length > 0;
  const vpred = zastavka.mozneStavy.filter((na) => jeKrokVpred(zastavka.stav, na));
  const zverejnit = zastavka.smiPublikovat && !zastavka.publikovano;

  return (
    <div
      className={`karta ${tridaRamu(zastavka.stav)} ${zrusena ? "zrusena" : ""} ${
        zastavka.publikovano ? "" : "karta-neverejna"
      }`}
    >
      {/* <b>Stav do rámečku, publikace šrafou</b> (Filip, 27. 10. 2026).
          Jsou to dvě nezávislé věci — vypsaná regata může a nemusí být
          venku — takže publikace nesmí dostat barvu: tu už má obsazenou
          stav a přebily by se. Šrafa žádnou barvu nemá, proto se vejde
          vedle. */}
      <StavVRamu stav={zastavka.stav} akce={akce} />
      <div className="nazev">
        <span className={zrusena ? "skrtnute" : undefined}>{zastavka.nazev}</span>
        {zastavka.typ && <span className="stitek">{zastavka.typ}</span>}
        {/* Nezveřejněná regata není chyba, ale musí být vidět na první
            pohled: v kalendáři na webu prostě není. Štítek zůstává
            i u šrafy — šrafa říká „něčím se to liší", slovo říká čím. */}
        {!zastavka.publikovano && <span className="stitek neverejne">nezveřejněno</span>}
        {/* <b>Zavřel to automat, ne člověk</b> (Filip, 21. 11. 2026:
            *„pokud na to zapomeneme, udělej ho za dva dny sám"*). Bez
            tohohle štítku vypadá odjetá regata, jako by konec dne někdo
            odklepl — a kdo pak hledá kdo, nenajde nikoho. */}
        {zastavka.uzavrenoAutomatemV && (
          <span className="stitek" title="Na konec dne se zapomnělo, server regatu zavřel po dvou dnech.">
            uzavřeno samo
          </span>
        )}
      </div>

      <div className="detail">
        {datum(zastavka.datum, zastavka.datumKonce)}
        {zastavka.poradatel && ` · ${zastavka.poradatel}`}
        {/* Medailonek je u klubu, ne u regaty, ale kalendář je jediné
            místo, odkud se k pořadateli dá dojít — proto zůstal, když
            odkazy na agendy odešly. */}
        {zastavka.poradatelSlug && zastavka.smiMedailonek && (
          <>
            {" · "}
            <Link href={`/sprava/${serie}/poradatele/${zastavka.poradatelSlug}`}>medailonek →</Link>
          </>
        )}
        {zastavka.puvodniDatum && (
          <span className="presun"> · přesunuto z {datum(zastavka.puvodniDatum)}</span>
        )}
      </div>

      {/* Krok vpřed rovnou ze seznamu: nejčastější úkon je „potvrdit
          termín" nebo „odjeto", a ten nemá stát otevírání regaty. */}
      {(vpred.length > 0 || zverejnit) && (
        <div className="stavy">
          {vpred.map((na) => (
            <form key={na} action={stavAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zastavka.slug} />
              <input type="hidden" name="nazev" value={zastavka.nazev} />
              <input type="hidden" name="stav" value={na} />
              <input type="hidden" name="zpet" value={zpet} />
              {/* Viditelný text napřed — viz obrazovka přihlášek. */}
              <button
                type="submit"
                title={prechod(na, zastavka.druh).popis}
                aria-label={`${nazevPrechodu(zastavka.stav, na, zastavka.druh)} — ${prechod(na, zastavka.druh).popis}`}
              >
                {nazevPrechodu(zastavka.stav, na, zastavka.druh)}
              </button>
            </form>
          ))}

          {zverejnit && (
            <form action={publikaceAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zastavka.slug} />
              <input type="hidden" name="nazev" value={zastavka.nazev} />
              <input type="hidden" name="publikovano" value="ano" />
              <input type="hidden" name="zpet" value={zpet} />
              <button type="submit" title="Objeví se v kalendáři na webu i s tím, v jakém je stavu.">
                Zveřejnit
              </button>
            </form>
          )}
        </div>
      )}

      {maOkno && (
        <Link className="otevrit" href={`/sprava/${serie}/zavod/${zastavka.slug}`}>
          Otevřít regatu →
        </Link>
      )}

      {/* Akce okno nemá, takže její kroky zpět zůstávají na kartě — týmž
          oddílem jako v okně regaty, ať se dvě podoby téhož nerozejdou. */}
      {akce && (
        <StavRegaty
          serie={serie}
          zastavka={zastavka}
          skryta={{ zpet }}
          stavAkce={stavAkce}
          publikaceAkce={publikaceAkce}
        />
      )}

      {zastavka.smiUpravit && (
        <details className="uprava" id={`termin-${zastavka.slug}`} open={!!chyba}>
          <summary>Upravit termín a údaje</summary>
          {chyba && (
            <p className="hlaska chyba" role="alert">
              {chyba.text}
            </p>
          )}
          <form action={ulozAkce} className="formular dvojice">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zastavka.slug} />
            <input type="hidden" name="zpet" value={zpet} />
            <Pole zastavka={zastavka} akce={akce} rozepsane={chyba?.pole} />
            <button type="submit">Uložit</button>
            {zastavka.stav !== "Planovany" && (
              <p className="poznamka">
                Posun termínu si zapamatuje ten původní — lidé se na něj chystali.
              </p>
            )}
          </form>
        </details>
      )}
    </div>
  );
}

/** Věta po zápisu. Skládá se tady, protože jména regat zná stránka, ne akce. */
function hotovo(stav: string, co?: string, nastav?: StavZavodu, druh?: DruhZastavky) {
  const akce = druh === "Akce";
  // Jméno nese i to podstatné jméno: věty níž jsou v ženském rodě podle
  // „regaty", ale jména regat mají rod svůj — bez něj vyjde „Jarní vítr"
  // uložena (zkouška ovládání, 9. 10. 2026).
  const druhNazev = akce ? "Akce" : "Regata";
  const jmeno = co ? `${druhNazev} „${co}"` : druhNazev;

  switch (stav) {
    case "zalozeno":
      return akce
        ? `${jmeno} je mezi komunitními akcemi. Veřejnost ji zatím nevidí.`
        : `${jmeno} je v předběžném kalendáři. Veřejnost ji zatím nevidí.`;
    case "ulozeno":
      return `${jmeno} uložena.`;
    case "prepnuto":
      return nastav === "Zruseny" && !akce
        ? `${jmeno} zrušena. Do poháru se nepočítá.`
        : `${jmeno} — ${prechod(nastav ?? "Planovany", druh).popis}`;
    case "venku":
      return `${jmeno} je v kalendáři na webu.`;
    case "stazeno":
      return `${jmeno} z webu zmizela. Stav regaty se tím nezměnil.`;
    case "rocnikVenku":
      return "Ročník je venku. Veřejné stránky ho zase ukazují.";
    case "rocnikSkryty":
      return "Ročník je skrytý. Veřejné stránky neukazují ani jeho regaty a výsledky.";
    default:
      return "Hotovo.";
  }
}

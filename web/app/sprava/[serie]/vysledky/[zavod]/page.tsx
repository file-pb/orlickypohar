import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { Stav } from "@/app/stav";
import { Vypadek } from "@/app/vypadek";
import { nactiRozjizdky, type StavVysledku } from "@/lib/vysledky";
import { nactiPrvky, nactiTrate, type TratNaVyber } from "@/lib/trat";
import { cislaTrati } from "@/lib/karta-rozjizdky";
import { skupinyTrati } from "@/lib/nahled-trati";
import { prvekNaMapu } from "@/app/nahled-trati";
import type { PrvekNaMape } from "@/app/mapka-trati";
import { nactiTrat } from "@/lib/boje";
import type { DlazdiceTrati } from "./vyber-trati";
import { nactiJa } from "@/lib/ja";
import { prava, smi } from "@/lib/co-smim";
import { dataTrackeru, PanelTrackeru } from "../../tracker/[zavod]/panel";
import { oknoRegaty } from "@/lib/okno-regaty";
import { pridejRozjizdkuAkce } from "../akce";
import { potvrzeniPrepnuti } from "@/lib/potvrzeni-stavu";
import { nactiUznani } from "@/lib/uznani";
import { IKONA_KDO, KartaRozjizdky, Osa, obrazRozjizdky } from "./karta";
import { I, SpriteIkon } from "@/app/sprava/ikony";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Výsledky regaty — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<{
    /** Co se povedlo v oddílu „Stav regaty" v patě okna. */
    regata?: string;
    chyba?: string;
    stav?: string;
    cislo?: string;
    nastav?: StavVysledku;
    /** Ze kterého stavu se přepínalo — „zpátky ve hře" není „otevřená k opravě". */
    ze?: string;
    revize?: string;
    /** Druhé klepnutí uznání: `souhrn`. */
    uznat?: string;
    /** Po odmítnutém prázdném vlastním důvodu zkrácení. */
    jiny?: string;
    /** Po odmítnutém vzetí uznání zpět — rozbalit ho znovu. */
    zpet?: string;
    /** Zápis protestu: rozjížďka vybraná v kroku 1. */
    protest?: string;
    /** Výběr trati: trať otevřená zblízka v kartě rozjížďky `cislo`. */
    nahled?: string;
  }>;
};

/**
 * Workflow výsledků jedné regaty.
 *
 * <b>Celé serverové a bez javascriptu</b>, stejně jako zbytek administrace.
 * Nabídku kroků posílá API v každém řádku — pravidla přechodů i oprávnění
 * žijí na serveru a druhá kopie tady by se při první změně rozešla.
 */
export default async function VysledkyZastavky({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;

  // Tratě jen kvůli ukazateli u rozjížďky. Vlastní volání schválně: když
  // selže, ukazatel prostě nic netvrdí a zbytek obrazovky jede dál —
  // workflow výsledků na trati nestojí.
  // Uznání má vlastní volání, a výpadek ho nesmí přenést na obrazovku:
  // bez bloku se dá dál zapisovat, bez karet ne.
  const [{ stav, data: prehled }, trate, { ja }, { data: uznani }] = await Promise.all([
    nactiRozjizdky(serie, zavod),
    nactiTrate(serie, zavod),
    nactiJa(),
    nactiUznani(serie, zavod),
  ]);
  const uznana = uznani?.uznano ?? false;
  // Den skončil: odjetá regata, nebo uznání hlásí „Regata skončila“.
  const poPristavu =
    prehled?.stavZavodu === "Odjety" || !!uznani?.podminky?.some((p) => p.kod === "skoncila" && p.splnena);

  // <b>Živé polohy mají vlastní podmínku, a užší</b> (oponentura, 24. 10.
  // 2026). Čtení výsledků je otázka na celý ročník —
  // `VysledkyEndpoints.PohledAsync` se ptá jen na `SerieId` a pouští
  // i pořadatele jediné zastávky, kterého pak na cizí regatě omezují
  // příznaky v řádcích. Polohy chtějí pořadatele **té** regaty, nebo
  // rozhodčího (`PolohyEndpoints.SmiAsync`). Půjčit si sem podmínku od
  // výsledků znamenalo nakreslit panel i tomu, komu API polohy odmítne —
  // a protože `nactiPrvky` vrací na 403 prázdno, vyšlo odmítnutí jako věta
  // „trať nemá dva prvky" u trati, která má tři (změřeno).
  //
  // Panel je přídavek k zápisu, takže se kdo na něj nemá rovnou nekreslí;
  // věta by na téhle obrazovce odpovídala na otázku, kterou si nikdo
  // nepoložil. Vlastní stránka trackeru odmítnutí říká slovy — tam se
  // člověk na polohy ptal.
  //
  // Vlastní volání schválně: výpadek trackeru nesmí vzít celou obrazovku
  // (`dataTrackeru` vrací prázdno, ne výjimku). `nactiJa` je v rámci
  // požadavku cachované, takže tohle čekání nic nestojí.
  const smiPolohy =
    smi(prava(ja), { role: "Organizator", serie, zavod }) ||
    smi(prava(ja), { role: "Rozhodci", serie });
  // Jen od prezence do uznání (LV-17): po uznání by mapa svítila starými stavy.
  const tracker = smiPolohy && (await oknoRegaty(serie, zavod)).vidi ? await dataTrackeru(serie, zavod) : null;
  // „Trať N" jako v editoru bójí.
  const cislaTrat = cislaTrati((trate ?? []).map((t) => t.id));
  // `null` je výpadek čtení, ne „žádné tratě" (viz `nactiTrate`). Pro
  // odvozené seznamy se chová jako prázdno; u výběru trati se ale musí
  // poznat, jinak by řádek tvrdil „bez trati" o rozjížďce, která ji má.
  const seznamTrati = trate ?? [];
  // Trať podle čísla rozjížďky. Karta potřebuje celou, ne jen příznak:
  // stav, id pro odkaz a jestli ji smí rozhodčí přijmout.
  const podleRozjizdky = new Map<number, TratNaVyber>();
  for (const t of trate ?? []) if (t.cisloRozjizdky !== null) podleRozjizdky.set(t.cisloRozjizdky, t);

  const sTrati = new Set(
    seznamTrati.map((t) => t.cisloRozjizdky).filter((c): c is number => c !== null),
  );


  // Které rozjížďky jedou totéž co která. Počítá se z otisku předpisu,
  // takže jakmile se jedna trať upraví, dvojice se rozpadne — a právě to
  // má ta věta u rozjížďky říct (Filip, 15. 10. 2026: „to samé můžeme dát
  // do rozjížďky malou info poznámku, že má stejnou trať jako vedlejší").
  const stejnaTrat = new Map<number, number[]>();
  for (const t of seznamTrati) {
    if (t.otisk === null || t.cisloRozjizdky === null) continue;
    const shodne = seznamTrati
      .filter((x) => x.otisk === t.otisk && x.cisloRozjizdky !== null && x.id !== t.id)
      .map((x) => x.cisloRozjizdky!)
      .sort((a, b) => a - b);
    if (shodne.length > 0) stejnaTrat.set(t.cisloRozjizdky, shodne);
  }

  // Postavené tratě na výběr. <b>Prázdná se nenabízí</b>: vybrat trať
  // bez prvků znamená nevybrat nic a jen si vyrobit druhou prázdnou.
  // Stejný předpis je jedna dlaždice (`skupinyTrati`). Bóje a prvky pro
  // mapky se čtou, jen když některá rozjížďka trať opravdu vybírá.
  // Prvky se čtou i pro přiřazené tratě: údaj „Trať N" v kartě nese malou
  // mapku (Filip, 10. 12. 2026), aby bylo vidět, kterou trať rozjížďka jede,
  // bez otevírání editoru. Stejný předpis je jedno čtení.
  const vybiraSe = (prehled?.rozjizdky ?? []).some((r) => !podleRozjizdky.has(r.cislo) && r.stav !== "Dokoncena");
  const skupiny = trate === null ? [] : skupinyTrati(trate.filter((t) => t.pocetPrvku > 0));
  const [boje, prvkySkupin] = (vybiraSe || podleRozjizdky.size > 0) && skupiny.length > 0
    ? await Promise.all([
        nactiTrat(serie, zavod).then((v) => v.trat ?? []),
        Promise.all(skupiny.map((g) => nactiPrvky(serie, zavod, g.za.id))),
      ])
    : [[], []];
  const naVyber: DlazdiceTrati[] | null = trate === null
    ? null
    : skupiny.map((g, i) => ({
        id: g.za.id,
        cisla: g.clenove.map((t) => cislaTrat.get(t.id) ?? 0).sort((a, b) => a - b),
        rozjizdky: g.clenove
          .map((t) => t.cisloRozjizdky)
          .filter((c): c is number => c !== null)
          .sort((a, b) => a - b),
        stav: g.za.stav,
        pocetPrvku: g.za.pocetPrvku,
        prvky: prvkySkupin[i] ?? [],
        naMape: (prvkySkupin[i] ?? []).map((p) => prvekNaMapu(p, boje)),
      }));
  const mapkaTrati = new Map<number, PrvekNaMape[]>();
  skupiny.forEach((g, i) => {
    const naMape = (prvkySkupin[i] ?? []).map((p) => prvekNaMapu(p, boje));
    for (const t of g.clenove) mapkaTrati.set(t.id, naMape);
  });
  const nahled = zpravy.nahled && /^\d+$/.test(zpravy.nahled) ? Number(zpravy.nahled) : undefined;

  // Výpadek nesmí spolknout výsledek zápisu.
  if (stav === "vypadek")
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

  if (stav === "neni") notFound();

  const hlava = (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod),
          { text: "Výsledky" },
        ])}
      />
      <h1>Výsledky regaty</h1>
    </>
  );

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu výsledků se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/vysledky/${zavod}`)}>přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href={prihlaseniZpet(`/sprava/${serie}/vysledky/${zavod}`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          K výsledkům téhle regaty nemáš přístup. <Link href="/napoveda#vysledky">Kdo co smí</Link>.
        </p>
      </>
    );

  // <b>Regata se může táhnout přes dva dny</b> (Filip, 16. 11. 2026):
  // nejen 24hodinovka, ale i okruhová nebo dálková, podle toho, jak je
  // naplánovaná. Okruhová jich přitom podle počasí odjede klidně šest.
  // Pak samotná hodina u rozjížďky neřekne, co bylo včera a co se jede
  // teď — a kdo přijde druhý den dopsat zápis, nepozná to odnikud.
  // U jednodenní regaty by datum u každého řádku jen překáželo, takže
  // se přidává, teprve když se dny doopravdy liší.
  const dny = new Set(
    prehled.rozjizdky
      .map((r) => r.startV)
      .filter((v): v is string => v !== null)
      .map((v) => new Date(v).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" })),
  );
  const vicDnu = dny.size > 1;
  const jenCte =
    !smiPolohy &&
    !prehled.smiPridatRozjizdku &&
    !prehled.rozjizdky.some(
      (r) =>
        r.smiZapisovat ||
        r.smiPublikovat ||
        r.smiDoPoharu ||
        r.smiZkratitLhutu ||
        r.mozneStavy.length > 0,
    );
  // Kvůli minutám u rozjížďky, která jede, a čárce „teď" na ose lhůty.
  const ted = Date.now();
  // Úkony nad jednou rozjížďkou se vracejí na její kartu (`#rozjizdka-N`)
  // a hláška stojí v ní. Protest a uznání mají své místo dole.
  const potvrzeni =
    zpravy.stav === "prepnuto"
      ? potvrzeniPrepnuti(
          zpravy.cislo ? `${zpravy.cislo}. rozjížďka` : "Rozjížďka",
          zpravy.nastav,
          zpravy.ze,
          prehled.rozjizdky.find((r) => String(r.cislo) === zpravy.cislo),
        )
      : hotovo(zpravy.stav ?? "", zpravy.cislo);
  const hlaskaKarty =
    zpravy.cislo && (zpravy.chyba || (zpravy.stav && zpravy.stav !== "protest"))
      ? zpravy.chyba
        ? { text: zpravy.chyba, chyba: true }
        : { text: potvrzeni, chyba: false }
      : null;

  return (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod, prehled.zavodNazev),
          { text: "Výsledky" },
        ])}
      />
      {/* Pruh stojí hned pod drobečky, nadpis až za ním (Filip, 29. 10.
          2026). Je to navigace, ne obsah — a drobeček s dlaždicí tak drží
          při sobě to, co obojí říká: kde jsem.
          Odkaz „přihlášené lodě →" z podtitulku odešel: pruh na ně vede taky
          a dvě cesty k témuž na jedné obrazovce se čtou jako dvě různé věci. */}
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="vysledky" />
      <NadpisUkonu
        serie={serie}
        zavod={zavod}
        ukon="vysledky"
        regata={prehled.zavodNazev}
        podtitulek={
          <>
            {prehled.serieNazev} <Stav stav={prehled.stavZavodu} />
          </>
        }
      />

      {/* Nepublikovaná regata schová i publikovanou rozjížďku — veřejně
          neexistuje. Bez téhle věty by správce pouštěl čísla ven a divil se,
          že na webu nejsou. */}
      {!prehled.zavodPublikovan && (
        <p className="hlaska" role="status">
          Regata není zveřejněná — výsledky veřejnost neuvidí. Zveřejníš ji dole,
          v oddílu <a href="#stav-regaty">Stav regaty</a>.
        </p>
      )}

      {/* Kdo tu nemá roli, dřív viděl holý seznam bez úkonů a bez slova
          proč — a „nesmím" od „rozbilo se" nerozliší (revize webu,
          7-psycholog nález 5). Věta jen tam, kde to platí doopravdy: žádná
          role na téhle regatě a ani jeden úkon, který by API nabídlo. */}
      {jenCte && (
        <p className="hlaska" role="status">
          Tady jen čteš — výsledky téhle regaty zapisuje její pořadatel
          a rozhodčí ročníku.
        </p>
      )}

      {zpravy.chyba && !hlaskaKarty && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav && !zpravy.chyba && !hlaskaKarty && (
        <p className="hlaska hotovo" role="status">
          {potvrzeni}
        </p>
      )}

      <SpriteIkon />

      {prehled.rozjizdky.length === 0 ? (
        <p className="prazdno">
          Regata zatím nemá jedinou rozjížďku.{" "}
          {prehled.smiPridatRozjizdku ? (
            "Přidej první a rovnou do ní zapiš výsledky."
          ) : (
            <>
              Přidá ji pořadatel nebo rozhodčí, až bude regata vypsaná v dlaždici{" "}
              <Link href={`/sprava/${serie}/vypsani/${zavod}`}>Vypsání závodu</Link>.
            </>
          )}
        </p>
      ) : (
        <>
          {/* <b>Schéma regaty na telefonu</b>: každá rozjížďka jedním
              řádkem s malou osou a ikonou toho, na koho se čeká. Na široké
              obrazovce ho dělá seznam sám, osy tam padnou pod sebe. */}
          <nav className="rz-schema" aria-label="Schéma regaty">
            {prehled.rozjizdky.map((r) => {
              const obraz = obrazRozjizdky(r, podleRozjizdky.has(r.cislo), uznana, poPristavu);
              return (
                <a key={r.cislo} href={`#rozjizdka-${r.cislo}`} className="rz-radek">
                  <span className={`rz-pan${r.stav === "Probiha" ? " jede" : ""}`}>{r.cislo}</span>
                  <Osa obraz={obraz} mini />
                  <span className={`rz-kdo-mini ${obraz.tah.kdo}`} title={obraz.tah.nadpis}>
                    <I n={IKONA_KDO[obraz.tah.kdo]} />
                  </span>
                </a>
              );
            })}
          </nav>

          {/* <b>Jedna rozjížďka na řádek</b> (Filip, 7. 12. 2026). Osy
              padnou pod sebe a seznam je sám schématem regaty; řádky se
              svádějí do brány uznání pod nimi. */}
          <ol className="rz-seznam">
            {prehled.rozjizdky.map((r) => (
              <li key={r.cislo} id={`rozjizdka-${r.cislo}`}>
                <KartaRozjizdky
                  serie={serie}
                  zavod={zavod}
                  rozjizdka={r}
                  uznana={uznana}
                  poPristavu={poPristavu}
                  otevriRevizi={zpravy.revize === String(r.cislo)}
                  trat={podleRozjizdky.get(r.cislo)}
                  cisloTrati={(() => {
                    const t = podleRozjizdky.get(r.cislo);
                    return t ? cislaTrat.get(t.id) : undefined;
                  })()}
                  mapkaTrati={(() => {
                    const t = podleRozjizdky.get(r.cislo);
                    return t ? mapkaTrati.get(t.id) : undefined;
                  })()}
                  stejnaTrat={stejnaTrat.get(r.cislo) ?? []}
                  naVyber={naVyber}
                  nahled={zpravy.cislo === String(r.cislo) ? nahled : undefined}
                  vicDnu={vicDnu}
                  smiOhlasit={prehled.smiPridatRozjizdku}
                  ted={ted}
                  hlaska={hlaskaKarty && zpravy.cislo === String(r.cislo) ? hlaskaKarty : undefined}
                />
              </li>
            ))}
            {prehled.smiPridatRozjizdku && !uznana && (
              <li>
                <NovaRozjizdka serie={serie} zavod={zavod} cislo={Math.max(0, ...prehled.rozjizdky.map((r) => r.cislo)) + 1} />
              </li>
            )}
          </ol>
        </>
      )}

      {prehled.rozjizdky.length === 0 && prehled.smiPridatRozjizdku && (
        <NovaRozjizdka serie={serie} zavod={zavod} cislo={1} />
      )}

      {/* <b>Brána uznání bydlí v Dni regaty</b>, kroku 13 (Filip,
          10. 12. 2026). Tady zůstává jen cesta k ní — kdo zamkl poslední
          rozjížďku, má uznání o krok dál. */}
      {prehled.rozjizdky.length > 0 && (
        <p className="odkaz-na-den">
          <Link className="tlacitko" href={`/sprava/${serie}/zavod/${zavod}#uznani`}>
            {uznana || prehled.protestyZapnute === false
              ? "Uznání regaty v Dni regaty"
              : "Uznání a protesty v Dni regaty"}
          </Link>
        </p>
      )}

      {/* <b>Kdo zapisuje cíl, chce vědět, kdo je ještě na vodě</b> (Filip,
          24. 10. 2026). Je to tatáž osoba ve stejnou chvíli, takže mapa
          patří sem, ne o obrazovku vedle. Stojí dole, protože zápis je
          důvod, proč sem člověk přišel; mapa je k němu kontext.

          Mimo závod se kreslí jen řádek s odkazem (`jenOdkazKdyzNic`):
          prázdná mapa by byla velká díra, která nic neříká, a klientská
          část by se každých pět vteřin ptala na nic. Mapa se objeví při
          příštím načtení stránky — a při zápisu se stránka překresluje po
          každé akci, takže v praxi hned.

          Obal nepotřebuje: `.nacrt` je v obsahovém sloupci mřížka mapa +
          žebříček a pod 900 px se skládá pod sebe. Celou šířku si bere jen
          vlastní stránka trackeru (`.tracker-strana`). */}
      {tracker && (
        <>
          <h2>Kdo je na vodě</h2>
          <PanelTrackeru serie={serie} zavod={zavod} data={tracker} jenOdkazKdyzNic />
        </>
      )}

      <PataRegaty serie={serie} zavod={zavod} usek="vysledky" hlaseni={zpravy.regata} />
    </>
  );
}

/**
 * Další rozjížďka: čárkovaná dlaždice s číslem, které dostane, a dvě cesty —
 * na vodě rovnou cílová obrazovka, doma přepis z papíru.
 */
function NovaRozjizdka({ serie, zavod, cislo }: { serie: string; zavod: string; cislo: number }) {
  return (
    <form action={pridejRozjizdkuAkce} className="rz-karta rz-nova">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <div className="rz-dl rz-dl-nova" aria-hidden="true">
        <span className="rz-dl-st">nová</span>
        <span className="rz-dl-cis">+</span>
        <span className="rz-dl-cas">{cislo}.</span>
      </div>
      <div className="rz-nova-t">
        <b>Další rozjížďka</b>
        <label>
          <input type="checkbox" name="doSerie" value="ano" defaultChecked /> do poháru
        </label>
      </div>
      <div className="rz-nova-b">
        <button type="submit" name="kam" value="cil" className="rz-btn" title="Na vodě: rovnou klepat dojezdy.">
          <I n="cil" /> Na vodě · cílová obrazovka
        </button>
        <button type="submit" name="kam" value="formular" className="rz-btn sek" title="Doma: přepsat dojezdy z papíru.">
          <I n="papir" /> Z papíru
        </button>
      </div>
      {/* <b>Připravit předem</b> (Filip, 10. 12. 2026): rozjížďka se založí
          a posádky uvidí, kdy zhruba se začne. Čas je jen orientační, rozhodčí
          ho zpřesní; start řídí appka. */}
      <div className="rz-nova-p">
        <label>
          Kdy zhruba
          <input type="datetime-local" name="orientacni" />
        </label>
        <button type="submit" name="kam" value="pripravit" className="rz-btn sek" title="Předem: posádky uvidí orientační čas.">
          <I n="hodiny" /> Připravit
        </button>
      </div>
    </form>
  );
}

/** Věta po zápisu. Skládá se tady, protože akce zná jen čísla a slugy. */
function hotovo(stav: string, cislo?: string) {
  const kdo = cislo ? `${cislo}. rozjížďka` : "Rozjížďka";

  switch (stav) {
    case "protest":
      return `${kdo}: rozhodnutí protestu je v zápisu. Rozjížďku zamkne uznání.`;
    case "pripravena":
      return `${kdo} je připravená s orientačním časem. Start řídí appka.`;
    case "pripravenaBezCasu":
      return `${kdo} je připravená. Orientační čas jde říct v Dalších úkonech.`;
    case "orientacni":
      return `${kdo}: orientační čas je uložený.`;
    case "orientacniSmazan":
      return `${kdo}: orientační čas je smazaný.`;
    case "vPoharu":
      return `${kdo} se počítá do poháru.`;
    case "mimoPohar":
      return `${kdo} je mimo pohár. Do výsledku regaty se počítá dál.`;
    case "trat-prirazena":
      return `${kdo} má trať.`;
    case "trat-odpojena":
      return `${kdo} je bez trati. Trať zůstala k výběru.`;
    case "trat-prijeti":
      return "Trať je schválená.";
    case "trat-vraceni":
      return "Trať je vrácená stavitelům.";
    case "uznano":
      return "Výsledky regaty jsou uznané. Počítají se do poháru a závodníkům odešlo upozornění.";
    case "poznamka":
      return "Věta pro veřejnost je uložená. Ukáže se nad předběžnými výsledky.";
    case "poznamkaSmazana":
      return "Věta pro veřejnost je smazaná.";
    case "vzatoZpet":
      return "Uznání je vzaté zpět. V poháru do nového uznání platí naposled uznané výsledky.";
    default:
      return "Hotovo.";
  }
}

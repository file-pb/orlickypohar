import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { CisloRozjizdky, Stav } from "@/app/stav";
import { Vypadek } from "@/app/vypadek";
import {
  krokZe,
  STAVY,
  nactiRozjizdky,
  nazevStavu,
  type RozjizdkaRadek,
  type StavVysledku,
} from "@/lib/vysledky";
import { NAZVY_STAVU, nactiTrate, type TratNaVyber } from "@/lib/trat";
import { krokVpred } from "@/lib/workflow";
import { nactiJa } from "@/lib/ja";
import { prava, smi } from "@/lib/co-smim";
import { dataTrackeru, PanelTrackeru } from "../../tracker/[zavod]/panel";
import {
  poharAkce,
  pridejRozjizdkuAkce,
  publikaceAkce,
  novaTratAkce,
  odpojTratAkce,
  stavAkce,
  stavTratiURozjizdkyAkce,
  tratRozjizdceAkce,
  zkraceniLhutyAkce,
} from "../akce";
import { mistniZOkamziku } from "@/lib/cas-praha";
import { StejnaTrat } from "@/app/sprava/stejna-trat";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";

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
    revize?: string;
    lhuta?: string;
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
  const [{ stav, data: prehled }, trate, { ja }] = await Promise.all([
    nactiRozjizdky(serie, zavod),
    nactiTrate(serie, zavod),
    nactiJa(),
  ]);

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
  const tracker = smiPolohy ? await dataTrackeru(serie, zavod) : null;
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
  const naVyber = trate === null
    ? null
    : trate
    .filter((t) => t.pocetPrvku > 0)
    .map((t) => ({
      id: t.id,
      popis:
        (t.cisloRozjizdky ? `jako ${t.cisloRozjizdky}. rozjížďka` : "zatím bez rozjížďky") +
        ` — ${t.pocetPrvku === 1 ? "1 prvek" : `${t.pocetPrvku} prvků`}, ${NAZVY_STAVU[t.stav]}`,
    }));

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
          Na správu výsledků se musíš <Link href="/prihlaseni">přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href="/prihlaseni">Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          K výsledkům téhle regaty nemáš přístup. Zapisuje je její pořadatel,
          ověřuje a schvaluje rozhodčí ročníku —{" "}
          <Link href="/napoveda#vysledky">který krok komu patří</Link>.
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
          Regata sama není zveřejněná, takže veřejnost neuvidí ani výsledky,
          které pustíš ven. Zveřejnit ji jde{" "}
          <Link href={`/sprava/${serie}/kalendar`}>v kalendáři</Link>.
        </p>
      )}

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {hotovo(zpravy.stav, zpravy.cislo, zpravy.nastav)}
        </p>
      )}

      {prehled.rozjizdky.length === 0 ? (
        <p className="prazdno">
          Regata zatím nemá jedinou rozjížďku.{" "}
          {prehled.smiPridatRozjizdku ? (
            "Přidej první a rovnou do ní zapiš výsledky."
          ) : (
            <>
              Přidat ji může pořadatel regaty nebo rozhodčí ročníku, jakmile je
              závod vypsaný —
              vypisuje se v{" "}
              <Link href={`/sprava/${serie}/kalendar`}>kalendáři</Link>.
            </>
          )}
        </p>
      ) : (
        <ul className="seznam">
          {prehled.rozjizdky.map((r) => (
            <li key={r.cislo}>
              <Rozjizdka
                serie={serie}
                zavod={zavod}
                rozjizdka={r}
                otevriRevizi={zpravy.revize === String(r.cislo)}
                otevriLhutu={zpravy.lhuta === String(r.cislo)}
                trat={podleRozjizdky.get(r.cislo)}
                stejnaTrat={stejnaTrat.get(r.cislo) ?? []}
                naVyber={naVyber}
                vicDnu={vicDnu}
              />
            </li>
          ))}
        </ul>
      )}

      {prehled.smiPridatRozjizdku && (
        <form action={pridejRozjizdkuAkce} className="pridat">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <label className="zaskrtnuti">
            <input type="checkbox" name="doSerie" value="ano" defaultChecked /> do poháru
          </label>
          {/* Na vodě rovnou cílová obrazovka, doma formulář z papíru. */}
          <button type="submit" name="kam" value="cil">
            Nová rozjížďka — cílová obrazovka
          </button>
          <button type="submit" name="kam" value="formular">
            Nová rozjížďka — přepis z papíru
          </button>
        </form>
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

function Rozjizdka({
  serie,
  zavod,
  rozjizdka,
  otevriRevizi,
  otevriLhutu,
  trat,
  stejnaTrat,
  naVyber,
  vicDnu,
}: {
  serie: string;
  zavod: string;
  rozjizdka: RozjizdkaRadek;
  otevriRevizi: boolean;
  /** Rozbalit zkrácení lhůty? Po odmítnutém pokusu, aby text nebyl pryč. */
  otevriLhutu: boolean;
  /** Trať rozjížďky, nebo `undefined`. */
  trat?: TratNaVyber;
  /** Čísla rozjížděk, které jedou totéž. Prázdné, když je trať jedinečná. */
  stejnaTrat: number[];
  /** Postavené tratě regaty na výběr. */
  naVyber: { id: number; popis: string }[] | null;
  /** Táhne se regata přes víc dní? Pak se u startu píše i den. */
  vicDnu: boolean;
}) {
  const skryta = ["Navrzeno", "Schvaleno"] as const;

  // Krok, na který se čeká — ten jediný dostane váhu.
  const naVpred = krokVpred(rozjizdka.stavVysledku, rozjizdka.mozneStavy);
  const vpred = naVpred ? { na: naVpred, ...krokZe(rozjizdka.stavVysledku, naVpred) } : null;
  // <b>Čeká podpis na protestní lhůtu?</b> Rozhoduje server (vydává
  // `protestniLimit` a `limitUplynul`), stránka se jen řídí tím, co
  // dostala — druhý výpočet v prohlížeči by se s tím rozešel.
  const cekaNaLhutu =
    vpred?.na === "Schvaleno" && !!rozjizdka.protestniLimit && !rozjizdka.limitUplynul;
  // Zbyde po vyzdvižení hlavního kroku ještě něco do rozbalovače?
  const maDalsiUkony =
    rozjizdka.mozneStavy.some(
      (na) => na !== "KRevizi" && na !== "Eliminovano" && na !== naVpred,
    ) ||
    rozjizdka.smiDoPoharu ||
    rozjizdka.smiPublikovat;

  return (
    <div className="karta">
      <div className="nazev">
        {/* <b>Číslo nese stav rozjížďky</b>, štítek za ním stav zápisu —
            dvě různé otázky. „Jede se" je o vodě, „ověřeno" o tom, kdo za
            čísla ručí. Na tabuli se první z nich pozná z druhého konce
            hospody, ve správě se do 27. 10. 2026 nepoznala vůbec. */}
        <CisloRozjizdky cislo={rozjizdka.cislo} stav={rozjizdka.stav} />
        <span className={`stitek vysledek-${rozjizdka.stavVysledku.toLowerCase()}`}>
          {nazevStavu(rozjizdka.stavVysledku)}
        </span>
        {rozjizdka.publikovano ? (
          <span className="stitek venku">venku</span>
        ) : (
          <span className="stitek neverejne">nezveřejněno</span>
        )}
        {/* Že se rozjížďka nepočítá do poháru, je něco jiného než že
            neplatí — u Izolepy je to běh pro míčky z kopce. */}
        {!rozjizdka.doSerie && <span className="stitek">mimo pohár</span>}
        {/* Papír z cíle je doklad k číslům. Rozhodčí, který zápis ověřuje,
            potřebuje vidět, jestli u něj je, ještě než ho otevře. */}
        {rozjizdka.maPapir && (
          <span className="stitek" title="U zápisu je fotka papíru z cíle">
            papír
          </span>
        )}
      </div>

      <div className="detail">
        {/* <b>Kdy se jela</b> — čas startu posílá API v řádku od začátku
            (`RozjizdkaSpravaRadek.startV`), obrazovka ho do 16. 11. 2026
            nevypisovala vůbec. U šesti rozjížděk ve dvou dnech je to
            jediné, čím se od sebe liší; číslo rozjížďky den neprozradí. */}
        {rozjizdka.startV && (
          <>
            start {zacatek(rozjizdka.startV, vicDnu)}
            {" · "}
          </>
        )}
        {rozjizdka.pocetVysledku === 0
          ? "zatím bez zapsaných výsledků"
          : `${rozjizdka.pocetVysledku} zapsaných výsledků`}
        {" · "}
        {/* <b>Jen to říká, nenastavuje</b> (Filip, 10. 10. 2026). Trať se
            přiřazuje u bójí; druhé místo, kde by to šlo nastavit, by se
            s tím prvním dřív nebo později rozešlo. Bez téhle věty ale nic
            nepřipomene, že nově založená rozjížďka trať nemá — zjistilo
            by se to až u vody. */}
        <TratRozjizdky
          serie={serie}
          zavod={zavod}
          rozjizdka={rozjizdka}
          trat={trat}
          stejnaTrat={stejnaTrat}
          naVyber={naVyber}
        />
        {" · "}
        {/* Zápis vidí i ten, kdo ho nemění — rozhodčí ověřuje právě tohle. */}
        <Link href={`/sprava/${serie}/vysledky/${zavod}/${rozjizdka.cislo}`}>
          {rozjizdka.smiZapisovat ? "zapsat výsledky" : "zobrazit zápis"}
        </Link>
        {rozjizdka.smiZapisovat && (
          <>
            {" · "}
            <Link href={`/sprava/${serie}/vysledky/${zavod}/${rozjizdka.cislo}/cil`}>cílová obrazovka</Link>
          </>
        )}
      </div>

      {/* Důvod revize zůstává u rozjížďky i potom, co se vrátí do návrhu —
          kdo zápis opravuje, potřebuje ho vidět právě tehdy. */}
      {rozjizdka.duvodRevize && (
        <p className="duvod">
          <b>K revizi:</b> {rozjizdka.duvodRevize}
          {/* <b>Co bude dál, musí stát u důvodu</b> (Filip, 20. 10. 2026).
              Důvod sám říká, co je špatně, ne kudy ven — a ven vede jediná
              cesta, přes odemčení zápisu. Jen dokud je rozjížďka v revizi:
              po opravě by tahle věta překážela, důvod zůstává. */}
          {rozjizdka.stavVysledku === "KRevizi" && (
            <span className="dal">
              {" "}
              Zápis je zamčený. Otevři ho k opravě, pak projde ověřením
              a schválením znovu.
            </span>
          )}
        </p>
      )}

      {/* <b>Protestní časový limit</b> (ZPJ 60.3(b), nález K2). Od
          22. 11. 2026 <b>drží podpis</b> — Filip: *„dvě hodiny jsou v poho,
          klidně."* Do té doby to byla jen věta a stálo u ní, že aplikace
          o protestech neví, takže nehlídá. Pořád o nich neví: tohle nehlídá,
          že je čisto, hlídá uplynutí lhůty na podání. Rozhodčí tím
          nedostane jistotu, dostane čas. Rozjížďka, ze které nikdo
          nedokončil, nečeká — není od čeho měřit. */}
      {rozjizdka.protestniLimit && !rozjizdka.limitUplynul && (
        <p className="poznamka">
          <b>Protestní limit běží</b> do{" "}
          {/* <b>Bez `timeZone` tu stál čas serveru</b>, a ten jede v UTC —
              `deploy/docker-compose.yml` žádné `TZ` nenastavuje —, takže
              se limit v létě ukazoval o dvě hodiny dřív, než doopravdy
              uplyne. Zbytek webu píše `Europe/Prague` všude. */}
          {new Date(rozjizdka.protestniLimit).toLocaleTimeString("cs-CZ", {
            timeZone: "Europe/Prague",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          — {rozjizdka.lhutaZkracena ? "zkrácená lhůta" : "dvě hodiny po dojezdu poslední lodi"}{" "}
          (ZPJ 60.3(b)). Do té doby <b>podepsat nejde</b>. Že nikdo
          neprotestoval, aplikace neví; hlídá jen to, že lhůta na podání
          ještě běží.
        </p>
      )}

      {/* <b>Zkrácení zůstává napsané i po podpisu.</b> Je to úkon, který
          závodníkům ubral čas z pravidla, takže se nemá kam vytratit —
          „lhůta uplynula" by za měsíc nikomu neřeklo, že uplynula dřív,
          než měla. Vlastní odstavec proto, že limit sám se po podpisu
          přestane kreslit. */}
      {rozjizdka.lhutaZkracena && (
        <p className="poznamka">
          <b>Protestní lhůta byla zkrácena</b>
          {rozjizdka.protestniLimit && (
            <>
              {" "}
              na{" "}
              {new Date(rozjizdka.protestniLimit).toLocaleString("cs-CZ", {
                timeZone: "Europe/Prague",
                day: "numeric",
                month: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </>
          )}
          {rozjizdka.duvodZkraceniLhuty ? `: ${rozjizdka.duvodZkraceniLhuty}` : "."}
        </p>
      )}

      {/* <b>Zkrátit lhůtu jde jen na výslovný pokyn</b> (Filip,
          22. 11. 2026: *„tu bych umožnil zkrátit, ale jen na výslovný
          pokyn"*). Proto je to rozbalovač s povinným důvodem, ne tlačítko
          vedle podpisu: dvě hodiny z ZPJ 60.3(b) jsou čas závodníků na
          protest a kdo jim ho ubere, má to podepsané svým jménem.
          Prodloužit nejde a nabídka na to ani nemá pole — delší lhůta by
          byla vypsání, ne úkon u zápisu. Komu to API nepustí, ten tu
          rozbalovač nevidí (`smiZkratitLhutu`). */}
      {rozjizdka.smiZkratitLhutu && (
        <details className="uprava" open={otevriLhutu}>
          <summary>Zkrátit protestní lhůtu</summary>
          <form action={zkraceniLhutyAkce} className="formular">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="cislo" value={rozjizdka.cislo} />
            <label>
              Do kdy
              {/* Předplněné na lhůtu, jak běží teď — odtud se posouvá dolů.
                  Prázdné pole je pokyn „končí hned", ne chyba. */}
              <input
                type="datetime-local"
                name="do"
                defaultValue={mistniZOkamziku(rozjizdka.protestniLimit)}
              />
            </label>
            <label>
              Proč
              <textarea
                name="duvod"
                required
                rows={2}
                maxLength={400}
                placeholder="Všichni závodníci na vodě i na břehu se vzdali práva protestovat."
              />
            </label>
            <button type="submit">Zkrátit lhůtu</button>
            <p className="poznamka">
              Prázdný čas znamená <b>hned</b>. Dřív než dojela poslední loď
              lhůta skončit nemůže a prodloužit ji nejde. Zapíše se, kdo
              zkrátil, kdy a proč — a zůstane to u rozjížďky napsané.
            </p>
          </form>
        </details>
      )}

      {/* <b>Jeden krok má váhu, ostatní jsou po ruce</b> (18. 11. 2026).
          Karta nabízela všechny úkony jako stejně vypadající tlačítka —
          na obrazovce se čtyřmi rozjížďkami jich bylo třiadvacet a nic
          neříkalo, které z nich posouvá zápis dál. Přitom takový je právě
          jeden: podepsat, potvrdit, otevřít k opravě. Pohár, publikace
          a správcův přeskok se za sezónu použijí párkrát, takže se
          schovaly — ne zmizely. Který krok je ten hlavní, rozhoduje
          `krokVpred` i s testy. */}
      {vpred && (
        <form action={stavAkce} className="krok-vpred">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="cislo" value={rozjizdka.cislo} />
          <input type="hidden" name="stav" value={vpred.na} />
          {/* <b>Podpis počká na konec protestní lhůty.</b> Zamyká to
              server (`Protesty.ProcNejdePodepsat`); tady se tlačítko jen
              nenabízí, aby se na odmítnutí nepřišlo až po klepnutí. Platí
              to na podpis, ne na ostatní kroky — vrátit k revizi nebo
              zrušit rozjížďku jde pořád. */}
          <button
            type="submit"
            disabled={cekaNaLhutu}
            title={cekaNaLhutu ? "Podepsat půjde, až uplyne protestní lhůta." : vpred.popis}
            aria-label={`${vpred.tlacitko} — ${cekaNaLhutu ? "čeká na konec protestní lhůty" : vpred.popis}`}
          >
            {vpred.tlacitko}
          </button>
        </form>
      )}

      {/* <b>Výjimečné úkony pod jedním rozbalovačem.</b> Pohár,
          publikace a správcův přeskok se za sezónu použijí párkrát;
          vedle kroku, na který se čeká, jen přidávaly šum. Zmizet nesmějí
          — stažení z webu je to, čím se opravuje vypuštěná chyba. */}
      {maDalsiUkony && (
        <details className="uprava">
          <summary>Další úkony</summary>
        <div className="stavy">
          {rozjizdka.mozneStavy
            // <b>Zrušení má od 28. 10. 2026 povinný důvod</b> (nálezy R13
            // a R17), takže se stejně jako revize nevejde mezi tlačítka na
            // jedno kliknutí — má vlastní rozbalovací formulář níž.
            .filter((na) => na !== "KRevizi" && na !== "Eliminovano")
            // Krok vpřed stojí výš jako hlavní tlačítko, tady už ne podruhé.
            .filter((na) => na !== vpred?.na)
            .map((na) => {
              // Text podle toho, odkud se jde — „Vrátit do návrhu" je
              // z revize krok vpřed, ne couvnutí (viz `krokZe`).
              const krok = krokZe(rozjizdka.stavVysledku, na);
              return (
                <form key={na} action={stavAkce}>
                  <input type="hidden" name="serie" value={serie} />
                  <input type="hidden" name="zavod" value={zavod} />
                  <input type="hidden" name="cislo" value={rozjizdka.cislo} />
                  <input type="hidden" name="stav" value={na} />
                  {/* Viditelný text napřed — viz obrazovka přihlášek. */}
                  <button
                    type="submit"
                    title={krok.popis}
                    aria-label={`${krok.tlacitko} — ${krok.popis}`}
                  >
                    {krok.tlacitko}
                  </button>
                </form>
              );
            })}

          {/* Do poháru, nebo mimo něj. Výsledku regaty se to netýká —
              ten se počítá ze všech odjetých rozjížděk. */}
          {/* <b>Pohár a web s větou následku</b> (konzilium nad revizí
              webu, 27. 11. 2026, body 6 a 8). Druhé klepnutí oba úkony mají
              — leží pod rozbalovačem „Další úkony" —, ale co udělají, stálo
              jen v `title`, a ten se na dotyku neukáže. Vyndat z poháru
              přepočítá průběžné pořadí, které na téhle obrazovce není vidět;
              pustit ven pošle zprávu do telefonů (`VysledkySprava.PublikujAsync`)
              a ta se vzít zpátky nedá. */}
          {rozjizdka.smiDoPoharu && (
            <form action={poharAkce} className="s-vetou">
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="cislo" value={rozjizdka.cislo} />
              <input type="hidden" name="doSerie" value={rozjizdka.doSerie ? "ne" : "ano"} />
              <span className="poznamka">
                {rozjizdka.doSerie
                  ? "Body z téhle rozjížďky přestanou platit v poháru a průběžné pořadí se přepočítá. Výsledek regaty zůstává."
                  : "Body z téhle rozjížďky se zase budou počítat do poháru a průběžné pořadí se přepočítá."}
              </span>
              <button type="submit">
                {rozjizdka.doSerie
                  ? `Vyndat ${rozjizdka.cislo}. rozjížďku z poháru`
                  : `Vrátit ${rozjizdka.cislo}. rozjížďku do poháru`}
              </button>
            </form>
          )}

          {rozjizdka.smiPublikovat && (
            <form action={publikaceAkce} className="s-vetou">
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="cislo" value={rozjizdka.cislo} />
              <input type="hidden" name="publikovano" value={rozjizdka.publikovano ? "ne" : "ano"} />
              <span className="poznamka">
                {rozjizdka.publikovano
                  ? "Čísla z webu zmizí. Zpráva, která už do telefonů odešla, tam zůstane. Stav zápisu se nemění."
                  : "Čísla uvidí veřejnost a do telefonů odejde zpráva, že jsou výsledky venku — tu vzít zpátky nejde. Stav zápisu se nemění."}
              </span>
              <button type="submit">
                {rozjizdka.publikovano
                  ? `Skrýt ${rozjizdka.cislo}. rozjížďku na webu`
                  : "Pustit ven a oznámit do telefonů"}
              </button>
            </form>
          )}
        </div>
        </details>
      )}

      {/* Vrácení má povinný důvod, takže se nevejde mezi tlačítka na jedno
          kliknutí. Rozbaluje se v kartě, ne na vlastní stránce. */}
      {rozjizdka.mozneStavy.includes("KRevizi") && (
        <details className="uprava" open={otevriRevizi}>
          <summary>Vrátit k revizi</summary>
          <form action={stavAkce} className="formular">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="cislo" value={rozjizdka.cislo} />
            <input type="hidden" name="stav" value="KRevizi" />
            <label>
              Co je špatně
              <textarea
                name="duvod"
                required
                rows={2}
                maxLength={400}
                placeholder="U Aničky sedí čas, ne pořadí."
              />
            </label>
            <button type="submit">Vrátit k revizi</button>
            <p className="poznamka">
              Zápis se vrátí tomu, kdo ho pořídil. Opravený projde ověřením
              znovu — i když už byl potvrzený.
            </p>
          </form>
        </details>
      )}

      {/* <b>Zrušení s důvodem</b> (nálezy R13 a R17, 28. 10. 2026).
          Zrušená rozjížďka mizí z poháru, takže se bude vysvětlovat —
          a ZPJ 32.1 má po startu čtyři různé příčiny, které v zápisu
          vypadaly stejně. „Nefouká" a „vytlačili je z čáry" jsou přitom
          dvě různé věci: druhé z toho je náprava, o které se vede spor. */}
      {rozjizdka.mozneStavy.includes("Eliminovano") && (
        <details className="uprava">
          <summary>Zrušit rozjížďku</summary>
          <form action={stavAkce} className="formular">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="cislo" value={rozjizdka.cislo} />
            <input type="hidden" name="stav" value="Eliminovano" />
            <label>
              Proč se ruší
              <textarea
                name="duvod"
                required
                rows={2}
                maxLength={400}
                placeholder="Přešla bouřka, zrušeno pro bezpečnost."
              />
            </label>
            <button type="submit">Zrušit rozjížďku</button>
            <p className="poznamka">
              Rozjížďka přestane platit v závodě i v poháru. ZPJ 32.1
              rozlišují chybu v proceduře, počasí, posunutou značku a jiný
              důvod, který ovlivnil regulérnost — napiš, který to byl.
            </p>
            {/* <b>ZPJ 61.4(d)</b>: *„Když je pochybnost o skutečnostech …
                musí protestní komise přijmout důkazy z vhodných zdrojů,
                obzvláště před zrušením rozjížďky."* Záznam trasy je
                takový zdroj — a na vytlačení od bojky je nejlepší, co
                existuje, protože to se z trasy pozná a z paluby ne
                (nález R13). Dosud tuhle pravidlovou funkci trasování
                plnilo, aniž by ji kdo pojmenoval. */}
            <p className="poznamka">
              Před zrušením se podle ZPJ 61.4(d) mají přijmout důkazy z vhodných
              zdrojů.{" "}
              <Link href={`/sprava/${serie}/tracker/${zavod}`}>
                Záznam trasy
              </Link>{" "}
              je jeden z nich — vytlačení od bojky je z něj vidět, z paluby ne.
            </p>
          </form>
        </details>
      )}

      {/* Proč byla zrušená, musí být vidět i potom — je to to, co se bude
          vysvětlovat. */}
      {rozjizdka.duvodZruseni && (
        <p className="poznamka">
          <b>Zrušeno:</b> {rozjizdka.duvodZruseni}
        </p>
      )}

      {skryta.includes(rozjizdka.stavVysledku as (typeof skryta)[number]) &&
        rozjizdka.publikovano && (
          <p className="poznamka">
            Čísla jsou venku, i když zápis ještě neprošel celým workflow.
            Publikace je vlastní příznak, ne poslední stupeň —{" "}
            <Link href="/napoveda#vysledky">jak to spolu souvisí</Link>.
          </p>
        )}
    </div>
  );
}

/**
 * Kdy rozjížďka startovala.
 *
 * Den jen u regaty přes víc dní — viz `vicDnu` výš. Časová zóna natvrdo,
 * protože web běží v kontejneru bez `TZ` a bez ní by psal UTC.
 */
function zacatek(iso: string, sDnem: boolean) {
  return new Date(iso).toLocaleString("cs-CZ", {
    timeZone: "Europe/Prague",
    ...(sDnem ? { weekday: "short", day: "numeric", month: "numeric" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Věta po zápisu. Skládá se tady, protože akce zná jen čísla a slugy. */
function hotovo(stav: string, cislo?: string, nastav?: StavVysledku) {
  const kdo = cislo ? `${cislo}. rozjížďka` : "Rozjížďka";

  switch (stav) {
    case "prepnuto":
      return `${kdo} — ${nastav ? STAVY[nastav].popis : "hotovo."}`;
    case "venku":
      return `${kdo}: čísla jsou venku.`;
    case "stazeno":
      return `${kdo}: čísla z webu zmizela. Stav zápisu se nezměnil.`;
    case "vPoharu":
      return `${kdo} se počítá do poháru.`;
    case "mimoPohar":
      return `${kdo} je mimo pohár. Do výsledku regaty se počítá dál.`;
    case "lhutaZkracena":
      return `${kdo}: protestní lhůta je zkrácená. Důvod je u ní zapsaný.`;
    default:
      return "Hotovo.";
  }
}

/**
 * Trať rozjížďky: co se s ní smí dělat, určuje stav rozjížďky
 * (Filip, 15. 10. 2026).
 *
 * <b>Odjetá se nepřenastavuje.</b> Trať je to, podle čeho se jelo —
 * přepsat ji zpětně by přepsalo výsledek. Zůstává jen údaj.
 *
 * <b>Když se jede, nestaví se, ale přestavuje.</b> Lodě jsou na vodě
 * a něco už tam stojí; slovo „postavit" by lhalo o tom, co se děje.
 *
 * <b>Před startem bez trati se přiřazuje</b> z postavených, a kdo si
 * nevybere, odejde ji postavit.
 */
function TratRozjizdky({
  serie,
  zavod,
  rozjizdka,
  trat,
  stejnaTrat,
  naVyber,
}: {
  serie: string;
  zavod: string;
  rozjizdka: RozjizdkaRadek;
  /** Trať rozjížďky, nebo `undefined`, když žádnou nemá. */
  trat?: TratNaVyber;
  stejnaTrat: number[];
  naVyber: { id: number; popis: string }[] | null;
}) {
  const editor = `/sprava/${serie}/boje/${zavod}`;
  const jede = rozjizdka.stav === "Probiha";
  const odjeto = rozjizdka.stav === "Dokoncena";

  if (trat)
    return (
      <>
        <Link href={`${editor}?trat=${trat.id}`}>
          {odjeto ? "jelo se podle trati" : jede ? "trať — přestavit" : "trať přiřazená"}
        </Link>
        <span className="stitek">{NAZVY_STAVU[trat.stav]}</span>
        <StejnaTrat serie={serie} zavod={zavod} cisla={stejnaTrat} />

        {/* <b>Co s tratí, rovnou od rozjížďky</b> (Filip, 15. 10. 2026:
            *„je-li vybrána a připojena, tak musí umožnit její schválení
            nebo zadání k přepracování"*). Chodit kvůli tomu na obrazovku
            bójí znamenalo odejít od zápisu.

            Odjetá rozjížďka nenabízí nic: trať je to, podle čeho se jelo. */}
        {!odjeto && (
          <span className="co-s-trati">
            {trat.smiPrijmout && (
              <form action={stavTratiURozjizdkyAkce} className="formular radkove">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="trat" value={trat.id} />
                <input type="hidden" name="krok" value="prijeti" />
                <button type="submit">Schválit trať</button>
              </form>
            )}
            {trat.smiPrijmout && trat.stav === "Hotovo" && (
              <details className="vratit-trat">
                <summary>K přepracování</summary>
                <form action={stavTratiURozjizdkyAkce} className="formular radkove">
                  <input type="hidden" name="serie" value={serie} />
                  <input type="hidden" name="zavod" value={zavod} />
                  <input type="hidden" name="trat" value={trat.id} />
                  <input type="hidden" name="krok" value="vraceni" />
                  <label>
                    <span className="skryte">Co chybí</span>
                    <input name="duvod" placeholder="chybí cílová bóje" maxLength={200} />
                  </label>
                  <button type="submit">Vrátit stavitelům</button>
                </form>
              </details>
            )}
            {/* Odpojení je pod tlačítkem, ne vedle (Filip tamtéž): je to
                krok zpátky, ne jedna z rovnocenných voleb. */}
            <details className="odpojit-trat">
              <summary>Odpojit</summary>
              <form action={odpojTratAkce} className="formular radkove">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="trat" value={trat.id} />
                <input type="hidden" name="potvrzeno" value="ano" />
                <button type="submit">Opravdu odpojit</button>
                <span className="poznamka">Rozjížďka zůstane, trať se uvolní.</span>
              </form>
            </details>
          </span>
        )}
      </>
    );

  // Odjetá rozjížďka bez trati je historie, ne úkol: přiřadit ji teď
  // zpětně by tvrdilo, že se podle ní jelo.
  if (odjeto) return <>bez trati</>;

  // Výpadek čtení není „žádná trať": nabídnout tu „postavit" by poslalo
  // stavitele stavět něco, co už možná stojí.
  if (naVyber === null) return <>trati se teď nedaří načíst</>;

  // Postavit novou jde vždycky, i když je z čeho vybírat: dřív to byl
  // jen odkaz do bójí a trať se tam musela zakládat zvlášť.
  const postavit = (
    <form action={novaTratAkce} className="formular radkove postavit-trat">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="cislo" value={rozjizdka.cislo} />
      <button type="submit">{jede ? "Postavit novou a přestavět" : "Postavit novou"}</button>
    </form>
  );

  if (naVyber.length === 0) return <>bez trati — {postavit}</>;

  return (
    <>
      <Vyber serie={serie} zavod={zavod} cislo={rozjizdka.cislo} naVyber={naVyber} />
      {postavit}
    </>
  );
}

/** Nabídka postavených tratí pro rozjížďku, která žádnou nemá. */
function Vyber({
  serie,
  zavod,
  cislo,
  naVyber,
}: {
  serie: string;
  zavod: string;
  cislo: number;
  naVyber: { id: number; popis: string }[];
}) {

  return (
    <form action={tratRozjizdceAkce} className="formular radkove vybrat-trat">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="cislo" value={cislo} />
      <label>
        <span className="skryte">Trať pro {cislo}. rozjížďku</span>
        <select name="trat" defaultValue={String(naVyber[0].id)}>
          {naVyber.map((t) => (
            <option key={t.id} value={t.id}>
              {t.popis}
            </option>
          ))}
        </select>
      </label>
      <button type="submit">Přiřadit</button>
    </form>
  );
}

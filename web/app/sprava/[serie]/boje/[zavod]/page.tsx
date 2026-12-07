import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { Vypadek } from "@/app/vypadek";
import { okamzik } from "@/app/datum";
import {
  NAZEV_NEJVIC,
  NAZVY_ZDROJU,
  nactiKUklizeni,
  nactiTrat,
  type Boje,
  type Byvala,
} from "@/lib/boje";
import { nazevZastavky } from "@/lib/kalendar";
import { MapkaTrati, type PrvekNaMape } from "@/app/mapka-trati";
import { ZnakVRadku } from "@/app/znak-boje";
import { Pipani } from "./pipani";
import { nactiPrvky, nactiStavTrati, nactiTrate, type Prvek } from "@/lib/trat";
import { PrvkyTrati } from "./prvky";
import { Puvod, ZnackaNaTrati } from "./znacka-na-trati";
import { KartaTrati, RozhodnutiTrati } from "./stav-trati";
import { Stavba } from "./stavba";
import { nactiRozjizdky } from "@/lib/vysledky";
import { nactiUkony } from "@/lib/ukony";
import { SeznamTrati } from "./vyber-trati";
import { SpriteTrati, IT } from "./ikony-trati";
import { cislaTrati, prvku } from "@/lib/karta-trati";
import { ctiPohled } from "@/lib/pohled-mapky";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Závodní trať — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<{
    /** Co se povedlo v oddílu „Stav regaty" v patě okna. */
    regata?: string;
    chyba?: string;
    stav?: string;
    prenastav?: string;
    otevrit?: string;
    /** Kterou trať regaty obrazovka ukazuje. Bez ní tu nejnovější. */
    trat?: string;
    /** Přiblížení a posun mapky, `přiblížení,dx,dy` (`lib/pohled-mapky.ts`). */
    mapa?: string;
    /**
     * Na co se server zeptal podruhé: `odpojit`, nebo `smazat`.
     * Odpověď na 409 je druhé odeslání téhož, takže se to nese adresou.
     */
    potvrdit?: string;
    /** Po posunu z „Změnit pořadí" se rozbalovač otevře znovu. */
    poradi?: string;
  }>;
};

/**
 * Trať regaty: co stojí ve vodě, kdo to tam postavil a kdy.
 *
 * <b>Nic se nepřepisuje</b> (plán, *Trať staví pořadatel, pípnutím
 * u bóje*). Přenastavení je nový záznam a to staré zůstane v historii,
 * sebrání je razítko. Obrazovka to musí být vidět — jinak si pořadatel
 * myslí, že přenastavením něco zahodil.
 *
 * <b>Veřejně se trať neukazuje.</b> Kdy se smí ukázat divákům, patří
 * rozhodčímu, takže tyhle endpointy jsou celé pod `/sprava/` a veřejná
 * cesta k bójím neexistuje.
 *
 * <b>Mapka je od 9. 10. 2026 nad seznamem</b>, pořád ale vedle souřadnic:
 * neposouvá se ani nepřibližuje, takže na „kde přesně ta bóje leží"
 * odpovídá odkaz do mapy u každé z nich, případně stažená trať v GPX.
 */
export default async function BojeZastavky({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;

  // Která trať se ukazuje. Nula znamená „nevybráno" — API pak vydá tu
  // nejnovější, jako dřív.
  const vybranaTrat = Number(zpravy.trat ?? 0) || undefined;
  const potvrdit = zpravy.potvrdit;

  // Název regaty v odpovědi o bójích není, a bez něj nadpis neřekne, čí
  // trať se zrovna staví (Filip, 9. 10. 2026).
  // Rozjížďky se čtou jen kvůli plusu: nabízí ty, které trať nemají.
  // Výpadek jejich čtení nesmí shodit stavbu — plus pak nenabídne nic.
  const [{ stav, trat, byvale }, nazev, stavTrati, prvky, kUklizeni, trate, prehled] =
    await Promise.all([
    nactiTrat(serie, zavod),
    nazevZastavky(serie, zavod),
    nactiStavTrati(serie, zavod, vybranaTrat),
    nactiPrvky(serie, zavod, vybranaTrat),
    nactiKUklizeni(serie, zavod),
    nactiTrate(serie, zavod),
    nactiRozjizdky(serie, zavod),
  ]);
  const rozjizdky = (prehled.data?.rozjizdky ?? []).map((r) => r.cislo);
  if (stav === "neni") notFound();

  // Co komise vyhlásila za jízdy. Čte se až po stavu trati, protože bez
  // přiřazené rozjížďky není co číst — a výpadek tohohle nesmí shodit
  // stavbu, proto `null` místo výjimky (rozlišuje se od prázdna).
  const cisloRozjizdky = stavTrati.trat?.cisloRozjizdky ?? null;
  const ukony = cisloRozjizdky
    ? await nactiUkony(serie, zavod, cisloRozjizdky).catch(() => null)
    : [];

  // Přenastavuje se jen bóje, která na trati doopravdy stojí. Podvržené id
  // tím nemá co nabídnout a formulář zůstane na „pípnout novou".
  const prenastav = Number(zpravy.prenastav ?? 0);
  const prenastavovana = trat?.find((b) => b.id === prenastav);

  // Po akci se znovu rozbalí detail prvku, kterého se týkala. „posledni"
  // posílá zopakování průjezdu: API při zakládání vrací jen chybu, ne id,
  // takže nový prvek se pozná tím, že je na konci.
  const otevreny =
    zpravy.otevrit === "posledni"
      ? prvky[prvky.length - 1]?.id
      : Number(zpravy.otevrit) || undefined;

  // Kam se otevře mapa, když se bod bere z ní: u poslední pípnuté bóje,
  // a bez bójí u Orlické přehrady — ne u nulového poledníku. Platí pro
  // pípnutí jedné bóje i pro průvodce, takže se počítá jen jednou.
  const stredMapy =
    trat && trat.length > 0
      ? { sirka: trat[trat.length - 1].sirka, delka: trat[trat.length - 1].delka }
      : { sirka: 49.5163, delka: 14.1651 };

  // Vybraná trať a její číslo v regatě („Trať N" od nejstarší).
  const vybrana = stavTrati.stav === "ok" ? (stavTrati.trat ?? undefined) : undefined;
  const cisla = cislaTrati(trate ?? []);
  // Rozjížďky, které jedou tentýž předpis (otisk). Prázdná trať se nepáruje.
  const otisk = trate?.find((t) => t.id === vybrana?.id)?.otisk ?? null;
  const stejnaJako = otisk
    ? (trate ?? [])
        .filter((t) => t.id !== vybrana?.id && t.otisk === otisk && t.cisloRozjizdky !== null)
        .map((t) => t.cisloRozjizdky!)
        .sort((x, y) => x - y)
    : [];
  // Kontrola rozhodčím: hotová trať u toho, kdo ji smí přijmout.
  const kontrola = vybrana?.stav === "Hotovo" && vybrana.smiPrijmout;

  /* Nástroje stavby: postavit prvek a pípnout jednu bóji. U kontroly
     rozhodčím sbalené pod prvky a mapkou, jinak nahoře v detailu. */
  const nastroje = (
    <>
          {/* Stavba prvku je první věc pod stavem trati: na vodě je to
              to, kvůli čemu tam člověk je. Pípnutí jedné bóje zůstává
              níž — je to cesta pro zvláštní případ, ne hlavní. */}
          {vybrana?.stav !== "Prijato" && (
            <Stavba
              serie={serie}
              zavod={zavod}
              dalsiPoradi={prvky.length + 1}
              stred={stredMapy}
              tratId={vybrana?.id}
            />
          )}

          {/* <b>Pípnutí jedné bóje je zvláštní případ, ne hlavní cesta</b>
              (Filip, 11. 10. 2026: *„proč mám Pípnout bóji jako úvodní
              možnost, když to stavím od prvku?"*). Proto až pod
              průvodcem a schované — rozbalí se samo, když se přenastavuje,
              protože to je jediná věc, která sem posílá odjinud.

              U zamčené trati se formulář neukazuje vůbec. API pípnutí
              odmítne, ale dozvědět se to až z chyby je na vodě o dvě
              klepnutí a jednu nadávku navíc — důvod stojí v panelu výš. */}
          {vybrana?.stav !== "Prijato" && (
            <details className="jedna-boje" open={!!prenastavovana}>
              <summary>
                {prenastavovana ? "Přenastavit bóji" : "Pípnout jednu bóji zvlášť"}
              </summary>
              <Pipani
                bezNadpisu
                serie={serie}
                zavod={zavod}
                prenastavuje={
                  prenastavovana
                    ? {
                        id: prenastavovana.id,
                        nazev: prenastavovana.nazev,
                        // Poloha jde s sebou kvůli mapě: u přenastavení
                        // se má otevřít na staré poloze té bóje, ne
                        // u poslední na trati.
                        sirka: prenastavovana.sirka,
                        delka: prenastavovana.delka,
                        // Barva a tvar jdou taky: formulář je předvybere,
                        // aby bylo vidět, co ta bóje je. Bez nich vypadá
                        // růžový plameňák jako bóje bez tvaru.
                        barva: prenastavovana.barva ?? null,
                        tvar: prenastavovana.tvar ?? null,
                      }
                    : null
                }
                nejvicZnaku={NAZEV_NEJVIC}
                stojici={(trat ?? []).map((b) => b.nazev)}
                byvala={[...(byvale ?? []).map(({ boje }) => boje.nazev)].reverse()}
                stred={stredMapy}
              />
            </details>
          )}
    </>
  );

  return (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod, nazev),
          { text: "Závodní trať" },
        ])}
      />
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="boje" />
      <NadpisUkonu serie={serie} zavod={zavod} ukon="boje" regata={nazev} />

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {/* Hláška po akci jednou krátkou větou (Filip, 7. 12. 2026: „zredukuj
          ty popisné spagetti texty"). Co se stalo, ukáže karta. */}
      {zpravy.stav && HLASKY[zpravy.stav] && (
        <p className="hlaska" role="status">
          <IT n="hotovo" /> {HLASKY[zpravy.stav]}
        </p>
      )}

      {stav === "neprihlasen" || stav === "odmitnut" ? (
        <p className="prazdno">
          Na stavění bójí se musíš <Link href="/prihlaseni">přihlásit</Link>.
        </p>
      ) : stav === "nesmi" ? (
        <p className="prazdno">
          Bóje smí stavět pořadatel téhle regaty nebo rozhodčí ročníku.
        </p>
      ) : trat === undefined ? (
        <Vypadek />
      ) : (
        <>
          <SpriteTrati />
          {/* <b>Tratě jako rozjížďky, jedna na řádek</b> (Filip, 7. 12. 2026;
              maketa docs/makety/karta-trati.html). Vybraná trať se rozbalí
              v kartu a pod ní detail se stavbou, prvky a mapkou; ostatní
              zůstanou na jeden řádek. Nad seznamem přepínač a pás rozjížděk,
              ať se mezi tratěmi a rozjížďkami chodí jedním klepnutím. */}
          <SeznamTrati
            serie={serie}
            zavod={zavod}
            trate={trate}
            rozjizdky={rozjizdky}
            vybrana={vybrana?.id}
          >
            {vybrana && (
              <KartaTrati
                serie={serie}
                zavod={zavod}
                trat={vybrana}
                prvky={prvky}
                cislo={cisla.get(vybrana.id) ?? 1}
                cisloPredchozi={vybrana.nahrazujeId ? cisla.get(vybrana.nahrazujeId) : undefined}
                stejnaJako={stejnaJako}
                potvrdit={potvrdit}
              />
            )}

            {/* <b>Detail trati je rozbalovač, ve výchozím stavu otevřený</b>
                (Filip, 7. 12. 2026: *„ten editor má velikou hodnotu …
                klidně ho rozbaluj a sbaluj, ale bude tam"*). Uvnitř je
                editor tak, jak byl. U kontroly rozhodčím jdou nahoru prvky
                a mapka a nástroje stavby se sbalí. */}
            <details className="tr-detail" id="detail-trati" open>
              <summary>
                <span className="tr-detail-ik">
                  <IT n={kontrola ? "lupa" : "trat"} />
                </span>
                <span>
                  <b>
                    {kontrola ? "Kontrola" : "Detail"} trati{vybrana ? ` ${cisla.get(vybrana.id) ?? ""}` : ""}
                  </b>
                  <small>{prvky.length > 0 ? `${prvku(prvky.length)} · mapka` : "zatím prázdná"}</small>
                </span>
              </summary>

              {!kontrola && nastroje}

              {/* <b>Seznam prvků je nosný přehled a mapka patří hned pod
                  něj</b> (Filip, 12. 10. 2026). */}
              <PrvkyTrati
                serie={serie}
                zavod={zavod}
                prvky={prvky}
                boje={trat}
                zamceno={vybrana?.stav === "Prijato"}
                tratId={vybrana?.id}
                zkraceniU={vybrana?.zkracenoUPrvkuId ?? null}
                otevrit={otevreny}
                rozjizdka={vybrana?.cisloRozjizdky ?? null}
                ukony={ukony}
                otevritPoradi={zpravy.poradi === "1"}
              />

              <MapkaTrati
                prvky={prvky.map((p) => naMapu(p, trat))}
                kratce
                pohled={ctiPohled(zpravy.mapa)}
                zaklad={vybrana ? `/sprava/${serie}/boje/${zavod}?trat=${vybrana.id}` : `/sprava/${serie}/boje/${zavod}`}
              />
              {trat.length === 0 && <p className="prazdno">Zatím žádná bóje.</p>}

              {/* Odkazy pod mapkou místo vět o nich. Živé polohy lodí jsou
                  v pruhu úkonů regaty nahoře. */}
              <div className="tr-ed-akce">
                {trat.length > 0 && (
                  <a href={`/sprava/${serie}/boje/${zavod}/trat.gpx`} download title="Pro mapu v telefonu a chartplotter">
                    ⤓ GPX
                  </a>
                )}
                <Link href="/napoveda#boje" title="Jak se trať staví">
                  ⓘ Nápověda
                </Link>
              </div>

              {byvale && byvale.length > 0 && (
                /* <b>Historie je sbalená</b> (Filip, 12. 10. 2026). Doklad,
                   do kterého se kouká výjimečně. Pravidlo úklidu je v `title`. */
                <details className="historie-boji">
                  <summary
                    title="Přenastavené a sebrané bóje, na kterých něco visí. Ostatní server zahodí 30 dní po uznání regaty."
                  >
                    Historie{" "}
                    <span className="stitek">
                      {byvale.length === 1 ? "1 záznam" : `${byvale.length} záznamů`}
                    </span>
                  </summary>
                  {kUklizeni !== null && kUklizeni > 0 && (
                    <p className="poznamka">
                      {kUklizeni === 1 ? "1 záznam bez vazby" : `${kUklizeni} záznamů bez vazby`} · zmizí 30 dní po uznání
                    </p>
                  )}
                  <ul className="seznam">
                    {byvale.map(({ boje, proc }) => (
                      <li key={boje.id}>
                        <Byvsi boje={boje} proc={proc} />
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {kontrola && (
                <details className="tr-nastroje">
                  <summary>Nástroje stavby</summary>
                  {nastroje}
                </details>
              )}
            </details>

            {vybrana && (
              <RozhodnutiTrati serie={serie} zavod={zavod} trat={vybrana} cislo={cisla.get(vybrana.id) ?? 1} />
            )}
          </SeznamTrati>
        </>
      )}

      <PataRegaty serie={serie} zavod={zavod} usek="boje" hlaseni={zpravy.regata} />
    </>
  );
}

/** Hlášky po akcích z `?stav=`. Krátce; podrobnosti řekne karta. */
const HLASKY: Record<string, string> = {
  sebrano: "Bóje sebraná. V historii zůstala i s fotkami.",
  fotka: "Fotka je u bóje.",
  "trat-prirazena": "Trať přiřazená rozjížďce.",
  tratOdpojena: "Trať odepnutá. Stojí dál ve vodě.",
  tratSmazana: "Trať smazaná. Bóje zůstaly ve vodě.",
  "trat-klon": "Trať naklonovaná i s prvky.",
  prvek: "Prvek je na trati.",
  prvekUpraven: "Prvek uložený.",
  prvekZnovu: "Další průjezd je na konci trati.",
  prvekPresunut: "Pořadí uložené.",
  prvekPryc: "Prvek pryč, značky sebrané.",
  novaTrat: "Nová trať založená.",
  prujezdPryc: "Průjezd pryč. Značky zůstaly.",
  "trat-hotovo": "Hotovo nahlášené.",
  "trat-prijeti": "Trať přijatá a veřejná.",
  "trat-vraceni": "Trať vrácená stavitelům.",
  "trat-prestavba": "Trať odemčená na přestavbu.",
  fotkaPryc: "Fotka smazaná.",
};

/** Souřadnice tak, aby se daly přečíst nahlas i opsat do mapy. */
const souradnice = (b: Boje) => `${b.sirka.toFixed(5)}, ${b.delka.toFixed(5)}`;

/**
 * Bóje, která stojí ve vodě: přenastavit, nebo sebrat.
 *
 * <b>Přenastavení jde přes adresu</b> (`?prenastav=`), ne přes stav
 * v prohlížeči — seznam tím zůstane serverový a odkaz se dá poslat.
 */
/**
 * Prvek ze správy pro mapku. Bod se kreslí jako konec stejně jako bóje,
/**
 * Prvek pro mapku. <b>Barvu si dohledá ze seznamu bójí</b>, který stránka
 * stejně má: `KonecBojeDto` ji nenese a kvůli jednomu poli by se měnil
 * kontrakt a čekalo na další nasazení. Veřejná strana ji v DTO má, protože
 * tam žádný seznam bójí k ruce není.
 */
function naMapu(p: Prvek, boje: Boje[]): PrvekNaMape {
  const znak = (id: number) => {
    const b = boje.find((x) => x.id === id);
    return { barva: b?.barva, tvar: b?.tvar, znaceni: b?.znaceni };
  };

  const konce = [
    { nazev: p.a.nazev, sirka: p.a.sirka, delka: p.a.delka, ...znak(p.a.id) },
  ];
  if (p.b) konce.push({ nazev: p.b.nazev, sirka: p.b.sirka, delka: p.b.delka, ...znak(p.b.id) });

  return {
    klic: p.id,
    typ: p.typ,
    poradi: p.poradi,
    konce,
    smer: p.smer,
    strana: p.strana,
  };
}



/** Bóje, která už na trati nestojí. Sebrat ani přenastavit nejde. */
function Byvsi({ boje, proc }: Byvala) {
  return (
    <>
      <span className="stitek">{boje.poradi}.</span> <span>{boje.nazev}</span>{" "}
      <span className="stitek">{proc}</span>
      <Puvod boje={boje} />
      {/* Fotky zůstávají i u bóje, která už na trati nestojí: doklad
          k poloze, podle které se možná jelo. Mazat se nedají odsud —
          historie se neupravuje. */}
      <Fotky boje={boje} />

    </>
  );
}

/** Fotky u bóje. Náhled vede na velkou — prohlížeč to umí sám. */
function Fotky({ boje }: { boje: Boje }) {
  if (boje.fotky.length === 0) return null;

  return (
    <p className="fotky-boje">
      {boje.fotky.map((f) => (
        <a key={f.id} href={f.velky} target="_blank" rel="noopener noreferrer">
          {/* Obyčejný `img`: adresy jsou z našeho úložiště a rozměry
              známe z API, takže není co optimalizovat na cizí doméně. */}
          <img src={f.nahled} alt={f.popis ?? `Bóje ${boje.nazev}`} width={120} height={90} />
        </a>
      ))}
    </p>
  );
}

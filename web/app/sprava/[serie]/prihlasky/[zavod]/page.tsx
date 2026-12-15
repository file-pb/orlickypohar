import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { oknoRegaty } from "@/lib/okno-regaty";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { I, SpriteIkon } from "@/app/sprava/ikony";
import { Stav } from "@/app/stav";
import { Vypadek } from "@/app/vypadek";
import {
  NOVA,
  STAVY_UCASTI,
  skupinaStavu,
  nactiPrihlasky,
  type LodNaZastavce,
  type StavUcasti,
} from "@/lib/prihlasky";
import { nactiPomocniky, type PoradatelRocniku } from "@/lib/pomocnici";
import { nactiPolohy } from "@/lib/polohy";
import { sledujici, stavTelefonu } from "@/lib/telefony-lodi";
import { nactiKliceRegaty } from "@/lib/tracker";
import { nactiJa } from "@/lib/ja";
import { prava, smi } from "@/lib/co-smim";
import { novaLodAkce, pomocAkce, prihlasAkce } from "./akce";
import QRCode from "qrcode";
import { adresaNapojeni } from "@/lib/klice-uctu";
import { adresaKlice } from "@/lib/klice";
import {
  Fronta,
  MimoZavod,
  Schema,
  ZNOVU,
  type Appka,
  type QrRegaty,
  type Spolecne,
  type Telefony,
} from "./karta";
import { preskoceneZAdresy } from "@/lib/prezence-lodi";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Přihlášené lodě — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<{
    /** Co se povedlo v oddílu „Stav regaty" v patě okna. */
    regata?: string;
    chyba?: string;
    /**
     * U které přihlášky se server ptá na potvrzení: id přihlášky, nebo
     * <c>nova</c> u lodi, která v ročníku ještě není a id tedy nemá.
     */
    potvrdit?: string;
    /** Lodě podobné zakládané nové, oddělené novým řádkem. Viz `podobne-lode.ts`. */
    podobna?: string;
    /** Souhlas zaškrtnutý před otázkou na pozdní přihlášku — nese se dál. */
    souhlas?: string;
    /** Přihlášení na místě, nesené přes otázku serveru. */
    naMiste?: string;
    stav?: string;
    /**
     * <b>Otevřená loď</b> (prezence, Z6): id přihlášky. Akce se na ni
     * vracejí s kotvou `#lod-ID`. Jméno lodi do hlášky nese `lodNazev`.
     */
    lod?: string;
    lodNazev?: string;
    /** Kolik prověřených přihlášek se zapsalo naráz. */
    pocet?: string;
    /** Doklady odložené „Později" u otevřené lodi: `startovne,souhlas`. */
    preskoc?: string;
    znovu?: string;
    nastav?: StavUcasti;
    /** Jméno vyřazeného člena posádky na regatu. */
    clen?: string;
    nova?: string;
    nazev?: string;
    kategorie?: string;
    jmeno?: string;
    prijmeni?: string;
    cisloPlachty?: string;
    typ?: string;
    /** Zaškrtnutí pomocníka u startu a cíle (K8): co se stalo a komu. */
    pomoc?: string;
    kdoPomaha?: string;
    /** Kapitán do appky u stolu: id přihlášky s otevřeným panelem, kód a do kdy platí. */
    appka?: string;
    kod?: string;
    doKdy?: string;
    /** QR na regatu od stolu (krok 3b): id přihlášky, tajemství pozvánky a co k ní. */
    qrRegata?: string;
    pozvanka?: string;
    kratky?: string;
    regataDo?: string;
    komu?: string;
    /** Vydaný QR na regatu je klíč kormidelníka: dočasný kapitán. */
    docasny?: string;
  }>;
};

/**
 * Přihlášky lodí na jednu regatu: kdo se chystá jet.
 *
 * <b>Přihlašuje pořadatel</b>, loď sama ne (Filip, 14. 9. 2026). Celé
 * serverové a bez javascriptu jako zbytek administrace. Co s lodí jde
 * udělat, posílá API v každém řádku.
 */
export default async function PrihlaskyZastavky({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;

  // Dvě nezávislá volání, jedno čekání. Pomocníci u startu a cíle (K8)
  // jsou vlastní cesta a nemají zdržet listinu; kdo na ně nemá právo,
  // dostane 403 a sekce se prostě nevykreslí.
  // Polohy a telefony jsou jen stav na kartě: výpadek kteréhokoliv z nich
  // schová řádek trackeru, listinu nezdrží.
  const [{ stav, data: prehled }, { data: pomocnici }, snimekPoloh, { data: klice }, { ja }] = await Promise.all([
    nactiPrihlasky(serie, zavod),
    nactiPomocniky(serie, zavod),
    nactiPolohy(serie, zavod),
    nactiKliceRegaty(serie, zavod),
    nactiJa(),
  ]);
  const polohy = snimekPoloh ? new Map(snimekPoloh.lode.map((p) => [p.lodId, p])) : null;
  // Tentýž výpis klíčů jako Den regaty a Lodě na vodě (DR15-4).
  const telefony = klice
    ? new Map<number, Telefony>(
        klice.map((l) => {
          const s = sledujici(l.klice);
          return [
            l.lodId,
            { stav: stavTelefonu(l.klice), telefonu: s.length, baterie: s.map((k) => k.baterieProcent ?? null) },
          ];
        }),
      )
    : null;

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
          { text: "Přihlášky" },
        ])}
      />
      <h1>Přihlášené lodě</h1>
    </>
  );

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu přihlášek se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/prihlasky/${zavod}`)}>přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href={prihlaseniZpet(`/sprava/${serie}/prihlasky/${zavod}`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          K přihláškám téhle regaty nemáš přístup — spravuje je její pořadatel. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );

  // Požadavky z webu nahoře: čekají na pořadatele a nemají se ztratit
  // mezi zapsanými.
  const vZavode = prehled.lode.filter((l) => l.stav && skupinaStavu(l.stav) !== "mimo");
  const zrusene = prehled.lode.filter((l) => l.stav && skupinaStavu(l.stav) === "mimo");
  const volne = prehled.lode.filter((l) => !l.stav);
  // Kód napojení se vrací v adrese jako na Můj účet; QR se kreslí tady,
  // komponenty karty jsou synchronní.
  const appkaId = Number(zpravy.appka);
  const appka: Appka | undefined = appkaId
    ? {
        prihlaskaId: appkaId,
        kod: zpravy.kod,
        doKdy: zpravy.doKdy,
        chyba: zpravy.chyba,
        qr: zpravy.kod
          ? await QRCode.toString(adresaNapojeni(zpravy.kod), { type: "svg", margin: 1 })
          : undefined,
      }
    : undefined;
  const qrId = Number(zpravy.qrRegata);
  const qrRegaty: QrRegaty | undefined = qrId
    ? {
        prihlaskaId: qrId,
        kratky: zpravy.kratky,
        doKdy: zpravy.doKdy,
        regataDo: zpravy.regataDo,
        komu: zpravy.komu,
        chyba: zpravy.chyba,
        docasny: zpravy.docasny === "ano",
        qr: zpravy.pozvanka
          ? await QRCode.toString(adresaKlice(zpravy.pozvanka), { type: "svg", margin: 1 })
          : undefined,
      }
    : undefined;
  const otevrena = Number(zpravy.lod) || undefined;
  const spolecne: Spolecne = {
    serie,
    zavod,
    zavodNazev: prehled.zavodNazev,
    polohy,
    telefony,
    appka,
    qrRegaty,
    otevrena,
    preskoc: otevrena ? preskoceneZAdresy(zpravy.preskoc) : [],
    znovu: otevrena ? ZNOVU.find((k) => k === zpravy.znovu) : undefined,
    souhlasZneni: SOUHLAS,
    // Startovné zapisuje jen pořadatel regaty, ne rozhodčí (DR14); stejné
    // pravidlo jako `PrihlaskyEndpoints.PoradatelAsync`.
    // Bez načteného účtu se neskrývá: rozhodne server.
    smiStartovne: ja ? smi(prava(ja), { role: "Organizator", serie, zavod }) : undefined,
  };
  // Hláška úkonu u otevřené lodi patří k lodi, ne nad celou stránku: kotva
  // stránku odroluje na loď a nahoře by ji nikdo neviděl. Panely appky
  // a QR chybu kreslí samy.
  const uLodi = !!otevrena && !appka && !qrRegaty;
  if (uLodi) {
    spolecne.hlaska = zpravy.chyba
      ? { chyba: true, text: zpravy.chyba }
      : zpravy.stav
        ? { chyba: false, text: hotovo(zpravy.stav, zpravy.lodNazev, zpravy.nastav, zpravy.clen, zpravy.pocet) }
        : undefined;
  }

  return (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod, prehled.zavodNazev),
          { text: "Přihlášky" },
        ])}
      />
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="prihlasky" />
      {/* „Přihlášené lodě" odešlo z podtitulku do nadpisu a stav se posunul
          za něj — samotný štítek na vlastním řádku vypadal jako zbytek. */}
      <NadpisUkonu serie={serie} zavod={zavod} ukon="prihlasky" regata={prehled.zavodNazev}>
        <Stav stav={prehled.stavZavodu} />
      </NadpisUkonu>

      <div className="prezence">
      {zpravy.chyba && !appka && !qrRegaty && !uLodi && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {/* <b>Server se ptá, obrazovka nabídne odpověď</b>. Bez tohohle by
          hláška o vyhlášených výsledcích pozdní přihlášku zablokovala
          úplně — a to je legitimní cesta: loď se domluví telefonem na
          startu a zapíše se dodatečně. */}
      {/* <b>Nemyslíš tuhle?</b> Zakládaná loď se podobá lodi, kterou pohár
          už zná. Volba „to je ona" pošle zadání znovu s jejím přesným
          jménem, takže ji server spáruje místo založení druhé; „jiná loď"
          založí novou a podruhé se neptá. */}
      {zpravy.podobna && (
        <div className="hlaska" role="status">
          <p style={{ margin: 0 }}>
            <b>Podobnou loď už pohár zná.</b> Je to ona?
          </p>
          {zpravy.podobna.split("\n").map((jmeno) => (
            <form key={jmeno} action={novaLodAkce} className="formular radkove">
              <SkryteZadani serie={serie} zavod={zavod} zpravy={zpravy} nazev={jmeno} />
              <button type="submit">Ano, {jmeno}</button>
            </form>
          ))}
          <form action={novaLodAkce} className="formular radkove">
            <SkryteZadani serie={serie} zavod={zavod} zpravy={zpravy} nazev={zpravy.nazev ?? ""} />
            <button type="submit">Ne, založit novou {zpravy.nazev}</button>
          </form>
        </div>
      )}
      {zpravy.potvrdit &&
        (zpravy.potvrdit === NOVA ? (
          // Nová loď id nemá, takže se celé zadání posílá znovu z adresy —
          // odtud se předplní i formulář níž. Jedno klepnutí, ne „vyplň to
          // ještě jednou": loď u startu čeká.
          <form action={novaLodAkce} className="formular radkove">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="nazev" value={zpravy.nazev ?? ""} />
            <input type="hidden" name="kategorie" value={zpravy.kategorie ?? ""} />
            <input type="hidden" name="jmeno" value={zpravy.jmeno ?? ""} />
            <input type="hidden" name="prijmeni" value={zpravy.prijmeni ?? ""} />
            <input type="hidden" name="cisloPlachty" value={zpravy.cisloPlachty ?? ""} />
            <input type="hidden" name="typ" value={zpravy.typ ?? ""} />
            <input type="hidden" name="potvrzeno" value="ano" />
            {/* Souhlas zaškrtnutý v prvním pokusu se nesmí ztratit cestou
                přes otázku (nález R9, 28. 10. 2026). */}
            {zpravy.souhlas === "ano" && (
              <input type="hidden" name="souhlas" value="ano" />
            )}
            {zpravy.naMiste === "ano" && <input type="hidden" name="naMiste" value="ano" />}
            <button type="submit">Založit a přihlásit i tak</button>
          </form>
        ) : (
          <form action={prihlasAkce} className="formular radkove">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="prihlaskaId" value={zpravy.potvrdit} />
            <input type="hidden" name="potvrzeno" value="ano" />
            {zpravy.souhlas === "ano" && (
              <input type="hidden" name="souhlas" value="ano" />
            )}
            {zpravy.naMiste === "ano" && <input type="hidden" name="naMiste" value="ano" />}
            <button type="submit">Přihlásit i tak</button>
          </form>
        ))}
      {zpravy.stav && !zpravy.chyba && !uLodi && (
        <p className="hlaska hotovo" role="status">
          {hotovo(zpravy.stav, zpravy.lodNazev, zpravy.nastav, zpravy.clen, zpravy.pocet)}
        </p>
      )}
      {zpravy.pomoc && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {zpravy.kdoPomaha ?? "Pomocník"}
          {zpravy.pomoc === "zaskrtnut"
            ? " teď pomáhá u startu a cíle."
            : " u startu a cíle už nepomáhá."}
        </p>
      )}
      {/* Hláška chodí z API (`Prihlasky.ProcNelze`), takže odkaz nemůže být
          v ní — stojí vedle. Jenže důvody jsou od 7. 11. 2026 dva: stav
          regaty, který se mění ve vypsání závodu (do 11. 12. 2026 v Kalendáři),
          a **rozprava**, po které listinu vede rozhodčí (R38/R39). Odkaz na vypsání by u toho
          druhého posílal pořadatele opravovat něco, co v pořádku je.
          Rozlišuje se podle stavu regaty, ne podle textu hlášky — ten by
          stačilo na serveru přeformulovat a odkaz by se tiše rozešel. */}
      {prehled.procNelze && (
        <p className="hlaska" role="status">
          {prehled.procNelze}
          {prehled.stavZavodu !== "Vypsany" && prehled.stavZavodu !== "Odjety" ? (
            <>
              {" "}
              <Link href={`/sprava/${serie}/vypsani/${zavod}#vypsat`}>Vypsání závodu</Link> ·{" "}
              <Link href="/napoveda#vypsat-regatu">jak se regata vypisuje</Link>
            </>
          ) : null}
        </p>
      )}

      <SpriteIkon />
      <Schema
        lode={prehled.lode}
        kategorie={prehled.kategorie}
        polohy={polohy}
        telefony={telefony}
        tracker={(await oknoRegaty(serie, zavod)).vidi ? `/sprava/${serie}/tracker/${zavod}` : null}
        zavodNazev={prehled.zavodNazev}
      />

      <Fronta
        lode={vZavode}
        kategorie={prehled.kategorie}
        s={spolecne}
        smiSpravovat={prehled.smiSpravovat}
        pridat={
          prehled.smiSpravovat && (
            <PridatLod serie={serie} zavod={zavod} volne={volne} kategorie={prehled.kategorie} zpravy={zpravy} />
          )
        }
      />

      {vZavode.length === 0 && (
        <p className="prazdno">
          Zapsaná zatím není žádná loď.{" "}
          <Link href={`/serie/${serie}/zavody/${zavod}/prihlaska`}>Veřejná přihláška</Link> ·{" "}
          <Link href={`/serie/${serie}/zavody/${zavod}`}>co je venku</Link>
        </p>
      )}

      <MimoZavod lode={zrusene} s={spolecne} />

      {pomocnici && (
        <PomocUVody
          serie={serie}
          zavod={zavod}
          smiZaskrtavat={pomocnici.smiZaskrtavat}
          poradatele={pomocnici.poradatele}
        />
      )}

      </div>
      <PataRegaty serie={serie} zavod={zavod} usek="prihlasky" hlaseni={zpravy.regata} />
    </>
  );
}

/** Plné znění souhlasu, který kapitán dal pořadateli mimo web (nález R9). */
const SOUHLAS =
  "Kapitán mi potvrdil souhlas s pravidly závodu, s účastí na vlastní nebezpečí, se zaznamenáváním polohy lodi a splnění podmínek účasti závodu";

/**
 * <b>Přihlásit loď na místě</b> je první řádek fronty, nad „Na tahu jsi
 * ty" (Filip, 12. 12. 2026). Loď stojí u stolu, takže se zapíše rovnou
 * jako na místě (`naMiste`, jedno volání API) a otevře se její osa na
 * prvním nehotovém kroku. Loď z ročníku jedním řádkem, nová loď se
 * rozbaluje.
 *
 * Souhlas kapitána pořadatel jen zaznamenává za něj, takže se
 * <b>nevynucuje</b> — loď domluvená telefonem na startu se zapsat musí
 * i bez něj, a prázdno je pravda, kdežto dosazený souhlas by byl doklad
 * o něčem, co se nestalo (nález R9, 28. 10. 2026). Plné znění je
 * v `title`; viditelná je krátká věta.
 */
function PridatLod({
  serie,
  zavod,
  volne,
  kategorie,
  zpravy,
}: {
  serie: string;
  zavod: string;
  volne: LodNaZastavce[];
  kategorie: string[];
  zpravy: { nova?: string; nazev?: string; kategorie?: string; cisloPlachty?: string; typ?: string; jmeno?: string; prijmeni?: string };
}) {
  return (
    <section className="rp-pridat" aria-labelledby="rp-pridat-h">
      <h2 id="rp-pridat-h">
        <I n="pridat" />
        Přihlásit loď na místě
      </h2>
      {volne.length > 0 && (
        <form action={prihlasAkce} className="rp-pridat-f">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="naMiste" value="ano" />
          <select name="prihlaskaId" required defaultValue="" aria-label="Loď z ročníku">
            <option value="" disabled>
              Loď z ročníku · {volne.length} volných
            </option>
            {kategorie.map((k) => {
              const vKategorii = volne.filter((l) => l.kategorie === k);
              return (
                vKategorii.length > 0 && (
                  <optgroup key={k} label={k}>
                    {vKategorii.map((l) => (
                      <option key={l.prihlaskaId} value={l.prihlaskaId}>
                        {l.lod}
                        {l.cisloPlachty ? ` · ${l.cisloPlachty}` : ""} · {l.majitel}
                      </option>
                    ))}
                  </optgroup>
                )
              );
            })}
          </select>
          <label className="rp-souhlas" title={SOUHLAS}>
            <input type="checkbox" name="souhlas" value="ano" aria-label={SOUHLAS} />
            podmínky účasti
          </label>
          <button type="submit" className="rz-btn">
            Přihlásit
          </button>
        </form>
      )}
      <details className="rp-nova" open={zpravy.nova === "1"}>
        <summary title="Nová loď, kterou ročník ještě nezná">
          <I n="pridat" />
          nová loď
        </summary>
        <form action={novaLodAkce} className="formular">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="naMiste" value="ano" />
          <label>
            Název lodi
            <input name="nazev" required maxLength={120} defaultValue={zpravy.nazev} />
          </label>
          <label>
            Kategorie
            <select name="kategorie" required defaultValue={zpravy.kategorie ?? ""}>
              <option value="" disabled>
                Vyber kategorii
              </option>
              {kategorie.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            Číslo plachty
            <input name="cisloPlachty" maxLength={20} placeholder="CZE 430" defaultValue={zpravy.cisloPlachty} />
          </label>
          <label>
            Typ lodi
            <input name="typ" maxLength={80} placeholder="Pirát" defaultValue={zpravy.typ} />
          </label>
          <label>
            Jméno majitele
            <input name="jmeno" required maxLength={80} defaultValue={zpravy.jmeno} />
          </label>
          <label>
            Příjmení majitele
            <input name="prijmeni" required maxLength={80} defaultValue={zpravy.prijmeni} />
          </label>
          <label title={SOUHLAS}>
            <input type="checkbox" name="souhlas" value="ano" aria-label={SOUHLAS} /> Kapitán potvrdil podmínky účasti
          </label>
          <button type="submit">Založit a přihlásit</button>
          {/* Následek se do `title` nevejde: rozhoduje o bodech celého
              ročníku, a ten se na dotyku neukáže. */}
          <p className="poznamka">
            Loď se stane účastníkem celého ročníku; za regaty, kde nebyla, dostane body podle{" "}
            <Link href="/pravidla">pravidel</Link>.
          </p>
        </form>
      </details>
    </section>
  );
}

/**
 * <b>Kdo dneska pomáhá u startu a u cíle</b> (nález K8, rozhodnuto Filipem
 * 28. 10. 2026). Zaškrtává se v klubovně u zápisu, kde rozhodčí stejně
 * sedí. Od 7. 12. 2026 jako štítky: jméno je tlačítko, fajfka říká stav.
 *
 * Nabízejí se pořadatelé <b>celého ročníku</b>. U zdejšího pořadatele
 * štítek není tlačítko: start i cíl má otevřený tak jako tak, a kdyby
 * se dal přepnout, rozhodčí by si myslel, že na něm příznak nefunguje.
 */
function PomocUVody({
  serie,
  zavod,
  smiZaskrtavat,
  poradatele,
}: {
  serie: string;
  zavod: string;
  smiZaskrtavat: boolean;
  poradatele: PoradatelRocniku[];
}) {
  return (
    <section className="rp-pomoc" aria-labelledby="rp-pomoc-h">
      <h2
        id="rp-pomoc-h"
        title={
          smiZaskrtavat
            ? "Zaškrtnutý smí na téhle regatě převzít velení, pustit startovní proceduru a zapsat start, konec a dojezdy. Startovní listinu to neotevírá."
            : "Zaškrtává rozhodčí ročníku."
        }
      >
        <I n="start" />
        Pomoc u startu a cíle
      </h2>
      {poradatele.length === 0 ? (
        <p className="prazdno">
          Ročník nemá pořadatele k zaškrtnutí ·{" "}
          <Link href={`/sprava/${serie}/opravneni`}>oprávnění ročníku</Link>
        </p>
      ) : (
        <ul className="rp-stitky">
          {poradatele.map((p) => (
            <li key={p.uzivatelId}>
              {p.jeZdejsi || !smiZaskrtavat ? (
                <span
                  className={`rp-stitek${p.jeZdejsi || p.pomaha ? " zap" : ""}`}
                  title={p.jeZdejsi ? "Pořadatel téhle regaty — start i cíl má otevřený" : p.pomaha ? "Pomáhá u startu a cíle" : "Nepomáhá"}
                >
                  {(p.jeZdejsi || p.pomaha) && <I n="hotovo" />}
                  {p.jmeno}
                  {p.jeZdejsi && <small>pořadatel</small>}
                </span>
              ) : (
                <form action={pomocAkce}>
                  <input type="hidden" name="serie" value={serie} />
                  <input type="hidden" name="zavod" value={zavod} />
                  <input type="hidden" name="uzivatelId" value={p.uzivatelId} />
                  <input type="hidden" name="jmeno" value={p.jmeno} />
                  <input type="hidden" name="pomaha" value={p.pomaha ? "ne" : "ano"} />
                  <button
                    type="submit"
                    className={`rp-stitek${p.pomaha ? " zap" : ""}`}
                    aria-pressed={p.pomaha}
                    title={`${p.pomaha ? "Pomáhá — klepnutím odškrtnout" : "Nepomáhá — klepnutím zaškrtnout"}${p.zaskrtl ? ` · zaškrtl ${p.zaskrtl}` : ""}`}
                  >
                    {p.pomaha ? <I n="hotovo" /> : <I n="pridat" />}
                    {p.jmeno}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Věta po zápisu. Skládá se tady, protože akce zná jen jméno a stav. */
function hotovo(stav: string, lod?: string, nastav?: StavUcasti, clen?: string, pocet?: string) {
  const kdo = lod ?? "Loď";

  switch (stav) {
    case "prihlasena":
      return `${kdo} je zapsaná. Až dorazí, klepni Přijela.`;
    case "naMiste":
      return `${kdo} je zapsaná a na místě. Další krok je na řadě u lodi.`;
    case "souhlas":
      return `${kdo}: souhlas zaznamenaný.`;
    case "zapsano":
      return `Prověřené přihlášky zapsané: ${pocet ?? 0}.`;
    case "jiz":
      return `${kdo} už přihlášená byla. Nic se nezměnilo.`;
    case "prepnuto":
      return nastav ? `${kdo}: ${STAVY_UCASTI[nastav].popis}` : "Hotovo.";
    case "startovne":
      return `${kdo}: startovné uloženo.`;
    case "smazano":
      return `${kdo}: přihláška smazaná.`;
    case "vyrazen":
      return `${clen ?? "Člověk"} už v posádce lodi ${lod ?? ""} není.`;
    default:
      return "Hotovo.";
  }
}

/**
 * Zadání nové lodi znovu, z adresy — pro odpověď na otázku po podobné
 * lodi. `jinaLod` říká, že se podruhé už neptáme.
 */
function SkryteZadani({
  serie,
  zavod,
  zpravy,
  nazev,
}: {
  serie: string;
  zavod: string;
  zpravy: { kategorie?: string; jmeno?: string; prijmeni?: string; cisloPlachty?: string; typ?: string; souhlas?: string; naMiste?: string };
  nazev: string;
}) {
  return (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="nazev" value={nazev} />
      <input type="hidden" name="kategorie" value={zpravy.kategorie ?? ""} />
      <input type="hidden" name="jmeno" value={zpravy.jmeno ?? ""} />
      <input type="hidden" name="prijmeni" value={zpravy.prijmeni ?? ""} />
      <input type="hidden" name="cisloPlachty" value={zpravy.cisloPlachty ?? ""} />
      <input type="hidden" name="typ" value={zpravy.typ ?? ""} />
      <input type="hidden" name="jinaLod" value="ano" />
      {zpravy.souhlas === "ano" && <input type="hidden" name="souhlas" value="ano" />}
      {zpravy.naMiste === "ano" && <input type="hidden" name="naMiste" value="ano" />}
    </>
  );
}

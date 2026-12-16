import Link from "@/app/sprava/odkaz";
import { krokZe, nazevStavu, type RozjizdkaRadek } from "@/lib/vysledky";
import { NAZVY_STAVU, type TratNaVyber } from "@/lib/trat";
import {
  NAZVY_ZASTAVEK,
  SLOVO_DLAZDICE,
  ZASTAVKY,
  obrazKarty,
  vysledku,
  type Kdo,
  type ObrazKarty,
} from "@/lib/karta-rozjizdky";
import {
  odpojTratAkce,
  orientacniStartAkce,
  poharAkce,
  stavAkce,
  stavTratiURozjizdkyAkce,
} from "../akce";
import { I, type Ikona } from "@/app/sprava/ikony";
import { VyberTrati, type DlazdiceTrati } from "./vyber-trati";
import { NahledTrati } from "@/app/nahled-trati";
import type { PrvekNaMape } from "@/app/mapka-trati";

/**
 * <b>Karta rozjížďky obrázkem</b> (Filip, 7. 12. 2026; maketa
 * `docs/makety/rizeni-rozjizdek.html`). Dlaždice s číslem, osa se zastávkami,
 * fakta v pevných buňkách a „na koho se čeká". Tlačítko jen tam, kde se čeká
 * na tebe; vzácné úkony v „Dalších úkonech" s ikonami toho, co v nich je.
 *
 * Na široké obrazovce je karta řádkem (osy pod sebou tvoří schéma regaty),
 * pod 900 px se složí. Bez javascriptu.
 */
export type KartaProps = {
  serie: string;
  zavod: string;
  rozjizdka: RozjizdkaRadek;
  uznana: boolean;
  otevriRevizi: boolean;
  trat?: TratNaVyber;
  /** „Trať N" jako v editoru bójí. */
  cisloTrati?: number;
  /** Prvky přiřazené trati pro malou mapku v údaji „Trať N". */
  mapkaTrati?: PrvekNaMape[];
  stejnaTrat: number[];
  /** Tratě na výběr jako dlaždice s mapkou. `null` je výpadek čtení. */
  naVyber: DlazdiceTrati[] | null;
  /** Trať otevřená v detailu výběru (`?nahled=`), jen u téhle rozjížďky. */
  nahled?: number;
  vicDnu: boolean;
  /**
   * Smí ten, kdo se dívá, říct orientační čas startu? Tatáž brána jako
   * ohlášení rozjížďky; stránka ji zná z `smiPridatRozjizdku`.
   */
  smiOhlasit?: boolean;
  /** Teď, v milisekundách — kvůli minutám u rozjížďky, která jede. */
  ted: number;
  /**
   * Výsledek úkonu nad touhle rozjížďkou. Stojí v kartě, ne nahoře nad
   * stránkou: po odeslání se vrací sem (`#rozjizdka-N`) a hláška nahoře by
   * zůstala mimo obrazovku (Filip, 7. 12. 2026: „focus odskočí a nevidím,
   * co se stalo").
   */
  hlaska?: { text: string; chyba: boolean };
  /** Den skončil: předběžný zápis zamkne až uznání (DR13). */
  poPristavu?: boolean;
};

export function obrazRozjizdky(r: RozjizdkaRadek, maTrat: boolean, uznana: boolean, poPristavu = false): ObrazKarty {
  return obrazKarty({
    stav: r.stav,
    stavVysledku: r.stavVysledku,
    pocetVysledku: r.pocetVysledku,
    maTrat,
    smiZapisovat: r.smiZapisovat,
    duvodRevize: r.duvodRevize,
    uznana,
    poPristavu,
  });
}

export const IKONA_KDO: Record<Kdo, Ikona> = {
  ty: "ty",
  voda: "plachta",
  klid: "hodiny",
  hotovo: "hotovo",
  zruseno: "zrus",
  oprava: "oprava",
};

export function KartaRozjizdky(p: KartaProps) {
  const { serie, zavod, rozjizdka: r } = p;
  const obraz = obrazRozjizdky(r, !!p.trat, p.uznana, p.poPristavu);
  const zapis = `/sprava/${serie}/vysledky/${zavod}/${r.cislo}`;
  const protesty = r.protesty ?? [];
  const tahNaTobe = obraz.tah.akce !== null;

  return (
    <>
    {p.hlaska && (
      <p className={`rz-hlaska${p.hlaska.chyba ? " chyba" : ""}`} role={p.hlaska.chyba ? "alert" : "status"}>
        <I n={p.hlaska.chyba ? "zrus" : "hotovo"} /> {p.hlaska.text}
      </p>
    )}
    <article
      className={`rz-karta${tahNaTobe ? " tah-na-tobe" : ""}${obraz.zrusena ? " zrusena" : ""}${obraz.vada ? " vadna" : ""}`}
      aria-label={`${r.cislo}. rozjížďka, ${SLOVO_DLAZDICE[r.stav]}`}
    >
      <Dlazdice r={r} vicDnu={p.vicDnu} ted={p.ted} />
      <Osa obraz={obraz} protest={protesty.length > 0} />

      <div className="rz-fk">
        {obraz.zrusena ? (
          <Fakt ikona="zrus" trida="siroky" nadpis="zrušená" popis={r.duvodZruseni ?? undefined} />
        ) : (
          <>
            <Fakt
              ikona="plachta"
              nadpis={
                r.stav === "Planovana" ? "—" : r.stav === "Probiha" ? String(r.pocetVysledku) : vysledku(r.pocetVysledku)
              }
              popis={r.stav === "Planovana" ? "zatím nejela" : r.stav === "Probiha" ? "v cíli" : undefined}
            />
            <FaktTrati {...p} />
            <Fakt
              ikona="papir"
              nadpis={<Link href={zapis}>{r.stav === "Probiha" ? "živě" : "zápis"}</Link>}
              popis={
                r.stav === "Probiha"
                  ? "dojezdy přibývají z cílové obrazovky"
                  : `${nazevStavu(r.stavVysledku)}${r.maPapir ? " · papír ✓" : ""}`
              }
            />
            {protesty.length > 0 ? (
              <Fakt
                ikona="kladivko"
                trida="pr"
                nadpis={
                  `${protesty[0].lod} → ${protesty[0].kod?.toUpperCase() ?? "—"}` +
                  (protesty.length > 1 ? ` +${protesty.length - 1}` : "")
                }
                popis="rozhodnutí protestu"
              />
            ) : (
              <div className="rz-fc prazdna" />
            )}
            {r.duvodVraceni && <Fakt ikona="zpet" trida="siroky vracena" nadpis="vrácená do hry" popis={r.duvodVraceni} />}
          </>
        )}
      </div>

      <div className="rz-tah-sl">
        <div className={`rz-tah ${obraz.tah.kdo}`}>
          <span className="rz-kdo">
            <I n={IKONA_KDO[obraz.tah.kdo]} />
          </span>
          <div>
            <b>{obraz.tah.nadpis}</b>
            {obraz.tah.popis && <small>{obraz.tah.popis}</small>}
          </div>
        </div>
        <TlacitkoTahu {...p} akce={obraz.tah.akce} zapis={zapis} />
      </div>

      {!p.uznana && <DalsiUkony {...p} />}
    </article>
    </>
  );
}

function Dlazdice({ r, vicDnu, ted }: { r: RozjizdkaRadek; vicDnu: boolean; ted: number }) {
  const trida = { Planovana: "plan", Probiha: "jede", Dokoncena: "odjeta", Zrusena: "zrus" }[r.stav];
  const minut = r.stav === "Probiha" && r.startV ? Math.max(0, Math.floor((ted - Date.parse(r.startV)) / 60000)) : null;
  return (
    <div className={`rz-dl rz-dl-${trida}`} aria-hidden="true">
      <span className="rz-dl-st">{SLOVO_DLAZDICE[r.stav]}</span>
      <span className="rz-dl-cis">{r.cislo}</span>
      <span className="rz-dl-cas">
        {/* Orientační čas jen do startu a s „≈": je to slib, ne start
            (Filip, 10. 12. 2026). */}
        {r.startV ? cas(r.startV) : orientacni(r) ? `≈ ${cas(orientacni(r)!)}` : "—"}
        {vicDnu && (r.startV ?? orientacni(r)) && <small>{den((r.startV ?? orientacni(r))!)}</small>}
        {minut !== null && <small>{minut} min</small>}
        {!r.doSerie && <small>mimo pohár</small>}
      </span>
    </div>
  );
}

export function Osa({ obraz, protest, mini }: { obraz: ObrazKarty; protest?: boolean; mini?: boolean }) {
  return (
    <ol className={`rz-osa${obraz.zrusena ? " zrus" : ""}${mini ? " mini" : ""}`}>
      {ZASTAVKY.map((z, i) => {
        const ted = z === obraz.ted;
        const trida = ted ? ` ted ${obraz.barva}` : i < obraz.hotovo ? " ok" : "";
        return (
          <li key={z} className={`rz-z${trida}`}>
            <span className="rz-kr">
              <I n={z} />
              {z === "vysledky" && protest && (
                <em className="rz-odz" title="Rozhodnutí protestu">
                  <I n="kladivko" />
                </em>
              )}
            </span>
            {!mini && <b>{NAZVY_ZASTAVEK[z]}</b>}
            {!mini && ted && obraz.slovo && <small>{obraz.slovo}</small>}
          </li>
        );
      })}
    </ol>
  );
}

function Fakt({
  ikona,
  nadpis,
  popis,
  trida,
  children,
}: {
  ikona: Ikona;
  nadpis: React.ReactNode;
  popis?: string;
  trida?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`rz-fc${trida ? ` ${trida}` : ""}`}>
      <I n={ikona} />
      <div>
        <b>{nadpis}</b>
        {popis && <small>{popis}</small>}
        {children}
      </div>
    </div>
  );
}

/** Číslo trati jako v editoru bójí a odkaz rovnou na ni. */
function FaktTrati({ serie, zavod, rozjizdka, trat, cisloTrati, mapkaTrati, stejnaTrat }: KartaProps) {
  if (trat) {
    const odkaz = `/sprava/${serie}/boje/${zavod}?trat=${trat.id}${cisloTrati ? `#trat-${cisloTrati}` : ""}`;
    return (
      <Fakt
        ikona="trat"
        trida={mapkaTrati?.length ? "s-mapkou" : undefined}
        nadpis={<Link href={odkaz}>Trať {cisloTrati ?? ""}</Link>}
        popis={`${NAZVY_STAVU[trat.stav]}${stejnaTrat.length ? ` · s ${stejnaTrat.join(". a ")}.` : ""}`}
      >
        {/* Malá mapka trati (Filip, 10. 12. 2026): kterou trať rozjížďka
            jede, je vidět bez otevírání editoru. Klepnutí vede tamtéž
            jako „Trať N"; čtečka dostane odkaz jen jednou. */}
        {!!mapkaTrati?.length && (
          <Link href={odkaz} className="rz-mapka" tabIndex={-1} aria-hidden="true">
            <NahledTrati prvky={mapkaTrati} sirka={160} vyska={72} />
          </Link>
        )}
      </Fakt>
    );
  }
  if (rozjizdka.stav === "Dokoncena") return <Fakt ikona="trat" nadpis="—" popis="bez trati" />;
  return <Fakt ikona="trat" trida="chybi" nadpis="chybí" popis="trať se přiřazuje" />;
}

function TlacitkoTahu({
  serie,
  zavod,
  rozjizdka,
  naVyber,
  nahled,
  akce,
  zapis,
}: KartaProps & { akce: ObrazKarty["tah"]["akce"]; zapis: string }) {
  switch (akce) {
    case "zapsat":
      return (
        <Link className="rz-btn" href={zapis}>
          <I n="vysledky" /> Zapsat výsledky
        </Link>
      );
    case "opravit":
      return (
        <Link className="rz-btn" href={zapis}>
          <I n="oprava" /> Opravit zápis
        </Link>
      );
    case "cil":
      return (
        <Link className="rz-btn" href={`${zapis}/cil`}>
          <I n="cil" /> Cílová obrazovka
        </Link>
      );
    case "trat":
      if (naVyber === null) return <p className="rz-pozn">Tratě se teď nedaří načíst.</p>;
      return <VyberTrati serie={serie} zavod={zavod} cislo={rozjizdka.cislo} dlazdice={naVyber} nahled={nahled} />;
    default:
      return null;
  }
}

/** Řádek v „Dalších úkonech": ikona, co to je, a co to udělá. */
function Polozka({
  ikona,
  nazev,
  nasledek,
  nebezpecne,
  otevreno,
  children,
}: {
  ikona: Ikona;
  nazev: string;
  nasledek: string;
  nebezpecne?: boolean;
  otevreno?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className={`rz-pu${nebezpecne ? " nebezpecne" : ""}`} open={otevreno}>
      <summary>
        <span className="rz-pi">
          <I n={ikona} />
        </span>
        <span>
          <b>{nazev}</b>
          <small>{nasledek}</small>
        </span>
        <span className="rz-sip" aria-hidden="true">
          ›
        </span>
      </summary>
      <div className="rz-pu-telo">{children}</div>
    </details>
  );
}

function Skryte({ serie, zavod, cislo }: { serie: string; zavod: string; cislo: number }) {
  return (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="cislo" value={cislo} />
    </>
  );
}

/**
 * <b>Další úkony</b>: v zavřeném stavu ukazují ikony toho, co v nich je,
 * aby nebyly hádankou. Rozbalené jsou řádky s ikonou, názvem a následkem;
 * formulář se otevře až u vybraného řádku.
 */
/** Orientační čas startu, dokud rozjížďka nemá skutečný start. */
const orientacni = (r: RozjizdkaRadek) =>
  r.stav === "Planovana" && !r.startV ? (r.orientacniStartV ?? null) : null;

/** Okamžik jako hodnota pole `datetime-local` v čase Orlíku. */
const doPole = (iso: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(iso)).replace(" ", "T");

function DalsiUkony({ serie, zavod, rozjizdka: r, trat, otevriRevizi, smiOhlasit, ted }: KartaProps) {
  // „Podepsat" (→ Schvaleno) se nenabízí: zamyká konec dne a uznání.
  const mozne = r.mozneStavy.filter((na) => na !== "Schvaleno");
  const vratitDoHry = r.stavVysledku === "Eliminovano" && mozne.includes("Navrzeno");
  const kroky = mozne.filter((na) => na !== "KRevizi" && na !== "Eliminovano" && !(vratitDoHry && na === "Navrzeno"));
  const odjeto = r.stav === "Dokoncena";
  const tratUkony = !!trat && !odjeto;

  const cipy: { ikona: Ikona; text: string }[] = [];
  if (mozne.includes("KRevizi")) cipy.push({ ikona: "oprava", text: "oprava" });
  if (vratitDoHry) cipy.push({ ikona: "zpet", text: "vrátit do hry" });
  for (const na of kroky) cipy.push({ ikona: "hotovo", text: krokZe(r.stavVysledku, na).tlacitko.toLowerCase() });
  const casUkon = !!smiOhlasit && r.stav === "Planovana" && !r.startV;
  if (casUkon) cipy.push({ ikona: "hodiny", text: "čas" });
  if (tratUkony) cipy.push({ ikona: "odpojit", text: "trať" });
  if (r.smiDoPoharu) cipy.push({ ikona: "pohar", text: "pohár" });
  if (mozne.includes("Eliminovano")) cipy.push({ ikona: "zrus", text: "zrušit" });
  if (cipy.length === 0) return null;

  return (
    <details className="rz-dalsi" open={otevriRevizi}>
      <summary>
        <span className="rz-tri" aria-hidden="true">⋯</span>
        <span className="skryte">Další úkony:</span>
        {cipy.map((c) => (
          <span key={c.text} className="rz-ch">
            <I n={c.ikona} />
            {c.text}
          </span>
        ))}
      </summary>
      <div className="rz-panel">
        {mozne.includes("KRevizi") && (
          <Polozka
            ikona="oprava"
            nazev="Chyba v zápisu"
            nasledek="otevře zápis k opravě · napíšeš, co je špatně"
            otevreno={otevriRevizi}
          >
            <form action={stavAkce} className="rz-formular">
              <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
              <input type="hidden" name="stav" value="KRevizi" />
              <input type="hidden" name="ze" value={r.stavVysledku} />
              <label>
                Co je špatně
                <textarea name="duvod" required rows={2} maxLength={400} placeholder="U Aničky sedí čas, ne pořadí." />
              </label>
              <button type="submit" className="rz-btn">Vrátit k opravě</button>
            </form>
          </Polozka>
        )}

        {/* <b>Zrušená se vrací jen ze dvou důvodů</b> (VY6): o zrušení dostaly
            posádky zprávu, jedno klepnutí by z něj udělalo omyl. */}
        {vratitDoHry && (
          <Polozka ikona="zpet" nazev="Vrátit do hry" nasledek="jen ze dvou důvodů · zápis začíná od návrhu">
            <form action={stavAkce} className="rz-formular rz-vraceni">
              <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
              <input type="hidden" name="stav" value="Navrzeno" />
              <label className="rz-zaskrt">
                <input type="radio" name="vraceni" value="OmylVZapisu" required />
                <span>
                  V zápisu je omyl, N nevisela
                  <small>zrušení zapsal někdo omylem, na vodě se jelo dál</small>
                </span>
              </label>
              <label className="rz-zaskrt">
                <input type="radio" name="vraceni" value="RozhodlaKomise" required />
                <span>
                  Rozhodla komise o nápravě
                  <small>ZPJ 64.2</small>
                </span>
              </label>
              <label className="rz-komise">
                Co komise rozhodla
                <input name="duvod" maxLength={400} placeholder="číslo rozhodnutí nebo věta" />
              </label>
              <button type="submit" className="rz-btn">Vrátit {r.cislo}. rozjížďku do hry</button>
            </form>
          </Polozka>
        )}

        {kroky.map((na) => {
          const krok = krokZe(r.stavVysledku, na);
          return (
            <form key={na} action={stavAkce} className="rz-pu-form">
              <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
              <input type="hidden" name="stav" value={na} />
              <input type="hidden" name="ze" value={r.stavVysledku} />
              <button type="submit" title={krok.popis}>
                <span className="rz-pi">
                  <I n="hotovo" />
                </span>
                <span>
                  <b>{krok.tlacitko}</b>
                  <small>{krok.popis}</small>
                </span>
              </button>
            </form>
          );
        })}

        {casUkon && (
          <Polozka
            ikona="hodiny"
            nazev="Orientační čas"
            nasledek={
              r.orientacniStartV
                ? `≈ ${cas(r.orientacniStartV)} · zpřesnit nebo smazat · start řídí appka`
                : "řekne posádkám, kdy zhruba se začne · start řídí appka"
            }
          >
            <form action={orientacniStartAkce} className="rz-formular">
              <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
              <label>
                Kdy zhruba
                <input
                  type="datetime-local"
                  name="orientacni"
                  required
                  defaultValue={doPole(r.orientacniStartV ?? new Date(ted).toISOString())}
                />
              </label>
              <button type="submit" className="rz-btn">
                <I n="hodiny" /> {r.orientacniStartV ? "Zpřesnit čas" : "Říct čas"}
              </button>
            </form>
            {r.orientacniStartV && (
              <form action={orientacniStartAkce} className="rz-formular">
                <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
                <input type="hidden" name="smazat" value="ano" />
                <button type="submit" className="rz-btn sek">Smazat čas</button>
              </form>
            )}
          </Polozka>
        )}

        {tratUkony && trat && (
          <Polozka ikona="trat" nazev="Trať" nasledek={`${NAZVY_STAVU[trat.stav]} · schválit, vrátit, odpojit`}>
            {/* TR7: po vyzývacím znamení věta místo tlačítka. */}
            {trat.smiPrijmout && trat.procNejdePrijmout && (
              <p className="poznamka" role="status">{trat.procNejdePrijmout}</p>
            )}
            {trat.smiPrijmout && !trat.procNejdePrijmout && (
              <form action={stavTratiURozjizdkyAkce} className="rz-formular">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="trat" value={trat.id} />
                <input type="hidden" name="cislo" value={r.cislo} />
                <input type="hidden" name="krok" value="prijeti" />
                <button type="submit" className="rz-btn">Schválit trať</button>
              </form>
            )}
            {trat.smiPrijmout && trat.stav === "Hotovo" && (
              <form action={stavTratiURozjizdkyAkce} className="rz-formular">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="trat" value={trat.id} />
                <input type="hidden" name="cislo" value={r.cislo} />
                <input type="hidden" name="krok" value="vraceni" />
                <label>
                  Co chybí
                  <input name="duvod" placeholder="chybí cílová bóje" maxLength={200} />
                </label>
                <button type="submit" className="rz-btn sek">Vrátit stavitelům</button>
              </form>
            )}
            <form action={odpojTratAkce} className="rz-formular">
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="trat" value={trat.id} />
                <input type="hidden" name="cislo" value={r.cislo} />
              <input type="hidden" name="potvrzeno" value="ano" />
              <button type="submit" className="rz-btn sek" title="Rozjížďka zůstane, trať se uvolní.">
                <I n="odpojit" /> Odpojit trať
              </button>
            </form>
          </Polozka>
        )}

        {r.smiDoPoharu && (
          <form action={poharAkce} className="rz-pu-form">
            <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
            <input type="hidden" name="doSerie" value={r.doSerie ? "ne" : "ano"} />
            <button type="submit">
              <span className="rz-pi">
                <I n="pohar" />
              </span>
              <span>
                <b>{r.doSerie ? "Vyndat z poháru" : "Vrátit do poháru"}</b>
                <small>
                  {r.doSerie
                    ? "body přestanou platit v poháru · výsledek regaty zůstává"
                    : "body se zase počítají do poháru"}
                </small>
              </span>
            </button>
          </form>
        )}

        {mozne.includes("Eliminovano") && (
          <Polozka ikona="zrus" nazev="Zrušit rozjížďku" nasledek="nepočítá se nikde · napíšeš důvod" nebezpecne>
            <form action={stavAkce} className="rz-formular">
              <Skryte serie={serie} zavod={zavod} cislo={r.cislo} />
              <input type="hidden" name="stav" value="Eliminovano" />
              <input type="hidden" name="ze" value={r.stavVysledku} />
              <label>
                Proč se ruší
                <textarea
                  name="duvod"
                  required
                  rows={2}
                  maxLength={400}
                  placeholder="Přešla bouřka, zrušeno pro bezpečnost."
                  title="ZPJ 32.1: chyba v proceduře, počasí, posunutá značka, nebo jiný důvod."
                />
              </label>
              <label className="rz-zaskrt">
                <input type="checkbox" name="naprava" value="ano" />
                <span>Je to náprava po protestu (ZPJ 61.4(c))</span>
              </label>
              <button type="submit" className="rz-btn nebezpecne">Zrušit rozjížďku</button>
              <small className="rz-pozn">
                Důkazy před zrušením (ZPJ 61.4(d)):{" "}
                <Link href={`/sprava/${serie}/tracker/${zavod}`}>záznam trasy</Link>
              </small>
            </form>
          </Polozka>
        )}
      </div>
    </details>
  );
}

const cas = (iso: string) =>
  new Date(iso).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" });

const den = (iso: string) =>
  new Date(iso).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague", weekday: "short", day: "numeric", month: "numeric" });

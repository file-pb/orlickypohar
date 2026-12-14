import Link from "@/app/sprava/odkaz";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { DUVODY_VRACENI } from "@/lib/prijeti-trati";
import { cipyKontroly, obrazTrati, prvku } from "@/lib/karta-trati";
import { DUVOD_NEJVIC, type Prvek, type Trat } from "@/lib/trat";
import { odpojTratAkce, stavTratiAkce, zahodTratAkce } from "./akce";
import { IT, type IkonaTrati } from "./ikony-trati";
import { DlazdiceTrati, kdy, OsaTrati, TahTrati, ZamekJizdy } from "./vyber-trati";

/**
 * <b>Karta vybrané trati</b> (Filip, 7. 12. 2026; maketa
 * `docs/makety/karta-trati.html`). Jazyk karty rozjížďky: dlaždice, osa
 * stavba → hotovo → přijato, čipy kontroly stavby, fakta v pevných buňkách
 * a „na koho se čeká". <b>Tlačítko jen tam, kde je tah na tobě</b>; vzácné
 * úkony (odepnout, přestavba, smazat) jsou pod ⋯ s ikonou a následkem.
 *
 * Vysvětlující odstavce zmizely (Filip tamtéž: *„zredukuj ty popisné
 * spagetti texty"*). Věta zůstává jen u nevratného úkonu; co chybí, řeknou
 * čipy kontroly a rada je v `title`.
 *
 * <b>Co kdo smí, přichází ze serveru</b> (`smi*`), tady se podle toho jen
 * skrývají tlačítka. Podmínky přijetí neblokují — rozhodčí vidí, co chybí,
 * a rozhodne sám. Bez javascriptu: formuláře a `<details>`.
 */
export function KartaTrati({
  serie,
  zavod,
  trat,
  prvky,
  cislo,
  cisloPredchozi,
  stejnaJako,
  potvrdit,
}: {
  serie: string;
  zavod: string;
  trat: Trat;
  prvky: Prvek[];
  /** „Trať N" — pořadí v regatě. */
  cislo: number;
  /** Číslo trati, na kterou tahle navazuje (`nahrazujeId`). */
  cisloPredchozi?: number;
  /** Rozjížďky se shodným předpisem trati, bez té vlastní. */
  stejnaJako: number[];
  /** Na co se server ptá podruhé: `odpojit`, nebo `smazat`. */
  potvrdit?: string;
}) {
  const obraz = obrazTrati({
    stav: trat.stav,
    pocetPrvku: prvky.length,
    smiPrijmout: trat.smiPrijmout,
    duvodVraceni: trat.duvodVraceni,
  });
  const okno = `/sprava/${serie}/vysledky/${zavod}`;
  const prijata = obraz.faze === "prijato";

  return (
    <article
      className={`tr-karta${obraz.tah.kdo === "ty" ? " tah-na-tobe" : ""}`}
      aria-label={`Trať ${cislo}, ${obraz.slovo}`}
    >
      <div className="tr-hk">
        <DlazdiceTrati obraz={obraz} cislo={cislo} rozjizdka={trat.cisloRozjizdky} />
        <OsaTrati obraz={obraz} prijatoV={trat.prijatoV} />
      </div>

      {obraz.faze === "vraceno" && trat.duvodVraceni && (
        <p className="tr-duvod" role="status">
          <IT n="vratit" />
          <span className="skryte">Rozhodčí vrátil: </span>
          {trat.duvodVraceni}
        </p>
      )}

      {!prijata && (
        <ul className="tr-kontrola" aria-label="Kontrola stavby">
          {cipyKontroly(prvky).map((c) => (
            <li key={c.ikona} className={c.ok ? "ok" : "chybi"} title={c.rada}>
              <span className="tr-kn-ik">
                <IT n={c.ikona} />
              </span>
              <b>{c.text}</b>
              {c.pod && <small>{c.pod}</small>}
            </li>
          ))}
        </ul>
      )}

      <div className="rz-fk tr-fk">
        {trat.cisloRozjizdky ? (
          <Fakt
            ikona="start"
            trida={trat.odjeta ? "odjeta" : undefined}
            nadpis={<Link href={`${okno}#rozjizdka-${trat.cisloRozjizdky}`}>{trat.cisloRozjizdky}. rozjížďka ›</Link>}
            popis={trat.odjeta ? "jela ✓" : undefined}
          />
        ) : (
          <Fakt ikona="start" nadpis="volná" popis="bez rozjížďky" />
        )}
        <Fakt ikona={prijata ? "oko" : "okoNe"} nadpis={prijata ? "veřejná" : "neveřejná"} />
        <Fakt ikona="trat" nadpis={prvku(prvky.length)} popis={prvky.length > 0 ? "na mapce níž" : undefined} />
        <Fakt
          ikona="razitko"
          nadpis={trat.prijal ?? "—"}
          popis={trat.prijal && trat.prijatoV ? kdy(trat.prijatoV) : undefined}
        />
        {cisloPredchozi !== undefined && (
          <Fakt ikona="navazuje" nadpis={`navazuje na Trať ${cisloPredchozi}`} />
        )}
        {stejnaJako.length > 0 && (
          <Fakt
            ikona="trat"
            nadpis={
              <>
                {"jako "}
                {stejnaJako.map((c, i) => (
                  <span key={c}>
                    {i > 0 && ", "}
                    <Link href={`${okno}#rozjizdka-${c}`}>{c}.</Link>
                  </span>
                ))}
              </>
            }
            popis="stejná trať"
          />
        )}
      </div>

      <div className="tr-tah-sl">
        {trat.zamcenoJizdou ? <ZamekJizdy cislo={trat.zamcenoJizdou} /> : <TahTrati obraz={obraz} />}
        {trat.smiHlasitHotovo && (
          <Krok
            serie={serie}
            zavod={zavod}
            trat={trat.id}
            krok="hotovo"
            ikona="hlas"
            popis={obraz.faze === "vraceno" ? "Opraveno, hlásit hotovo" : "Hlásit hotovo"}
          />
        )}
        {prijata && (
          <Link
            className="rz-btn sek"
            href={trat.cisloRozjizdky ? `${okno}/${trat.cisloRozjizdky}/cil` : okno}
          >
            {trat.cisloRozjizdky ? `Ke startu ${trat.cisloRozjizdky}. rozjížďky ›` : "Ke startu rozjížďky ›"}
          </Link>
        )}
      </div>

      <DalsiUkonyTrati serie={serie} zavod={zavod} trat={trat} cislo={cislo} potvrdit={potvrdit} />
    </article>
  );
}

/**
 * <b>Rozhodnutí rozhodčího</b>: Vrátit… / Přijmout. Stojí <b>za detailem
 * trati</b>, ne v kartě — nejdřív důkazy, pak verdikt — a drží se u spodního
 * okraje (`position: sticky`, bez javascriptu), takže ho při procházení
 * prvků a mapky nikdo nemusí hledat.
 *
 * Vrácení má vlastní formulář kvůli důvodu. Bez něj je vrácení jen „ne"
 * a stavitelé nevědí, co dodělat. Vlastní věta má přednost před čipem.
 */
export function RozhodnutiTrati({
  serie,
  zavod,
  trat,
  cislo,
}: {
  serie: string;
  zavod: string;
  trat: Trat;
  cislo: number;
}) {
  if (!trat.smiPrijmout && trat.stav !== "Hotovo") return null;

  return (
    <div className="tr-rozhodnuti">
      <p className="tr-rh-t">
        Trať {cislo}
        {trat.cisloRozjizdky ? ` · ${trat.cisloRozjizdky}. rozjížďka` : ""}
      </p>
      <div className="tr-dvojice">
        {trat.stav === "Hotovo" && (
          <details className="tr-vratit">
            <summary className="rz-btn sek tr-vratit-btn">
              <IT n="vratit" /> Vrátit…
            </summary>
            <form action={stavTratiAkce} className="rz-formular">
              <Skryte serie={serie} zavod={zavod} trat={trat.id} />
              <input type="hidden" name="krok" value="vraceni" />
              <fieldset className="cipy-duvodu">
                <legend>Co má stavitel dodělat?</legend>
                {DUVODY_VRACENI.map((d, i) => (
                  <label key={d} className="cip">
                    <input type="radio" name="duvodCip" value={d} defaultChecked={i === 0} />
                    <span>{d}</span>
                  </label>
                ))}
              </fieldset>
              <label>
                Nebo vlastními slovy
                <input name="duvod" maxLength={DUVOD_NEJVIC} placeholder="chybí cílová bóje" />
              </label>
              <button type="submit" className="rz-btn nebezpecne">
                Vrátit staviteli
              </button>
            </form>
          </details>
        )}
        {/* TR7: po vyzývacím znamení stojí místo Přijmout věta s časem.
            Server by přijetí odmítl touž větou. Vrátit… zůstává. */}
        {trat.smiPrijmout &&
          (trat.procNejdePrijmout ? (
            <p className="tr-po-znameni" role="status">
              <IT n="zamek" /> {trat.procNejdePrijmout}
            </p>
          ) : (
            <Krok serie={serie} zavod={zavod} trat={trat.id} krok="prijeti" ikona="zamek" popis="Přijmout trať" hlavni="prijmout" />
          ))}
      </div>
    </div>
  );
}

/**
 * ⋯ <b>Další úkony</b>: zavřené ukazují ikony toho, co v nich je.
 *
 * <b>Odepnutí je na jedno klepnutí</b> (Filip, 19. 10. 2026: *„to
 * odepnutí je v pořádku, to může jít hned"*), <b>smazání přes okno
 * s potvrzením</b> (tamtéž: *„aby to nešlo jen jedním klikem, kdyby o to
 * někdo zavadil"*), přestavba za druhým klepnutím. Když se server zeptá
 * podruhé (409 → `?potvrdit=`), panel se otevře sám a okno smazání taky.
 */
function DalsiUkonyTrati({
  serie,
  zavod,
  trat,
  cislo,
  potvrdit,
}: {
  serie: string;
  zavod: string;
  trat: Trat;
  cislo: number;
  potvrdit?: string;
}) {
  const zavrit = `smazat-trat-${trat.id}`;
  const cipy: { ikona: IkonaTrati; text: string }[] = [];
  if (trat.cisloRozjizdky !== null) cipy.push({ ikona: "odpojit", text: "odepnout" });
  if (trat.smiPrestavet) cipy.push({ ikona: "odemceno", text: "přestavba" });
  cipy.push({ ikona: "kos", text: "smazat" });

  return (
    <details className="rz-dalsi" open={!!potvrdit}>
      <summary>
        <span className="rz-tri" aria-hidden="true">
          ⋯
        </span>
        <span className="skryte">Další úkony:</span>
        {cipy.map((c) => (
          <span key={c.text} className={`rz-ch${c.ikona === "kos" ? " nebezpecne" : ""}`}>
            <IT n={c.ikona} />
            {c.text}
          </span>
        ))}
      </summary>
      <div className="rz-panel">
        {trat.cisloRozjizdky !== null && (
          <form action={odpojTratAkce} className="rz-pu-form">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="trat" value={trat.id} />
            {potvrdit === "odpojit" && <input type="hidden" name="potvrzeno" value="ano" />}
            <button type="submit">
              <span className="rz-pi">
                <IT n="odpojit" />
              </span>
              <span>
                <b>
                  {potvrdit === "odpojit" ? "Odepnout i tak" : "Odepnout"} z {trat.cisloRozjizdky}. rozjížďky
                </b>
                <small>vratné · trať zůstane</small>
              </span>
            </button>
          </form>
        )}

        {trat.smiPrestavet && (
          <div className="rz-pu tr-pu-druhe">
            <DruheKlepnuti
              shrnuti="Odemknout na přestavbu…"
              veta={
                trat.odjeta
                  ? "Podle téhle trati se už jelo: vznikne nová a tahle zůstane přijatá."
                  : "Veřejně se ukáže, že se trať přestavuje, a stará zmizí."
              }
              tlacitko="Ano, odemknout trať na přestavbu"
              akce={stavTratiAkce}
            >
              <Skryte serie={serie} zavod={zavod} trat={trat.id} />
              <input type="hidden" name="krok" value="prestavba" />
            </DruheKlepnuti>
          </div>
        )}

        <div className="potvrdit-smazani">
          <input type="checkbox" className="prepinac-potvrzeni" id={zavrit} defaultChecked={potvrdit === "smazat"} />
          <label className="rz-pu-form tr-smazat" htmlFor={zavrit}>
            <span className="tr-smazat-obsah">
              <span className="rz-pi">
                <IT n="kos" />
              </span>
              <span>
                <b>Smazat trať {cislo}</b>
                <small>nevratné · bóje zůstanou ve vodě</small>
              </span>
            </span>
          </label>

          <div className="modal-potvrzeni">
            <label className="pozadi-modalu" htmlFor={zavrit} aria-label="Nemazat" />
            <div className="okno-modalu" role="dialog" aria-label="Smazat trať">
              <label className="zavrit-modal" htmlFor={zavrit} aria-label="Nemazat">
                ×
              </label>
              <h3>Smazat trať {cislo}?</h3>
              <p>
                Zmizí i s prvky
                {trat.cisloRozjizdky !== null && (
                  <>
                    {" a "}
                    <b>{trat.cisloRozjizdky}. rozjížďka</b> zůstane bez trati
                  </>
                )}
                . Bóje zůstanou ve vodě. Vrátit to nejde.
              </p>
              {potvrdit === "smazat" && <p className="varovani">Podle téhle trati se už jelo.</p>}
              <div className="volby-modalu">
                <label className="spust-modal" htmlFor={zavrit}>
                  Nemazat
                </label>
                <form action={zahodTratAkce}>
                  <input type="hidden" name="serie" value={serie} />
                  <input type="hidden" name="zavod" value={zavod} />
                  <input type="hidden" name="trat" value={trat.id} />
                  {potvrdit === "smazat" && <input type="hidden" name="potvrzeno" value="ano" />}
                  <button type="submit" className="nebezpecne">
                    {potvrdit === "smazat" ? "Smazat i tak" : "Smazat"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </details>
  );
}

function Fakt({
  ikona,
  nadpis,
  popis,
  trida,
}: {
  ikona: IkonaTrati;
  nadpis: React.ReactNode;
  popis?: string;
  trida?: string;
}) {
  return (
    <div className={`rz-fc${trida ? ` ${trida}` : ""}`}>
      <IT n={ikona} />
      <div>
        <b>{nadpis}</b>
        {popis && <small>{popis}</small>}
      </div>
    </div>
  );
}

function Skryte({ serie, zavod, trat }: { serie: string; zavod: string; trat: number }) {
  return (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="trat" value={trat} />
    </>
  );
}

function Krok({
  serie,
  zavod,
  trat,
  krok,
  popis,
  ikona,
  hlavni = "voda",
}: {
  serie: string;
  zavod: string;
  /** Které trati se krok týká — bez toho sáhne server na nejnovější. */
  trat: number;
  krok: string;
  popis: string;
  ikona: IkonaTrati;
  /** Barva plného tlačítka: přijetí zeleně jako v appce, jinak voda. */
  hlavni?: "voda" | "prijmout";
}) {
  return (
    <form action={stavTratiAkce} className="tr-krok">
      <Skryte serie={serie} zavod={zavod} trat={trat} />
      <input type="hidden" name="krok" value={krok} />
      <button type="submit" className={`rz-btn${hlavni === "prijmout" ? " prijmout" : ""}`}>
        <IT n={ikona} /> {popis}
      </button>
    </form>
  );
}

import Link from "@/app/sprava/odkaz";
import { MapkaTrati, type PrvekNaMape } from "@/app/mapka-trati";
import { NahledTrati } from "@/app/nahled-trati";
import { NAZVY_STAVU, nazevTypu, type Prvek, type StavTrati } from "@/lib/trat";
import { novaTratAkce, tratRozjizdceAkce } from "../akce";
import { I } from "@/app/sprava/ikony";
import { prvku } from "@/lib/karta-trati";

/**
 * Jedna dlaždice výběru: trať, jak ji pozná člověk na vodě. Tratě se stejným
 * předpisem jsou jedna dlaždice („Trať 1 = Trať 3", `skupinyTrati`).
 */
export type DlazdiceTrati = {
  /** Která trať se pošle: volná, je-li ve skupině, jinak ji server zkopíruje. */
  id: number;
  /** „Trať N" všech členů skupiny, vzestupně. */
  cisla: number[];
  /** Rozjížďky, které už ji jedou. */
  rozjizdky: number[];
  stav: NonNullable<StavTrati>;
  pocetPrvku: number;
  naMape: PrvekNaMape[];
  prvky: Prvek[];
};

const nazev = (d: DlazdiceTrati) => d.cisla.map((c) => `Trať ${c}`).join(" = ");

/**
 * <b>Výběr trati obrazem</b> (Filip, 7. 12. 2026: *„musí být nějaké
 * sofistikovanější vybírání trati… náhled na mapkách a možnost detailního
 * náhledu"*; maketa `docs/makety/vyber-trati.html`). Dlaždice s mapkou místo
 * řádku v rozbalovači, lupa otevře detail přímo v kartě. Bez javascriptu:
 * přepínač je obyčejné rádio, zvýraznění dělá `:has(:checked)`.
 */
export function VyberTrati({
  serie,
  zavod,
  cislo,
  dlazdice,
  nahled,
}: {
  serie: string;
  zavod: string;
  cislo: number;
  dlazdice: DlazdiceTrati[];
  /** Id trati otevřené v detailu (`?nahled=`). */
  nahled?: number;
}) {
  const zpet = `/sprava/${serie}/vysledky/${zavod}?cislo=${cislo}#rozjizdka-${cislo}`;
  const detail = nahled !== undefined ? dlazdice.find((d) => d.id === nahled) : undefined;
  if (detail) return <DetailTrati serie={serie} zavod={zavod} cislo={cislo} d={detail} zpet={zpet} />;

  // Předvolená je trať předchozí rozjížďky: na Orlíku se nejčastěji jede znovu.
  const naposled = dlazdice.find((d) => d.rozjizdky.includes(cislo - 1));
  const predvolena = (naposled ?? dlazdice[0])?.id;

  return (
    <div className="vt">
      {dlazdice.length > 0 && (
        <form action={tratRozjizdceAkce} className="vt-form">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="cislo" value={cislo} />
          <fieldset className="vt-mrizka">
            <legend className="skryte">Trať pro {cislo}. rozjížďku</legend>
            {dlazdice.map((d) => (
              <div key={d.id} className="vt-dl">
                <label>
                  <input type="radio" name="trat" value={d.id} defaultChecked={d.id === predvolena} />
                  <NahledTrati prvky={d.naMape} sirka={240} vyska={150} />
                  <span className="vt-jm">
                    {nazev(d)}
                    {d === naposled && <span className="vt-st naposled">naposled</span>}
                  </span>
                  <span className="vt-fk">
                    {prvku(d.pocetPrvku)} · {NAZVY_STAVU[d.stav]}
                    {d.rozjizdky.length > 0 && <> · jede {d.rozjizdky.map((c) => `${c}.`).join(", ")}</>}
                  </span>
                </label>
                <Link
                  className="vt-lupa"
                  href={`/sprava/${serie}/vysledky/${zavod}?cislo=${cislo}&nahled=${d.id}#rozjizdka-${cislo}`}
                  title={`${nazev(d)} zblízka`}
                >
                  <I n="lupa" />
                  <span className="skryte">{nazev(d)} zblízka</span>
                </Link>
              </div>
            ))}
          </fieldset>
          <button type="submit" className="rz-btn">
            <I n="trat" /> Přiřadit trať
          </button>
        </form>
      )}
      <form action={novaTratAkce}>
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <input type="hidden" name="cislo" value={cislo} />
        <button type="submit" className={dlazdice.length > 0 ? "rz-btn sek" : "rz-btn"}>
          Postavit novou
        </button>
      </form>
    </div>
  );
}

/** Trať zblízka: velká mapka, prvky v pořadí a výběr pro tuhle rozjížďku. */
function DetailTrati({
  serie,
  zavod,
  cislo,
  d,
  zpet,
}: {
  serie: string;
  zavod: string;
  cislo: number;
  d: DlazdiceTrati;
  zpet: string;
}) {
  return (
    <section className="vt-detail" aria-label={`${nazev(d)} zblízka`}>
      <h3>
        {nazev(d)} <span className="vt-fk">{prvku(d.pocetPrvku)} · {NAZVY_STAVU[d.stav]}</span>
      </h3>
      <MapkaTrati prvky={d.naMape} kratce />
      <ol className="vt-prvky">
        {[...d.prvky]
          .sort((a, b) => a.poradi - b.poradi)
          .map((p) => (
            <li key={p.id}>
              <PrvekVRadku typ={nazevTypu(p.typ)} jmeno={p.b ? `${p.a.nazev} – ${p.b.nazev}` : p.a.nazev} />
            </li>
          ))}
      </ol>
      <div className="vt-cin">
        <form action={tratRozjizdceAkce}>
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="cislo" value={cislo} />
          <input type="hidden" name="trat" value={d.id} />
          <button type="submit" className="rz-btn">
            <I n="trat" /> Vybrat pro {cislo}. rozjížďku
          </button>
        </form>
        <Link className="rz-btn sek" href={`/sprava/${serie}/boje/${zavod}?trat=${d.id}`}>
          Otevřít v editoru bójí
        </Link>
        <Link className="rz-btn sek" href={zpet}>
          Zpět na výběr
        </Link>
      </div>
    </section>
  );
}

/** „start u plavidla", ne „start start u plavidla": jméno, které typ opakuje, se nezdvojuje. */
function PrvekVRadku({ typ, jmeno }: { typ: string; jmeno: string }) {
  if (jmeno.toLowerCase() === typ.toLowerCase()) return <b>{typ}</b>;
  if (jmeno.toLowerCase().startsWith(`${typ.toLowerCase()} `))
    return (
      <>
        <b>{typ}</b>
        {jmeno.slice(typ.length)}
      </>
    );
  return (
    <>
      <b>{typ}</b> · {jmeno}
    </>
  );
}

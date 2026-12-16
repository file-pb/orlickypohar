import type { ReactNode } from "react";
import Link from "@/app/sprava/odkaz";
import { datum } from "@/app/datum";
import { I, type Ikona } from "@/app/sprava/ikony";
import { OsaZastavek } from "@/app/sprava/osa";
import { FormularTerminu } from "@/app/sprava/pole-regaty";
import { prechod, type ZastavkaRadek } from "@/lib/kalendar";
import {
  NAZVY_ZASTAVEK_REGATY,
  ZASTAVKY_REGATY,
  dlazdiceData,
  type ObrazRegaty,
  type ZastavkaRegaty,
} from "@/lib/karta-regaty";
import { stavAkce } from "./regaty/akce";
import type { Rozepsany } from "./regaty/rozepsany";
import { IKONA_KDO } from "./vysledky/[zavod]/karta";

const IKONY: Record<ZastavkaRegaty, Ikona> = {
  termin: "kalendar",
  vypsani: "papir",
  prihlasky: "lod",
  zavod: "plachta",
  uznani: "pohar",
};

/**
 * <b>Karta regaty v Kalendáři</b> (NA13). Obraz skládá `lib/karta-regaty.ts`;
 * tady se jen kreslí. Nejbližší regata (`hlavni`) má plné tlačítko, větu na
 * koho se čeká vždycky a „Další úkony"; ostatní obrys a tužku, ať je karta
 * na telefonu nízká.
 */
export function KartaRegaty({
  serie,
  z,
  obraz,
  hlavni = false,
  maOkno,
  upravy,
  chyba,
  hlaska,
}: {
  serie: string;
  z: ZastavkaRadek;
  obraz: ObrazRegaty;
  hlavni?: boolean;
  maOkno: boolean;
  /** Odjeté a zrušené mění termín v patě okna regaty (H1), ne tady. */
  upravy: boolean;
  chyba?: { text?: string; pole: Rozepsany["pole"] };
  hlaska: ReactNode;
}) {
  const koren = `/sprava/${encodeURIComponent(serie)}`;
  const slug = encodeURIComponent(z.slug);
  const d = dlazdiceData(z.datum, z.datumKonce);
  const naTobe = obraz.tlacitko !== null && obraz.tah.kdo !== "voda";
  const jmeno = <span className={obraz.zrusena ? "skrtnute" : undefined}>{z.nazev}</span>;

  return (
    <>
      {hlaska}
      <article
        className={`rz-karta kr-karta${hlavni ? " tah-na-tobe" : ""}${obraz.zrusena ? " zrusena" : ""}`}
        aria-label={z.nazev}
      >
        <div className={`rz-dl rz-dl-${obraz.dlazdice}${d.rozsah ? " kr-rozsah" : ""}`} aria-hidden="true">
          <span className="rz-dl-st">{d.mesic}</span>
          <span className="rz-dl-cis">{d.den}</span>
          <span className="rz-dl-cas">{d.tyden}</span>
        </div>

        <div className="kr-jm">
          <h3>{maOkno ? <Link href={`${koren}/zavod/${slug}`}>{jmeno}</Link> : jmeno}</h3>
          <span className="skryte">{datum(z.datum, z.datumKonce)}</span>
          {z.poradatel && <small>{z.poradatel}</small>}
          {z.puvodniDatum && <small>přesunuto z {datum(z.puvodniDatum)}</small>}
          {/* Nezveřejněná regata není chyba, ale musí být vidět: v kalendáři
              na webu prostě není. */}
          {!z.publikovano && <span className="stitek neverejne">nezveřejněno</span>}
          {/* Zavřel to automat, ne člověk (Filip, 21. 11. 2026). */}
          {z.uzavrenoAutomatemV && (
            <span className="stitek" title="Na konec dne se zapomnělo, server regatu zavřel po dvou dnech.">
              uzavřeno samo
            </span>
          )}
        </div>

        <OsaZastavek
          zastavky={ZASTAVKY_REGATY.map((k) => ({ klic: k, ikona: IKONY[k], nazev: NAZVY_ZASTAVEK_REGATY[k] }))}
          ted={obraz.ted}
          hotovo={obraz.hotovo}
          barva={obraz.barva}
          slovo={obraz.slovo}
          zrusena={obraz.zrusena}
        />

        <div className="rz-tah-sl">
          {(hlavni || !naTobe) && (
            <div className={`rz-tah ${obraz.tah.kdo}`}>
              <span className="rz-kdo">
                <I n={IKONA_KDO[obraz.tah.kdo]} />
              </span>
              <div>
                <b>{obraz.tah.nadpis}</b>
                {obraz.tah.popis && <small>{obraz.tah.popis}</small>}
              </div>
            </div>
          )}
          <Tlacitko serie={serie} z={z} tlacitko={obraz.tlacitko} trida={`rz-btn${hlavni ? "" : " sek"}`} />
          {obraz.dalsi.length > 0 && (
            <ul className="kr-dalsi" aria-label="Na tahu jsi ty i tady">
              {obraz.dalsi.map((u) => (
                <li key={u.nazev}>
                  <Link href={u.kam}>{u.sloveso}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {upravy && <Upravy serie={serie} z={z} hlavni={hlavni} chyba={chyba} />}
      </article>
    </>
  );
}

function Tlacitko({
  serie,
  z,
  tlacitko,
  trida,
}: {
  serie: string;
  z: ZastavkaRadek;
  tlacitko: ObrazRegaty["tlacitko"];
  trida: string;
}) {
  if (!tlacitko) return null;
  if (tlacitko.druh === "potvrdit")
    return (
      <form action={stavAkce}>
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={z.slug} />
        <input type="hidden" name="nazev" value={z.nazev} />
        <input type="hidden" name="stav" value="Potvrzeny" />
        {/* Viditelný text napřed — viz obrazovka přihlášek. */}
        <button type="submit" className={trida} aria-label={`Potvrdit termín regaty ${z.nazev} — ${prechod("Potvrzeny").popis}`}>
          <I n="hotovo" /> {tlacitko.text}
        </button>
      </form>
    );
  const okno = (usek: string) => `/sprava/${encodeURIComponent(serie)}/${usek}/${encodeURIComponent(z.slug)}`;
  const [kam, ikona]: [string, Ikona] =
    tlacitko.druh === "okno"
      ? [okno("zavod"), "plachta"]
      : tlacitko.druh === "vypsani"
        ? [okno("vypsani"), "papir"]
        : [tlacitko.kam, "ty"];
  return (
    <Link className={trida} href={kam} aria-label={`${tlacitko.text} — ${z.nazev}`}>
      <I n={ikona} /> {tlacitko.text}
    </Link>
  );
}

/** Termín, údaje a medailonek: u nejbližší regaty řádek, u ostatních tužka. */
function Upravy({
  serie,
  z,
  hlavni,
  chyba,
}: {
  serie: string;
  z: ZastavkaRadek;
  hlavni: boolean;
  chyba?: { text?: string; pole: Rozepsany["pole"] };
}) {
  const medailonek = z.poradatelSlug && z.smiMedailonek && (
    <Link className="kr-medailonek" href={`/sprava/${encodeURIComponent(serie)}/poradatele/${encodeURIComponent(z.poradatelSlug)}`}>
      <I n="ty" /> medailonek pořadatele
    </Link>
  );
  if (!z.smiUpravit) return medailonek ? <div className="kr-jen-medailonek">{medailonek}</div> : null;

  return (
    <details className={hlavni ? "rz-dalsi" : "rz-dalsi kr-tuzka"} id={`termin-${z.slug}`} open={!!chyba}>
      <summary aria-label={`Upravit termín a údaje${medailonek ? ", medailonek pořadatele" : ""} — ${z.nazev}`}>
        {hlavni ? (
          <>
            <span className="rz-tri" aria-hidden="true">+</span>
            <span className="rz-ch">
              <I n="oprava" /> upravit termín a údaje
            </span>
            {medailonek && (
              <span className="rz-ch">
                <I n="ty" /> medailonek pořadatele
              </span>
            )}
          </>
        ) : (
          <I n="oprava" />
        )}
      </summary>
      <div className="kr-upravy">
        {medailonek}
        <FormularTerminu serie={serie} zastavka={z} chyba={chyba} />
      </div>
    </details>
  );
}

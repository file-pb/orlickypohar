import Link from "@/app/sprava/odkaz";
import { datumClanku } from "@/app/datum";
import { I } from "@/app/sprava/ikony";
import { OsaZastavek, type ZastavkaOsy } from "@/app/sprava/osa";
import { jeWeb, type ClanekRadek } from "@/lib/clanky";
import { dlazdiceVydani, obrazClanku } from "@/lib/karta-clanku";
import { cestaClanku } from "@/lib/novinky-regaty";
import { IKONA_KDO } from "../vysledky/[zavod]/karta";
import { stavAkce } from "./akce";

const ZASTAVKY: ZastavkaOsy[] = [
  { klic: "rozepsano", ikona: "oprava", nazev: "Rozepsáno" },
  { klic: "venku", ikona: "signal", nazev: "Venku" },
];

/**
 * Karta článku (NA14). Obraz skládá `lib/karta-clanku.ts`, tvar sdílí
 * s kartou regaty v Kalendáři (`kr-*`). Titulek i tužka vedou do úpravy,
 * kde je i stažení a smazání.
 */
export function KartaClanku({
  serie,
  clanek: c,
  regata,
  hlavni = false,
}: {
  serie: string;
  clanek: ClanekRadek;
  regata?: string;
  /** Plné tlačítko: jen první rozepsaný článek. */
  hlavni?: boolean;
}) {
  const obraz = obrazClanku(c.stav);
  const d = dlazdiceVydani(c.publikovanoV);
  const koncept = obraz.dlazdice === "plan";
  const uprava = cestaClanku(serie, { slug: c.slug, regata });
  // V Novinkách regaty by se její jméno opakovalo na každé kartě a obecné
  // články nikam nepatří.
  const popis = [
    !regata && !jeWeb(serie) ? (c.zavodNazev ?? "Celý ročník") : null,
    c.uvodnik ? "úvodník" : null,
    c.autor,
  ].filter(Boolean);

  return (
    <article className={`rz-karta kr-karta${hlavni ? " tah-na-tobe" : ""}`} aria-label={c.titulek}>
      <div className={`rz-dl rz-dl-${obraz.dlazdice}`} aria-hidden="true">
        <span className="rz-dl-st">{koncept ? "koncept" : d.mesic}</span>
        <span className="rz-dl-cis">{koncept ? <I n="oprava" /> : d.den}</span>
        <span className="rz-dl-cas">{koncept ? "nevyšlo" : d.rok}</span>
      </div>

      <div className="kr-jm">
        <h3>
          <Link href={uprava}>{c.titulek}</Link>
        </h3>
        {!koncept && <span className="skryte">{datumClanku(c.publikovanoV)}</span>}
        {popis.length > 0 && <small>{popis.join(" · ")}</small>}
      </div>

      <OsaZastavek zastavky={ZASTAVKY} ted={obraz.ted} hotovo={obraz.hotovo} barva={obraz.barva} slovo={obraz.slovo} />

      <div className="rz-tah-sl">
        {obraz.tah && (
          <div className={`rz-tah ${obraz.tah.kdo}`}>
            <span className="rz-kdo">
              <I n={IKONA_KDO[obraz.tah.kdo]} />
            </span>
            <div>
              <b>{obraz.tah.nadpis}</b>
              <small>{obraz.tah.popis}</small>
            </div>
          </div>
        )}
        {obraz.tlacitko && (
          <form action={stavAkce}>
            <input type="hidden" name="serie" value={serie} />
            {regata && <input type="hidden" name="regata" value={regata} />}
            <input type="hidden" name="slug" value={c.slug} />
            <input type="hidden" name="stav" value={obraz.tlacitko.na} />
            {/* Viditelný text napřed — viz obrazovka přihlášek. */}
            <button type="submit" className={`rz-btn${hlavni ? "" : " sek"}`} aria-label={`${obraz.tlacitko.text} — ${c.titulek}`}>
              <I n="signal" /> {obraz.tlacitko.text}
            </button>
          </form>
        )}
      </div>

      <Link className="kr-tuzka" href={uprava} aria-label={`Upravit článek ${c.titulek}`}>
        <I n="oprava" />
      </Link>
    </article>
  );
}

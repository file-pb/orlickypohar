import Link from "next/link";
import type { ReactNode } from "react";
import { I } from "@/app/sprava/ikony";
import { datumClanku, denAMesic, denMesicZvlast } from "@/app/datum";
import { StitekStavu } from "@/app/stitek-stavu";
import { NAZEV_ROLE, type LodKapitana } from "@/lib/pripojeni";
import type { PoradiSerie, ZavodShrnuti } from "@/lib/api";
import {
  POPIS_TECKY,
  lodi,
  smiPrihlasit,
  tecka,
  type RadekLodi,
  type Tecka,
} from "@/lib/moje-lode";
import type { MojePrihlaska } from "@/lib/radek-kalendare";
import { VETA_NIC_NEMUSIS } from "@/lib/slovnik-kapitana";

export type Radek = RadekLodi<LodKapitana>;

/** Regata je dnes, nebo „12. června“. Vícedenní, která už běží, je taky dnes. */
export const kdyJe = (z: ZavodShrnuti, dnes: string) => (z.datum <= dnes ? "dnes" : denAMesic(z.datum));

/* ---------- souhrn a mřížka (NA8-5) ---------- */

export function Souhrn({
  radky,
  nejblizsi,
  dnes,
  zavody,
  prihlasky,
  poradi,
}: {
  radky: Radek[];
  nejblizsi: ZavodShrnuti | null;
  dnes: string;
  zavody: ZavodShrnuti[];
  prihlasky: MojePrihlaska[];
  poradi: PoradiSerie | null;
}) {
  const n = {
    tah: radky.filter((r) => r.skupina === "tah").length,
    jede: radky.filter((r) => r.skupina === "jede" && r.naRegate === "Schvaleno").length,
    ceka: radky.filter((r) => r.skupina === "jede" && r.naRegate === "Ceka").length,
    nejede: radky.filter((r) => r.skupina === "nejede").length,
  };
  const jedeDnes = nejblizsi && nejblizsi.datum <= dnes;
  const casti = [
    { d: "tah", n: n.tah, text: `${n.tah} na tahu jsi ty` },
    { d: "jede", n: n.jede, text: `${n.jede} ${n.jede >= 2 && n.jede <= 4 ? "jedou" : "jede"}${jedeDnes ? " dnes" : ""}` },
    { d: "ceka", n: n.ceka, text: `${n.ceka} ${n.ceka >= 2 && n.ceka <= 4 ? "čekají" : "čeká"} na rozhodčího` },
    { d: "nejede", n: n.nejede, text: `${n.nejede} bez přihlášky` },
  ].filter((c) => c.n > 0 && (nejblizsi || c.d === "tah"));

  return (
    <section className="pz-pas ml-souhrn" aria-label="Souhrn lodí">
      <p className="pz-pas-h">
        <b>Moje lodě · {radky.length}</b>
        {nejblizsi && (
          <span>
            nejbližší: {nejblizsi.nazev}, {kdyJe(nejblizsi, dnes)}
          </span>
        )}
      </p>
      {/* Bez nadcházející regaty není o čem mluvit: „bez přihlášky“ by po
          sezóně vypadalo jako dluh. */}
      {(nejblizsi || n.tah > 0) && (
        <>
          <div className="pz-mira" aria-hidden="true">
            {casti.map((c) => (
              <i key={c.d} className={`ml-m-${c.d}`} style={{ width: `${(100 * c.n) / radky.length}%` }} />
            ))}
          </div>
          <p className="pz-leg">
            {casti.map((c) => (
              <span key={c.d} className={`ml-l-${c.d}`}>
                {c.text}
              </span>
            ))}
          </p>
        </>
      )}
      <Mrizka
        lode={radky.map((r) => r.lod).filter(smiPrihlasit)}
        nejblizsi={nejblizsi}
        zavody={zavody}
        prihlasky={prihlasky}
        poradi={poradi}
      />
    </section>
  );
}

/** Tvary se liší i bez barvy: plná, obrys, tlustý kroužek, kroužek s tečkou, čárkovaný. */
const TVARY: Tecka[] = ["jela", "nejela", "prihlasena", "ceka", "vracena", "neprihlasena"];

/**
 * Lodě × regaty ročníku. Posádka v mřížce není: přihlášky lodi vydává API
 * jen majiteli a kapitánovi, prázdný řádek by tvrdil, že nejela.
 */
function Mrizka({
  lode,
  nejblizsi,
  zavody,
  prihlasky,
  poradi,
}: {
  lode: LodKapitana[];
  nejblizsi: ZavodShrnuti | null;
  zavody: ZavodShrnuti[];
  prihlasky: MojePrihlaska[];
  poradi: PoradiSerie | null;
}) {
  const sloupce = zavody.filter((z) => z.stav !== "Zruseny").sort((a, b) => a.datum.localeCompare(b.datum));
  if (lode.length === 0 || sloupce.length === 0) return null;

  const bunky = lode.map((l) => {
    const vPoradi = radekPoradi(poradi, l);
    return sloupce.map((z) => {
      const i = poradi?.zastavky.findIndex((s) => s.slug === z.slug) ?? -1;
      const bodovala = i >= 0 && vPoradi ? vPoradi.zastavky[i] != null : undefined;
      return tecka(
        z,
        prihlasky.find((p) => p.lodId === l.lodId && p.zavod === z.slug),
        bodovala,
      );
    });
  });
  const pouzite = TVARY.filter((t) => bunky.some((r) => r.includes(t)));

  return (
    <>
      <div className="ml-mrizka" tabIndex={0} role="region" aria-label="Moje lodě na regatách ročníku">
        <table>
          <thead>
            <tr>
              <td />
              {sloupce.map((z) => {
                const { den, mesic } = denMesicZvlast(z.datum);
                return (
                  <th key={z.slug} scope="col" className={z.slug === nejblizsi?.slug ? "ted" : undefined}>
                    <span className="ml-regata">{z.nazev}</span>
                    <small>
                      {den} {mesic}
                    </small>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {lode.map((l, i) => (
              <tr key={l.lodId}>
                <th scope="row">{l.nazev}</th>
                {bunky[i].map((t, j) => (
                  <td key={sloupce[j].slug} className={sloupce[j].slug === nejblizsi?.slug ? "ted" : undefined}>
                    <i className={`ml-t ml-t-${t}`} aria-hidden="true" />
                    <span className="jen-pro-ctecku">{POPIS_TECKY[t]}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ml-vysvetlivky" aria-hidden="true">
        {pouzite.map((t) => (
          <span key={t}>
            <i className={`ml-t ml-t-${t}`} /> {POPIS_TECKY[t]}
          </span>
        ))}
      </p>
    </>
  );
}

/** Řádek lodi v pořadí poháru. Pořadí id lodi nenese, páruje se jménem; v ročníku je jedno. */
export function radekPoradi(poradi: PoradiSerie | null, l: LodKapitana) {
  return poradi?.kategorie.flatMap((k) => k.lode).find((x) => x.lod === l.nazev) ?? null;
}

/* ---------- řádek lodi (NA8-7) ---------- */

function Stitek({ r, rok }: { r: Radek; rok?: number }) {
  const { lod: l, naRegate, osa } = r;
  // Dokud loď není v poháru, je důležitější tohle než regata.
  if (l.stav && l.stav !== "Schvalena" && rok) return <StitekStavu stav={l.stav} rok={rok} />;
  if (r.oprava) return <span className="stitek-prijeti faze-vraceno">vrácená — oprav</span>;
  if (osa === 3) return <span className="stitek-prijeti faze-prijato">na místě</span>;
  if (naRegate === "Schvaleno") return <span className="stitek-prijeti faze-prijato">schválená</span>;
  if (naRegate === "Ceka") return <span className="stitek-prijeti faze-ceka">čeká na rozhodčího</span>;
  if (naRegate === "Neprijato") return <span className="stitek-prijeti faze-odmitnuto">nepřijatá</span>;
  return null;
}

const ZASTAVKY = ["přihláška", "schválená", "na místě"];

/** Osa přihlášky na nejbližší regatu, tvar z karty přihlášek ve správě. */
function Osa({ hotovo, regata }: { hotovo: number; regata: string }) {
  return (
    <span
      className="ml-osa"
      role="img"
      aria-label={`${regata}: ${hotovo === 0 ? "bez přihlášky" : `hotovo ${ZASTAVKY.slice(0, hotovo).join(", ")}`}`}
    >
      {ZASTAVKY.map((z, i) => (
        <span key={z} className={i < hotovo ? "ok" : undefined}>
          {z}
        </span>
      ))}
    </span>
  );
}

/**
 * Řádek lodi. Klepnutí otevře kartu a žije v adrese (`?lod=ID#lod-ID`) jako
 * u prezence ve správě: otevřená je tak vždycky jen jedna, jede to bez
 * javascriptu a odkaz z mailu i z kalendáře trefí rovnou ji.
 */
export function RadekLode({
  r,
  rok,
  kdo,
  typ,
  serie,
  nejblizsi,
  otevrena,
  jedina,
  children,
}: {
  r: Radek;
  rok?: number;
  /** „rozhodčí Miloš …“ — kdo o přihlášce rozhoduje. */
  kdo: string;
  typ?: string | null;
  serie?: string;
  nejblizsi: ZavodShrnuti | null;
  otevrena: boolean;
  /** Jediná loď je rozbalená pořád, zavírat není co. */
  jedina: boolean;
  children?: ReactNode;
}) {
  const l = r.lod;
  const popis = [l.cisloPlachty, typ, l.kategorie, NAZEV_ROLE[l.role]].filter(Boolean).join(" · ");
  const hlava = (
    <>
      <span className="ml-znak" aria-hidden="true">
        <I n="lod" />
      </span>
      <span className="ml-jm">
        <b>{l.nazev}</b>
        <small>{popis}</small>
      </span>
      <span className="ml-stav">
        <Stitek r={r} rok={rok} />
      </span>
      {nejblizsi && l.stav === "Schvalena" && <Osa hotovo={r.osa} regata={nejblizsi.nazev} />}
    </>
  );
  return (
    <li id={`lod-${l.lodId}`} className={`ml-r${otevrena ? " otevrena" : ""}`}>
      {jedina ? (
        <div className="ml-hlava">{hlava}</div>
      ) : (
        <Link
          className="ml-hlava"
          href={otevrena ? `/moje-lode#lod-${l.lodId}` : `/moje-lode?lod=${l.lodId}#lod-${l.lodId}`}
          aria-expanded={otevrena}
        >
          {hlava}
        </Link>
      )}
      <Pozadavek r={r} rok={rok} kdo={kdo} serie={serie} />
      {otevrena && <div className="ml-karta">{children}</div>}
    </li>
  );
}

/** Co se po kapitánovi chce, nebo na co loď čeká. Stojí i u zavřeného řádku. */
function Pozadavek({ r, rok, kdo, serie }: { r: Radek; rok?: number; kdo: string; serie?: string }) {
  const { lod: l, oprava } = r;
  if (oprava)
    return (
      <div className="ml-pozn">
        {oprava.duvod && <p className="duvod-vraceni">„{oprava.duvod}“</p>}
        <p className="poznamka">Po opravě ji posoudí {kdo}.</p>
        <Link
          className="rz-btn"
          href={
            oprava.co === "pohar"
              ? `/moje-lode/oprava?lod=${l.lodId}`
              : `/serie/${serie}/zavody/${oprava.zavod}/prihlaska?lod=${l.lodId}`
          }
        >
          Opravit přihlášku
        </Link>
      </div>
    );
  if (l.stav === "Ceka")
    return (
      <div className="ml-pozn">
        <p className="poznamka">
          Přihláška {rok ? `do poháru ${rok}` : ""} od {l.odKdy ? datumClanku(l.odKdy) : "—"}. Rozhoduje {kdo}.{" "}
          {VETA_NIC_NEMUSIS}
        </p>
      </div>
    );
  if (l.stav === "KDoplneni" || l.stav === "Odmitnuta" || l.stav === "Deaktivovana")
    return (
      <div className="ml-pozn">
        {l.duvod && <p className="duvod-vraceni">„{l.duvod}“</p>}
        <p className="poznamka">
          {l.odKdy && <>Od {datumClanku(l.odKdy)}. </>}
          Rozhoduje {kdo}
          {l.stav === "KDoplneni" ? "." : " — ozvi se."}
        </p>
      </div>
    );
  if (!l.stav && l.loniRok)
    return (
      <div className="ml-pozn">
        <p className="poznamka">Naposledy v poháru {l.loniRok}.</p>
      </div>
    );
  return null;
}

/** Skupina řádků. Prázdná se nekreslí (NA8-6). */
export function Skupina({ nadpis, pocet, children }: { nadpis: string; pocet: number; children: ReactNode }) {
  if (pocet === 0) return null;
  return (
    <section className="ml-skupina">
      <h2>
        {nadpis} <span>{lodi(pocet)}</span>
      </h2>
      <ul className="ml-seznam">{children}</ul>
    </section>
  );
}

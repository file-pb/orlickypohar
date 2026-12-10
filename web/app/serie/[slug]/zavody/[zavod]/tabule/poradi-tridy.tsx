"use client";

import { useState } from "react";

import { ZnakTridy } from "@/app/tridy";

type Radek = {
  id: number;
  nazev: string;
  kategorie: string;
  stariS: number | null;
  dojela: boolean;
  /**
   * Co stojí za jménem místo stáří polohy. Používá se, když pás neveze
   * pořadí z vody, ale ze série — tam je údajem počet bodů, ne to, jak
   * dávno se loď ozvala.
   */
  popisek?: string | null;
};

/**
 * Pořadí po třídách dole na tabuli (Filip, 24. 10. 2026: *„dole udělej pro
 * každou kategorii kromě celkového pořadí karusel, kde bude vidět pořadí
 * v kategorii, tak jako to máme na webu u malého rozměru"*).
 *
 * <b>Co třída, to řádek</b>, jako `PoradiRadky` na úvodní stránce: znak
 * a název stojí vlevo pevně a lodě plynou doleva. Použité jsou tytéž třídy
 * `karusel karusel-vodorovny` i `--pocet`, takže se rychlost pásu řídí
 * počtem lodí stejně jako jinde na webu — a když se jízda někdy zpomalí,
 * zpomalí se všude.
 *
 * <b>Proč vedle celkového pole, a ne místo něj:</b> vpravo stojí celé pole
 * pořád, takže divák vidí, jak si jeho loď vede mezi všemi; tady se ukazují
 * třídy, protože boduje se po nich.
 *
 * <b>Počítá se to jednou.</b> Pořadí sem posílá mapa trackeru — tatáž
 * čísla jako vpravo, jen rozdělená. Druhý výpočet by byl druhá pravda.
 */
export function PoradiTrid({
  radky,
  nadpis,
  serie,
  nadpisSerie,
  ref,
}: {
  radky: Radek[];
  /**
   * Co pásy vezou, když to není pořadí z vody. <b>Bez něj si to divák
   * splete</b> (Filip, 26. 10. 2026) — tytéž pruhy na tomtéž místě jednou
   * ukazují pořadí v regatě a podruhé v celé sérii.
   */
  nadpis?: string;
  /**
   * <b>Pořadí série, které pás pustí každý třetí průjezd</b> (konzilium
   * Režie tabule, S6). Během rozjížďky vezou pásy pořadí na trati a pohár
   * z obrazovky zmizí úplně — divák v hospodě tak celý závod nevidí to,
   * o co se hraje. Střídání je levnější než další panel: pás tu stejně
   * jezdí, jen jednou ze tří otoček poveze jiná čísla a řekne to nadpisem.
   */
  serie?: Radek[];
  /** Nadpis pro ten třetí průjezd. */
  nadpisSerie?: string;
  /** Pořadí je z ukázkových plaveb — pás to musí říct u sebe. */
  /** Mapa pod karuselem potřebuje znát jeho výšku, aby pole nekreslila pod něj. */
  ref?: React.Ref<HTMLElement>;
}) {
  // Pořadí v pásu drží to, v jakém jsou řádky poslané — na vodě je to
  // pořadí na trati, v sérii pořadí po škrtu. Třídit se smí jen seznam
  // tříd, ne lodě v něm.
  const tridy = [...new Set(radky.map((r) => r.kategorie))].sort();

  /**
   * Kolikátý průjezd pásu která třída má. Počítá se z `animationiteration`,
   * tedy přesně na otočce — swap uprostřed jízdy by poskočil.
   */
  const [pruchody, setPruchody] = useState<Record<string, number>>({});

  if (tridy.length === 0) return null;

  return (
    <section className="tabule-tridy" ref={ref}>
      {nadpis && <p className="tabule-tridy-nadpis">{nadpis}</p>}
      {tridy.map((t) => {
        const zVody = radky.filter((r) => r.kategorie === t);
        const zeSerie = (serie ?? []).filter((r) => r.kategorie === t);
        // Každý třetí průjezd veze pohár — a jen když je co vézt.
        const poharNaRade = zeSerie.length > 0 && (pruchody[t] ?? 0) % 3 === 2;
        const vTride = poharNaRade ? zeSerie : zVody;
        return (
          <div key={t} className="poradi-radek">
            <span className="poradi-radek-trida">
              <ZnakTridy nazev={t} />
              {t}
              {poharNaRade && nadpisSerie && (
                <small className="poradi-radek-pohar" data-prechod="">
                  {nadpisSerie}
                </small>
              )}
            </span>
            <div
              className="karusel karusel-vodorovny jede"
              style={{ "--pocet": vTride.length } as React.CSSProperties}
            >
              <ol
                className="karusel-pas"
                onAnimationIteration={() =>
                  setPruchody((p) => ({ ...p, [t]: (p[t] ?? 0) + 1 }))
                }
              >
                <Lode lode={vTride} />
                <Lode lode={vTride} kopie />
              </ol>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Lode({ lode, kopie }: { lode: Radek[]; kopie?: boolean }) {
  return lode.map((l, i) => (
    <li key={`${kopie ? "kopie-" : ""}${l.id}`} aria-hidden={kopie || undefined}>
      <span className="poradi-cislo">{i + 1}.</span>
      <span className="bok-lod">{l.nazev}</span>
      {/* Tytéž údaje jako v pořadí vpravo (Filip, 24. 10. 2026) — pás,
          který by jen jmenoval, by nutil dívat se jinam. */}
      {/* Stáří polohy v pásu není (konzilium Režie tabule): s písmem
          na 1 × --tv se tři údaje na loď nevejdou, a menší nečitelné
          číslo je pořád číslo, na které divák zaostřuje. Zůstává
          v pořadí vpravo. */}
      {l.popisek != null ? (
        <span className="pas-stari">{l.popisek}</span>
      ) : l.dojela ? (
        <span className="pas-stitek">v cíli</span>
      ) : null}
    </li>
  ));
}

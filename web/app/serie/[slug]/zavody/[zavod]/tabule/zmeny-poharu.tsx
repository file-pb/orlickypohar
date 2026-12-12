"use client";

import { ZnakTridy } from "@/app/tridy";
import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";

import { LODE, pocet } from "@/lib/tabule-slova";

import { useRef } from "react";

import { useKolikRadku } from "./kolik-radku";
import { VrchPodoby } from "./pauza";

/**
 * <b>Co se dnes změnilo v poháru</b> (konzilium Režie tabule, S6, bod 3).
 *
 * Dnešní dojezd se nikde nepřeloží do roku. Hraje se přes devět zastávek
 * se dvěma škrty a do série jde <b>pořadí v kategorii minus jedna</b>, ne
 * body závodu — takže dnešní čtvrté místo je pro jednu loď bezcenné
 * a pro druhou rozhodující. To je věta, kterou u stolu řekne znalec
 * seriálu; tabule ji neuměla ani po dojetí regaty, kdy má místo.
 *
 * Posun se bere z `poradiPred`, tedy z pořadí před poslední zastávkou —
 * API ho vydává a stránka `/poradi` ho kreslí. Konzilium ho mělo za
 * chybějící vstup, přitom v API celou dobu byl.
 *
 * <b>Beze změny se nic nevypisuje.</b> Sloupec, kde se nikdo nepohnul,
 * to řekne jednou větou; žebříček bez pohybu patří na web, ne na tabuli.
 */
export function ZmenyPoharu({
  snimek,
  ted,
  poradi,
}: {
  snimek: Snimek;
  ted: number;
  poradi: PoradiKategorie[] | null;
}) {
  const kategorie = (poradi ?? [])
    .filter((k) => k.kategorie !== "Celkem" && k.lode.length > 0)
    .map((k) => ({
      kategorie: k.kategorie,
      // Jen lodě, kterým se místo v poháru dneškem pohnulo, a největší
      // pohyby napřed: to je ta věta, kterou by řekl znalec seriálu.
      posuny: k.lode
        .filter((l) => typeof l.poradiPred === "number" && l.poradiPred !== l.poradiPoSkrtu)
        .map((l) => ({
          lod: l.lod,
          odkud: l.poradiPred as number,
          kam: l.poradiPoSkrtu,
          body: l.bodyPoSkrtu,
        }))
        .sort((a, b) => Math.abs(b.odkud - b.kam) - Math.abs(a.odkud - a.kam))
        .slice(0, ZMEN_NA_TRIDU),
    }));

  /* Kolik posunů se do karty vejde, se měří — pod nadpisem a vítězi
     zbyde pokaždé jinak podle toho, kolik je na vývěsce zpráv. */
  const karty = useRef<HTMLDivElement>(null);
  const radku = useKolikRadku(karty, ".tabule-pauza-trida ol", {
    min: 1,
    max: ZMEN_NA_TRIDU,
    vychozi: ZMEN_NA_TRIDU,
  });

  return (
    <section className="tabule-pauza tabule-zmeny">
      <VrchPodoby snimek={snimek} ted={ted} />

      <VitezoveRegaty snimek={snimek} />

      <h2 className="tabule-zmeny-nadpis">
        Co se dnes změnilo v poháru
        {/* Pravidlo stojí v hlavičce, ne pod kartami: tam ukrajovalo
            řádek lodí, a právě ty jsou tu ta zpráva. */}
        <span>do poháru jde pořadí v kategorii, ne body závodu — dvě nejhorší zastávky se škrtají</span>
      </h2>

      <div className="tabule-pauza-tridy" ref={karty}>
        {kategorie.map((k) => (
          <div key={k.kategorie} className="tabule-pauza-trida">
            <h3>
              <ZnakTridy nazev={k.kategorie} />
              {k.kategorie}
            </h3>
            {k.posuny.length === 0 ? (
              <p className="tabule-zmeny-nic">dnešek pořadím nehnul</p>
            ) : (
              <ol>
                {k.posuny.slice(0, radku).map((p) => (
                  <li key={p.lod}>
                    <b className={p.kam < p.odkud ? "posun nahoru" : "posun dolu"}>
                      {p.kam < p.odkud ? "▲" : "▼"}
                    </b>
                    <span className="lod">{p.lod}</span>
                    <span className="tabule-zmeny-posun">
                      {p.odkud}. → <strong>{p.kam}.</strong>
                    </span>
                    <span className="body">{p.body} b</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>

    </section>
  );
}

/**
 * <b>Vítězové regaty</b> — vršek desky `Konec` z konzilia. Tři stejné
 * štíty vedle sebe řeknou „tři závody v jednom" dřív, než kdo dočte
 * nadpis; pod nimi teprve stojí, co to udělalo s pohárem.
 *
 * Čte se z dnešní tabule (`snimek.tabule`), ne z poháru: vítěz regaty
 * a vedoucí poháru jsou dvě různé věci a splést je by byla ta horší
 * chyba.
 */
function VitezoveRegaty({ snimek }: { snimek: Snimek }) {
  const vitezove = (snimek.tabule ?? [])
    .filter((p) => p.kategorie !== "Celkem" && p.lode.length > 0)
    .map((p) => {
      const lode = [...p.lode].sort((a, b) => a.misto - b.misto);
      return {
        kategorie: p.kategorie,
        vitez: lode[0]!.lod,
        druhy: lode[1]?.lod ?? null,
        kolik: p.lode.length + (p.dalsich ?? 0),
      };
    });
  if (vitezove.length === 0) return null;
  return (
    <>
      <p className="tabule-konec-nadpis">
        <span className="tabule-konec-stav">Dojeto · potvrzeno rozhodčím</span>
        <strong>
          {snimek.nazev} má {cislovka(vitezove.length)}
        </strong>
      </p>
      <div className="tabule-konec-vitezove">
        {vitezove.map((v) => (
          <div key={v.kategorie} className="tabule-konec-vitez">
            <span className="tabule-konec-stit">
              <ZnakTridy nazev={v.kategorie} />1
            </span>
            <span className="tabule-konec-kdo">
              <b>{v.vitez}</b>
              <span>
                {v.druhy ? `před ${v.druhy} · ` : ""}
                {pocet(v.kolik, LODE)} ve třídě
              </span>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

/** „tři vítěze" se nedá složit z číslice a slova — pády jsou různé. */
function cislovka(n: number): string {
  if (n === 1) return "jednoho vítěze";
  if (n === 2) return "dva vítěze";
  if (n === 3) return "tři vítěze";
  if (n === 4) return "čtyři vítěze";
  return `${n} vítězů`;
}

/** Kolik posunů se v jedné třídě ukáže. Víc už je žebříček, ne zpráva. */
const ZMEN_NA_TRIDU = 5;

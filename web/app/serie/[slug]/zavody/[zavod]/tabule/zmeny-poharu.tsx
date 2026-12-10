import { ZnakTridy } from "@/app/tridy";
import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";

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

  return (
    <section className="tabule-pauza tabule-zmeny">
      <VrchPodoby snimek={snimek} ted={ted} />

      <h2 className="tabule-zmeny-nadpis">Co se dnes změnilo v poháru</h2>

      <div className="tabule-pauza-tridy">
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
                {k.posuny.map((p) => (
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

      {/* Proč se dnešek do poháru nepřepočítává jedna ku jedné. Jedna
          věta, aby si divák nespočítal pořadí sám a špatně. */}
      <p className="tabule-zmeny-pravidlo">
        Do poháru jde pořadí v kategorii, ne body závodu — a dvě nejhorší
        zastávky se na konci škrtají.
      </p>
    </section>
  );
}

/** Kolik posunů se v jedné třídě ukáže. Víc už je žebříček, ne zpráva. */
const ZMEN_NA_TRIDU = 5;

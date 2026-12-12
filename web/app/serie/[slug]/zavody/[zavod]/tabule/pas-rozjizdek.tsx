"use client";

import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";
import { vetaOdstupu, vetaPoharu, vetaSazky } from "@/lib/o-co-se-jede";
import { casomira, popis, rozdelStav } from "@/lib/rozjizdky-tabule";

/**
 * Spodní pás rozjížděk a řádek „O co se jede" (Filip, 12. 12. 2026:
 * *„udělej jak je v návrhu"*). Podoba z desek konzilia,
 * `project/Main.dc.html`.
 *
 * <b>Je to přesun, ne přidání.</b> Čtverečky v rohu mapy tím končí:
 * panel se stavy rozjížděk odešel 24. 10. 2026 právě proto, že říkal
 * totéž co proužek nahoře, a dvakrát totéž bere plochu mapě.
 *
 * <b>Štítek „do poháru" nese `doSerie`</b> — nález F7 konzilia. Izolepa
 * má tři rozjížďky a do poháru jde jedna; bez štítku vypadá běh pro
 * míčky z kopce stejně jako závod o ročník.
 */

const STAV: Record<Snimek["rozjizdky"][number]["stav"], string> = {
  Planovana: "Plánovaná",
  Probiha: "Jede se",
  Dokoncena: "Odjeto",
  Zrusena: "Zrušena",
};

export function PasRozjizdek({
  snimek,
  ted,
  poradi,
}: {
  snimek: Pick<Snimek, "rozjizdky" | "tabule">;
  ted: number;
  poradi: PoradiKategorie[] | null;
}) {
  if (snimek.rozjizdky.length === 0) return null;
  const hodiny = casomira(snimek, ted);

  const vety = [
    vetaSazky(snimek.rozjizdky),
    vetaOdstupu(snimek.tabule),
    vetaPoharu(poradi),
  ].filter((x): x is string => !!x);

  return (
    <>
      <div className="pas-rozjizdek" aria-hidden="true">
        {snimek.rozjizdky.map((r) => {
          const bezi = r.stav === "Probiha";
          const text = popis(r, ted);
          const ceka = r.stav === "Planovana" && hodiny?.druh === "procedura";
          const stav =
            ceka && hodiny ? `Startuje za ${hodiny.text}` : (text ?? STAV[r.stav]);
          const { predpona, hodnota } = rozdelStav(stav);
          return (
            <i
              key={r.cislo}
              className={[
                "pas-rozjizdka",
                `pas-${r.stav.toLowerCase()}`,
                bezi || ceka ? "pas-ted" : "",
                // Dlouhý stav („jede se 12:30", „Startuje za 3:45") se
                // do karty vedle slova „rozjížďka" nevejde a ořezal by
                // se zrovna o ty číslice, kvůli kterým tam je. Slovo
                // ustoupí jemu stejně jako úzké kartě.
                stav.length > 8 ? "pas-stav-dlouhy" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <b>
                {r.cislo}. <span className="pas-slovo">rozjížďka</span>
              </b>
              <span className="pas-stav">
                {predpona && <span className="pas-predpona">{predpona}</span>}
                {hodnota}
              </span>
              <span className={`pas-sazka${r.doSerie ? " pas-sazka-do" : ""}`}>
                {r.doSerie ? "do poháru" : "mimo pohár"}
              </span>
            </i>
          );
        })}
      </div>
      {vety.length > 0 && (
        <p className="pas-o-co-jde" aria-hidden="true">
          <b>O co se jede</b>
          {vety.map((v) => (
            <span key={v}>{v}</span>
          ))}
        </p>
      )}
    </>
  );
}

"use client";

import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";
import { vetaOdstupu, vetaPoharu, vetaSazky } from "@/lib/o-co-se-jede";
import { casomira, popis } from "@/lib/rozjizdky-tabule";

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
          return (
            <i
              key={r.cislo}
              className={`pas-rozjizdka pas-${r.stav.toLowerCase()}${bezi || ceka ? " pas-ted" : ""}`}
            >
              <b>
                {r.cislo}. <span className="pas-slovo">rozjížďka</span>
              </b>
              <span className="pas-stav">
                {ceka && hodiny ? `Startuje za ${hodiny.text}` : (text ?? STAV[r.stav])}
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

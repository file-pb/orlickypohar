"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * <b>Kolik řádků se do sloupce vejde celých.</b> Tabule má pevnou
 * výšku a seznam, který se do ní nevejde, se dnes ořízne uprostřed
 * řádku — a půl řádku je horší než o řádek míň: divák nepozná, jestli
 * je to chyba dat, nebo konec seznamu.
 *
 * <b>Počet nejde napsat natvrdo</b>, protože výšku ukrajuje pruh
 * upozornění (tři zprávy stojí 255 px), spodní pás rozjížděk i pás
 * pořadí série — a na dni bez upozornění je naopak místa víc. Proto se
 * měří, a <b>měří se výsledek</b>: kolik doopravdy přetéká, ne kolik by
 * se podle výpočtu vejít mělo. Odhad z volného místa vycházel o 16 px
 * vedle, protože do něj nešly okraje a linky mezi bloky.
 *
 * Bloky se čtou jednotlivě: každý má svůj `overflow: hidden`, takže
 * obal o přetečení neví.
 */
export function useKolikRadku(
  obal: RefObject<HTMLElement | null>,
  /** Co uvnitř obalu je blok se seznamem. */
  blok: string,
  { min, max, vychozi }: { min: number; max: number; vychozi: number },
): number {
  const [radku, setRadku] = useState(vychozi);

  useEffect(() => {
    const mer = () => {
      const el = obal.current;
      if (!el) return;
      const bloky = [...el.querySelectorAll(blok)];
      if (bloky.length === 0) return;
      const radek = bloky[0]!.querySelector("li")?.getBoundingClientRect().height ?? 0;
      if (radek < 1) return;
      const prebyva = Math.max(...bloky.map((b) => b.scrollHeight - b.clientHeight));
      const volno = Math.min(...bloky.map((b) => b.clientHeight - b.scrollHeight));
      setRadku((p) => {
        const novy =
          prebyva > 0
            ? p - Math.ceil(prebyva / radek)
            : // Přidá se, teprve když je volno na celý řádek v každém
              // bloku a ještě kus — jinak by to mezi dvěma hodnotami
              // blikalo.
              volno >= radek + 8
              ? p + 1
              : p;
        return Math.max(min, Math.min(max, novy));
      });
    };
    mer();
    const sleduj = new ResizeObserver(mer);
    if (obal.current) sleduj.observe(obal.current);
    return () => sleduj.disconnect();
  });

  return radku;
}

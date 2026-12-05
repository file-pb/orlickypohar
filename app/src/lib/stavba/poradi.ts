/**
 * Přerovnání prvku trati o jedno místo — v seznamu trati, ne v detailu.
 *
 * <b>Proč se to přestěhovalo</b> (Filip, video 4. 12. 2026): *„posunování
 * výš a níž by se hodilo spíš tady v tomhletom seznamu, protože tady vidím,
 * jestli ji mám jako dřív, nebo později."* V detailu navíc šipky ležely hned
 * nad *Smazat prvek z trati* a Filip se jednou proklepl až k potvrzení.
 *
 * <b>Pravidla zůstávají z detailu</b> (rozhodnutí konzilia): přerovnává se
 * prvek, ne značka, takže u značky, po které se jede víckrát, se nenabízí —
 * obrazovka by se musela ptát „který průjezd". A pomocník pořadí nemění.
 * Testy: `testy/poradi.test.ts`.
 */
import type { PrvekVstup } from '../api';

/** Prvek, jak ho pořadí potřebuje: celý tvar, protože server sadu přepisuje celou. */
export type PrvekKPrerovnani = {
  id: number;
  typ: PrvekVstup['typ'];
  poradi: number;
  strana?: PrvekVstup['strana'];
  poznamka?: string | null;
  smer?: PrvekVstup['smer'];
  druhStartu?: PrvekVstup['druhStartu'];
  a: { id: number };
  b?: { id: number } | null;
};

export type UkonPoradi = { prvek: number; vstup: PrvekVstup };

/**
 * Úkony, které prvek posunou o jedno místo. Prázdné pole, když není kam.
 *
 * Posílají se jen prvky, kterým pořadí nesedí — po prohození dvou sousedů
 * jsou to obvykle právě ti dva. Jdou do fronty jako úkony téhož druhu,
 * takže dojdou v pořadí.
 */
export function prerovnani(
  prvky: readonly PrvekKPrerovnani[],
  prvekId: number,
  nahoru: boolean,
): UkonPoradi[] {
  const serazene = [...prvky].sort((x, y) => x.poradi - y.poradi);
  const kde = serazene.findIndex((p) => p.id === prvekId);
  const kam = nahoru ? kde - 1 : kde + 1;
  if (kde < 0 || kam < 0 || kam >= serazene.length) return [];

  [serazene[kde], serazene[kam]] = [serazene[kam], serazene[kde]];

  const ukony: UkonPoradi[] = [];
  for (const [i, p] of serazene.entries()) {
    if (p.poradi === i + 1) continue;
    ukony.push({
      prvek: p.id,
      vstup: {
        typ: p.typ,
        poradi: i + 1,
        bojeAId: p.a.id,
        bojeBId: p.b?.id ?? null,
        strana: p.strana ?? null,
        poznamka: p.poznamka ?? null,
        smer: p.smer ?? null,
        druhStartu: p.druhStartu ?? null,
      },
    });
  }
  return ukony;
}

/**
 * Kam se dá prvek značky posunout. `null`, když se přerovnat nedá vůbec:
 * značka stojí ve víc prvcích (opakovaný průjezd), prvek ještě nedošel
 * na server, nebo se dívá pomocník.
 */
export function moznostiPosunu(
  prvkyZnacky: readonly { id?: number }[],
  vsechny: readonly { id?: number; poradi: number }[],
  jePomocnik: boolean,
): { prvek: number; vys: boolean; niz: boolean } | null {
  if (jePomocnik || prvkyZnacky.length !== 1) return null;
  const id = prvkyZnacky[0].id;
  if (id === undefined) return null;
  const serazene = [...vsechny].sort((x, y) => x.poradi - y.poradi);
  const kde = serazene.findIndex((p) => p.id === id);
  if (kde < 0) return null;
  return { prvek: id, vys: kde > 0, niz: kde < serazene.length - 1 };
}

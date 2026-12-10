/**
 * <b>Které lodě jsou v cíli nahoře</b> (srovnání startu a cíle, body 5 a 6,
 * Filip 10. 12. 2026: *„držel bych si aktuálního pořadí v poháru … nesmíme
 * tam vymýšlet žádný šablostroj a v okamžiku, kdy uvidíš ty data …, tak
 * samozřejmě v té cílové obrazovce můžeš předřadit"*).
 *
 * Dvě vrstvy a nic víc:
 *
 * 1. <b>Výchozí pořadí z poháru</b> — od lídra celkového pořadí dolů.
 *    Pořadí ustaví otevření cíle a samo se pak nemění.
 * 2. <b>Předřazení z trackeru</b> — loď, kterou trasování vidí blízko
 *    cílové čáry (server, `CilZTrasovani.Blizi`), jde na začátek.
 *    Mřížka se tu poprvé mění sama, proto po jednom kroku
 *    (`krokPredrazeni`) a ne pod palcem.
 *
 * Tatáž pravidla drží appka (`app/src/lib/cil-poradi.ts`) — kopie, ne sdílený
 * balíček, stejně jako cíl samotný. Testy: `web/testy/cil-poradi.test.ts`.
 */

type PoradiVstup = {
  kategorie: { lode: { lod: string; poradiPoSkrtu: number }[] }[];
};

const abeceda = new Intl.Collator("cs-CZ");

/**
 * <b>Celkové pořadí poháru napříč třídami</b>: jméno lodi → místo.
 *
 * Pohár počítá pořadí po třídách; do cíle se ale jede promíchaně. Napříč
 * třídami se proto řadí podle místa ve třídě (první ze všech tříd, pak
 * druzí…), při shodě v pořadí tříd, jak je vydá server. Body tříd se
 * neporovnávají — při různě velkých polích neznamenají totéž.
 */
export function poradiPoharu(p: PoradiVstup | null | undefined): Map<string, number> {
  const vse: { lod: string; misto: number; trida: number }[] = [];
  (p?.kategorie ?? []).forEach((k, trida) =>
    k.lode.forEach((l) => vse.push({ lod: l.lod, misto: l.poradiPoSkrtu, trida })),
  );
  vse.sort((a, b) => a.misto - b.misto || a.trida - b.trida);
  const mapa = new Map<string, number>();
  vse.forEach((x, i) => {
    if (!mapa.has(x.lod)) mapa.set(x.lod, i + 1);
  });
  return mapa;
}

/**
 * Lodě podle poháru; kdo v něm není (host, nováček), jde na konec
 * abecedně. Bez pořadí poháru zůstane pořadí, jak přišlo.
 */
export function seradPodlePoharu<T extends { lod: string }>(lode: T[], poradi: Map<string, number>): T[] {
  if (poradi.size === 0) return lode;
  return [...lode].sort((a, b) => {
    const pa = poradi.get(a.lod);
    const pb = poradi.get(b.lod);
    if (pa !== undefined && pb !== undefined) return pa - pb;
    if (pa !== undefined) return -1;
    if (pb !== undefined) return 1;
    return abeceda.compare(a.lod, b.lod);
  });
}

/**
 * <b>Jeden krok k cílovému předřazení.</b> Vrátí `ted` změněné o jedinou
 * loď — přidanou, odebranou nebo posunutou —, nebo `ted` beze změny, když
 * už sedí. Obrazovka ho volá opakovaně s odstupem, takže se dlaždice
 * nikdy nehne víc než jedna naráz.
 */
export function krokPredrazeni(ted: number[], cil: number[]): number[] {
  for (let i = 0; i < Math.max(ted.length, cil.length); i++) {
    if (ted[i] === cil[i]) continue;
    if (i < ted.length && (i >= cil.length || !cil.includes(ted[i])))
      return ted.filter((_, j) => j !== i);
    const bez = ted.filter((id) => id !== cil[i]);
    return [...bez.slice(0, i), cil[i], ...bez.slice(i)];
  }
  return ted;
}

/** Mřížka: nejdřív předřazené (v jejich pořadí), pak zbytek, jak stojí. */
export function sPredrazenim<T extends { prihlaskaId: number }>(lode: T[], predrazene: number[]): T[] {
  const nahore = predrazene
    .map((id) => lode.find((l) => l.prihlaskaId === id))
    .filter((l): l is T => l !== undefined);
  return [...nahore, ...lode.filter((l) => !predrazene.includes(l.prihlaskaId))];
}

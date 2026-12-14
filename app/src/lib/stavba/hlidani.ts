/**
 * <b>Kdy appka sama zkusí poslat, co ve stavbě čeká</b> (TR4, rozhodnuto
 * 14. 12. 2026).
 *
 * <para>
 * Dřív se fronta stavby posílala jen při otevření obrazovky, po postavení
 * nebo zahození prvku a po *Zkusit znovu*. Bóje postavená bez signálu tak
 * na web nedošla, dokud stavitel na appku znovu nesáhl (ZKOUSKA-STAVITELE,
 * vada C).
 * </para>
 *
 * <para>
 * Navíc se teď zkouší <b>při návratu appky do popředí</b> (stavitel
 * přepnul do mapy nebo foťáku) a <b>každých 10 s, dokud něco čeká</b>.
 * Návrat signálu appka nepozná jinak než pokusem: `expo-network` je
 * nativní modul a posunul by otisk (`lib/sit.ts`). Je to týž vzor jako
 * fronta startu (`POKUS_MS` v panelu rozjížďky).
 * </para>
 *
 * Čistá funkce bez Reactu, aby se dala zkoušet na Node s podvrženým
 * `AppState` a hodinami.
 */

/** Jak často se zkouší, dokud ve frontě stavby něco čeká. */
export const POKUS_MS = 10_000;

export type ZdrojStavuAppky = {
  addEventListener(typ: 'change', posluchac: (stav: string) => void): { remove(): void };
};

export type Hodiny = {
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
};

const SYSTEMOVE_HODINY: Hodiny = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
};

/**
 * Zapojí oba podněty a vrátí úklid. `zkus` si souběh hlídá sám (jeden
 * pokus naráz), takže tady se jen říká *kdy*.
 */
export function hlidejFrontu(
  zkus: () => void,
  cekaNeco: boolean,
  appState: ZdrojStavuAppky,
  hodiny: Hodiny = SYSTEMOVE_HODINY,
): () => void {
  const posluchac = appState.addEventListener('change', (stav) => {
    if (stav === 'active') zkus();
  });
  const id = cekaNeco ? hodiny.setInterval(zkus, POKUS_MS) : null;
  return () => {
    posluchac.remove();
    if (id !== null) hodiny.clearInterval(id);
  };
}

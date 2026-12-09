/**
 * Seznam telefonů lodi po skupinách (ergonomie posádek, ZÁVĚR bod 6;
 * krok 4c): stálá posádka zvlášť, každá regata zvlášť i se jmény těch,
 * kdo na ni jedou. Štítek bez barvy — skupinu nese nadpis.
 *
 * Čistá funkce, ať jde změřit bez obrazovky (`testy/skupiny-telefonu.test.ts`).
 */

/** Co funkce z klíče potřebuje. */
export type TelefonLodi = { id: number; zavodId?: number | null; regata?: string | null };
/** Co funkce z regaty potřebuje. */
export type RegataLodi = { zavodId: number; nazev: string; clenove?: string[] | null };

export type Skupina<K> = {
  /** `null` = stálá posádka. */
  zavodId: number | null;
  nadpis: string;
  /** Jména posádky na regatu; u stálé prázdné. */
  jmena: string[];
  telefony: K[];
};

/**
 * Stálá posádka první, pak regaty v pořadí, jak je vydá server (podle data).
 * Regata se ukáže, i když na ni zatím žádný telefon není, ale někdo na ni
 * jménem jede. Telefon na regatu, kterou server už nevydává (skončila),
 * spadne do vlastní skupiny podle svého štítku.
 */
export function skupinyTelefonu<K extends TelefonLodi>(klice: K[], regaty: RegataLodi[]): Skupina<K>[] {
  const stale = klice.filter((k) => k.zavodId == null);
  const skupiny: Skupina<K>[] = [];
  if (stale.length > 0) {
    skupiny.push({ zavodId: null, nadpis: 'Stálá posádka', jmena: [], telefony: stale });
  }
  const znam = new Set<number>();
  for (const r of regaty) {
    znam.add(r.zavodId);
    const telefony = klice.filter((k) => k.zavodId === r.zavodId);
    const jmena = r.clenove ?? [];
    if (telefony.length === 0 && jmena.length === 0) continue;
    skupiny.push({ zavodId: r.zavodId, nadpis: `Na regatu ${r.nazev}`, jmena, telefony });
  }
  for (const k of klice) {
    if (k.zavodId == null || znam.has(k.zavodId)) continue;
    znam.add(k.zavodId);
    skupiny.push({
      zavodId: k.zavodId,
      nadpis: `Na regatu ${k.regata ?? ''}`.trim(),
      jmena: [],
      telefony: klice.filter((x) => x.zavodId === k.zavodId),
    });
  }
  return skupiny;
}

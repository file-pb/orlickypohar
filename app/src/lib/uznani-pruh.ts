import type { components } from './schema';

/**
 * <b>Stavový pruh uznání v appce kapitána</b> (revize průchodů, Z2 a Z4,
 * 6. 12. 2026). Dojetá rozjížďka je venku sama jako předběžná, takže
 * kapitán vidí pořadí hned po dojezdu — a musí poznat, že se ještě může
 * změnit. Slova jsou tatáž jako na webu (`web/lib/uznani-pruh.ts`, ZAVER
 * bod 7): dva stavy, předběžné a uznané, oprava jako řádek pod pruhem.
 *
 * Čistá funkce bez Reactu, ať ji hlídá test (`testy/uznani-pruh.test.ts`).
 */

export type UznaniVerejne = components['schemas']['UznaniVerejneDto'];

export type Pruh = {
  druh: 'predbezne' | 'uznane';
  titulek: string;
  radek: string;
  /** Věta rozhodčího pro veřejnost (Z4), jen u neuznaných. */
  poznamka: string | null;
};

export function pruhUznani(
  u: UznaniVerejne | null | undefined,
  poznamkaRozhodciho?: string | null,
  /** Regata s vypnutými protesty (12. 12. 2026) o protestech nemluví — jako web. */
  protesty = true,
): Pruh {
  if (u?.uznano)
    return {
      druh: 'uznane',
      titulek: 'Uznané výsledky',
      radek: u.uznal ? `Uznal ${u.uznal}` : '',
      poznamka: null,
    };

  const poznamka = poznamkaRozhodciho?.trim() || null;

  // Po vzetí uznání zpět vydává API čísla ze snímku — naposled uznaná.
  if (u?.zeSnimku)
    return {
      druh: 'uznane',
      titulek: 'Uznané výsledky se opravují',
      radek: 'Čísla níž jsou naposled uznaná. Oprava se ukáže, až ji rozhodčí znovu uzná.',
      poznamka,
    };

  return {
    druh: 'predbezne',
    titulek: 'Předběžné výsledky',
    radek: protesty ? 'Po protestech se ještě mohou změnit.' : 'Do uznání se ještě mohou změnit.',
    poznamka,
  };
}

/**
 * <b>Regata v kalendáři telefonu</b> (ZA7-3, ZA7-6, ZA7-7; Filip 14. 12.
 * 2026: *„jedno klepnutí zapíše událost rovnou do kalendáře telefonu, bez
 * souborů"*). Tady jsou jen pravidla — jak událost vypadá a co ukáže
 * ikonka na řádku. Zápis sám je v `lib/kalendar-mobilu.ts`, protože sahá
 * na nativní modul a ten v testu na holém nodu není.
 */

/** Co appka ví o regatě. Tvar `ZavodShrnuti` z API, jen co je potřeba. */
export type RegataProKalendar = {
  slug: string;
  nazev: string;
  datum: string;
  datumKonce: string | null;
  stav: string;
  poradatel?: string | null;
};

/** Kam se regata zapsala — appka si to pamatuje, protože kalendář nečte. */
export type ZapsanaUdalost = { id: string; datum: string; datumKonce: string | null };

/** Paměť zápisů podle `serie/regata`. */
export type PametKalendare = Record<string, ZapsanaUdalost>;

export const klicRegaty = (serie: string, zavod: string) => `${serie}/${zavod}`;

/**
 * <b>Co ukáže ikonka</b> (ZA7-6): u budoucí nezrušené regaty `pridat`,
 * po zápisu `pridano`. Přesune-li se termín, `zmena`: „termín se změnil,
 * klepni a přidej znovu". Odjetá a zrušená ikonku nemají (`null`), dnešní
 * taky ne — kdo se v den regaty teprve zapisuje do kalendáře, tam už je.
 */
export type StavIkonky = 'pridat' | 'pridano' | 'zmena' | null;

export function stavIkonky(
  pamet: PametKalendare,
  serie: string,
  z: RegataProKalendar,
  dnesIso: string,
): StavIkonky {
  if (z.stav === 'Zruseny' || z.stav === 'Odjety' || z.datum <= dnesIso) return null;
  const zapsano = pamet[klicRegaty(serie, z.slug)];
  if (!zapsano) return 'pridat';
  return zapsano.datum === z.datum && (zapsano.datumKonce ?? null) === (z.datumKonce ?? null)
    ? 'pridano'
    : 'zmena';
}

/** Událost, jak ji appka zapíše. */
export type Udalost = {
  title: string;
  startDate: Date;
  endDate: Date;
  allDay: true;
  timeZone?: string;
  location: string | null;
  notes: string;
  url: string;
};

/**
 * <b>Událost přes celý den</b> — API má jen datum, ne čas startu. Na
 * Androidu musí celodenní událost začínat a končit o půlnoci UTC a konec
 * je výlučný (den po posledním); iOS bere místní půlnoc a konec v rámci
 * posledního dne.
 */
export function udalostRegaty(
  serie: string,
  z: RegataProKalendar,
  web: string,
  platforma: 'ios' | 'android',
): Udalost {
  const [r, m, d] = z.datum.split('-').map(Number);
  const [rk, mk, dk] = (z.datumKonce ?? z.datum).split('-').map(Number);
  const url = `${web}/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(z.slug)}`;
  const spolecne = {
    title: `Orlický pohár · ${z.nazev}`,
    allDay: true as const,
    location: z.poradatel ?? null,
    notes: `Regata Orlického poháru. Podrobnosti, přihláška a výsledky: ${url}`,
    url,
  };
  return platforma === 'android'
    ? {
        ...spolecne,
        startDate: new Date(Date.UTC(r, m - 1, d)),
        endDate: new Date(Date.UTC(rk, mk - 1, dk + 1)),
        timeZone: 'UTC',
      }
    : {
        ...spolecne,
        startDate: new Date(r, m - 1, d),
        endDate: new Date(rk, mk - 1, dk, 23, 59),
      };
}

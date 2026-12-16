/**
 * <b>Kdo velí: nejvýš postavený telefon</b> (ST3, Filip 14. 12. 2026).
 *
 * Pořadí počítá server a nikdo ho nenastavuje: rozhodčí, pořadatel,
 * pomocník, při stejné roli kdo byl k regatě přidán dřív. Telefon si ho
 * pamatuje a <b>rozhoduje sám</b>, protože u vody signál vypadává a velitelův
 * telefon o velení výpadkem nepřijde.
 *
 * Totéž pravidlo má server (`PoradiVeleni.cs`). Kdyby se rozešla, troubily by
 * dva telefony, nebo žádný — hlídají to testy na obou stranách.
 *
 * Čisté funkce bez sítě a bez Reactu; znamení posílá `hooks/use-veleni.ts`.
 * Stejný predikát patří i cíli (CI5): panel velitele jen tomu, kdo velí.
 */
import type { Veleni } from './api';

/** Po jak dlouhém mlčení se telefon „neozývá" (otázka 2: 60 s). Totéž má server. */
export const TICHO_MS = 60_000;

/** Jeden telefon v pořadí. Časy jsou už na hodinách tohohle telefonu (ms). */
export type ClenPoradi = {
  uzivatelId: string;
  jmeno: string;
  vrstva: 'Rozhodci' | 'Poradatel' | 'Pomocnik';
  odV: number;
  posledniZnameni: number;
  prevzetiV: number | null;
};

/** Já v pořadí. `prevzetiV` drží klepnutí, o kterém server ještě neví. */
export type JaVPoradi = { uzivatelId: string; prevzetiV: number | null };

/**
 * Pořadí ze serveru převedené na hodiny telefonu. Server posílá své „teď",
 * takže „neozývá se" nezávisí na tom, jak telefonu jdou hodiny.
 */
export function poradiZeServeru(v: Veleni, prijato: number): ClenPoradi[] {
  const posun = v.ted ? prijato - Date.parse(v.ted) : 0;
  const na = (iso: string) => Date.parse(iso) + posun;
  return (v.poradi ?? []).map((c) => ({
    uzivatelId: c.uzivatelId,
    jmeno: c.jmeno,
    vrstva: c.vrstva,
    odV: na(c.odV),
    posledniZnameni: na(c.posledniZnameniV),
    prevzetiV: c.prevzetiV ? na(c.prevzetiV) : null,
  }));
}

const prevzeti = (c: ClenPoradi, ja: JaVPoradi): number | null =>
  c.uzivatelId === ja.uzivatelId && ja.prevzetiV !== null
    ? Math.max(ja.prevzetiV, c.prevzetiV ?? 0)
    : c.prevzetiV;

/**
 * <b>Velí tenhle telefon?</b> První v pořadí vždycky, i bez signálu. Ostatní
 * jen po převzetí klepnutím, a jen dokud se nikdo nad nimi neozval — návrat
 * velitele velení vrátí sám. Pomocník velí vždycky až po klepnutí.
 */
export function veliTentoTelefon(
  poradi: readonly ClenPoradi[],
  ja: JaVPoradi,
  ted: number,
): boolean {
  const i = poradi.findIndex((c) => c.uzivatelId === ja.uzivatelId);
  if (i < 0) return false;
  if (i === 0 && poradi[0].vrstva !== 'Pomocnik') return true;
  const kdy = prevzeti(poradi[i], ja);
  return kdy !== null && kdy <= ted && poradi.slice(0, i).every((c) => c.posledniZnameni < kdy);
}

/**
 * Kdo velí, jak to vidí tenhle telefon: já, velím-li, jinak nejníž postavený
 * z těch, kdo velí. `null`, když nikdo (pomocník u regaty sám).
 */
export function kdoVeli(
  poradi: readonly ClenPoradi[],
  ja: JaVPoradi,
  ted: number,
): ClenPoradi | null {
  const jaVelim = poradi.find((c) => c.uzivatelId === ja.uzivatelId);
  if (jaVelim && veliTentoTelefon(poradi, ja, ted)) return jaVelim;
  return (
    [...poradi]
      .reverse()
      .find((c) => veliTentoTelefon(poradi, { uzivatelId: c.uzivatelId, prevzetiV: null }, ted)) ?? null
  );
}

/** Nabídka „Velím já". */
export type Nabidka = {
  /** Kdo nade mnou se ozval naposledy; `null`, když nade mnou nikdo není. */
  jmeno: string | null;
  ticho: number;
};

/**
 * Může tenhle telefon velení převzít (ST3-5)? Jen když se minutu neozval
 * nikdo nad ním. Bez mého vlastního signálu čas běží dál: z pohledu tohohle
 * telefonu se velitel taky neozývá, a jestli nejede, ví člověk, ne server.
 */
export function nabidkaPrevzeti(
  poradi: readonly ClenPoradi[],
  ja: JaVPoradi,
  ted: number,
): Nabidka | null {
  const i = poradi.findIndex((c) => c.uzivatelId === ja.uzivatelId);
  if (i < 0 || veliTentoTelefon(poradi, ja, ted)) return null;
  const nad = poradi.slice(0, i);
  if (nad.length === 0) return { jmeno: null, ticho: 0 };
  const posledni = nad.reduce((a, b) => (b.posledniZnameni > a.posledniZnameni ? b : a));
  const ticho = ted - posledni.posledniZnameni;
  return ticho >= TICHO_MS ? { jmeno: posledni.jmeno, ticho } : null;
}

/** „1:10", od deseti minut „12 min". */
export function dobaTicha(ms: number): string {
  const s = Math.floor(ms / 1000);
  return s < 600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)} min`;
}

export const ROLE_V_PORADI: Record<ClenPoradi['vrstva'], string> = {
  Rozhodci: 'rozhodčí',
  Poradatel: 'pořadatel',
  Pomocnik: 'pomocník',
};

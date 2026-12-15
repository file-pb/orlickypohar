/**
 * <b>Má loď telefon?</b> Jedna odpověď pro Den regaty, Přihlášky i Lodě
 * na vodě (DR15-4 až DR15-7, Filip 14. 12. 2026). Dřív každá obrazovka
 * počítala jinak a u téže regaty stála tři různá čísla.
 *
 * Platí definice API (`UcastDto.Telefonu`): telefon je <b>spárovaný,
 * neodebraný a zapnutý ke sledování</b>. Odepnutý zůstal v autě a loď
 * nesleduje, takže se nepočítá. Jestli telefon právě vysílá, je jiná
 * otázka; na tu odpovídá `lode-na-vode.ts`.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
export type KlicTelefonu = { sleduje: boolean; odebran: boolean };

export type StavTelefonu = "ma" | "nema" | "odepnuty";

/** Telefony, které loď sledují — tentýž filtr jako `Telefonu` v API. */
export const sledujici = <K extends KlicTelefonu>(klice: readonly K[]) =>
  klice.filter((k) => !k.odebran && k.sleduje);

export function stavTelefonu(klice: readonly KlicTelefonu[]): StavTelefonu {
  if (sledujici(klice).length > 0) return "ma";
  return klice.some((k) => !k.odebran) ? "odepnuty" : "nema";
}

/** Lodě na regatě: přihlášené a potvrzené. Jmenovatel všech počtů (DR15-6). */
export const naRegate = (stav: string | null | undefined) => stav === "Prihlasena" || stav === "Potvrzena";

/** Kolik lodí na regatě má telefon a které ne; odepnutý s poznámkou (DR15-5). */
export function telefonyNaRegate(
  lode: readonly { lodId: number; lod: string; stav?: string | null }[],
  telefon: (lodId: number) => StavTelefonu,
) {
  const pole = lode.filter((l) => naRegate(l.stav)).map((l) => ({ lod: l.lod, t: telefon(l.lodId) }));
  const bez = pole.filter((l) => l.t !== "ma");
  return {
    sTelefonem: pole.length - bez.length,
    lodi: pole.length,
    bez: bez.map((l) => (l.t === "odepnuty" ? `${l.lod} (odepnutý)` : l.lod)),
  };
}

/** Totéž rovnou z výpisu klíčů regaty; loď, která v něm chybí, telefon nemá. */
export function telefonyZKlicu(
  lode: Parameters<typeof telefonyNaRegate>[0],
  klice: readonly { lodId: number; klice: readonly KlicTelefonu[] }[],
) {
  const podle = new Map(klice.map((k) => [k.lodId, k.klice]));
  return telefonyNaRegate(lode, (id) => stavTelefonu(podle.get(id) ?? []));
}

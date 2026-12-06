/**
 * Podobná loď, než vznikne druhá.
 *
 * <b>Proč</b> (zadání `VSTUP-LODI.md`, 2. 12. 2026). Server páruje loď
 * jen podle přesného jména (`PrihlaskySprava.cs`, `l.Nazev == nazev`),
 * takže z „Far Star 3" a „FAR STAR III" vzniknou dvě lodě a body se
 * rozpadnou mezi ně. Tenhle modul se zeptá dřív: *„nemyslíš tuhle?"*
 * Rozhoduje dál člověk — podobnost je otázka, ne sloučení.
 *
 * Čistá funkce bez sítě, aby šla vyzkoušet (`web/testy/podobne-lode.test.ts`).
 */

export type LodKPorovnani = { lod: string; cisloPlachty?: string | null };

const RIMSKE: Record<string, string> = {
  i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10",
};

/**
 * Jméno, jak ho čte člověk: bez velikosti písmen, bez diakritiky, bez
 * interpunkce a s římskou číslovkou jako číslem. „Far-Star 3" a
 * „FAR STAR III" tak vyjdou stejně.
 */
export function normalizujJmeno(jmeno: string): string {
  return jmeno
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((slovo) => RIMSKE[slovo] ?? slovo)
    .join(" ");
}

/**
 * Číslo plachty bez mezer, pomlček a předpony země: „CZE 434" = „cze-434"
 * = „434". Předponu kapitán píše, jak ho napadne, a „434“ proti
 * „CZE 434“ je pořád tatáž plachta (konzilium vstup kapitána, ZAVER bod 14).
 */
export function normalizujPlachtu(plachta: string | null | undefined): string {
  return (plachta ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^[A-Z]{2,3}(?=\d)/, "");
}

/**
 * Lodě, které se zadání podobají jménem nebo číslem plachty. Loď s přesně
 * stejným jménem se nevrací — to je tatáž loď, ne podobná, a server ji
 * spáruje sám.
 *
 * `zadani` může být jméno i číslo plachty: veřejný formulář má jedno pole
 * „jméno nebo číslo plachty".
 */
export function podobneLode(
  zadani: string,
  plachta: string | null | undefined,
  lode: readonly LodKPorovnani[],
  nejvic = 3,
): LodKPorovnani[] {
  const jmeno = normalizujJmeno(zadani);
  const plachty = new Set(
    [normalizujPlachtu(plachta), normalizujPlachtu(zadani)].filter((p) => p.length >= 3),
  );
  if (!jmeno && plachty.size === 0) return [];

  return lode
    .filter((l) => l.lod !== zadani.trim())
    .filter(
      (l) =>
        (jmeno && normalizujJmeno(l.lod) === jmeno) ||
        (l.cisloPlachty && plachty.has(normalizujPlachtu(l.cisloPlachty))),
    )
    .slice(0, nejvic);
}

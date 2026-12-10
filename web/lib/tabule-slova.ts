/**
 * Slova a tvary, které tabule opakuje na víc místech.
 *
 * <b>Vlastní soubor, ne `lib/tabule.ts`</b>: ten si tahá mapu i náčrt,
 * takže by ho zkoušky v `testy/` nenačetly — jako typ se umaže, jako
 * hodnota ne. Tady nic běhového není, jen typ `Snimek`.
 */
import type { Snimek } from "./tabule.ts";

/** Tvary podstatného jména pro {@link pocet}: 1 / 2–4 / 5 a víc. */
export type Tvary = [string, string, string];
export const LODE: Tvary = ["loď", "lodě", "lodí"];
export const ROZJIZDKY: Tvary = ["rozjížďka", "rozjížďky", "rozjížděk"];

/**
 * Počet se jménem, <b>vždycky číslicí</b>: „1 loď", „3 lodě", „12 lodí".
 *
 * <b>Jedna funkce pro celou tabuli.</b> Týž fakt si psala čtyři místa,
 * každé jinak: `lodi()` v `tabule-udalosti.ts` dělilo jen na mezi pěti,
 * takže vracelo *„1 lodě"* a *„0 lodě"*, a drželo to jen podmínkou
 * `zDavky >= 2` o sto padesát řádků níž; „a další 3" neříkalo čeho.
 * Komentář nad tou funkcí navíc sliboval číslovku slovem, kterou kód
 * nikdy nevydal — a zadání kola 1 konzilia ten slib odcitovalo jako
 * fakt. Číslovku slovem tabule nepíše schválně: číslice se přes
 * místnost přečte dřív.
 *
 * Tvary 1 / 2–4 / 5+ bez modula: nula padne správně na „0 lodí" a pole
 * větší než dvacet lodí tabule neukazuje.
 */
export function pocet(kolik: number, [jedna, dve, pet]: Tvary): string {
  return `${kolik} ${kolik === 1 ? jedna : kolik >= 2 && kolik <= 4 ? dve : pet}`;
}

/**
 * Jak se stav zápisu jmenuje na tabuli. <b>Divácká slova, ne úřední</b>:
 * „zapsáno" říká jen to, že se na to už někdo díval — dva podpisy by
 * u piva stejně nikdo nerozlišil, a od nálezu K3 je stejně jeden.
 * Potvrzené je hotové, návrh je čerstvý z vody.
 *
 * <b>Bydlí tady, ne v obrazovce</b> (konzilium S8): tatáž slova potřebuje
 * i karta „rozjížďka je venku", a dvě tabulky znamenají dvě různá slova
 * pro týž stav na téže obrazovce.
 */
export const ZAPIS: Record<NonNullable<Snimek["rozjizdky"][number]["stavVysledku"]>, string> = {
  Navrzeno: "čerstvé z vody",
  Schvaleno: "u rozhodčího",
  Potvrzeno: "potvrzeno",
  KRevizi: "přepisuje se",
  Eliminovano: "zrušeno",
};

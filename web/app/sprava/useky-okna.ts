/**
 * Obrazovky okna regaty, na které se smí po zápisu vrátit — úsek adresy
 * `/sprava/{ročník}/{úsek}/{regata}`.
 *
 * <b>Úsek přichází z formuláře, takže se nebere tak, jak je</b>: adresa
 * přesměrování složená z cizího textu by vedla, kam si kdo napíše. Vlastní
 * soubor od 11. 12. 2026, protože ho potřebují akce oddílu „Stav regaty"
 * i uložení termínu z paty okna (`regaty/akce.ts`) a soubor `"use server"`
 * smí vyvážet jen asynchronní funkce.
 */
export const USEKY_OKNA = ["vysledky", "prihlasky", "smernice", "vypsani", "boje", "tracker", "novinky", "zavod"];

/** Adresa obrazovky okna; neznámý úsek vede na rozcestník regaty. */
export function adresaOkna(serie: string, zavod: string, usek: string): string {
  const platny = USEKY_OKNA.includes(usek) ? usek : "zavod";
  return `/sprava/${encodeURIComponent(serie)}/${platny}/${encodeURIComponent(zavod)}`;
}

/**
 * Novinky regaty (NA12, Filip 16. 12. 2026): tytéž články jako v tabu
 * Novinky ročníku, jen zúžené na jednu regatu, a návrat tam, odkud se psalo.
 * Čisté funkce, zkouší je `testy/novinky-regaty.test.ts`.
 */

export const clankyRegaty = <C extends { zavod?: string | null }>(clanky: readonly C[], zavod: string): C[] =>
  clanky.filter((c) => c.zavod === zavod);

/**
 * Regata, ze které se článek otevřel, z adresy nebo skrytého pole. Skládá se
 * z ní adresa návratu, takže projde jen tvar slugu.
 */
export const regataZPole = (hodnota: unknown): string | undefined =>
  typeof hodnota === "string" && /^[a-z0-9-]+$/.test(hodnota) ? hodnota : undefined;

/** Seznam článků (bez `slug`), nebo jeden článek; s regatou se vrací k ní. */
export function cestaClanku(
  serie: string,
  kam: { slug?: string; regata?: string },
  zprava: Record<string, string | undefined> = {},
): string {
  const dotaz = new URLSearchParams();
  if (kam.slug && kam.regata) dotaz.set("regata", kam.regata);
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);

  const rocnik = `/sprava/${encodeURIComponent(serie)}`;
  const cesta = kam.slug
    ? `${rocnik}/clanky/${encodeURIComponent(kam.slug)}`
    : kam.regata
      ? `${rocnik}/novinky/${encodeURIComponent(kam.regata)}`
      : `${rocnik}/clanky`;
  return dotaz.size ? `${cesta}?${dotaz}` : cesta;
}

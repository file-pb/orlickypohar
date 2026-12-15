/**
 * Kudy se jde do přihlášky na regatu: nativní formulář (ZA2-3), jen regata
 * předvyplněná. `lod` otevře přihlášku té lodi, úpravu nebo opravu vrácené
 * (PL4-2).
 */
export function cestaPrihlasky(serie: string, zavod: string, lod?: number): string {
  const cesta = `/prihlaska/${encodeURIComponent(serie)}/${encodeURIComponent(zavod)}`;
  return lod === undefined ? cesta : `${cesta}?lod=${lod}`;
}

/**
 * Kudy se jde do přihlášky na regatu: nativní formulář (ZA2-3), jen regata
 * předvyplněná. `lod` otevře přihlášku té lodi, úpravu nebo opravu vrácené
 * (PL4-2).
 */
export function cestaPrihlasky(serie: string, zavod: string, lod?: number): string {
  const cesta = `/prihlaska/${encodeURIComponent(serie)}/${encodeURIComponent(zavod)}`;
  return lod === undefined ? cesta : `${cesta}?lod=${lod}`;
}

/**
 * *Telefony na loď* u schválené přihlášky (ZA2-8, NA8-4). Vlastní loď má
 * stálý QR na obrazovce telefonů; k půjčené kapitán vazbu nemá, takže QR jen
 * na tu regatu ukáže její přihláška. Obojí ho vystaví hned, jako na webu.
 */
export function cestaTelefonu(serie: string, zavod: string, lod: { lodId: number; pujcena: boolean }): string {
  return lod.pujcena ? `${cestaPrihlasky(serie, zavod, lod.lodId)}&qr=1` : `/lode/${lod.lodId}?qr=1`;
}

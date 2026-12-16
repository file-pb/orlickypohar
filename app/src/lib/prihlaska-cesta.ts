const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/**
 * Kudy se jde do přihlášky na regatu. <b>Zatím na web</b> (mezistav ZA2-4),
 * dokud appka nemá vlastní formulář (ZA2-3); pak se změní jen tahle funkce.
 * `lod` otevře přihlášku té lodi: úpravu nebo opravu vrácené (PL4-2).
 */
export function cestaPrihlasky(serie: string, zavod: string, lod?: number): string {
  const cesta = `${WEB}/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/prihlaska`;
  return lod === undefined ? cesta : `${cesta}?lod=${lod}`;
}

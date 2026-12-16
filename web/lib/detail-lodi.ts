/**
 * Adresa detailu lodi ve správě a cesta na ni ze starých odkazů (NA9-3).
 * Čisté funkce bez `@/` importů za běhu — testy webu běží na holém nodu.
 */

export const adresaDetailuLodi = (serie: string, lodId: number) =>
  `/sprava/${encodeURIComponent(serie)}/lode/${lodId}`;

/**
 * Kam vede stará adresa `/prihlasky?lod=…` a `/lode?lod=…`. Zbytek dotazu
 * jde s ní: hláška `chyba`/`stav` nesmí přesměrováním zmizet. Bez lodi do
 * Kalendáře, který podle `odkud=lode` řekne, kam se tab poděl.
 */
export function staraAdresaLodi(
  serie: string,
  hledane: Record<string, string | string[] | undefined>,
): string {
  const dotaz = new URLSearchParams();
  for (const [k, v] of Object.entries(hledane))
    for (const h of Array.isArray(v) ? v : v === undefined ? [] : [v]) dotaz.append(k, h);
  const lod = Number(dotaz.get("lod"));
  dotaz.delete("lod");
  dotaz.delete("p");
  const naLod = Number.isInteger(lod) && lod > 0;
  if (!naLod) dotaz.set("odkud", "lode");
  const kam = naLod ? adresaDetailuLodi(serie, lod) : `/sprava/${encodeURIComponent(serie)}`;
  return `${kam}${dotaz.size > 0 ? `?${dotaz}` : ""}`;
}

/** Klíč lodi v ročníku pro párování veřejných tabulek: jméno je jedinečné jen v kategorii. */
export const klicLodi = (kategorie: string, lod: string) => `${kategorie}\u0000${lod}`;

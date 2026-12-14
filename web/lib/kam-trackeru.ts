/**
 * Kam se vrátit po zápisu z obrazovky trackeru (vzor „POST, pak
 * přesměruj"). Čistá funkce bez `@/` importů — testy webu běží na holém
 * nodu a soubor akcí (`"use server"`) smí vyvážet jen asynchronní funkce.
 */
export function kamTrackeru(
  serie: string,
  zavod: string,
  zprava: Record<string, string | undefined>,
  formular?: FormData,
  /**
   * Oddíl, ze kterého zápis přišel (`#kdo-uvidi`). Bez něj skočí stránka
   * po uložení nahoru a člověk svůj oddíl hledá (DR15).
   */
  kotva = "",
): string {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";

  // <b>Rozprava a nastavení se dělají i z Dne regaty</b> (krok 6 a 7) a po
  // zápisu se má člověk vrátit tam, odkud klepl. Jen na stránku regaty ve
  // správě — přesměrování jinam by z formuláře udělalo otevřené dveře.
  // Kotva patří trackeru; v Dni žádný takový oddíl není.
  const den = `/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(zavod)}`;
  if (formular?.get("zpet") === "den") return `${den}${konec}`;

  return `/sprava/${encodeURIComponent(serie)}/tracker/${encodeURIComponent(zavod)}${konec}${kotva}`;
}

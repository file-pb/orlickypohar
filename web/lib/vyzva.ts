/**
 * Ročník, do kterého už nemá smysl loď registrovat: má regaty a žádná
 * z nich není před sebou (všechny odjeté, potvrzené nebo zrušené). Ročník
 * bez regat se teprve chystá, takže registrace jde.
 */
export function rocnikSkoncil(zavody: { stav: string }[]): boolean {
  return (
    zavody.length > 0 &&
    zavody.every((z) => z.stav === "Odjety" || z.stav === "Potvrzeny" || z.stav === "Zruseny")
  );
}

/**
 * <b>Jak zvát do poháru</b> (konzilium vstup návštěvníka, 7. 12. 2026,
 * ZAVER bod 3). Podle stavu roku, ne podle data v kalendáři:
 * - `vyrazna` — přihlášky běží a nic se ještě nejelo;
 * - `druhotna` — první regata je za námi, přihlásit loď pořád jde;
 * - `den-regaty` — úvod patří živé větě a mapě, výzva ustoupí;
 * - `skoncil` — všechno odjeté nebo zrušené, přihláška nejde.
 */
export type Vyzva = "vyrazna" | "druhotna" | "den-regaty" | "skoncil";

export function vyzvaKPrihlasce(
  zavody: { stav: string; datum: string; datumKonce?: string | null }[],
  dnes: string,
): Vyzva {
  if (rocnikSkoncil(zavody)) return "skoncil";
  const platne = zavody.filter((z) => z.stav !== "Zruseny");
  if (platne.some((z) => z.datum <= dnes && dnes <= (z.datumKonce ?? z.datum))) return "den-regaty";
  const zacal = platne.some((z) => z.stav === "Odjety" || z.stav === "Potvrzeny" || z.datum < dnes);
  return zacal ? "druhotna" : "vyrazna";
}

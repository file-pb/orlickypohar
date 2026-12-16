/**
 * Ročník, do kterého už nemá smysl loď registrovat: má regaty a žádná
 * z nich není před sebou (všechny odjeté nebo zrušené). Ročník bez regat
 * se teprve chystá, takže registrace jde. `Potvrzeny` je potvrzený
 * <b>termín</b> regaty, která teprve bude, ne potvrzené výsledky.
 */
export function rocnikSkoncil(zavody: { stav: string }[]): boolean {
  return zavody.length > 0 && zavody.every((z) => z.stav === "Odjety" || z.stav === "Zruseny");
}

/**
 * <b>Jak zvát do poháru</b> (konzilium vstup návštěvníka, 7. 12. 2026,
 * ZAVER bod 3). Podle stavu roku, ne podle data v kalendáři:
 * - `pred-vypsanim` — nic se nejelo a žádná regata není vypsaná. Přihlásit
 *   loď není kam, web proto nabízí kalendář (Filip, 16. 12. 2026);
 * - `vyrazna` — přihlášky běží a nic se ještě nejelo;
 * - `druhotna` — první regata je za námi, přihlásit loď pořád jde;
 * - `den-regaty` — úvod patří živé větě a mapě, výzva ustoupí;
 * - `skoncil` — všechno odjeté nebo zrušené, přihláška nejde.
 */
export type Vyzva = "pred-vypsanim" | "vyrazna" | "druhotna" | "den-regaty" | "skoncil";

export function vyzvaKPrihlasce(
  zavody: { stav: string; datum: string; datumKonce?: string | null }[],
  dnes: string,
): Vyzva {
  if (rocnikSkoncil(zavody)) return "skoncil";
  const platne = zavody.filter((z) => z.stav !== "Zruseny");
  if (platne.some((z) => z.datum <= dnes && dnes <= (z.datumKonce ?? z.datum))) return "den-regaty";
  const zacal = platne.some((z) => z.stav === "Odjety" || z.datum < dnes);
  if (zacal) return "druhotna";
  return platne.some((z) => z.stav === "Vypsany") ? "vyrazna" : "pred-vypsanim";
}

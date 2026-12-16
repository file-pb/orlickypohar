// NEEDITUJ TENHLE SOUBOR. Je to kopie z `packages/stavba/radek-kalendare.ts`,
// kterou vyrábí `packages/stavba/rozkopiruj.sh`. Změna patří do zdroje;
// tahle kopie se při příštím běhu přepíše a CI rozdíl ohlásí.
/**
 * <b>Řádek regaty v kalendáři ročníku</b> (PL14, VR1, PL4; Filip 14. 12. 2026).
 * Jeden sloupec řádků; vpravo tlačítko *Přihlásit*, nebo věta, proč ještě ne;
 * pod regatou za každou mou loď řádek stavu přihlášky. Čistá funkce, ať jde
 * pravidlo vyzkoušet bez prohlížeče (`web/testy/radek-kalendare.test.ts`).
 *
 * <b>Jedno pravidlo pro web i appku</b> (ZA2, 15. 12. 2026): kopii vyrábí
 * `packages/stavba/rozkopiruj.sh`, aby řádek v telefonu netvrdil nic jiného.
 */
export type StavMojePrihlasky = "Ceka" | "Vraceno" | "Schvaleno" | "Neprijato";

export type MojePrihlaska = {
  zavod: string;
  lodId: number;
  lod: string;
  stav?: StavMojePrihlasky | null;
  duvod?: string | null;
  odeslanoV?: string | null;
  procNejde?: string | null;
  pujcena?: boolean;
};

export type StavRadku = {
  lod: string;
  lodId: number;
  /** Věta stavu: „čeká na rozhodčího“, „vráceno: …“, „schváleno, je na listině“. */
  veta: string;
  ton: "ok" | "ceka" | "vraceno";
  odeslanoV: string | null;
  /** Vrácenou přihlášku jde opravit (dnešní formulář ji pošle znovu). */
  opravit: boolean;
  /**
   * Čekající a schválenou přihlášku jde upravit (PL4-2): posádka, počet osob,
   * poznámka. Schválená se rozhodčímu vrátí jen při změně lodi nebo kapitána.
   */
  upravit: boolean;
  /**
   * „Telefony na loď“ u schválené přihlášky (NA8-4, Filip 14. 12. 2026):
   * QR pro telefon jedním klepnutím, kapitán ho nehledá v Mých lodích.
   * Telefony se k lodi připojí až po schválení (PO9). Půjčená loď ho má
   * taky (Filip 15. 12. 2026: „Ano, i půjčená“), jen QR platí na tu regatu.
   */
  telefony: boolean;
  /** Loď není moje, přihlásil jsem ji jen na regatu: QR jen na ni. */
  pujcena: boolean;
};

export type RadekKalendare = {
  /** Tlačítko Přihlásit vpravo na řádku. */
  prihlasit: boolean;
  /** Věta místo tlačítka (VR1), nebo nic. */
  proc: string | null;
  stavy: StavRadku[];
};

export const DOKUD_NEVYPSANO = "Přihlášky se otevřou, až pořadatel regatu vypíše.";

/**
 * @param stav stav regaty (`StavZavodu`)
 * @param akce komunitní akce: přihlášky nemá, nic se nepíše
 * @param moje řádky API-1 pro tuhle regatu; `null` = nepřihlášený návštěvník
 */
export function radekKalendare(
  stav: string,
  akce: boolean,
  moje: readonly MojePrihlaska[] | null,
): RadekKalendare {
  const stavy: StavRadku[] = [];
  for (const m of moje ?? []) {
    const s = stavRadku(m, stav);
    if (s) stavy.push(s);
  }
  if (akce) return { prihlasit: false, proc: null, stavy: [] };
  if (stav === "Planovany" || stav === "Potvrzeny") return { prihlasit: false, proc: DOKUD_NEVYPSANO, stavy };
  if (stav !== "Vypsany") return { prihlasit: false, proc: null, stavy };

  // Návštěvníkovi tlačítko svítí a vede přes přihlášení. Kapitánovi jen,
  // když má aspoň jednu vlastní loď ještě nepřihlášenou (PL14-2).
  const prihlasit = moje === null || moje.length === 0 || moje.some((m) => !m.stav && !m.pujcena);
  return { prihlasit, proc: null, stavy };
}

function stavRadku(m: MojePrihlaska, stavRegaty: string): StavRadku | null {
  const zaklad = { lod: m.lod, lodId: m.lodId, odeslanoV: m.odeslanoV ?? null, opravit: false, upravit: false, telefony: false,
    pujcena: !!m.pujcena };
  const jdeUpravit = stavRegaty === "Vypsany" && !m.procNejde;
  switch (m.stav) {
    case "Ceka":
      return { ...zaklad, veta: "čeká na rozhodčího", ton: "ceka", upravit: jdeUpravit };
    case "Vraceno":
      return {
        ...zaklad,
        veta: m.duvod ? `vráceno: „${m.duvod.trim()}“` : "vráceno k doplnění",
        ton: "vraceno",
        opravit: jdeUpravit,
      };
    case "Neprijato":
      return { ...zaklad, veta: m.duvod ? `nepřijato: „${m.duvod.trim()}“` : "nepřijato", ton: "vraceno" };
    case "Schvaleno":
      return {
        ...zaklad,
        veta: stavRegaty === "Odjety" ? "jela" : "schváleno, je na listině",
        ton: "ok",
        upravit: jdeUpravit,
        telefony: stavRegaty !== "Odjety" && stavRegaty !== "Zruseny",
      };
    default:
      return null;
  }
}

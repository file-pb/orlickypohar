/**
 * <b>Rozjížďky předem</b> ve vypsání (VR6, Filip 14. 12. 2026): které ještě
 * čekají na start a jestli k nim už trať stojí. Čistá funkce, bez dotazů.
 */
type Rozjizdka = {
  cislo: number;
  stav: string;
  startV: string | null;
  orientacniStartV?: string | null;
};
type Trat = { id: number; cisloRozjizdky: number | null };

export type RozjizdkaPredem = { cislo: number; popis: string; trat?: number };

const hodina = (iso: string) =>
  new Date(iso).toLocaleTimeString("cs-CZ", {
    timeZone: "Europe/Prague",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * `null` = oddíl se neukáže: rozjížďky se nenačetly, nebo už není co
 * plánovat (regata odjetá, zrušená, všechny rozjížďky odstartované).
 */
export function rozjizdkyPredem(
  rozjizdky: readonly Rozjizdka[] | undefined,
  trate: readonly Trat[] | null,
  stav: string,
): { radky: RozjizdkaPredem[]; veta?: string } | null {
  if (!rozjizdky || stav === "Odjety" || stav === "Zruseny") return null;

  if (rozjizdky.length === 0)
    return {
      radky: [],
      veta:
        stav === "Vypsany"
          ? "První rozjížďka vznikne uložením vypsání. Pak k ní půjde naplánovat trať."
          : "První rozjížďka vznikne, až závod vypíšeš. Pak k ní půjde naplánovat trať.",
    };

  const radky = rozjizdky
    .filter((r) => r.stav === "Planovana" && !r.startV)
    .map((r) => ({
      cislo: r.cislo,
      popis: r.orientacniStartV ? `plánovaná · start zhruba v ${hodina(r.orientacniStartV)}` : "plánovaná",
      trat: trate?.find((t) => t.cisloRozjizdky === r.cislo)?.id,
    }));
  return radky.length > 0 ? { radky } : null;
}

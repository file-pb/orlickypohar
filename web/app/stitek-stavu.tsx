import { stitekStavu, type StavVPoharu } from "@/lib/slovnik-kapitana";

/**
 * <b>Štítek stavu lodi v poháru</b> — jeden komponent pro všechna místa,
 * kde kapitán svůj stav vidí (konzilium vstup kapitána, ZAVER bod 1).
 * Paleta `.stitek-prijeti` z přijetí trati, bez obrysu a vždy se slovem:
 * barva sama nic neříká (WCAG 1.4.1).
 */
export function StitekStavu({ stav, rok }: { stav: StavVPoharu; rok: number | string }) {
  const { text, faze } = stitekStavu(stav, rok);
  return <span className={`stitek-prijeti faze-${faze}`}>{text}</span>;
}

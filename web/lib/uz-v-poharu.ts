/**
 * <b>Kapitán, který v poháru je, se k přihlášce neláká</b> (Filip, 8. 12. 2026).
 * Výzva *Přihlásit loď do poháru* je vstup pro nového kapitána. Přihlášenému,
 * jehož lodě v tom ročníku už jsou, by se četla jako „něco ti chybí“ —
 * tedy jako chyba. *Přidat se do posádky* zůstává: kapitán jedné lodi jede
 * občas v posádce jiné.
 *
 * Schová se jen tehdy, když jsou v ročníku **všechny** jeho lodě: kdo má
 * druhou loď nepřihlášenou, nebo zamítnutou, výzvu potřebuje. Kdo žádnou
 * loď nemá, je nový — výzva zůstává. Rok musí sedět: přihláška loňská
 * letošní výzvu nekryje.
 */
export type LodVPoharu = { stav?: string | null };

export function uzVPoharu(
  pohar: { rocnik?: { rok: number } | null; lode: readonly LodVPoharu[] } | null | undefined,
  rok: number,
): boolean {
  if (!pohar || pohar.rocnik?.rok !== rok || pohar.lode.length === 0) return false;
  return pohar.lode.every((l) => Boolean(l.stav) && l.stav !== "Odmitnuta" && l.stav !== "Deaktivovana");
}

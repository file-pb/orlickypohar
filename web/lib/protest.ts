/**
 * Předvyplněný důvod u „Zapsat rozhodnutí protestu" (ZAVER, bod 3). Podle
 * začátku se pozná i potom: karta i zápis místo „K revizi" ukážou
 * „Rozhodnutí protestu" a nenabídnou „Otevřít k opravě" — zápis je
 * otevřený a zamkne ho uznání.
 *
 * Loď, kód a pravidlo se doplní v zápisu; aplikace protesty neeviduje
 * (K2), takže je nemá z čeho předvyplnit.
 */
export const DUVOD_PROTESTU = "Rozhodnutí protestu.";

export const jeProtest = (duvod: string | null | undefined) =>
  !!duvod && duvod.startsWith("Rozhodnutí protestu");

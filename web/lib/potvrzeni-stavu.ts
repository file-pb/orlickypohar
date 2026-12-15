import type { components } from "./schema";

type StavVysledku = components["schemas"]["StavVysledku"];

/**
 * <b>Co se s rozjížďkou stalo</b> (DR15-1 a DR15-2, 14. 12. 2026).
 *
 * Potvrzení po přepnutí dřív bralo popis z `STAVY`, jenže ten patří
 * k tlačítku před klepnutím: po vrácení k opravě stálo „1. rozjížďka —
 * Vrátit zpátky s důvodem, co je špatně." a nešlo poznat, jestli se to
 * povedlo. Tady je každý přechod věta v minulém čase.
 *
 * <b>Důvod se bere z rozjížďky, ne z adresy</b> (DR15-3): ukáže se, co je
 * doopravdy uložené, a odkaz s cizím textem tu nic nepodstrčí.
 *
 * Čistá funkce bez `@/` importů — testy webu běží na holém nodu.
 */
export function potvrzeniPrepnuti(
  kdo: string,
  na: StavVysledku | undefined,
  ze?: string,
  r?: { stavVysledku: StavVysledku; duvodRevize?: string | null; duvodZruseni?: string | null },
): string {
  // Rozjížďku mezitím posunul někdo jiný: její důvod k téhle větě nepatří.
  const aktualni = r && r.stavVysledku === na ? r : undefined;

  switch (na) {
    case "KRevizi":
      return `${kdo} je vrácená k opravě${citace(aktualni?.duvodRevize)} Zápis je odemčený a zamkne ho uznání regaty.`;
    case "Eliminovano":
      return `${kdo} je zrušená${citace(aktualni?.duvodZruseni)} Nepočítá se do regaty ani do poháru.`;
    case "Schvaleno":
      return `${kdo} je zamčená. Opravit ji jde vrácením k opravě.`;
    case "Potvrzeno":
      return `${kdo} je potvrzená. Dál se needituje.`;
    case "Navrzeno":
      return ze === "Eliminovano"
        ? `${kdo} je zpátky ve hře. Zase se počítá a zápis začíná od návrhu.`
        : `${kdo} je otevřená k opravě. Opravený zápis zamkne uznání regaty.`;
    default:
      return `${kdo}: hotovo.`;
  }
}

/** Důvod do věty, nejvýš 120 znaků; bez důvodu jen tečka. */
const NEJVIC = 120;
function citace(duvod: string | null | undefined): string {
  const text = duvod?.trim();
  if (!text) return ".";
  const znaky = [...text];
  return ` — „${znaky.length > NEJVIC ? `${znaky.slice(0, NEJVIC - 1).join("").trimEnd()}…` : text}“`;
}

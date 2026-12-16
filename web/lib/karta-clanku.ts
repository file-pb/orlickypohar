/**
 * <b>Karta článku</b> (NA14, Filip 16. 12. 2026; zadání
 * `docs/srovnani/novinky-karty/SROVNANI.md`): osa Rozepsáno → Venku a jediné
 * tlačítko. Táž pro Novinky ročníku, obecné články i Novinky regaty.
 *
 * <b>Publikovaný článek veřejnost vidí vždycky</b>, i s datem vydání
 * v budoucnu: veřejné čtení v API se ptá jen na stav (`ClanekEndpoints`),
 * datum řadí a ukazuje se. Karta proto datum s dneškem neporovnává.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";
import type { Kdo } from "./karta-rozjizdky.ts";

export type StavClanku = components["schemas"]["StavClanku"];

export type ObrazClanku = {
  dlazdice: "plan" | "odjeta" | "zrus";
  ted: "rozepsano" | "venku" | null;
  slovo: string | null;
  barva: "voda" | "oprava";
  hotovo: number;
  /** Úkon karty, nebo věta o tom, že není co dělat. */
  tlacitko: { na: StavClanku; text: string } | null;
  tah: { kdo: Kdo; nadpis: string; popis: string } | null;
};

export function obrazClanku(stav: StavClanku): ObrazClanku {
  switch (stav) {
    case "Publikovano":
      return {
        dlazdice: "odjeta", ted: null, slovo: null, barva: "voda", hotovo: 2, tlacitko: null,
        tah: { kdo: "hotovo", nadpis: "Venku", popis: "vidí ho veřejnost" },
      };
    case "Skryty":
      return {
        dlazdice: "zrus", ted: "venku", slovo: "stažené", barva: "oprava", hotovo: 1,
        tlacitko: { na: "Publikovano", text: "Vrátit ven" }, tah: null,
      };
    case "Smazano":
      return {
        dlazdice: "zrus", ted: null, slovo: null, barva: "oprava", hotovo: 0,
        tlacitko: { na: "Draft", text: "Vrátit jako koncept" }, tah: null,
      };
    default:
      return {
        dlazdice: "plan", ted: "rozepsano", slovo: "koncept", barva: "voda", hotovo: 0,
        tlacitko: { na: "Publikovano", text: "Publikovat" }, tah: null,
      };
  }
}

/** Kolik článků venku se ukáže hned; starší jsou pod rozbalovačem. */
export const VENKU_NEJVIC = 10;

/** Oddíly v pořadí zadání. Řazení uvnitř nechává na serveru (nejnovější první). */
export function oddilyClanku<C extends { stav: StavClanku }>(clanky: readonly C[]) {
  const ve = (stav: StavClanku) => clanky.filter((c) => c.stav === stav);
  const venku = ve("Publikovano");
  return {
    rozepsane: ve("Draft"),
    venku: venku.slice(0, VENKU_NEJVIC),
    starsi: venku.slice(VENKU_NEJVIC),
    stazene: ve("Skryty"),
    smazane: ve("Smazano"),
  };
}

/**
 * Úkony na stránce článku. Všechny přechody, které server pustí
 * (`Psani.ProcNejde`): ze smazaného rovnou ven nejde. <b>Co článek veřejnosti
 * vezme nebo ho smaže, chce druhé klepnutí</b>; `veta` je u něj povinná.
 */
export type UkonClanku = { na: StavClanku; text: string; veta?: string };

const SMAZAT: UkonClanku = {
  na: "Smazano",
  text: "Smazat",
  veta: "Článek se přesune mezi smazané a veřejnost ho neuvidí. Vrátit jde jako koncept.",
};

export function ukonyClanku(stav: StavClanku): UkonClanku[] {
  switch (stav) {
    case "Publikovano":
      return [
        { na: "Skryty", text: "Stáhnout", veta: "Článek zmizí z webu a zůstane mezi staženými. Ven ho vrátíš jedním klepnutím." },
        { na: "Draft", text: "Vrátit mezi rozepsané", veta: "Článek zmizí z webu a bude zase koncept, dokud ho znovu nepublikuješ." },
        SMAZAT,
      ];
    case "Skryty":
      return [{ na: "Publikovano", text: "Vrátit ven" }, { na: "Draft", text: "Vrátit mezi rozepsané" }, SMAZAT];
    case "Smazano":
      return [{ na: "Draft", text: "Vrátit jako koncept" }, { na: "Skryty", text: "Vrátit mezi stažené" }];
    default:
      return [{ na: "Publikovano", text: "Publikovat" }, { na: "Skryty", text: "Odložit mezi stažené" }, SMAZAT];
  }
}

const MESICE = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];

/** Datum vydání na dlaždici, v pražském dni: „prosinec / 12 / 2026". */
export function dlazdiceVydani(iso: string): { mesic: string; den: string; rok: string } {
  const [rok, mesic, den] = new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" }).split("-");
  return { mesic: MESICE[Number(mesic) - 1], den: String(Number(den)), rok };
}

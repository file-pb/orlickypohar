import { tokenZeSezeni } from "@/lib/oidc";
import type { Stav } from "@/lib/sprava";
import type { components } from "./schema";

/**
 * Přihlášky ročníku očima pořadatele a rozhodčího: které lodě jedou
 * v poháru, které na to čekají a které jsou mimo.
 *
 * <b>Loď a kapitán se schvalují jedním úkonem</b> (`VSTUP-LODI.md`). Do
 * pořadí se počítá jen schválená loď; deaktivovaná se vrací i s výsledky.
 * <b>Co rozhodl rozhodčí, pořadatel nepřepíše</b> — server mu to rovnou
 * nenabídne (`moznosti` je prázdné).
 */

const API = process.env.API_URL ?? "http://localhost:8080";

type S = components["schemas"];

export type PrihlaskyRocniku = S["PrihlaskyRocnikuDto"];
export type PrihlaskaRocniku = S["PrihlaskaRocnikuDto"];
export type StavPrihlasky = S["StavPrihlasky"];

const KOREN = (serie: string) => `${API}/sprava/serie/${encodeURIComponent(serie)}/prihlasky`;

/**
 * Jméno stavu do štítku. Stejná slova jako nadpis oddílu v tabu Lodě
 * a jeho počítadlo (konzilium nad navigací ročníku, bod 4, 10. 12. 2026).
 */
export const NAZEV_STAVU: Record<StavPrihlasky, string> = {
  Ceka: "čeká na posouzení",
  KDoplneni: "vrácená k doplnění",
  Schvalena: "v poháru",
  Deaktivovana: "deaktivovaná",
  Odmitnuta: "odmítnutá",
};

/** Stavy, kterým server bez důvodu přepnutí odmítne. */
export const CHCE_DUVOD: StavPrihlasky[] = ["KDoplneni", "Odmitnuta"];

async function hlaska(odpoved: Response) {
  try {
    const telo = (await odpoved.json()) as { error?: string };
    if (telo?.error) return telo.error;
  } catch {
    // Tělo nemusí být JSON — 401 z ověřování ho nemá vůbec.
  }

  if (odpoved.status === 401) return "Přihlášení vypršelo. Přihlas se prosím znovu.";
  if (odpoved.status === 403) return "Na přihlášky tohohle ročníku nemáš práva.";
  if (odpoved.status === 404) return "Taková přihláška v ročníku není.";
  return `Nepovedlo se (chyba ${odpoved.status}). Zkus to znovu.`;
}

/** Přehled přihlášek ročníku. Fronty jsou nahoře, seřazené serverem. */
export async function nactiPrihlaskyRocniku(
  serie: string,
): Promise<{ stav: Stav; data?: PrihlaskyRocniku }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };

  let odpoved: Response;
  try {
    odpoved = await fetch(KOREN(serie), {
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
      },
      cache: "no-store",
    });
  } catch {
    return { stav: "vypadek" };
  }

  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (odpoved.status === 404) return { stav: "neni" };
  if (!odpoved.ok) return { stav: "vypadek" };

  return { stav: "ok", data: (await odpoved.json()) as PrihlaskyRocniku };
}

/** Vrací chybu k zobrazení, nebo `null`, když se povedlo. */
async function zapis(cesta: string, metoda: "PUT" | "POST" | "DELETE", telo?: unknown) {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  try {
    const odpoved = await fetch(cesta, {
      method: metoda,
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        ...(telo === undefined ? {} : { "content-type": "application/json" }),
      },
      body: telo === undefined ? undefined : JSON.stringify(telo),
      cache: "no-store",
    });

    return odpoved.ok ? null : await hlaska(odpoved);
  } catch {
    return "Server teď neodpovídá. Zkus to znovu.";
  }
}

/** Schválí, vrátí, odmítne, deaktivuje nebo aktivuje loď v ročníku. */
export const prepniPrihlasku = (
  serie: string,
  prihlaska: number,
  stav: StavPrihlasky,
  duvod: string | null,
  kategorie: string | null = null,
) => zapis(`${KOREN(serie)}/${prihlaska}/stav`, "PUT", { stav, duvod, kategorie });

/**
 * Vyndá loď z ročníku úplně — přihláška i účasti na regatách zmizí, loď
 * sama zůstane. Jde jen u lodi bez výsledků a trestů; jinak deaktivovat.
 */
export const vyndejPrihlasku = (serie: string, prihlaska: number) =>
  zapis(`${KOREN(serie)}/${prihlaska}`, "DELETE");

/**
 * Rozhodne žádost o převzetí lodi (`PrevzetiLodi.cs`). Přijetí udělá
 * z žadatele majitele lodi; stav přihlášky to nemění.
 */
/** Předat (s `schvalit` rovnou i schválit, ZAVER bod 5), nebo zamítnout převzetí. */
export const rozhodniPrevzeti = (
  serie: string,
  prihlaska: number,
  prijmout: boolean,
  schvalit = false,
  kategorie?: string,
) => zapis(`${KOREN(serie)}/${prihlaska}/prevzeti`, "POST", { prijmout, schvalit, kategorie });

/** Jméno a plachta lodi (jen rozhodčí, ZAVER bod 11). */
export const prejmenujLod = (serie: string, prihlaska: number, nazev: string, cisloPlachty: string) =>
  zapis(`${KOREN(serie)}/${prihlaska}/lod`, "PUT", { nazev, cisloPlachty: cisloPlachty || null });

/** Vrátit poslední předání lodi (jen rozhodčí, ZAVER bod 4). */
export const vratPredani = (serie: string, prihlaska: number) =>
  zapis(`${KOREN(serie)}/${prihlaska}/prevzeti/vratit`, "POST", {});

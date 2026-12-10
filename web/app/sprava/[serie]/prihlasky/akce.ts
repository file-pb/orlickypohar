"use server";

import { redirect } from "next/navigation";
import {
  CHCE_DUVOD,
  prepniPrihlasku,
  rozhodniPrevzeti,
  prejmenujLod,
  vratPredani,
  vyndejPrihlasku,
  type StavPrihlasky,
} from "@/lib/prihlasky-rocniku";

/**
 * Akce přihlášek ročníku. Vrací se na tutéž obrazovku s kotvou na loď,
 * aby po úkonu nebylo nutné ji v seznamu hledat znovu.
 *
 * <b>Kotva je detail lodi `#lod-{id}`</b> (etapa 3 konzilia nad navigací
 * ročníku, 10. 12. 2026): hláška bydlí u detailu. Formulář bez pole `lod`
 * (starší stránka v otevřené záložce) se vrátí na řádek `#p-{id}` jako dřív.
 */

const STAVY: StavPrihlasky[] = ["Schvalena", "Ceka", "KDoplneni", "Odmitnuta", "Deaktivovana"];

const zpet = (serie: string, prihlaska: number, chyba: string | null, hotovo: string, lod = 0) =>
  redirect(
    `/sprava/${encodeURIComponent(serie)}/prihlasky?${
      chyba ? `chyba=${encodeURIComponent(chyba)}` : `stav=${hotovo}`
    }${lod > 0 ? `&lod=${lod}#lod-${lod}` : `&p=${prihlaska}#p-${prihlaska}`}`,
  );

/** Číslo lodi z formuláře; 0, když ho starší formulář neposlal. */
const lodZ = (formular: FormData) => Number(formular.get("lod") ?? 0) || 0;

export async function prepniPrihlaskuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const stav = String(formular.get("stav") ?? "") as StavPrihlasky;
  const duvod = String(formular.get("duvod") ?? "").trim() || null;
  const kategorie = String(formular.get("kategorie") ?? "").trim() || null;

  if (!STAVY.includes(stav)) zpet(serie, prihlaska, "Neznámý stav přihlášky.", "", lodZ(formular));
  if (CHCE_DUVOD.includes(stav) && !duvod)
    zpet(serie, prihlaska, "Napiš důvod — kapitán ho uvidí a podle něj se zařídí.", "", lodZ(formular));

  zpet(serie, prihlaska, await prepniPrihlasku(serie, prihlaska, stav, duvod, kategorie), stav, lodZ(formular));
}

export async function vyndejPrihlaskuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);

  zpet(serie, prihlaska, await vyndejPrihlasku(serie, prihlaska), "vyndano", lodZ(formular));
}

export async function rozhodniPrevzetiAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const prijmout = formular.get("prijmout") === "1";
  const schvalit = formular.get("schvalit") === "1";
  const kategorie = String(formular.get("kategorie") ?? "") || undefined;

  zpet(
    serie,
    prihlaska,
    await rozhodniPrevzeti(serie, prihlaska, prijmout, schvalit, kategorie),
    prijmout ? (schvalit ? "predanoSchvaleno" : "predano") : "nepredano",
    lodZ(formular),
  );
}

export async function vratPredaniAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);

  zpet(serie, prihlaska, await vratPredani(serie, prihlaska), "vraceno", lodZ(formular));
}

export async function prejmenujLodAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const nazev = String(formular.get("nazev") ?? "");
  const plachta = String(formular.get("cisloPlachty") ?? "");

  zpet(serie, prihlaska, await prejmenujLod(serie, prihlaska, nazev, plachta), "prejmenovano", lodZ(formular));
}

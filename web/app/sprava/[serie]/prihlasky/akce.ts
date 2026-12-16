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
 * Akce přihlášky lodi do ročníku. Vrací se na detail lodi `/lode/{id}`
 * (NA9-3, 15. 12. 2026). Vyndaná loď detail už nemá a formulář bez pole
 * `lod` (starší stránka v otevřené záložce) ho nezná: oba jdou do Kalendáře.
 */

const STAVY: StavPrihlasky[] = ["Schvalena", "Ceka", "KDoplneni", "Odmitnuta", "Deaktivovana"];

const zpet = (serie: string, chyba: string | null, hotovo: string, lod = 0) =>
  redirect(
    `/sprava/${encodeURIComponent(serie)}${lod > 0 && (chyba || hotovo !== "vyndano") ? `/lode/${lod}` : ""}?${
      chyba ? `chyba=${encodeURIComponent(chyba)}` : `stav=${hotovo}`
    }`,
  );

/** Číslo lodi z formuláře; 0, když ho starší formulář neposlal. */
const lodZ = (formular: FormData) => Number(formular.get("lod") ?? 0) || 0;

export async function prepniPrihlaskuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const stav = String(formular.get("stav") ?? "") as StavPrihlasky;
  const duvod = String(formular.get("duvod") ?? "").trim() || null;
  const kategorie = String(formular.get("kategorie") ?? "").trim() || null;

  if (!STAVY.includes(stav)) zpet(serie, "Neznámý stav přihlášky.", "", lodZ(formular));
  if (CHCE_DUVOD.includes(stav) && !duvod)
    zpet(serie, "Napiš důvod — kapitán ho uvidí a podle něj se zařídí.", "", lodZ(formular));

  zpet(serie, await prepniPrihlasku(serie, prihlaska, stav, duvod, kategorie), stav, lodZ(formular));
}

export async function vyndejPrihlaskuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);

  zpet(serie, await vyndejPrihlasku(serie, prihlaska), "vyndano", lodZ(formular));
}

export async function rozhodniPrevzetiAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const prijmout = formular.get("prijmout") === "1";
  const schvalit = formular.get("schvalit") === "1";
  const kategorie = String(formular.get("kategorie") ?? "") || undefined;

  zpet(
    serie,
    await rozhodniPrevzeti(serie, prihlaska, prijmout, schvalit, kategorie),
    prijmout ? (schvalit ? "predanoSchvaleno" : "predano") : "nepredano",
    lodZ(formular),
  );
}

export async function vratPredaniAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);

  zpet(serie, await vratPredani(serie, prihlaska), "vraceno", lodZ(formular));
}

export async function prejmenujLodAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const prihlaska = Number(formular.get("prihlaska") ?? 0);
  const nazev = String(formular.get("nazev") ?? "");
  const plachta = String(formular.get("cisloPlachty") ?? "");

  zpet(serie, await prejmenujLod(serie, prihlaska, nazev, plachta), "prejmenovano", lodZ(formular));
}

"use server";

import { redirect } from "next/navigation";
import {
  nastavPujcovni,
  odeberVazbu,
  urciKapitana,
  zmenKategorii,
  zmenRoli,
  type RoleKLodi,
} from "@/lib/lode-sprava";

/**
 * Akce kapitánů lodí ročníku. Každá se vrací na tutéž loď, ať dopadla jak
 * chce — správce u ní obvykle řeší víc věcí za sebou a vyhozením na seznam
 * by o rozdělanou loď přišel.
 *
 * <b>Vrací se do tabu Lodě</b>, na detail lodi (etapa 3 konzilia nad
 * navigací ročníku, 10. 12. 2026). Vlastní obrazovka kapitánů zmizela;
 * soubor tu zůstal, protože stará adresa `/lode` jen přesměruje.
 */

const kam = (serie: string, lod: number, dotaz: string) =>
  `/sprava/${encodeURIComponent(serie)}/prihlasky?lod=${lod}&${dotaz}#lod-${lod}`;

const zpet = (serie: string, lod: number, chyba: string | null, stav: string) =>
  redirect(
    kam(serie, lod, chyba ? `chyba=${encodeURIComponent(chyba)}` : `stav=${stav}`),
  );

function cisla(formular: FormData) {
  return {
    serie: String(formular.get("serie") ?? ""),
    lod: Number(formular.get("lod") ?? 0),
    vazba: Number(formular.get("vazba") ?? 0),
  };
}

/**
 * Určí kapitána lodi. Povýšení nového a snížení dosavadního je jeden úkon
 * na straně API — tady se jen pošle, kdo to má být.
 */
export async function urciKapitanaAkce(formular: FormData) {
  const { serie, lod } = cisla(formular);
  const uzivatel = String(formular.get("uzivatel") ?? "");

  if (!uzivatel) zpet(serie, lod, "Vyber, kdo má být kapitán.", "");

  zpet(serie, lod, await urciKapitana(serie, lod, uzivatel), "kapitan");
}

/**
 * Potvrdí roli, kterou vazba už má. Mění se jedna věc: od téhle chvíle za
 * ni stojí správce, takže ji párování podle e-mailu nepřepíše.
 */
export async function potvrdRoliAkce(formular: FormData) {
  const { serie, lod, vazba } = cisla(formular);
  const role = String(formular.get("role") ?? "") as RoleKLodi;

  zpet(serie, lod, await zmenRoli(serie, lod, vazba, role), "potvrzeno");
}

/** Změní roli jedné vazby. Posledního kapitána API snížit nenechá. */
export async function zmenRoliAkce(formular: FormData) {
  const { serie, lod, vazba } = cisla(formular);
  const role = String(formular.get("role") ?? "") as RoleKLodi;

  zpet(serie, lod, await zmenRoli(serie, lod, vazba, role), "role");
}

/** Odebere vazbu k lodi. Posledního kapitána API odebrat nenechá. */
export async function odeberVazbuAkce(formular: FormData) {
  const { serie, lod, vazba } = cisla(formular);

  zpet(serie, lod, await odeberVazbu(serie, lod, vazba), "odebrano");
}

/**
 * Přeřadí loď do jiné kategorie ročníku. Potvrzení je schválně dvoufázové
 * (zaškrtnutí ve formuláři): přeřazením se přepočítá pořadí obou kategorií,
 * tedy i body lodí, které s touhle lodí celý rok soupeřily.
 */
export async function zmenKategoriiAkce(formular: FormData) {
  const { serie, lod } = cisla(formular);
  const kategorie = Number(formular.get("kategorie") ?? 0);
  const vim = formular.get("vim") === "ano";

  if (!kategorie) zpet(serie, lod, "Vyber kategorii, do které loď patří.", "");
  if (!vim)
    zpet(
      serie,
      lod,
      "Zaškrtni, že víš o přepočtu — přeřazením se změní body i ostatním lodím.",
      "",
    );

  zpet(serie, lod, await zmenKategorii(serie, lod, kategorie), "kategorie");
}

/**
 * Značka půjčovní lodi. Zapnutí je druhé klepnutí s větou následku na
 * obrazovce — API v téže transakci odebere stálé klíče, kapitána i posádku.
 */
export async function pujcovniAkce(formular: FormData) {
  const { serie, lod } = cisla(formular);
  const zapnout = formular.get("pujcovni") === "ano";

  zpet(serie, lod, await nastavPujcovni(serie, lod, zapnout), zapnout ? "pujcovni" : "soukroma");
}

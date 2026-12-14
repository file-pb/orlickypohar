import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";

/**
 * Přihláška schváleného kapitána na regatu z účtu (`VSTUP-LODI.md`,
 * *Každá další regata*). Kapitán vybere svou loď; pořadatel ji jen
 * potvrdí. API: `/ja/serie/{serie}/zavody/{zavod}/prihlaska`.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type LodKapitana = components["schemas"]["LodKapitanaNaRegatuDto"];

const cesta = (serie: string, zavod: string) =>
  `${API}/ja/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/prihlaska`;

/** Lodě přihlášeného a jestli je jde přihlásit. Bez přihlášení prázdné. */
export async function lodeKapitana(serie: string, zavod: string): Promise<LodKapitana[]> {
  const t = await tokenZeSezeni();
  if (!t) return [];
  try {
    const odpoved = await fetch(cesta(serie, zavod), {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
    return odpoved.ok ? ((await odpoved.json()) as LodKapitana[]) : [];
  } catch {
    // Výpadek nemá shodit veřejnou přihlášku pod tím.
    return [];
  }
}

/**
 * <b>Lodě z půjčovny</b> pro výběr (konzilium půjčovní lodi, bod 6): loď se
 * vybírá, nepíše — překlep by založil druhou loď a rozdělil body. Přihlásí
 * je kdokoli s účtem. Bez přihlášení nebo při výpadku prázdné.
 */
export async function lodeZPujcovny(serie: string, zavod: string): Promise<LodKapitana[]> {
  const t = await tokenZeSezeni();
  if (!t) return [];
  try {
    const odpoved = await fetch(`${cesta(serie, zavod)}/pujcovni`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
    return odpoved.ok ? ((await odpoved.json()) as LodKapitana[]) : [];
  } catch {
    return [];
  }
}

export type Vstup = components["schemas"]["PrihlaskaKapitanaVstup"];
export type ShodaLodi = components["schemas"]["ShodaLodiDto"];
export type PosadkaLodi = components["schemas"]["PosadkaLodiDto"];
export type ClenLodi = components["schemas"]["ClenLodiDto"];
export type PozvankaLodi = components["schemas"]["PozvankaLodiDto"];

/** Výsledek odeslání: hotovo, chyba k zobrazení, nebo mezikrok (409). */
export type Odeslani = { chyba: string | null; shoda?: ShodaLodi; lod?: string };

/**
 * Odešle přihlášku (`POST`), nebo upraví podanou (`PUT`, PL4-2). Shoda
 * jména nové lodi a loď, kterou vede jiný kapitán, přijdou jako mezikrok
 * (409 s nalezenou lodí, API-2).
 */
export async function odesliPrihlasku(
  serie: string,
  zavod: string,
  vstup: Vstup,
  uprava = false,
): Promise<Odeslani> {
  const t = await tokenZeSezeni();
  if (!t) return { chyba: "Přihlášení vypršelo. Přihlas se a zkus to znovu." };
  try {
    const odpoved = await fetch(cesta(serie, zavod), {
      method: uprava ? "PUT" : "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(vstup),
      cache: "no-store",
    });
    if (odpoved.ok) {
      // Jméno lodi, jak ho vede pohár — kapitán mohl napsat „luna“ místo „LUNA“.
      const prijata = (await odpoved.json().catch(() => null)) as { lod?: string } | null;
      return { chyba: null, lod: prijata?.lod };
    }
    if (odpoved.status === 409) return { chyba: null, shoda: (await odpoved.json()) as ShodaLodi };
    try {
      const telo = (await odpoved.json()) as { error?: string };
      if (telo.error) return { chyba: telo.error };
    } catch {
      // Tělo bez JSON.
    }
    return { chyba: `Přihlášku se nepodařilo odeslat (${odpoved.status}).` };
  } catch {
    return { chyba: "Přihlášku se teď nedaří odeslat. Zkus to prosím za chvíli." };
  }
}

/**
 * <b>Lidé lodi s přepínačem jede / nejede</b> (PL1-4, API-4). Jen majitel
 * a kapitán; jinak (a při výpadku) `null` a formulář ukáže jen počet osob.
 */
export async function posadkaLodi(lod: number, serie: string, zavod: string): Promise<PosadkaLodi | null> {
  const t = await tokenZeSezeni();
  if (!t || !lod) return null;
  try {
    const odpoved = await fetch(
      `${API}/ja/lode/${lod}/posadka?serie=${encodeURIComponent(serie)}&zavod=${encodeURIComponent(zavod)}`,
      { headers: { authorization: `Bearer ${t}`, accept: "application/json" }, cache: "no-store" },
    );
    return odpoved.ok ? ((await odpoved.json()) as PosadkaLodi) : null;
  } catch {
    return null;
  }
}

/** QR pro nového člena posádky přímo z přihlášky (PL1-4, PL1-10: jen přes QR). */
/**
 * QR pro telefon (API-4). S `naRegatu` u lodi půjčené na tu regatu (z půjčovny
 * nebo od majitele) vydá QR jen na ni (NA8-4); jinak stálý klíč jako v Mých lodích.
 */
export async function pozvatDoPosadky(
  lod: number,
  naRegatu?: { serie: string; zavod: string },
): Promise<{ pozvanka?: PozvankaLodi; chyba?: string }> {
  const t = await tokenZeSezeni();
  if (!t) return { chyba: "Přihlášení vypršelo. Přihlas se a zkus to znovu." };
  try {
    const odpoved = await fetch(`${API}/ja/lode/${lod}/pozvanka`, {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(naRegatu ?? {}),
      cache: "no-store",
    });
    if (odpoved.ok) return { pozvanka: (await odpoved.json()) as PozvankaLodi };
    if (odpoved.status === 409) return { chyba: ((await odpoved.json()) as { error: string }).error };
    if (odpoved.status === 403) return { chyba: "QR pro telefon ukáže jen kapitán nebo majitel lodi." };
    return { chyba: `QR se nepodařilo vyrobit (${odpoved.status}).` };
  } catch {
    return { chyba: "QR se teď nedaří vyrobit. Zkus to prosím za chvíli." };
  }
}

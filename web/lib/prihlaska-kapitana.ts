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

/** Přihlásí loď. Vrací chybu k zobrazení, nebo `null`. */
export async function prihlasZUctu(
  serie: string,
  zavod: string,
  vstup: components["schemas"]["PrihlaskaKapitanaVstup"],
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se a zkus to znovu.";
  try {
    const odpoved = await fetch(cesta(serie, zavod), {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(vstup),
      cache: "no-store",
    });
    if (odpoved.ok) return null;
    try {
      const telo = (await odpoved.json()) as { error?: string };
      if (telo.error) return telo.error;
    } catch {
      // Tělo bez JSON.
    }
    return `Přihlášku se nepodařilo odeslat (${odpoved.status}).`;
  } catch {
    return "Přihlášku se teď nedaří odeslat. Zkus to prosím za chvíli.";
  }
}

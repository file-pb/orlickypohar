import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";

/**
 * Registrace nové lodi do ročníku z účtu kapitána (`VSTUP-LODI.md`,
 * *První vstup*). API založí loď a celoroční přihlášku, která čeká na
 * schválení (`POST /ja/serie/{serie}/prihlaska`).
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type RegistraceLodiVstup = components["schemas"]["RegistraceLodiVstup"];

/**
 * Ročník, do kterého už nemá smysl loď registrovat: má regaty a žádná
 * z nich není před sebou (všechny odjeté, potvrzené nebo zrušené). Ročník
 * bez regat se teprve chystá, takže registrace jde.
 */
export function rocnikSkoncil(zavody: { stav: string }[]): boolean {
  return (
    zavody.length > 0 &&
    zavody.every((z) => z.stav === "Odjety" || z.stav === "Potvrzeny" || z.stav === "Zruseny")
  );
}

/** Cookie s vyplněnou lodí na dobu přihlášení nového účtu. */
export const COOKIE_REGISTRACE = "op_reg";

/**
 * Co se z formuláře nese přes přihlášení, než se loď pošle do API.
 * `prevzeti` = loď už v poháru jela a kapitán o ni žádá (`PrevzetiLodi.cs`).
 */
export type RozdelanaRegistrace = { serie: string; lod: RegistraceLodiVstup; prevzeti?: boolean };

/** Hodnoty lodi z formuláře, oříznuté. Kontrolu dělá API. */
export function lodZFormulare(f: FormData): RegistraceLodiVstup {
  const text = (k: string) => String(f.get(k) ?? "").trim();
  return {
    jmeno: text("jmeno"),
    prijmeni: text("prijmeni"),
    telefon: text("telefon") || null,
    lod: text("lod"),
    kategorie: text("kategorie"),
    cisloPlachty: text("cisloPlachty") || null,
    typ: text("typ") || null,
  };
}

/**
 * Pošle loď do API tokenem přihlášeného. Napřed `/ja`: účet v API vzniká
 * prvním dotazem a hned po přihlášení ještě nemusí existovat.
 * Vrací chybu k zobrazení, nebo `null`.
 */
export async function zaregistrujLod(
  serie: string,
  lod: RegistraceLodiVstup,
  prevzeti = false,
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se a odešli loď znovu.";
  const hlavicky = { authorization: `Bearer ${t}`, accept: "application/json" };

  try {
    const ja = await fetch(`${API}/ja`, { headers: hlavicky, cache: "no-store" });
    if (ja.status === 401) return "Přihlášení vypršelo. Přihlas se a odešli loď znovu.";

    // Převzetí známé lodi jde jinými dveřmi: nezakládá loď, jen žádá
    // rozhodčího, ať ji předá na tenhle účet.
    const cesta = prevzeti ? "prevzeti" : "prihlaska";
    const telo = prevzeti
      ? {
          jmeno: lod.jmeno,
          prijmeni: lod.prijmeni,
          telefon: lod.telefon,
          lod: lod.lod,
          kategorie: lod.kategorie,
        }
      : lod;
    const odpoved = await fetch(`${API}/ja/serie/${encodeURIComponent(serie)}/${cesta}`, {
      method: "POST",
      headers: { ...hlavicky, "content-type": "application/json" },
      body: JSON.stringify(telo),
      cache: "no-store",
    });
    if (odpoved.ok) return null;
    if (odpoved.status === 404) return "Tenhle ročník se teď registrovat nedá.";
    try {
      const telo = (await odpoved.json()) as { error?: string };
      if (telo.error) return telo.error;
    } catch {
      // Tělo bez JSON — viz stav níž.
    }
    return `API odpovědělo ${odpoved.status}.`;
  } catch {
    return "API se nedaří zavolat. Zkus to prosím za chvíli.";
  }
}

export type LodKObnove = components["schemas"]["LodKObnoveDto"];

/**
 * Lodě přihlášeného z minulých let, které v ročníku ještě nejsou
 * (`ObnovaPrihlasky.cs`). Bez přihlášení nebo při výpadku prázdné.
 */
export async function lodeKObnove(serie: string): Promise<LodKObnove[]> {
  const t = await tokenZeSezeni();
  if (!t) return [];
  try {
    const odpoved = await fetch(`${API}/ja/serie/${encodeURIComponent(serie)}/obnova`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
    return odpoved.ok ? ((await odpoved.json()) as LodKObnove[]) : [];
  } catch {
    return [];
  }
}

/**
 * Přihlásí loď z minulých let do ročníku. Přihláška čeká na schválení —
 * do nového ročníku se bez něj nedostane nic (Filip, 5. 12. 2026).
 */
export async function obnovLod(serie: string, lodId: number, kategorie: string | null): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se a zkus to znovu.";
  try {
    const odpoved = await fetch(`${API}/ja/serie/${encodeURIComponent(serie)}/obnova`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ lodId, kategorie }),
      cache: "no-store",
    });
    if (odpoved.ok) return null;
    try {
      const telo = (await odpoved.json()) as { error?: string };
      if (telo.error) return telo.error;
    } catch {
      // Tělo bez JSON.
    }
    return `API odpovědělo ${odpoved.status}.`;
  } catch {
    return "API se nedaří zavolat. Zkus to prosím za chvíli.";
  }
}

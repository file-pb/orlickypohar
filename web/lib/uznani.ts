import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";
import type { Stav } from "@/lib/sprava";

/**
 * <b>Uznání výsledků za celou regatu</b> — volání správy
 * (`/sprava/serie/{serie}/vysledky/{zavod}/uznani`, konzilium 4. 12. 2026).
 *
 * Podmínky, lhůtu i souhrn počítá server; web je jen ukáže. Otisk (revize
 * rozjížděk ze souhrnu) se posílá zpátky beze změny — server pod zámkem
 * odmítne, když se mezitím kterákoliv rozjížďka posunula.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

type S = components["schemas"];
export type UznaniRegaty = S["UznaniRegatyDto"];
export type PodminkaUznani = S["PodminkaUznaniDto"];
export type RevizeRozjizdky = S["RevizeRozjizdkyDto"];

const adresa = (serie: string, zavod: string, konec = "") =>
  `${API}/sprava/serie/${encodeURIComponent(serie)}/vysledky/${encodeURIComponent(zavod)}/uznani${konec}`;

/** Stav bloku „Uznání". Výpadek nesmí shodit obrazovku výsledků. */
export async function nactiUznani(
  serie: string,
  zavod: string,
): Promise<{ stav: Stav; data?: UznaniRegaty }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };
  let odpoved: Response;
  try {
    odpoved = await fetch(adresa(serie, zavod), {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return { stav: "vypadek" };
  }
  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (odpoved.status === 404) return { stav: "neni" };
  if (!odpoved.ok) return { stav: "vypadek" };
  return { stav: "ok", data: (await odpoved.json()) as UznaniRegaty };
}

/** Jak dopadl zápis. `konflikt` = souhrn neplatí, klient má ukázat nový. */
export type VysledekZapisu = { chyba: string | null; konflikt: boolean };

async function posli(url: string, telo: unknown): Promise<VysledekZapisu> {
  const t = await tokenZeSezeni();
  if (!t) return { chyba: "Přihlášení vypršelo. Přihlas se prosím znovu.", konflikt: false };

  let odpoved: Response;
  try {
    odpoved = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(telo),
      cache: "no-store",
    });
  } catch {
    return { chyba: "Server se teď nedá zastihnout. Nic se neuložilo, zkus to znovu.", konflikt: false };
  }

  if (odpoved.ok) return { chyba: null, konflikt: false };

  let veta: string | undefined;
  try {
    veta = ((await odpoved.json()) as { error?: string }).error;
  } catch {
    // 401 tělo nemá.
  }
  if (!veta)
    veta =
      odpoved.status === 403
        ? "Uznat výsledky smí rozhodčí ročníku."
        : odpoved.status === 401
          ? "Přihlášení vypršelo. Přihlas se prosím znovu."
          : `Nepovedlo se (chyba ${odpoved.status}). Zkus to znovu.`;
  return { chyba: veta, konflikt: odpoved.status === 409 };
}

/** Uzná výsledky. `duvodZkraceni` zkrátí běžící lhůtu na teď v témž požadavku. */
export const uznej = (serie: string, zavod: string, otisk: RevizeRozjizdky[], duvodZkraceni?: string) =>
  posli(adresa(serie, zavod), { otisk, duvodZkraceni: duvodZkraceni || null });

/** Vezme uznání zpět. Důvod je povinný. */
export const vezmiZpet = (serie: string, zavod: string, duvod: string) =>
  posli(adresa(serie, zavod, "/zpet"), { duvod });

/**
 * Věta pro veřejnost u předběžných výsledků (revize průchodů, Z4).
 * Prázdná ji smaže. Žádná zpráva s ní neodchází.
 */
export const zapisPoznamku = (serie: string, zavod: string, poznamka: string) =>
  posli(adresa(serie, zavod, "/poznamka"), { poznamka });

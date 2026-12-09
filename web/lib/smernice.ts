import { tokenZeSezeni } from "@/lib/oidc";
import type { Stav } from "@/lib/sprava";
import type { components } from "./schema";

/**
 * Plachetní směrnice u zastávky — vyvěšení a seznam verzí.
 *
 * <b>Soubor jde přes server webu, ne z prohlížeče rovnou do úložiště.</b>
 * Stejně jako u fotek: obyčejný formulář bez javascriptu a API si obsah
 * zkontroluje dřív, než se cokoliv uloží.
 *
 * <b>Záznam se nemaže, obsah se dá odvolat.</b> Appka je oficiální vývěska,
 * takže oprava je nová verze a funkce na mazání záznamu tu není ani nebude.
 * Stažení (`stahniSmernici`) je jiná věc: řádek i historie zůstanou, ale
 * soubor zmizí z úložiště a veřejné čtení verzi nevydá.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type Smernice = components["schemas"]["SmerniceDto"];

/** Stejná hranice jako v API. Hlídá se i tady, ať se nic velkého neposílá dál. */
export const NEJVIC_MB = 20;

const cesta = (serie: string, zavod: string) =>
  `${API}/sprava/serie/${encodeURIComponent(serie)}/zastavky/${encodeURIComponent(zavod)}/smernice`;

async function hlaska(odpoved: Response) {
  // <b>Tělo se čte jako text, ne rovnou jako JSON.</b> Když odpověď nemá
  // naše pole `error`, bývá v ní stejně něco, co říká proč — třeba výčet
  // vadných polí z ověřování modelu. Dřív se to zahodilo a zbylo „API
  // odpovědělo 400.", což se nedá vyšetřit ani z logu (12. 10. 2026).
  let telo = "";
  try {
    telo = await odpoved.text();
    const json = JSON.parse(telo) as { error?: string; title?: string };
    if (json?.error) return json.error;
    if (json?.title) return `API: ${json.title}`;
  } catch {
    // Tělo nemusí být JSON — 401 z ověřování ho nemá vůbec.
  }

  if (odpoved.status === 401) return "Přihlášení vypršelo. Přihlas se prosím znovu.";
  if (odpoved.status === 403) return "Směrnici smí vyvěsit pořadatel regaty nebo rozhodčí.";
  if (odpoved.status === 404) return "Tahle regata neexistuje.";
  if (odpoved.status === 413) return `Směrnice může mít nejvýš ${NEJVIC_MB} MB.`;
  const konec = telo.trim().slice(0, 200);
  return konec
    ? `Nepovedlo se (${odpoved.status}): ${konec}`
    : `Nepovedlo se (chyba ${odpoved.status}). Zkus to znovu.`;
}

/**
 * Vyvěšené verze, od nejnovější. Stavy jsou tytéž jako u zbytku správy —
 * „nepřihlášen" a „nemáš právo" nejsou výpadek a nesmí se tak tvářit.
 */
export async function nactiSmernice(
  serie: string,
  zavod: string,
): Promise<{ stav: Stav; data?: Smernice[] }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };

  let odpoved: Response;
  try {
    odpoved = await fetch(cesta(serie, zavod), {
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

  return { stav: "ok", data: (await odpoved.json()) as Smernice[] };
}

/** Visí tahle verze na vývěsce? Stažená má vyplněné `stazenoV`. */
export const visi = (s: Smernice) => !s.stazenoV;

/**
 * Stáhne verzi z vývěsky. Vrací chybu k zobrazení, nebo `null`.
 *
 * <b>Důvod je povinný</b> — API ho bez něj nepustí a je to tak schválně:
 * u dokumentu, podle kterého se jede, musí jít po sezóně dohledat, co se
 * odvolalo a proč.
 */
export async function stahniSmernici(
  serie: string,
  zavod: string,
  verze: number,
  duvod: string,
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  try {
    const odpoved = await fetch(`${cesta(serie, zavod)}/${verze}/stazeni`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ duvod }),
      cache: "no-store",
    });
    return odpoved.ok ? null : await hlaska(odpoved);
  } catch {
    return "Server teď neodpovídá. Zkus to znovu.";
  }
}

/** Vrací chybu k zobrazení, nebo `null`, když se povedlo. */
export async function vyvesSmernici(
  serie: string,
  zavod: string,
  vstup: { soubor: File; poznamka?: string },
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  // Jména polí podle `SmerniceFormular` v API.
  const telo = new FormData();
  telo.set("soubor", vstup.soubor, vstup.soubor.name);
  if (vstup.poznamka) telo.set("poznamka", vstup.poznamka);

  try {
    const odpoved = await fetch(cesta(serie, zavod), {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      body: telo,
      cache: "no-store",
    });
    return odpoved.ok ? null : await hlaska(odpoved);
  } catch {
    return "Server teď neodpovídá. Zkus to znovu.";
  }
}

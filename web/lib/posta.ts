import { tokenZeSezeni } from "@/lib/oidc";
import type { Stav } from "@/lib/sprava";
import type { components } from "./schema";

/**
 * Kolik e-mailů čeká ve frontě (Filip 11. 12. 2026: „ve správě bude vidět,
 * kolik mailů zrovna čeká"). Volá se jako zbytek administrace: token ze
 * sezení, žádná cache.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type StavPosty = components["schemas"]["PostaStavDto"];

export async function nactiPostu(): Promise<{ stav: Stav; posta?: StavPosty }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };

  let odpoved: Response;
  try {
    odpoved = await fetch(`${API}/sprava/posta`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return { stav: "vypadek" };
  }

  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (!odpoved.ok) return { stav: "vypadek" };
  return { stav: "ok", posta: (await odpoved.json()) as StavPosty };
}

export { vetaPosty } from "./posta-veta";

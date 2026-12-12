import { tokenZeSezeni } from "@/lib/oidc";
import type { Stav } from "@/lib/sprava";
import type { components } from "./schema";

/**
 * Záznam „kdo to udělal" (Filip 11. 12. 2026). Regata: stav, publikace,
 * výsledky a kódy lodí. Ročník: publikace a role. Web: role na celý web.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type ZaznamUkonu = components["schemas"]["ZaznamUkonuDto"];

export async function nactiZaznamy(
  kde: { serie: string; zavod?: string } | "web",
): Promise<{ stav: Stav; zaznamy?: ZaznamUkonu[] }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };

  const cesta =
    kde === "web"
      ? "/sprava/web/zaznamy"
      : `/sprava/serie/${encodeURIComponent(kde.serie)}/zaznamy` +
        (kde.zavod ? `?zavod=${encodeURIComponent(kde.zavod)}` : "");

  let odpoved: Response;
  try {
    odpoved = await fetch(`${API}${cesta}`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return { stav: "vypadek" };
  }

  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (!odpoved.ok) return { stav: "vypadek" };
  return { stav: "ok", zaznamy: (await odpoved.json()) as ZaznamUkonu[] };
}

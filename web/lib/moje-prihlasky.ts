import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";

/**
 * Moje lodě na regatách ročníku (API-1, `GET /ja/serie/{serie}/prihlasky`).
 * Kalendář podle nich píše pod regatu stav přihlášky (PL4).
 * Bez sezení `null` — návštěvník; výpadek API prázdný seznam, ať kalendář
 * kvůli tomu nespadne.
 */
const API = process.env.API_URL ?? "http://localhost:8080";

export type MojePrihlaskaApi = components["schemas"]["MojePrihlaskaDto"];

export async function mojePrihlasky(serie: string): Promise<MojePrihlaskaApi[] | null> {
  const t = await tokenZeSezeni();
  if (!t) return null;
  try {
    const odpoved = await fetch(`${API}/ja/serie/${encodeURIComponent(serie)}/prihlasky`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
    });
    return odpoved.ok ? ((await odpoved.json()) as MojePrihlaskaApi[]) : [];
  } catch {
    return [];
  }
}

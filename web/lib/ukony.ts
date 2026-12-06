import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";

const API = process.env.API_URL ?? "http://localhost:8080";

/** Jak dlouho se čeká na API. Táž mez jako u trati. */
const CEKAT_MS = 10_000;

export type Ukon = components["schemas"]["UkonDto"];
export type DruhUkonu = components["schemas"]["DruhUkonu"];
export type ZmenaDelky = components["schemas"]["ZmenaDelky"];

const cesta = (serie: string, zavod: string, cislo: number) =>
  `${API}/sprava/serie/${encodeURIComponent(serie)}/zastavky/${encodeURIComponent(zavod)}` +
  `/rozjizdky/${cislo}/ukony`;

/**
 * Co komise v rozjížďce vyhlásila za jízdy. <b><c>null</c> je výpadek</b>,
 * prázdné pole znamená „nic se nevyhlásilo" — mezi tím se musí dát
 * rozlišit, jinak obrazovka při výpadku tiše tvrdí, že se nic nestalo.
 */
export async function nactiUkony(
  serie: string,
  zavod: string,
  cislo: number,
): Promise<Ukon[] | null> {
  const t = await tokenZeSezeni();
  if (!t) return [];

  try {
    const odpoved = await fetch(cesta(serie, zavod, cislo), {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    return odpoved.ok ? ((await odpoved.json()) as Ukon[]) : null;
  } catch {
    return null;
  }
}

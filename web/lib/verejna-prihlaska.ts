import type { components } from "./schema";

/**
 * Našeptávač lodí poháru (`/lode/napoveda`). Veřejná přihláška, které
 * soubor kdysi sloužil, zmizela 5. 12. 2026; našeptávač zůstal kvůli
 * „nemyslíš tuhle loď?" v registraci a ve správě přihlášek.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

type S = components["schemas"];

export type NapovedaLodi = S["NapovedaLodiDto"];

/**
 * Lodě do nabídky prohlížeče, nebo shody pro dotaz. Bez javascriptu se
 * napovídá přes `datalist`, takže stránka potřebuje celý seznam.
 */
export async function napoveda(
  serie: string,
  { q, vse }: { q?: string; vse?: boolean } = {},
): Promise<NapovedaLodi[]> {
  const dotaz = new URLSearchParams({ serie });
  if (q) dotaz.set("q", q);
  if (vse) dotaz.set("vse", "true");

  try {
    const odpoved = await fetch(`${API}/lode/napoveda?${dotaz}`, {
      // Seznam lodí se mění po závodě, ne po vteřinách.
      next: { revalidate: 300 },
      headers: { accept: "application/json" },
    });
    return odpoved.ok ? ((await odpoved.json()) as NapovedaLodi[]) : [];
  } catch {
    // Našeptávač je pohodlí, ne podmínka. Formulář jde vyplnit i bez něj.
    return [];
  }
}

/** Loď, kterou návštěvník vybral: přesná shoda jména, jinak první nález. */

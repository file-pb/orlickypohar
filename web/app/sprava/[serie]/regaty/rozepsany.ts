import { cookies } from "next/headers";

/**
 * Rozepsaný termín, který API odmítlo. Žije deset minut v httpOnly cookie
 * a stránka z něj vyplní formulář, ze kterého přišel — jen když se vrátila
 * chyba a jen pro tentýž ročník a tutéž regatu (`zavod` prázdný = zakládání).
 * Bez toho přepsal každý odmítnutý zápis celý formulář zpátky.
 */
export const ROZEPSANY = "op_rozepsany_termin";

/** `chyba` je hláška API — pata okna ji ukáže u formuláře (11. 12. 2026). */
export type Rozepsany = { serie: string; zavod: string; pole: Record<string, string>; chyba?: string };

export async function nactiRozepsany(serie: string): Promise<Rozepsany | null> {
  const hodnota = (await cookies()).get(ROZEPSANY)?.value;
  if (!hodnota) return null;
  try {
    const r = JSON.parse(hodnota) as Rozepsany;
    return r.serie === serie ? r : null;
  } catch {
    return null;
  }
}

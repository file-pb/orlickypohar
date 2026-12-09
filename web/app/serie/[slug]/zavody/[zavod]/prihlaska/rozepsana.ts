import { cookies } from "next/headers";

/**
 * Rozepsaná přihláška z účtu, kterou API odmítlo. Žije deset minut
 * v httpOnly cookie a stránka z ní vyplní formulář té lodi — jen když
 * přišla s chybou a jen pro tutéž regatu a loď.
 */
export const ROZEPSANA = "op_rozepsana_prihlaska";

export type Rozepsana = {
  serie: string;
  zavod: string;
  lodId: number;
  kormidelnik: string | null;
  pocetOsob?: number | null;
  posadka: string | null;
  poznamka: string | null;
};

export async function nactiRozepsanou(serie: string, zavod: string): Promise<Rozepsana | null> {
  const hodnota = (await cookies()).get(ROZEPSANA)?.value;
  if (!hodnota) return null;
  try {
    const r = JSON.parse(hodnota) as Rozepsana;
    return r.serie === serie && r.zavod === zavod ? r : null;
  } catch {
    return null;
  }
}

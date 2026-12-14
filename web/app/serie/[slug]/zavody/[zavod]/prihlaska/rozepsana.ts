import { cookies } from "next/headers";
import type { Pole } from "@/lib/prihlaska-formular";
import type { PozvankaLodi, ShodaLodi } from "@/lib/prihlaska-kapitana";

/**
 * Rozepsaná přihláška, kterou API odmítlo, nebo vrátilo mezikrokem, nebo
 * kterou kapitán opustil kvůli QR pro nového člena. Žije deset minut
 * v httpOnly cookie — jsou to jména lidí, do adresy nepatří — a stránka
 * z ní vyplní formulář, jen když přišla s `chyba`, `mezikrok` nebo `qr`
 * a jen pro tutéž regatu.
 */
export const ROZEPSANA = "op_rozepsana_prihlaska";

/** QR pro nového člena: kód je čitelný jen jednou, proto cookie, ne adresa. */
export const QR_CLENA = "op_qr_clena";

export type Rozepsana = {
  serie: string;
  zavod: string;
  pole: Pole;
  shoda?: ShodaLodi | null;
};

export type QrClena = { serie: string; zavod: string; lodId: number; pozvanka: PozvankaLodi };

const volby = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 600 };

export async function ulozRozepsanou(r: Rozepsana) {
  (await cookies()).set(ROZEPSANA, JSON.stringify(r), volby);
}

export async function ulozQr(q: QrClena) {
  (await cookies()).set(QR_CLENA, JSON.stringify(q), volby);
}

async function precti<T extends { serie: string; zavod: string }>(jmeno: string, serie: string, zavod: string) {
  const hodnota = (await cookies()).get(jmeno)?.value;
  if (!hodnota) return null;
  try {
    const r = JSON.parse(hodnota) as T;
    return r.serie === serie && r.zavod === zavod ? r : null;
  } catch {
    return null;
  }
}

export const nactiRozepsanou = (serie: string, zavod: string) => precti<Rozepsana>(ROZEPSANA, serie, zavod);
export const nactiQr = (serie: string, zavod: string) => precti<QrClena>(QR_CLENA, serie, zavod);

import { cookies } from "next/headers";
import type { Zamluveni } from "@/lib/limit-vstupu";

/**
 * <b>Zamluvené místo v posádce</b> v cookie (ZAVER bod 4). Token je
 * přístupový údaj jako kód, proto httpOnly a nikdy v adrese. Nese i pole
 * rozepsaného účtu (bez hesla), aby se po chybě nemusela vyplňovat znovu.
 */
export const COOKIE_ZAMLUVENI = "op_zamluveni";

export type RozepsaneZamluveni = Zamluveni & { jmeno?: string; prijmeni?: string; email?: string };

/** Cookie žije, dokud platí zamluvení — nejvýš hodinu. */
export const volbyZamluveni = (platiDo: string) => {
  const s = Math.round((Date.parse(platiDo) - Date.now()) / 1000);
  return {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Number.isFinite(s) ? Math.min(Math.max(s, 60), 3600) : 3600,
  };
};

export function precti(surova: string | undefined): RozepsaneZamluveni | null {
  if (!surova) return null;
  try {
    const z = JSON.parse(surova) as RozepsaneZamluveni;
    return z?.token && z.lod && Date.parse(z.platiDo) > Date.now() ? z : null;
  } catch {
    return null;
  }
}

export async function nactiZamluveni(): Promise<RozepsaneZamluveni | null> {
  return precti((await cookies()).get(COOKIE_ZAMLUVENI)?.value);
}

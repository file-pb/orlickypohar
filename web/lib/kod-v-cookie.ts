import { cookies } from "next/headers";

/**
 * <b>Připojovací kód nejezdí v adrese</b> (konzilium nad revizí webu, oddíl
 * *Co čeká na Filipa*, bod 9; 6. 12. 2026). Traefik píše do access logu
 * cestu i s dotazem (platform `stack/traefik/traefik.yml`, `accessLog: {}`),
 * takže kód z `?kod=` ležel v logu po celou dobu platnosti — a s ním
 * i právo připojit se k cizí lodi.
 *
 * Kudy jezdil a kudy jezdí teď:
 *
 *  - **vystavený kód** (Moje lodě; v přihláškách správy do 9. 12. 2026) se po POST vracel
 *    v adrese přesměrování → teď v httpOnly cookie, dokud kód platí;
 *  - **rozepsaný kód** na `/pripojeni` se vracel po chybě a přes přihlášení
 *    → teď v cookie na čtvrt hodiny, tak dlouho, jak kód platí;
 *  - **QR** nese kód za `#` (`adresaKodu`): kotvu prohlížeč serveru
 *    neposílá, takže se do logu nedostane vůbec;
 *  - **QR pro telefon** (pozvánka ke klíči) jezdil jako `/moje-lode?klic=`
 *    a `/klic?kod=` → teď cookie `klic` a `/klic#kod=` (`adresaKlice`),
 *    konzilium posadky-ergonomie, ZAVER krok 0, 9. 12. 2026.
 *
 * Cookie je per účel a nese i loď, aby stránka neukázala kód jiné lodi,
 * než ke které byl vystaven.
 */

/** `klic` je QR pro telefon (pozvánka k mobilnímu klíči) na Mých lodích. */
type Ucel = "moje" | "klic";
const VYSTAVENY: Record<Ucel, string> = {
  moje: "op_kod_moje",
  klic: "op_klic_moje",
};
const ROZEPSANY = "op_kod_pripojeni";

/** Kód platí čtvrt hodiny (`Kody` v API); cookie nežije déle než on. */
const CTVRT_HODINY = 15 * 60;

const volby = (maxAge: number) =>
  ({ httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge });

export type VystavenyKod = { kod: string; lod: number; doKdy: string };

/** Do kdy cookie žije: do konce platnosti kódu, nejvýš hodinu. */
function zbyva(doKdy: string): number {
  const s = Math.round((Date.parse(doKdy) - Date.now()) / 1000);
  return Number.isFinite(s) ? Math.min(Math.max(s, 60), 3600) : CTVRT_HODINY;
}

export async function zapamatujVystaveny(kde: Ucel, v: VystavenyKod) {
  (await cookies()).set(VYSTAVENY[kde], JSON.stringify(v), volby(zbyva(v.doKdy)));
}

/** Vystavený kód k téhle lodi, nebo nic. Prošlý se neukáže, i kdyby cookie žila. */
export async function vystaveny(kde: Ucel, lod?: number): Promise<VystavenyKod | null> {
  const surovy = (await cookies()).get(VYSTAVENY[kde])?.value;
  if (!surovy) return null;
  try {
    const v = JSON.parse(surovy) as VystavenyKod;
    if (typeof v?.kod !== "string" || typeof v.lod !== "number") return null;
    if (lod !== undefined && v.lod !== lod) return null;
    if (Date.parse(v.doKdy) < Date.now()) return null;
    return v;
  } catch {
    return null;
  }
}

export async function zapamatujRozepsany(kod: string) {
  (await cookies()).set(ROZEPSANY, kod, volby(CTVRT_HODINY));
}

export async function rozepsany(): Promise<string | undefined> {
  return (await cookies()).get(ROZEPSANY)?.value || undefined;
}

export async function zapomenRozepsany() {
  (await cookies()).delete(ROZEPSANY);
}

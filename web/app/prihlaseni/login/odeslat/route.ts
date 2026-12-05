import { NextResponse } from "next/server";
import { naWebu } from "@/lib/oidc";
import { platnaZadost, prihlasHeslem } from "@/lib/prihlaseni-heslem";

export const dynamic = "force-dynamic";

/**
 * Odeslaný formulář přihlášení.
 *
 * <b>Obyčejná cesta s přesměrováním 303, ne serverová akce.</b> Serverovou
 * akci odesílá Next na pozadí a přesměrování projde také na pozadí — přes
 * Zitadel a zpátky na `/prihlaseni/zpet`. Ten řetěz vede přes cizí doménu,
 * takže prohlížeč cookie s přihlášením z odpovědi neuloží: výměna kódu
 * proběhla, a člověk přesto skončil nepřihlášený na `/prihlaseni/zpet?code=…`
 * (5. 12. 2026). Tady formulář odešle prohlížeč sám a celou cestu projde
 * jako normální navigaci.
 *
 * Při chybě se vrací na formulář se jménem vyplněným, heslo se nevrací nikam.
 */
export async function POST(request: Request) {
  const formular = await request.formData();
  const zadost = String(formular.get("authRequest") ?? "");
  const jmeno = String(formular.get("jmeno") ?? "").trim();
  const heslo = String(formular.get("heslo") ?? "");

  const presmeruj = (kam: string | URL) => NextResponse.redirect(kam, 303);

  if (!platnaZadost(zadost)) return presmeruj(naWebu("/prihlaseni"));

  const zpet = (chyba: string) =>
    presmeruj(
      naWebu(`/prihlaseni/login?${new URLSearchParams({ authRequest: zadost, jmeno, chyba })}`),
    );

  if (!jmeno || !heslo) return zpet("Vyplň jméno i heslo.");

  const v = await prihlasHeslem(zadost, jmeno, heslo);
  if ("kam" in v) return presmeruj(v.kam);
  if ("jinde" in v) return presmeruj(v.jinde);
  return zpet(v.chyba);
}

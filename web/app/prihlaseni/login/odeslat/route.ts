import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { navratPoPrihlaseni } from "@/lib/kam-po-prihlaseni";
import { COOKIE_TOK, naWebu, zacniPrihlaseni } from "@/lib/oidc";
import { platnaZadost, prihlasHeslem, zadostZAdresy } from "@/lib/prihlaseni-heslem";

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
 *
 * <b>Vyřízenou nebo prošlou žádost nahradí nová</b> (`zalozZnovu`), takže
 * dvojí odeslání skončí přihlášením, ne chybou. Jen s cookie rozdělaného
 * přihlášení: ta má `SameSite=Lax`, takže s formulářem z cizí stránky
 * nepřijde a nikdo tudy nikoho nepřihlásí pod cizím účtem.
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

  const rozdelane = (await cookies()).get(COOKIE_TOK)?.value;
  let novyTok: string | undefined;
  const zalozZnovu = async () => {
    const puvodniKam = kamZToku(rozdelane);
    if (puvodniKam === null) return null;
    const { kam: adresa, tok } = await zacniPrihlaseni(navratPoPrihlaseni(puvodniKam));
    const nova = await zadostZAdresy(adresa);
    if (nova) novyTok = tok;
    return nova;
  };

  const v = await prihlasHeslem(zadost, jmeno, heslo, zalozZnovu);
  if ("kam" in v) {
    const odpoved = presmeruj(v.kam);
    // Návrat ověřuje `state` proti téhle cookie, musí patřit k nové žádosti.
    if (novyTok)
      odpoved.cookies.set(COOKIE_TOK, novyTok, {
        httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 1800,
      });
    return odpoved;
  }
  if ("jinde" in v) return presmeruj(v.jinde);
  return zpet(v.chyba);
}

/** Cíl návratu z cookie rozdělaného přihlášení, nebo `null`, když v ní není. */
function kamZToku(tok: string | undefined): string | null {
  try {
    const kam = tok ? (JSON.parse(tok) as { kam?: unknown }).kam : null;
    return typeof kam === "string" ? kam : null;
  } catch {
    return null;
  }
}

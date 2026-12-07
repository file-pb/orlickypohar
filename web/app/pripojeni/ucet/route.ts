import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_TOK, naWebu, zacniPrihlaseni } from "@/lib/oidc";
import { prihlasHeslem, zadostZAdresy, zalozUcet } from "@/lib/prihlaseni-heslem";
import { PRILIS_CASTO, ipZPozadavku, prilisCasto } from "@/lib/limit-ip";
import { smiZalozitUcet, zapisOdeslano } from "@/lib/limit-vstupu";
import { COOKIE_ZAMLUVENI, precti, volbyZamluveni } from "@/lib/zamluveni";

export const dynamic = "force-dynamic";

/**
 * <b>Účet posádky z kapitánova kódu</b> (konzilium vstup návštěvníka,
 * ZAVER bod 4). Místo v posádce je zamluvené v cookie; tady vznikne účet,
 * hned se přihlásí a návrat z přihlášení (`/pripojeni/dokonceni`) zamluvení
 * uplatní. Ověřovací mail se ověřuje později, stejně jako u přihlášky lodi.
 *
 * Obyčejný POST s přesměrováním 303, ne serverová akce — cesta vede přes
 * poskytovatele identity a cookie s přihlášením musí uložit prohlížeč sám.
 */
export async function POST(request: Request) {
  const f = await request.formData();
  const jar = await cookies();
  const presmeruj = (kam: string | URL) => NextResponse.redirect(kam, 303);
  const z = precti(jar.get(COOKIE_ZAMLUVENI)?.value);

  if (!z)
    return presmeruj(
      naWebu(
        `/pripojeni?${new URLSearchParams({
          chyba: "Místo v posádce už nečeká — zamluvení platí hodinu. Zadej kód znovu, nebo si řekni kapitánovi o nový.",
        })}`,
      ),
    );

  // Past: skryté pole, které člověk nevidí a skript vyplní.
  if (String(f.get("web") ?? "").trim()) return presmeruj(naWebu("/pripojeni"));

  const jmeno = String(f.get("jmeno") ?? "").trim();
  const prijmeni = String(f.get("prijmeni") ?? "").trim();
  const email = String(f.get("email") ?? "").trim();
  const heslo = String(f.get("heslo") ?? "");
  const heslo2 = String(f.get("heslo2") ?? "");

  /** Zpátky na formulář: pole bez hesla do cookie, do adresy jen chyba. */
  const zpet = (chyba: string) => {
    const odpoved = presmeruj(naWebu(`/pripojeni?${new URLSearchParams({ krok: "ucet", chyba })}`));
    odpoved.cookies.set(
      COOKIE_ZAMLUVENI,
      JSON.stringify({ ...z, jmeno, prijmeni, email }),
      volbyZamluveni(z.platiDo),
    );
    return odpoved;
  };

  if (prilisCasto(ipZPozadavku(request))) return zpet(PRILIS_CASTO);
  if (!jmeno || !prijmeni) return zpet("Vyplň jméno i příjmení.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return zpet("Vyplň e-mail.");
  if (!heslo) return zpet("Vyplň heslo.");
  if (heslo !== heslo2) return zpet("Hesla se neshodují.");

  // Limity v API: IP, adresa a strop pošty poskytovatele (ZAVER bod 7).
  const limit = await smiZalozitUcet(ipZPozadavku(request), email);
  if (limit) return zpet(limit);

  const ucet = await zalozUcet({
    jmeno,
    prijmeni,
    email,
    heslo,
    // Šablonu vyplní poskytovatel; `{{.UserID}}` a `{{.Code}}` jsou jeho.
    overeniUrl: naWebu("/registrace/overeni").toString() + "?uzivatel={{.UserID}}&kod={{.Code}}",
  });
  if ("chyba" in ucet) return zpet(ucet.chyba);
  // Účet s tímhle e-mailem už je: nejdřív zkusit heslo (stejně jako u
  // přihlášky lodi, ZAVER bod 6). Mail neodešel, do limitu adresy nic.
  const existuje = "existuje" in ucet;
  if (!existuje) await zapisOdeslano(email);

  const dokonceni = "/pripojeni/dokonceni";
  const { kam: adresa, tok } = await zacniPrihlaseni(dokonceni);
  const zadost = await zadostZAdresy(adresa);
  const v = zadost ? await prihlasHeslem(zadost, email, heslo) : null;

  if (existuje && !(v && ("kam" in v || "jinde" in v)))
    return zpet(
      "Na tenhle e-mail už u poháru účet je. Přihlas se svým heslem — místo v posádce počká. Heslo nepamatuješ? Nové si nastavíš na přihlašovací stránce.",
    );

  const odpoved =
    v && "kam" in v
      ? presmeruj(v.kam)
      : v && "jinde" in v
        ? presmeruj(v.jinde)
        : // Přihlášení tady nedopadlo — účet ale existuje, tak ať se
          // člověk přihlásí běžnou cestou.
          presmeruj(naWebu(`/prihlaseni?kam=${encodeURIComponent(dokonceni)}`));
  odpoved.cookies.set(COOKIE_TOK, tok, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 1800,
  });
  return odpoved;
}

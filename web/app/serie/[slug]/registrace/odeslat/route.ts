import { NextResponse } from "next/server";
import { COOKIE_TOK, naWebu, tokenZeSezeni, zacniPrihlaseni } from "@/lib/oidc";
import { podobneLode } from "@/lib/podobne-lode";
import { napoveda } from "@/lib/verejna-prihlaska";
import { prihlasHeslem, zadostZAdresy, zalozUcet } from "@/lib/prihlaseni-heslem";
import {
  COOKIE_REGISTRACE,
  lodZFormulare,
  zaregistrujLod,
  type RozdelanaRegistrace,
} from "@/lib/registrace-lodi";

export const dynamic = "force-dynamic";

/** Stejné jako u `/prihlaseni`: rozdělané přihlášení i loď vydrží půl hodiny. */
const COOKIE = {
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 1800,
};

/**
 * Odeslaná registrace lodi. Obyčejný POST s přesměrováním 303, ne
 * serverová akce — ze stejného důvodu jako přihlašovací formulář
 * (`/prihlaseni/login/odeslat`): cesta vede přes poskytovatele a cookie
 * s přihlášením musí uložit prohlížeč sám.
 *
 * <b>Přihlášený</b> pošle loď rovnou do API.
 *
 * <b>Nepřihlášený</b> dostane účet: poskytovatel ho založí, web ho hned
 * přihlásí týmž heslem a loď si mezitím nechá v cookie. Po návratu
 * z přihlášení ji odešle `dokonceni`. Kdyby přihlášení tady nešlo dokončit
 * (druhý faktor vyžadovaný instancí), dokončí ho člověk na stránce účtů
 * a loď počká v cookie stejně.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await request.formData();
  const lod = lodZFormulare(f);
  // Tlačítko „je moje" u podobné lodi: žádost o převzetí místo nové lodi.
  const prevzit = String(f.get("prevzit") ?? "").trim();
  if (prevzit) lod.lod = prevzit;
  const hotovo = prevzit ? "prevzeti" : "1";
  const email = String(f.get("email") ?? "").trim();
  const heslo = String(f.get("heslo") ?? "");
  const heslo2 = String(f.get("heslo2") ?? "");

  const presmeruj = (kam: string | URL) => NextResponse.redirect(kam, 303);
  const zpet = (chyba: string, navic: Record<string, string> = {}) => {
    // Vyplněné se vrací do formuláře, heslo nikdy.
    // Seznam podobných lodí zůstane i po chybě, ať jde převzetí zkusit znovu.
    const podobne = String(f.get("podobne") ?? "");
    const q = new URLSearchParams({
      ...(chyba ? { chyba } : {}),
      email,
      ...(podobne ? { podobne } : {}),
      ...navic,
    });
    for (const [k, v] of Object.entries(lod)) if (v) q.set(k, String(v));
    return presmeruj(naWebu(`/serie/${encodeURIComponent(slug)}/registrace?${q}`));
  };

  if (!lod.jmeno || !lod.prijmeni) return zpet("Vyplň jméno i příjmení.");
  if (!lod.lod) return zpet("Vyplň název lodi.");
  if (!lod.kategorie) return zpet("Vyber kategorii.");

  // <b>Nemyslíš tuhle loď?</b> Ještě před založením účtu: „Far Star 3"
  // je nejspíš „FAR STAR III", která už v poháru jela, a druhá loď by
  // rozpůlila její body (`podobne-lode.ts`). Kdo potvrdí, že je to jiná
  // loď, projde dál.
  if (!prevzit && !f.get("jinaLod")) {
    const vsechny = await napoveda(slug, { vse: true });
    // Přesně stejné jméno podobnost vynechává (je to tatáž loď) — tady
    // patří na začátek: loď už je v evidenci a jde jen převzít.
    const podobne = [
      ...vsechny.filter((l) => l.lod === lod.lod),
      ...podobneLode(lod.lod, lod.cisloPlachty, vsechny),
    ];
    if (podobne.length > 0) return zpet("", { podobne: podobne.map((l) => l.lod).join("\n") });
  }

  if (await tokenZeSezeni()) {
    const chyba = await zaregistrujLod(slug, lod, !!prevzit);
    const q = new URLSearchParams({ hotovo, lod: lod.lod });
    return chyba
      ? zpet(chyba)
      : presmeruj(naWebu(`/serie/${encodeURIComponent(slug)}/registrace?${q}`));
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return zpet("Vyplň e-mail, na který ti přijde odkaz k potvrzení.");
  if (!heslo) return zpet("Vyplň heslo.");
  if (heslo !== heslo2) return zpet("Hesla se neshodují.");

  const ucet = await zalozUcet({
    jmeno: lod.jmeno,
    prijmeni: lod.prijmeni,
    email,
    heslo,
    // Šablonu vyplní poskytovatel; `{{.UserID}}` a `{{.Code}}` jsou jeho.
    overeniUrl: naWebu("/registrace/overeni").toString() + "?uzivatel={{.UserID}}&kod={{.Code}}",
  });
  if ("chyba" in ucet) return zpet(ucet.chyba);

  // Účet je, teď přihlášení. Návrat míří na dokončení, které loď odešle.
  const dokonceni = `/serie/${encodeURIComponent(slug)}/registrace/dokonceni`;
  const { kam: adresa, tok } = await zacniPrihlaseni(dokonceni);
  const zadost = await zadostZAdresy(adresa);
  const v = zadost ? await prihlasHeslem(zadost, email, heslo) : null;

  const odpoved =
    v && "kam" in v
      ? presmeruj(v.kam)
      : v && "jinde" in v
        ? presmeruj(v.jinde)
        : // Přihlášení tady nedopadlo (výpadek, nečekaná odpověď) — účet
          // ale existuje, tak ať se člověk přihlásí běžnou cestou.
          presmeruj(naWebu(`/prihlaseni?kam=${encodeURIComponent(dokonceni)}`));

  odpoved.cookies.set(COOKIE_TOK, tok, COOKIE);
  const rozdelana: RozdelanaRegistrace = { serie: slug, lod, prevzeti: !!prevzit };
  odpoved.cookies.set(COOKIE_REGISTRACE, JSON.stringify(rozdelana), COOKIE);
  return odpoved;
}

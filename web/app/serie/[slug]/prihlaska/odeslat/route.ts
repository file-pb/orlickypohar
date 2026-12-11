import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_TOK, naWebu, tokenZeSezeni, zacniPrihlaseni } from "@/lib/oidc";
import { nactiJa } from "@/lib/ja";
import { podobneLode } from "@/lib/podobne-lode";
import { napoveda } from "@/lib/verejna-prihlaska";
import { prihlasHeslem, zadostZAdresy, zalozUcet } from "@/lib/prihlaseni-heslem";
import { PRILIS_CASTO, ipZPozadavku, prilisCasto } from "@/lib/limit-ip";
import { smiZalozitUcet, zapisOdeslano } from "@/lib/limit-vstupu";
import {
  COOKIE_FORMULAR,
  COOKIE_REGISTRACE,
  jmenoZUctu,
  lodZFormulare,
  nactiRozepsanou,
  prihlasLodDoPoharu,
  type RozdelanaRegistrace,
  type RozepsanaPrihlaska,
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
 * Odeslaná přihláška lodi do poháru. Obyčejný POST s přesměrováním 303, ne
 * serverová akce — cesta vede přes poskytovatele identity a cookie
 * s přihlášením musí uložit prohlížeč sám.
 *
 * <b>Tři úkony jednoho formuláře</b> (konzilium vstup kapitána, ZAVER bod 2):
 * - <i>odeslat</i> — přihlášený pošle loď rovnou do API, nepřihlášený
 *   dostane účet a loď počká v cookie, až ji odešle `dokonceni`;
 * - <i>přihlásit se</i> — vyplněná loď se nese s sebou přes přihlášení;
 * - <i>rozhodnutí</i> z mezikroku „je to tvoje loď?“ — pole čekají v cookie,
 *   ne v adrese, a hesla se píšou až potom.
 *
 * <b>Antispam bez javascriptu</b> (ZAVER bod 14): past ve skrytém poli
 * a limit na IP, který platí i pro mezikrok. Strop čekajících lodí na účet
 * hlídá API.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await request.formData();
  const jar = await cookies();
  const formular = `/serie/${encodeURIComponent(slug)}/prihlaska`;
  const presmeruj = (kam: string | URL) => NextResponse.redirect(kam, 303);

  const rozepsana = nactiRozepsanou(jar.get(COOKIE_FORMULAR)?.value, slug);
  const akce = String(f.get("akce") ?? "odeslat");

  /** Zpátky na formulář: pole do cookie, do adresy jen chyba nebo krok. */
  const zpet = (r: RozepsanaPrihlaska, q: Record<string, string> = {}) => {
    const odpoved = presmeruj(naWebu(`${formular}?${new URLSearchParams(q)}`));
    odpoved.cookies.set(COOKIE_FORMULAR, JSON.stringify(r), COOKIE);
    return odpoved;
  };
  const hotovo = (lod: string, prevzeti: boolean, zavod?: string, pujcovna = false) => {
    const q = new URLSearchParams({ hotovo: prevzeti ? "prevzeti" : pujcovna ? "pujcovna" : "1", lod });
    if (zavod) q.set("zavod", zavod);
    const odpoved = presmeruj(naWebu(`${formular}?${q}`));
    odpoved.cookies.delete({ name: COOKIE_FORMULAR, path: "/" });
    return odpoved;
  };

  // Past: skryté pole, které člověk nevidí a skript vyplní. Tváří se jako
  // úspěch, ať skript nemá podle čeho se učit.
  if (String(f.get("web") ?? "").trim()) return hotovo(String(f.get("lod") ?? "loď"), false);

  // Rozhodnutí z mezikroku nese jen volbu — pole jsou v cookie.
  const r: RozepsanaPrihlaska =
    akce === "rozhodnuti" && rozepsana
      ? { ...rozepsana, rozhodnuti: String(f.get("rozhodnuti") ?? "") }
      : {
          serie: slug,
          lod: lodZFormulare(f),
          email: String(f.get("email") ?? "").trim(),
          zavod: String(f.get("zavod") ?? "").trim() || rozepsana?.zavod,
          // Rozhodnutí z mezikroku platí, dokud se nezmění jméno lodi.
          rozhodnuti:
            rozepsana?.rozhodnuti && rozepsana.lod.lod === String(f.get("lod") ?? "").trim()
              ? rozepsana.rozhodnuti
              : undefined,
          podobne: rozepsana?.podobne,
        };
  if (akce === "rozhodnuti" && !rozepsana)
    return presmeruj(naWebu(`${formular}?${new URLSearchParams({ chyba: "Účet máš, loď vyplň znovu." })}`));

  if (prilisCasto(ipZPozadavku(request))) return zpet(r, { chyba: PRILIS_CASTO });

  const prihlasen = !!(await tokenZeSezeni());

  // Přihlášený jméno nevyplňuje — vezme se z účtu.
  if (prihlasen && (!r.lod.jmeno || !r.lod.prijmeni)) {
    const { ja } = await nactiJa();
    const zUctu = ja ? jmenoZUctu(ja.zobrazovane) : null;
    if (zUctu) {
      r.lod.jmeno ||= zUctu.jmeno;
      r.lod.prijmeni ||= zUctu.prijmeni;
    }
  }

  // „Přihlas se“ nese vyplněnou loď s sebou.
  if (akce === "prihlasit") {
    const odpoved = presmeruj(naWebu(`/prihlaseni?kam=${encodeURIComponent(formular)}`));
    odpoved.cookies.set(COOKIE_FORMULAR, JSON.stringify(r), COOKIE);
    return odpoved;
  }

  if (!r.lod.lod) return zpet(r, { chyba: "Vyplň název lodi." });
  if (!r.lod.kategorie) return zpet(r, { chyba: "Vyber kategorii." });
  if (r.lod.pujcovna === "") return zpet(r, { chyba: "Napiš název půjčovny." });

  // <b>Je to tvoje loď?</b> Ještě před založením účtu: „Far Star 3“ je
  // nejspíš „FAR STAR III“, která už v poháru jela, a druhá loď by
  // rozpůlila její výsledky (`podobne-lode.ts`). Samostatná obrazovka jen
  // s rozhodnutím; nabídka je stejná, ať majitel účet má, nebo nemá.
  if (!r.rozhodnuti) {
    const vsechny = await napoveda(slug, { vse: true });
    const podobne = [
      ...vsechny.filter((l) => l.lod === r.lod.lod),
      ...podobneLode(r.lod.lod, r.lod.cisloPlachty, vsechny),
    ].map((l) => l.lod);
    if (podobne.length > 0) return zpet({ ...r, podobne }, { krok: "shoda" });
  }
  // Půjčovní loď se nepřebírá: majitelem je půjčovna (ZAVER bod 5).
  const prevzit = r.rozhodnuti && r.rozhodnuti !== "jina" && !r.lod.pujcovna ? r.rozhodnuti : null;
  const lod = prevzit ? { ...r.lod, lod: prevzit } : r.lod;

  if (!lod.jmeno || !lod.prijmeni) return zpet(r, { chyba: "Vyplň jméno i příjmení." });

  if (prihlasen) {
    const chyba = await prihlasLodDoPoharu(slug, lod, !!prevzit);
    return chyba ? zpet(r, { chyba }) : hotovo(lod.lod, !!prevzit, r.zavod, !!lod.pujcovna);
  }

  const email = r.email ?? "";
  const heslo = String(f.get("heslo") ?? "");
  const heslo2 = String(f.get("heslo2") ?? "");
  // Z mezikroku se jde pro heslo zpátky na formulář — hesla se píšou až teď.
  if (akce === "rozhodnuti") return zpet(r, { krok: "heslo" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return zpet(r, { chyba: "Vyplň e-mail." });
  if (!heslo) return zpet(r, { chyba: "Vyplň heslo.", krok: "heslo" });
  if (heslo !== heslo2) return zpet(r, { chyba: "Hesla se neshodují.", krok: "heslo" });

  // Limity v API: IP, adresa a strop pošty poskytovatele (ZAVER bod 7).
  const limit = await smiZalozitUcet(ipZPozadavku(request), email);
  if (limit) return zpet(r, { chyba: limit, krok: "heslo" });

  const ucet = await zalozUcet({
    jmeno: lod.jmeno,
    prijmeni: lod.prijmeni,
    email,
    heslo,
    // Šablonu vyplní poskytovatel; `{{.UserID}}` a `{{.Code}}` jsou jeho.
    overeniUrl: naWebu("/registrace/overeni").toString() + "?uzivatel={{.UserID}}&kod={{.Code}}",
  });
  if ("chyba" in ucet) return zpet(r, { chyba: ucet.chyba, krok: "heslo" });
  // <b>Účet s tímhle e-mailem už je</b> (konzilium vstup návštěvníka, ZAVER
  // bod 6): nejdřív zkusit zadané heslo — sedí-li, jde se s lodí dál
  // a hláška se neukáže. Utajení by stálo každého nováčka cestu přes poštu
  // a rozepsaná loď žije jen půl hodiny v cookie. Nový mail neodešel, proto
  // se do limitu na adresu nezapisuje; pokus z IP už zapsal `smiZalozitUcet`.
  const existuje = "existuje" in ucet;
  if (!existuje) await zapisOdeslano(email);

  // Účet je, teď přihlášení. Návrat míří na dokončení, které loď odešle.
  const dokonceni = `${formular}/dokonceni`;
  const { kam: adresa, tok } = await zacniPrihlaseni(dokonceni);
  const zadost = await zadostZAdresy(adresa);
  const v = zadost ? await prihlasHeslem(zadost, email, heslo) : null;

  // Heslo k existujícímu účtu nesedí: pravda, ne „přihlášení vypršelo".
  if (existuje && !(v && ("kam" in v || "jinde" in v))) return zpet(r, { krok: "ucet" });

  const odpoved =
    v && "kam" in v
      ? presmeruj(v.kam)
      : v && "jinde" in v
        ? presmeruj(v.jinde)
        : // Přihlášení tady nedopadlo — účet ale existuje, tak ať se
          // člověk přihlásí běžnou cestou.
          presmeruj(naWebu(`/prihlaseni?kam=${encodeURIComponent(dokonceni)}`));

  odpoved.cookies.set(COOKIE_TOK, tok, COOKIE);
  const rozdelana: RozdelanaRegistrace = { serie: slug, lod, prevzeti: !!prevzit, zavod: r.zavod };
  odpoved.cookies.set(COOKIE_REGISTRACE, JSON.stringify(rozdelana), COOKIE);
  odpoved.cookies.delete({ name: COOKIE_FORMULAR, path: "/" });
  return odpoved;
}

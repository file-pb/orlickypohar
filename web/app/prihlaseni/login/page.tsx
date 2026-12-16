import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { nactiJa } from "@/lib/ja";
import { PO_PRIHLASENI } from "@/lib/kam-po-prihlaseni";
import { napovedaJmena, platnaZadost, prihlaseniJinde } from "@/lib/prihlaseni-heslem";
import { COOKIE_TOK } from "@/lib/oidc";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { nactiSerie, nactiSerii } from "@/lib/api";
import { vyzvaKPrihlasce } from "@/lib/vyzva";
import { dnesVPraze } from "@/lib/terminy";
import { prihlasitLodDoPoharu } from "@/lib/slovnik-kapitana";
import { OdeslatJednou } from "./odeslat-jednou";

/**
 * <b>Proč tu jsi</b> (konzilium vstup návštěvníka, 7. 12. 2026, ZAVER
 * bod 2). Kdo sem přišel uprostřed jiné cesty, má vědět, že je v její půlce,
 * ne na začátku. Cíl návratu leží v cookie rozdělaného přihlášení.
 */
function procTuJsi(kam: string | undefined): string | null {
  if (!kam) return null;
  if (kam.startsWith("/pripojeni")) return "Přihlas se a přidáme tě do posádky — kód máme schovaný.";
  if (kam.endsWith("/prihlaska/dokonceni"))
    return "Účet máš. Přihlas se a přihlášku lodi pak odešleme sami.";
  if (kam.includes("/prihlaska")) return "Přihlas se a vyplněná loď na tebe počká.";
  if (kam.startsWith("/moje-lode")) return "Po přihlášení uvidíš svoje lodě.";
  if (kam.startsWith("/sprava")) return "Správa je jen pro přihlášené.";
  return null;
}

async function kamZCookie(): Promise<string | undefined> {
  try {
    const tok = (await cookies()).get(COOKIE_TOK)?.value;
    return tok ? (JSON.parse(tok) as { kam?: string }).kam : undefined;
  } catch {
    return undefined;
  }
}

export const dynamic = "force-dynamic";
export const metadata = { title: "Přihlášení" };

/**
 * <b>Přihlášení na stránce poháru.</b> Sem posílá poskytovatel identity
 * místo své obrazovky, s rozdělaným přihlášením v `?authRequest=`. Cesta
 * `/prihlaseni/login` je daná poskytovatelem: k nastavené adrese aplikace
 * (`…/prihlaseni`) přidá `login`.
 *
 * Bez `authRequest` sem člověk přišel odjinud, třeba ze záložky — pak ho
 * pošleme začít přihlášení znovu, tím vznikne nový.
 */
export default async function Prihlaseni({
  searchParams,
}: {
  searchParams: Promise<{ authRequest?: string; jmeno?: string; chyba?: string }>;
}) {
  const { authRequest, jmeno, chyba } = await searchParams;

  // Přihlášený sem nepatří: formulář by vypadal jako chyba (Filip, 8. 12. 2026).
  if ((await nactiJa()).ja) redirect((await kamZCookie()) ?? PO_PRIHLASENI);

  if (!platnaZadost(authRequest)) {
    // Prošlá žádost, ale rozdělané přihlášení si pamatuje, odkud člověk přišel.
    const zpet = await kamZCookie();
    return (
      <>
        <h1>Přihlášení</h1>
        <p className="prazdno">
          Tahle stránka se otevírá jen během přihlašování.{" "}
          <Link href={zpet ? prihlaseniZpet(zpet) : "/prihlaseni"}>Přihlásit se</Link>
        </p>
      </>
    );
  }

  const predvyplneno = jmeno ?? (await napovedaJmena(authRequest)) ?? "";
  const kam = await kamZCookie();
  const proc = procTuJsi(kam);
  // Kdo dokončuje vlastní přihlášku lodi, účet má — rozcestník by ho mátl.
  const rozcestnik = !kam?.endsWith("/prihlaska/dokonceni");
  // Do skončeného roku přihláška nejde — pak jen věta, kdy se otevře další.
  const rocnik = rozcestnik ? (await nactiSerie().catch(() => null))?.[0] : undefined;
  const detail = rocnik ? await nactiSerii(rocnik.slug).catch(() => null) : null;
  const vyzva = detail ? vyzvaKPrihlasce(detail.zavody, dnesVPraze()) : null;

  return (
    <>
      {/* Lišty partnerů a počasí tu nejsou: překrývaly tlačítko (ZAVER bod 9). */}
      <span className="formular-bez-list" hidden />
      <h1>Přihlášení</h1>
      {proc && <p className="proc-tu-jsi">{proc}</p>}
      {/* <b>Rozcestník nad formulářem</b> (ZAVER bod 2, hlasování 4 : 1).
          Kdo účet nemá, se to dozví dřív, než narazí na pole, která vyplnit
          nemůže. Text, ne tlačítko: jediná plná plocha je Přihlásit se.
          Účet vzniká jen s přihláškou lodi (Filip, 7. 12. 2026: ať se
          neregistrují lidé, kteří nakonec loď nemají). Třetí cesta — kód
          od kapitána — přibude, až kód sám založí účet (ZAVER bod 4). */}
      {rozcestnik && (
        <p className="rozcestnik-uctu">
          <b>Fandíš?</b> Účet nepotřebuješ. <b>Chceš s lodí jet pohár?</b>{" "}
          {rocnik && vyzva === "skoncil" ? (
            <>Přihlášky {rocnik.rok + 1} se teprve otevřou.</>
          ) : rocnik && vyzva === "pred-vypsanim" ? (
            <>
              Přihlášky se otevřou s vypsáním první regaty.{" "}
              <Link href={`/serie/${rocnik.slug}#kalendar`}>Kalendář {rocnik.rok}</Link>
            </>
          ) : (
            <Link href="/prihlaska">
              {rocnik ? prihlasitLodDoPoharu(rocnik.rok) : "Přihlásit loď do poháru"}
            </Link>
          )}
        </p>
      )}
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      <form action="/prihlaseni/login/odeslat" method="post" className="formular prihlaseni-heslem">
        <input type="hidden" name="authRequest" value={authRequest} />
        <label>
          E-mail nebo uživatelské jméno
          <input
            name="jmeno"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            defaultValue={predvyplneno}
            autoFocus={!predvyplneno}
          />
        </label>
        <label>
          Heslo
          <input
            name="heslo"
            type="password"
            autoComplete="current-password"
            required
            autoFocus={Boolean(predvyplneno)}
          />
        </label>
        <OdeslatJednou popis="Přihlásit se" behem="Přihlašuju…" />
      </form>
      {/* Pošta z poskytovatele identity chodí od 7. 12. 2026 (SMTP přes
          schránku poháru u Zoneru), takže obnova hesla e-mailem funguje. */}
      <p className="poznamka">
        Zapomenuté heslo, přístupový klíč nebo dvoufázové přihlášení:{" "}
        {/* Ve stejném okně, ne v novém: je to pokračování téhož přihlášení
            a návrat s kódem musí přijít sem, ne do druhé záložky. */}
        <a href={prihlaseniJinde(authRequest, predvyplneno || undefined)}>
          pokračuj na stránce účtů
        </a>{" "}
        (zatím anglicky). Odkaz na nové heslo ti přijde e-mailem.
      </p>
    </>
  );
}

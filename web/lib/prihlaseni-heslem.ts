import { readFile } from "node:fs/promises";

/**
 * Přihlášení jménem a heslem na stránce poháru, místo obrazovky
 * poskytovatele (`VSTUP-LODI.md`, *Přihlašování — na našem webu*).
 *
 * <b>Tok tokenů se nemění.</b> Web dál začíná přihlášení na `/prihlaseni`
 * a končí na `/prihlaseni/zpet` s kódem. Mezi tím poskytovatel místo své
 * obrazovky pošle člověka sem — u aplikace je nastavená vlastní přihlašovací
 * adresa — s identifikátorem rozdělaného přihlášení (`authRequest`). Tahle
 * stránka ověří jméno a heslo přes rozhraní poskytovatele a dá mu vědět,
 * komu přihlášení patří. Poskytovatel pak sám pošle prohlížeč s kódem zpátky.
 *
 * <b>Hesla dál drží poskytovatel.</b> Web heslo jen přepošle, neukládá ho
 * ani nezapisuje do logu; ochranu proti hádání (zablokování účtu) dělá
 * poskytovatel.
 *
 * <b>Druhý faktor se tu nedělá.</b> Kdo ho má, nebo kdo ho instance
 * vyžaduje, dokončí přihlášení na stránce poskytovatele — stejné rozdělané
 * přihlášení tam jde převzít. Kdyby to tahle stránka nehlídala, obešla by
 * druhý faktor, protože rozhraní dokončení přihlášení ho samo nevynucuje.
 *
 * Volá se tokenem servisního účtu s rolí přihlašovací obrazovky. Ta platí
 * pro celou instanci, proto token leží jen v souboru (docker secret), jen
 * na serveru a nikdy v prohlížeči.
 */

const AUTORITA = process.env.IDENTITA_AUTHORITY ?? "";
const SOUBOR_TOKENU = process.env.IDENTITA_LOGIN_TOKEN_FILE ?? "/run/secrets/Identita__LoginToken";

/** Token servisního účtu, nebo `null`, když na stroji není. */
async function token(): Promise<string | null> {
  try {
    const t = (await readFile(SOUBOR_TOKENU, "utf8")).trim();
    return t || null;
  } catch {
    return null;
  }
}

/**
 * Obrazovka poskytovatele pro totéž rozdělané přihlášení. Úniková cesta
 * pro druhý faktor, přístupový klíč a výpadek téhle stránky.
 */
export const prihlaseniJinde = (zadost: string, jmeno?: string) => {
  const q = new URLSearchParams({ authRequest: zadost });
  if (jmeno) q.set("loginHint", jmeno);
  return `${AUTORITA}/ui/v2/login/login?${q}`;
};

/** Identifikátor rozdělaného přihlášení, jak ho poskytovatel posílá. */
export const platnaZadost = (zadost: string | undefined): zadost is string =>
  Boolean(zadost && /^V2_[0-9]+$/.test(zadost));

class Odmitnuto extends Error {
  constructor(
    readonly status: number,
    readonly telo: string,
  ) {
    super(`Poskytovatel odpověděl ${status}`);
  }
}

async function volej<T>(t: string, cesta: string, metoda = "GET", telo?: unknown): Promise<T> {
  const odpoved = await fetch(`${AUTORITA}${cesta}`, {
    method: metoda,
    headers: {
      authorization: `Bearer ${t}`,
      accept: "application/json",
      ...(telo === undefined ? {} : { "content-type": "application/json" }),
    },
    body: telo === undefined ? undefined : JSON.stringify(telo),
    cache: "no-store",
  });
  if (!odpoved.ok) throw new Odmitnuto(odpoved.status, await odpoved.text());
  return (await odpoved.json()) as T;
}

/**
 * Jméno, které poskytovatel u žádosti zná (`login_hint`), aby ho člověk
 * nemusel psát znovu. Selhání nevadí — formulář se ukáže i bez něj.
 */
export async function napovedaJmena(zadost: string): Promise<string | undefined> {
  const t = await token();
  if (!t) return undefined;
  try {
    const r = await volej<{ authRequest?: { loginHint?: string } }>(
      t,
      `/v2/oidc/auth_requests/${zadost}`,
    );
    return r.authRequest?.loginHint || undefined;
  } catch {
    return undefined;
  }
}

export type Vysledek =
  /** Poslat prohlížeč sem — poskytovatel z něj udělá návrat s kódem. */
  | { kam: string }
  /** Dokončit na stránce poskytovatele (druhý faktor, výpadek tokenu). */
  | { jinde: string }
  | { chyba: string };

type Sezeni = { sessionId: string; sessionToken: string };

/** Metody, které znamenají druhý faktor. Heslo, klíč a cizí účet ne. */
const DRUHY_FAKTOR = new Set([
  "AUTHENTICATION_METHOD_TYPE_TOTP",
  "AUTHENTICATION_METHOD_TYPE_U2F",
  "AUTHENTICATION_METHOD_TYPE_OTP_SMS",
  "AUTHENTICATION_METHOD_TYPE_OTP_EMAIL",
]);

const SPATNE = "Jméno nebo heslo nesedí.";

/**
 * Ověří jméno a heslo a dokončí rozdělané přihlášení.
 *
 * Pořadí kroků je schválně takové, aby heslo odešlo až ve chvíli, kdy je
 * jisté, že tady přihlášení i skončí: nejdřív se najde účet a zjistí, jestli
 * nepotřebuje druhý faktor, teprve potom se ověří heslo.
 */
export async function prihlasHeslem(
  zadost: string,
  jmeno: string,
  heslo: string,
): Promise<Vysledek> {
  const t = await token();
  if (!t) return { jinde: prihlaseniJinde(zadost, jmeno) };

  try {
    // 1. Účet podle jména. Neznámé jméno hlásíme stejně jako špatné heslo,
    //    aby se formulářem nedalo zjišťovat, kdo má účet.
    let sezeni: Sezeni;
    try {
      sezeni = await volej<Sezeni>(t, "/v2/sessions", "POST", {
        checks: { user: { loginName: jmeno } },
      });
    } catch (e) {
      if (e instanceof Odmitnuto && e.status < 500) return { chyba: SPATNE };
      throw e;
    }

    const { session } = await volej<{
      session?: { factors?: { user?: { id?: string } } };
    }>(
      t,
      `/v2/sessions/${sezeni.sessionId}?sessionToken=${encodeURIComponent(sezeni.sessionToken)}`,
    );
    const uzivatel = session?.factors?.user?.id;
    if (!uzivatel) return { chyba: SPATNE };

    // 2. Druhý faktor: má ho účet, nebo ho instance vyžaduje?
    const [{ authMethodTypes = [] }, { settings }] = await Promise.all([
      volej<{ authMethodTypes?: string[] }>(t, `/v2/users/${uzivatel}/authentication_methods`),
      volej<{ settings?: { forceMfa?: boolean; allowUsernamePassword?: boolean } }>(
        t,
        "/v2/settings/login",
      ),
    ]);
    if (settings?.forceMfa || authMethodTypes.some((m) => DRUHY_FAKTOR.has(m)))
      return { jinde: prihlaseniJinde(zadost, jmeno) };
    if (!authMethodTypes.includes("AUTHENTICATION_METHOD_TYPE_PASSWORD"))
      // Účet bez hesla (jen klíč nebo cizí účet) se přihlásí jinde.
      return { jinde: prihlaseniJinde(zadost, jmeno) };

    // 3. Heslo.
    let overene: { sessionToken: string };
    try {
      overene = await volej<{ sessionToken: string }>(
        t,
        `/v2/sessions/${sezeni.sessionId}`,
        "PATCH",
        { checks: { password: { password: heslo } } },
      );
    } catch (e) {
      if (e instanceof Odmitnuto && e.status < 500) {
        // Zablokovaný účet poskytovatel hlásí jinou zprávou než špatné heslo
        // a člověk potřebuje vědět, že další pokusy nepomůžou.
        if (/lock/i.test(e.telo))
          return {
            chyba:
              "Účet je po příliš mnoha pokusech zablokovaný. Odblokuje ho správce, nebo si nastav nové heslo.",
          };
        return { chyba: SPATNE };
      }
      throw e;
    }

    // 4. Přihlášení patří tomuhle sezení — poskytovatel vrátí adresu návratu.
    try {
      const { callbackUrl } = await volej<{ callbackUrl: string }>(
        t,
        `/v2/oidc/auth_requests/${zadost}`,
        "POST",
        { session: { sessionId: sezeni.sessionId, sessionToken: overene.sessionToken } },
      );
      return { kam: callbackUrl };
    } catch (e) {
      if (e instanceof Odmitnuto && e.status < 500)
        return {
          chyba: "Přihlášení mezitím vypršelo nebo už je dokončené. Začni prosím znovu.",
        };
      throw e;
    }
  } catch (e) {
    // Do logu jen stav a tělo odpovědi poskytovatele, nikdy heslo.
    console.error(
      "Přihlášení heslem selhalo:",
      e instanceof Odmitnuto ? `${e.status} ${e.telo}` : e,
    );
    return { jinde: prihlaseniJinde(zadost, jmeno) };
  }
}

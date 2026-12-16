import { readFile } from "node:fs/promises";

/**
 * Přihlášení jménem a heslem na stránce poháru, místo obrazovky
 * poskytovatele (`VSTUP-LODI.md`, *Přihlašování — na našem webu*).
 *
 * <b>Tok tokenů se nemění.</b> Web dál začíná přihlášení na `/prihlaseni`
 * a končí na `/prihlaseni/zpet` s kódem. Mezi tím člověk místo obrazovky
 * poskytovatele přijde sem, s identifikátorem rozdělaného přihlášení
 * (`authRequest`). Tahle stránka ověří jméno a heslo přes rozhraní
 * poskytovatele a dá mu vědět, komu přihlášení patří. Poskytovatel pak sám
 * pošle prohlížeč s kódem zpátky.
 *
 * <b>Sem ho posílá web, ne poskytovatel</b> (`naVlastniStranku`). Vlastní
 * přihlašovací adresa u aplikace v Zitadelu nestačí: instance má Login V2
 * povinný a v tom případě Zitadel adresu aplikace přepíše adresou celé
 * instance (`internal/query/oidc_client.go:88–91`, v4.16.0 i v4.21.0;
 * ověřeno 5. 12. 2026 — uložená adresa se neprojevila). Vypnout povinnost
 * by změnilo přihlášení všem aplikacím instance.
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

/**
 * Adresa vlastní přihlašovací stránky pro přihlášení, které by jinak
 * skončilo u poskytovatele, nebo `null`, když to nejde.
 *
 * Web si autorizační adresu otevře sám a nenechá se přesměrovat:
 * poskytovatel na ní založí rozdělané přihlášení a v `Location` řekne,
 * na kterou obrazovku s ním poslat člověka. Identifikátor z ní stačí —
 * přihlášení ve verzi 2 není vázané na cookie prohlížeče, dokončuje se
 * přes rozhraní a návrat s kódem jde přes adresu, kterou vrátí.
 *
 * Kdykoliv něco nesedí (bez tokenu, jiná odpověď, jiný tvar adresy),
 * vrací `null` a přihlášení jde postaru přes poskytovatele.
 */
export async function naVlastniStranku(adresa: string): Promise<string | null> {
  const zadost = await zadostZAdresy(adresa);
  return zadost ? `/prihlaseni/login?${new URLSearchParams({ authRequest: zadost })}` : null;
}

/**
 * Založí u poskytovatele rozdělané přihlášení z autorizační adresy a vrátí
 * jeho identifikátor, nebo `null`. Viz `naVlastniStranku`.
 */
export async function zadostZAdresy(adresa: string): Promise<string | null> {
  if (!(await token())) return null;
  try {
    const odpoved = await fetch(adresa, { redirect: "manual", cache: "no-store" });
    const kam = odpoved.headers.get("location");
    if (odpoved.status < 300 || odpoved.status >= 400 || !kam) return null;
    const zadost = new URL(kam, AUTORITA).searchParams.get("authRequest") ?? undefined;
    return platnaZadost(zadost) ? zadost : null;
  } catch {
    return null;
  }
}

/** Identifikátor rozdělaného přihlášení, jak ho poskytovatel posílá. */
export const platnaZadost = (zadost: string | undefined): zadost is string =>
  Boolean(zadost && /^V2_[0-9]+$/.test(zadost));

class Odmitnuto extends Error {
  readonly status: number;
  readonly telo: string;

  constructor(status: number, telo: string) {
    super(`Poskytovatel odpověděl ${status}`);
    this.status = status;
    this.telo = telo;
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
 *
 * `znovu` založí novou žádost, když ta z formuláře už neplatí: formulář se
 * odeslal dvakrát (Filip, 16. 12. 2026: dvě odeslání 0,8 s po sobě, první
 * prošlo, prohlížeč ale čekal na druhé), nebo ležel otevřený moc dlouho.
 * Heslo je v tu chvíli ověřené, takže není důvod ho chtít podruhé.
 */
export async function prihlasHeslem(
  zadost: string,
  jmeno: string,
  heslo: string,
  znovu?: () => Promise<string | null>,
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
    const dokonci = async (z: string): Promise<string | null> => {
      try {
        const { callbackUrl } = await volej<{ callbackUrl: string }>(
          t,
          `/v2/oidc/auth_requests/${z}`,
          "POST",
          { session: { sessionId: sezeni.sessionId, sessionToken: overene.sessionToken } },
        );
        return callbackUrl;
      } catch (e) {
        if (!(e instanceof Odmitnuto) || e.status >= 500) throw e;
        console.warn(`Přihlášení heslem: žádost odmítnutá, ${e.status} ${e.telo}`);
        return null;
      }
    };

    const kam = await dokonci(zadost);
    if (kam) return { kam };
    const nova = await znovu?.();
    const napodruhe = nova ? await dokonci(nova) : null;
    if (napodruhe) return { kam: napodruhe };
    return { chyba: "Heslo sedí, ale přihlášení se nepodařilo dokončit. Zkus to prosím znovu." };
  } catch (e) {
    // Do logu jen stav a tělo odpovědi poskytovatele, nikdy heslo.
    console.error(
      "Přihlášení heslem selhalo:",
      e instanceof Odmitnuto ? `${e.status} ${e.telo}` : e,
    );
    return { jinde: prihlaseniJinde(zadost, jmeno) };
  }
}

/**
 * <b>Založí účet u poskytovatele</b> pro registraci z webu. Uživatelské
 * jméno je e-mail, aby se šlo přihlásit tím, co člověk zná.
 *
 * <b>E-mail zůstává neověřený</b> a poskytovatel pošle kód s odkazem na
 * `/registrace/overeni`. Do ověření se účet s cizími loděmi nepáruje
 * (API, `/ja`). Poskytovatel e-mail pošle, jen když má nastavený SMTP —
 * od 7. 12. 2026 ho má (schránka poháru u Zoneru).
 */
export async function zalozUcet(u: {
  jmeno: string;
  prijmeni: string;
  email: string;
  heslo: string;
  overeniUrl: string;
}): Promise<{ id: string } | { existuje: true } | { chyba: string }> {
  const t = await token();
  if (!t) return { chyba: "Účet teď založit nejde, přihlašování není nastavené. Zkus to později." };

  try {
    const { userId } = await volej<{ userId: string }>(t, "/v2/users/human", "POST", {
      username: u.email,
      // Jazyk účtu řídí, v jaké řeči přijde ověřovací mail a obrazovky
      // poskytovatele; bez něj se bere výchozí jazyk instance (anglicky).
      profile: { givenName: u.jmeno, familyName: u.prijmeni, preferredLanguage: "cs" },
      email: { email: u.email, sendCode: { urlTemplate: u.overeniUrl } },
      password: { password: u.heslo, changeRequired: false },
    });
    return { id: userId };
  } catch (e) {
    if (e instanceof Odmitnuto) {
      // Poskytovatel vrací anglické zprávy; ty dvě, na které člověk umí
      // reagovat, překládáme. Ostatní jdou do logu.
      // Účet už je: o tom, co dál, rozhoduje volající (zkusí zadané heslo).
      if (e.status === 409 || /already exists|AlreadyExists|taken/i.test(e.telo))
        return { existuje: true };
      if (/password|Password|complexity/i.test(e.telo))
        return {
          chyba:
            "Heslo nesplňuje pravidla: aspoň 8 znaků, velké i malé písmeno, číslice a zvláštní znak.",
        };
      if (e.status < 500) {
        console.error("Založení účtu odmítnuto:", e.status, e.telo);
        return { chyba: "Účet se nepodařilo založit. Zkontroluj e-mail a jméno." };
      }
    }
    console.error("Založení účtu selhalo:", e instanceof Odmitnuto ? `${e.status} ${e.telo}` : e);
    return { chyba: "Účet se teď nepodařilo založit. Zkus to prosím za chvíli." };
  }
}

/**
 * Účet pro kapitána u stolu (`KapitanUStoluSprava` v API). Zakládá ho
 * pořadatel nebo rozhodčí při prezenci, takže <b>bez hesla</b>: heslo zná
 * jen kapitán. Poskytovatel mu pošle ověřovací mail a heslo k webu si
 * nastaví přes „Zapomenuté heslo“ na stránce poskytovatele; appku má hned
 * přes QR a heslo k ní nepotřebuje.
 *
 * Vrací `sub` nového účtu. <b>U Zitadelu je `sub` totéž co `userId`</b> —
 * tahle znalost patří do tohohle adaptéru, API dostane jen `sub`.
 */
export async function zalozUcetUStolu(u: {
  jmeno: string;
  prijmeni: string;
  email: string;
  overeniUrl: string;
}): Promise<{ subjekt: string } | { existuje: true } | { chyba: string }> {
  const t = await token();
  if (!t) return { chyba: "Účet teď založit nejde, přihlašování není nastavené." };

  try {
    const { userId } = await volej<{ userId: string }>(t, "/v2/users/human", "POST", {
      username: u.email,
      profile: { givenName: u.jmeno, familyName: u.prijmeni, preferredLanguage: "cs" },
      email: { email: u.email, sendCode: { urlTemplate: u.overeniUrl } },
    });
    return { subjekt: userId };
  } catch (e) {
    if (e instanceof Odmitnuto) {
      if (e.status === 409 || /already exists|AlreadyExists|taken/i.test(e.telo))
        return { existuje: true };
      if (e.status < 500) {
        console.error("Založení účtu u stolu odmítnuto:", e.status, e.telo);
        return { chyba: "Účet se nepodařilo založit. Zkontroluj e-mail." };
      }
    }
    console.error("Založení účtu u stolu selhalo:", e instanceof Odmitnuto ? `${e.status} ${e.telo}` : e);
    return { chyba: "Účet se teď nepodařilo založit. Zkus to prosím za chvíli." };
  }
}

/** Ověří e-mail kódem z odkazu. Vrací chybu k zobrazení, nebo `null`. */
export async function overEmail(uzivatel: string, kod: string): Promise<string | null> {
  const t = await token();
  if (!t) return "Potvrzení teď nejde. Zkus to prosím později.";
  try {
    await volej(t, `/v2/users/${encodeURIComponent(uzivatel)}/email/verify`, "POST", {
      verificationCode: kod,
    });
    return null;
  } catch (e) {
    if (e instanceof Odmitnuto && e.status < 500)
      return "Odkaz neplatí — buď už je použitý, nebo vypršel.";
    console.error("Potvrzení e-mailu selhalo:", e instanceof Odmitnuto ? `${e.status} ${e.telo}` : e);
    return "Potvrzení se teď nepodařilo. Zkus odkaz otevřít za chvíli znovu.";
  }
}

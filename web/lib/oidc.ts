/**
 * Přihlášení přes OIDC, tok Authorization Code s PKCE.
 *
 * <b>Veřejný klient bez tajemství.</b> Web sice renderuje server, takže by
 * secret udržet uměl — jenže tentýž tok bude potřebovat i mobilní appka,
 * kde se udržet nedá. PKCE funguje v obou případech a nemá smysl mít dvě
 * různá přihlášení do jedné aplikace.
 *
 * Token leží v cookie, ne v paměti procesu. Je to pravidlo platformy č. 3:
 * druhá replika by in-memory session neviděla.
 *
 * Jméno poskytovatele tu není a být nemá — všechno přichází z prostředí,
 * stejně jako na straně API.
 */

const AUTORITA = process.env.IDENTITA_AUTHORITY ?? "";
const KLIENT = process.env.IDENTITA_CLIENT_ID ?? "";
const VEREJNA_ADRESA = process.env.WEB_URL ?? "";

/** Bez konfigurace se přihlašování nikde nenabízí. */
export const prihlasovaniJde = Boolean(AUTORITA && KLIENT && VEREJNA_ADRESA);

/**
 * Kde si člověk spravuje vlastní účet — heslo, e-mail, druhý faktor.
 *
 * <b>Adresa z prostředí, ne z kódu.</b> Aplikace tím pořád neví, kdo je
 * poskytovatel; ví jen, kde má účet, a to je konfigurace jako autorita nebo
 * identifikátor klienta. Kdyby tu stála cesta do konzole Zitadelu, byl by
 * to první řádek, který výměnu poskytovatele stojí změnu kódu.
 *
 * <b>Vlastní tvar tu být nemůže.</b> OIDC standardizuje přihlášení, ne
 * správu účtu — heslo do naší aplikace nepatří a měnit e-mail znamená
 * ověřit ho poštou. Obojí umí poskytovatel a my ho jen ukážeme.
 *
 * Prázdné znamená, že se položka nenabízí — stejně jako se bez autority
 * nenabízí přihlášení.
 */
export const ucetUPoskytovatele = process.env.IDENTITA_UCET_URL ?? "";

/**
 * O co se při přihlášení žádá.
 *
 * <b>Z prostředí, ne z kódu</b> — ze stejného důvodu jako
 * <c>IDENTITA_UCET_URL</c>. `openid profile email` je jméno a e-mail do
 * hlavičky a nic víc; samoobslužné smazání účtu ale potřebuje, aby vydaný
 * token platil i pro API poskytovatele, a **ten rozsah se jmenuje u každého
 * poskytovatele jinak**. Kdyby jeho jméno stálo tady, byl by to první řádek
 * webu, který ví, kdo za přihlášením je.
 *
 * <b>Publikum tokenu se nedá rozšířit dodatečně.</b> Buď se o to řekne při
 * přihlášení, nebo se účet u poskytovatele zrušit nedá a účtenka to přizná.
 * Kdo nastaví jen výchozí hodnotu, má web, který maže naši stranu a na
 * přihlášení u poskytovatele pošle člověka odkazem.
 */
const ROZSAHY = (process.env.IDENTITA_SCOPE ?? "").trim() || "openid profile email offline_access";

/**
 * Ruší smazání účtu i přihlášení u poskytovatele? Zapíná se rozsahem navíc
 * v `IDENTITA_SCOPE` spolu s `Identita__ZruseniUctu` u API (oba řádky
 * v `deploy/docker-compose.yml` v témže commitu). Stránka smazání podle
 * toho neslibuje víc, než tlačítko udělá.
 */
export const zruseniUPoskytovatele = (process.env.IDENTITA_SCOPE ?? "").trim() !== "";

export const COOKIE_TOKEN = "op_token";

/**
 * <b>Obnovovací token — přihlášení na celou sezónu</b> (Filip, 5. 12. 2026:
 * *„prodluž přihlášení na celou sezónu“*). Přístupový token platí 12 hodin
 * (Zitadel `accessTokenLifetime` 43200 s); bez obnovy by kapitán, který se
 * v telefonu přihlásil minulý týden, psal v klubovně heslo znovu a QR na
 * zdi by ho nepoznal. Obnovu dělá `proxy.ts`, když přístupový token chybí.
 * Jak dlouho obnova doopravdy platí, určuje Zitadel (`refreshTokenExpiration`,
 * `refreshTokenIdleExpiration`) — cookie je jen nádoba.
 */
export const COOKIE_OBNOVA = "op_obnova";

/** Cookie s obnovou vydrží celou sezónu; skutečnou platnost hlídá Zitadel. */
export const OBNOVA_MAX_AGE = 60 * 60 * 24 * 240;
export const COOKIE_TOK = "op_tok";

/**
 * <b>id_token jen pro odhlášení</b> (`odhlasovaciAdresa`). Cookie má cestu
 * `/odhlaseni`, takže ji prohlížeč neposílá s každým požadavkem, jen
 * s tím jediným, který ji potřebuje. Prošlý token jako nápověda stačí:
 * Zitadel z něj čte jen sezení, ne platnost.
 */
export const COOKIE_ID = "op_id";
export const COOKIE_ID_CESTA = "/odhlaseni";

/**
 * Cookie se ukládá po kusech, když se token nevejde do jedné.
 *
 * <b>Prohlížeč zahodí cookie nad 4096 bajtů — a mlčky.</b> Server hlavičku
 * pošle, prohlížeč si ji nenechá a uživatel vidí přihlášení, které „prošlo"
 * a přesto nikde neplatí. Token od Zitadelu je JWT a jeho velikost roste
 * s tím, co je v něm za nároky; nechat to na náhodě znamená čekat, až se
 * jednou přehoupne přes hranici.
 *
 * Kusy se jmenují `op_token.0`, `op_token.1`, … a čtou se, dokud řada
 * nekončí. Jeden kus se ukládá pod původním jménem, aby se běžný případ
 * nezhoršil o nic.
 */
const KUS = 3500;
const KUSU_NEJVIC = 8;

type Cookies = {
  set(jmeno: string, hodnota: string, volby: Record<string, unknown>): unknown;
  delete(co: { name: string; path: string }): unknown;
};

/**
 * Jména a hodnoty cookie, do kterých se token rozloží. Jedno místo pro
 * ukládání i pro `proxy.ts`, který obnovený token podstrčí ještě
 * probíhajícímu požadavku.
 */
export function kusyTokenu(token: string): [string, string][] {
  if (token.length <= KUS) return [[COOKIE_TOKEN, token]];
  const kusy = Math.min(Math.ceil(token.length / KUS), KUSU_NEJVIC);
  return Array.from({ length: kusy }, (_, i) => [
    `${COOKIE_TOKEN}.${i}`,
    token.slice(i * KUS, (i + 1) * KUS),
  ]);
}

/** Uloží token do jedné cookie, nebo do několika, když je dlouhý. */
export function ulozToken(cookies: Cookies, token: string, maxAge: number) {
  const volby = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge };

  // Zbytky po delším tokenu musí pryč, jinak by se četly spolu s novým.
  zahodToken(cookies);

  const kusy = kusyTokenu(token);
  for (const [jmeno, hodnota] of kusy) cookies.set(jmeno, hodnota, volby);
  return token.length <= KUS ? 1 : Math.ceil(token.length / KUS);
}

/**
 * Zahodí token i všechny jeho kusy.
 *
 * <b>Vždycky s výslovnou cestou.</b> Mazání bez ní míří na cestu, ze které
 * požadavek přišel — a cookie nastavená na `/` by tak z `/odhlaseni`
 * přežila, protože by se smazala jiná cookie téhož jména.
 */
export function zahodToken(cookies: Cookies) {
  cookies.delete({ name: COOKIE_TOKEN, path: "/" });
  for (let i = 0; i < KUSU_NEJVIC; i++)
    cookies.delete({ name: `${COOKIE_TOKEN}.${i}`, path: "/" });
}

/**
 * Token ze sezení, složený zpátky z kusů. Čte se na jednom místě, aby se
 * hlavička a administrace nemohly rozejít v tom, co považují za přihlášení.
 */
export async function tokenZeSezeni(): Promise<string | undefined> {
  const { cookies } = await import("next/headers");
  const jar = await cookies();

  const cely = jar.get(COOKIE_TOKEN)?.value;
  if (cely) return cely;

  let token = "";
  for (let i = 0; i < KUSU_NEJVIC; i++) {
    const kus = jar.get(`${COOKIE_TOKEN}.${i}`)?.value;
    if (!kus) break;
    token += kus;
  }

  return token || undefined;
}

export type Dokument = {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
};

/**
 * Adresy endpointů se čtou z OIDC dokumentu, ne skládají z autority.
 * Tvary cest jsou věc poskytovatele — Zitadel má `/oauth/v2/token`, jiný
 * má něco jiného — a uhodnout je znamená napsat si poskytovatele do kódu.
 */
export async function dokument(): Promise<Dokument> {
  const odpoved = await fetch(`${AUTORITA}/.well-known/openid-configuration`, {
    // Dokument se mění jednou za dlouho, ale ne nikdy: klíče se rotují.
    next: { revalidate: 3600 },
  });
  if (!odpoved.ok) throw new Error(`OIDC dokument vrátil ${odpoved.status}`);
  return (await odpoved.json()) as Dokument;
}

export const navratovaAdresa = () => `${VEREJNA_ADRESA}/prihlaseni/zpet`;

/**
 * Adresa na tomhle webu, poskládaná z veřejné adresy z prostředí.
 *
 * <b>Nikdy ne z `request.url`.</b> Ta je uvnitř kontejneru interní — Next
 * poslouchá na `0.0.0.0:8080`, takže přesměrování složené z ní pošle
 * prohlížeč na `https://0.0.0.0:8080/`. Projde to všude, kde se web testuje
 * přímo, a pokazí se to teprve za proxy.
 */
export const naWebu = (cesta: string) => new URL(cesta, VEREJNA_ADRESA);

/** Náhodný řetězec pro `state` i pro PKCE. */
function nahodne(bajtu = 32) {
  return base64url(crypto.getRandomValues(new Uint8Array(bajtu)));
}

function base64url(data: Uint8Array) {
  return Buffer.from(data).toString("base64url");
}

/**
 * Začátek přihlášení: adresa poskytovatele a tajemství, které si web nechá
 * u sebe, aby si na konci ověřil, že odpověď patří k jeho vlastní žádosti.
 */
export async function zacniPrihlaseni(kam: string) {
  const d = await dokument();
  const verifier = nahodne();
  const state = nahodne(16);

  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64url(new Uint8Array(hash));

  const parametry = new URLSearchParams({
    client_id: KLIENT,
    redirect_uri: navratovaAdresa(),
    response_type: "code",
    // `openid` je povinné, `profile email` je jméno a e-mail do hlavičky
    // webu, `offline_access` žádá obnovovací token (COOKIE_OBNOVA).
    // Rozsahy navíc (zrušení účtu u poskytovatele) přidává IDENTITA_SCOPE.
    scope: ROZSAHY,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  return {
    kam: `${d.authorization_endpoint}?${parametry}`,
    // Verifier i state se vezou v jedné cookie. Dvě by se daly rozpojit,
    // tahle se dá jen celá zahodit.
    tok: JSON.stringify({ verifier, state, kam }),
  };
}

export type Tokeny = {
  access_token: string;
  expires_in?: number;
  id_token?: string;
  refresh_token?: string;
};

/** Uloží id_token pro odhlášení (COOKIE_ID); vydrží jako obnova. */
export function ulozIdToken(cookies: Cookies, idToken: string) {
  cookies.set(COOKIE_ID, idToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: COOKIE_ID_CESTA,
    maxAge: OBNOVA_MAX_AGE,
  });
}

/** Uloží obnovovací token do vlastní cookie (httpOnly, celá sezóna). */
export function ulozObnovu(cookies: Cookies, refreshToken: string) {
  cookies.set(COOKIE_OBNOVA, refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: OBNOVA_MAX_AGE,
  });
}

/**
 * Nový přístupový token z obnovovacího. Zitadel obnovovací token při tom
 * vymění za nový (rotace), proto se vrací i ten. `null` = obnova neplatí
 * (vypršela, odvolaná) a sezení je pryč.
 */
export async function obnovToken(refreshToken: string): Promise<Tokeny | null> {
  // Výpadek poskytovatele nesmí shodit stránku: uživatel je pak jen
  // nepřihlášený, dokud se poskytovatel nevrátí.
  try {
    const d = await dokument();
    const odpoved = await fetch(d.token_endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: KLIENT,
      }),
      cache: "no-store",
    });
    if (!odpoved.ok) {
      console.warn(`Obnova přihlášení selhala: ${odpoved.status} ${await odpoved.text()}`);
      return null;
    }
    return (await odpoved.json()) as Tokeny;
  } catch (e) {
    console.warn("Obnova přihlášení selhala.", e);
    return null;
  }
}

/**
 * Výměna kódu za token. `code_verifier` je to, co dokazuje, že kód uplatňuje
 * tentýž klient, který o něj žádal — proto se posílá až sem a nikdy nejde
 * přes prohlížeč.
 */
export async function vymenKod(kod: string, verifier: string): Promise<Tokeny> {
  const d = await dokument();
  const odpoved = await fetch(d.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: kod,
      redirect_uri: navratovaAdresa(),
      client_id: KLIENT,
      code_verifier: verifier,
    }),
    cache: "no-store",
  });

  if (!odpoved.ok) {
    // Tělo chyby se do logu píše celé: poskytovatel v něm říká, co přesně
    // nesedí (špatná návratová adresa, prošlý kód), a bez toho se to hádá.
    throw new Error(`Výměna kódu selhala: ${odpoved.status} ${await odpoved.text()}`);
  }

  return (await odpoved.json()) as Tokeny;
}

/**
 * Odvolá obnovovací token u poskytovatele, aby odhlášení platilo i pro
 * zbytek sezóny. Selhání odhlášení nezastaví — cookie se zahodí tak jako tak.
 */
export async function odvolejObnovu(refreshToken: string) {
  try {
    const { revocation_endpoint } = (await dokument()) as { revocation_endpoint?: string };
    if (!revocation_endpoint) return;
    await fetch(revocation_endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        token: refreshToken,
        token_type_hint: "refresh_token",
        client_id: KLIENT,
      }),
      cache: "no-store",
    });
  } catch (e) {
    console.warn("Odvolání obnovovacího tokenu selhalo.", e);
  }
}

/**
 * Adresa, kam poslat prohlížeč při odhlášení, když ji poskytovatel má.
 *
 * <b>`client_id` je povinné</b>, i když to podle jména vypadá jako údaj pro
 * přihlášení. Bez něj poskytovatel neví, čí je zaslaná návratová adresa —
 * a protože ji nesmí použít neověřenou, tiše ji zahodí a nechá uživatele
 * na své vlastní stránce. Ověřeno na Zitadelu: bez `client_id` dosadí
 * `/logout/done`, s ním nechá naši.
 *
 * <b>`id_token_hint` je potřeba taky</b> (UR10, 14. 12. 2026). Bez něj
 * Zitadel s přihlášením v2 neví, které sezení ukončit, a pošle prohlížeč na
 * `/ui/v2/login/logout` s výzvou „Click an account to end the session" —
 * uživatel na ní zůstal a na náš web se nevrátil. S nápovědou sezení
 * z jejího `sid` ukončí sám a vrátí na `post_logout_redirect_uri`
 * (`TerminateSessionFromRequest` v `internal/api/oidc/auth_request.go`).
 * Token se proto drží v cookie `COOKIE_ID` jen pro cestu `/odhlaseni`.
 */
export async function odhlasovaciAdresa(idToken?: string) {
  const d = await dokument();
  if (!d.end_session_endpoint) return VEREJNA_ADRESA;

  const parametry = new URLSearchParams({
    post_logout_redirect_uri: `${VEREJNA_ADRESA}/`,
    client_id: KLIENT,
  });
  if (idToken) parametry.set("id_token_hint", idToken);
  return `${d.end_session_endpoint}?${parametry}`;
}

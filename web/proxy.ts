import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_OBNOVA,
  COOKIE_TOKEN,
  kusyTokenu,
  obnovToken,
  ulozIdToken,
  ulozObnovu,
  ulozToken,
} from "@/lib/oidc";

/**
 * Přihlášení na celou sezónu. Přístupový token platí 12 hodin; když
 * propadne a zbyla obnovovací cookie, vymění se tady za nový dřív, než se
 * stránka začne vykreslovat. Kapitán, který načte QR v klubovně, je tak
 * rozpoznaný, i když se naposled přihlásil v květnu.
 *
 * Nový token se zapíše do odpovědi (pro prohlížeč) i do tohoto požadavku
 * (pro vykreslení, které cookie čte přes `cookies()`).
 */
export async function proxy(pozadavek: NextRequest) {
  const cookie = pozadavek.cookies;
  const maToken = cookie.has(COOKIE_TOKEN) || cookie.has(`${COOKIE_TOKEN}.0`);
  const obnova = cookie.get(COOKIE_OBNOVA)?.value;
  if (maToken || !obnova) return NextResponse.next();

  const tokeny = await obnovToken(obnova);
  if (!tokeny) {
    // Odvolaná nebo propadlá obnova: zahodit, ať se nezkouší při každém
    // požadavku. Uživatel je prostě nepřihlášený.
    const odpoved = NextResponse.next();
    odpoved.cookies.delete({ name: COOKIE_OBNOVA, path: "/" });
    return odpoved;
  }

  for (const [jmeno, hodnota] of kusyTokenu(tokeny.access_token))
    cookie.set(jmeno, hodnota);
  const hlavicky = new Headers(pozadavek.headers);
  hlavicky.set("cookie", cookie.toString());

  const odpoved = NextResponse.next({ request: { headers: hlavicky } });
  ulozToken(
    odpoved.cookies,
    tokeny.access_token,
    Math.max((tokeny.expires_in ?? 3600) - 60, 60),
  );
  // Zitadel obnovovací token při použití rotuje; starý už neplatí.
  ulozObnovu(odpoved.cookies, tokeny.refresh_token ?? obnova);
  // Sezení zůstává stejné, ale ať nápověda pro odhlášení nezestárne.
  if (tokeny.id_token) ulozIdToken(odpoved.cookies, tokeny.id_token);
  return odpoved;
}

export const config = {
  // Jen stránky: statické soubory, obrázky a API přihlášení nepotřebují,
  // a prefetch by obnovu spouštěl zbytečně často.
  matcher: [
    {
      source: "/((?!_next/|api/|prihlaseni|odhlaseni|favicon|.*\\.[a-z0-9]+$).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};

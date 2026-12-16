import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  COOKIE_ID,
  COOKIE_ID_CESTA,
  COOKIE_OBNOVA,
  COOKIE_TOK,
  odhlasovaciAdresa,
  odvolejObnovu,
  prihlasovaniJde,
  zahodToken,
} from "@/lib/oidc";
import { COOKIE_ROCNIK } from "@/lib/prepnuti-rocniku";

export const dynamic = "force-dynamic";

/**
 * Odhlášení. Zahodí cookie a pošle prohlížeč ukončit sezení i u poskytovatele
 * — jinak by se příští „přihlásit" provedlo mlčky a vypadalo, že odhlášení
 * nefungovalo.
 *
 * <b>Jen POST.</b> Dřív to bylo `GET`, a to znamená, že odhlášení provede
 * kdokoliv, kdo tu adresu jen navštíví: náhled odkazu, přednačtení stránky,
 * firemní kontrola odkazů, robot. Sezení pak mizí bez zjevné příčiny a
 * v logu API po tom není ani stopa, protože odhlášení je čistě věc webu.
 * Požadavek, který něco mění, nesmí být `GET` — je to pravidlo HTTP, ne
 * náš zvyk.
 */
export async function POST() {
  if (!prihlasovaniJde) return new NextResponse("Přihlašování není nastavené.", { status: 404 });

  const jar = await cookies();
  // Bez id_tokenu Zitadel neví, které sezení ukončit, a nechá uživatele na
  // své stránce s výběrem účtu (UR10).
  const idToken = jar.get(COOKIE_ID)?.value;
  const odpoved = NextResponse.redirect(await odhlasovaciAdresa(idToken), { status: 303 });
  odpoved.cookies.delete({ name: COOKIE_ID, path: COOKIE_ID_CESTA });
  // Zahazují se i kusy dlouhého tokenu — jinak by po odhlášení zbyla část
  // sezení a hlavička by ukazovala přihlášeného.
  zahodToken(odpoved.cookies);
  odpoved.cookies.delete({ name: COOKIE_TOK, path: "/" });
  // Obnova na celou sezónu: odvolat u poskytovatele a zahodit, jinak by
  // `proxy.ts` při příštím požadavku přihlášení tiše obnovil.
  const obnova = jar.get(COOKIE_OBNOVA)?.value;
  if (obnova) await odvolejObnovu(obnova);
  odpoved.cookies.delete({ name: COOKIE_OBNOVA, path: "/" });
  // Přepnutý ročník platí jen pro toho, kdo se odhlašuje (NA11).
  odpoved.cookies.delete({ name: COOKIE_ROCNIK, path: "/" });
  return odpoved;
}

/**
 * Kdo sem přijde odkazem nebo z historie, ať se nediví prázdné stránce.
 * <b>Nic to nemění</b> — jen ukáže tlačítko, které pošle POST.
 */
export async function GET() {
  return NextResponse.redirect(new URL("/odhlaseni/potvrzeni", process.env.WEB_URL ?? "http://localhost:3000"));
}

import { NextResponse } from "next/server";
import { COOKIE_TOK, naWebu, prihlasovaniJde, zacniPrihlaseni } from "@/lib/oidc";
import { naVlastniStranku } from "@/lib/prihlaseni-heslem";

export const dynamic = "force-dynamic";

/**
 * Začátek přihlášení. Odsud odchází prohlížeč k poskytovateli identity.
 *
 * `?kam=` říká, kam se má vrátit. Bere se z něj jen cesta na tomhle webu —
 * otevřené přesměrování na cizí adresu je klasická díra, kterou se dá
 * z odkazu „přihlas se" udělat past.
 */
export async function GET(request: Request) {
  if (!prihlasovaniJde) return new NextResponse("Přihlašování není nastavené.", { status: 404 });

  // Přednačtení odkazu a navigace uvnitř Next (hlavička `RSC`) přihlášení
  // nezakládají. Každé by založilo nový pokus a přepsalo cookie s klíčem,
  // jenže Next pak ukáže stránku z dřívějšího přednačtení — a návrat skončí
  // na „odpověď nepatřila k tomuhle pokusu". Stalo se 5. 12. 2026, jakmile
  // přesměrování vedlo na vlastní stránku místo na cizí doménu. Odpověď,
  // která není RSC, Next přiměje načíst adresu celou, a pokus vznikne jednou.
  if (request.headers.has("rsc")) return new NextResponse(null, { status: 204 });

  const kam = new URL(request.url).searchParams.get("kam");
  const bezpecneKam = kam && kam.startsWith("/") && !kam.startsWith("//") ? kam : "/";

  const { kam: adresa, tok } = await zacniPrihlaseni(bezpecneKam);

  // Na vlastní přihlašovací stránku, když to jde; jinak k poskytovateli.
  const vlastni = await naVlastniStranku(adresa);
  const odpoved = NextResponse.redirect(vlastni ? naWebu(vlastni) : adresa);
  odpoved.cookies.set(COOKIE_TOK, tok, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    // Přihlášení trvá minuty, ne hodiny. Krátká platnost znamená, že se
    // rozdělaný pokus sám uklidí. Třicet, ne deset: zapomenuté heslo vede
    // přes stránku účtů a e-mail a deset minut na to nestačilo (5. 12. 2026).
    maxAge: 1800,
  });
  return odpoved;
}

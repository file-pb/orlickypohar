import { NextResponse, type NextRequest } from "next/server";
import { nactiSerie } from "@/lib/api";
import { prava } from "@/lib/co-smim";
import { nactiJa } from "@/lib/ja";
import { COOKIE_ROCNIK, kamZpatky, prepnutelny } from "@/lib/prepnuti-rocniku";
import { nactiTrenink } from "@/lib/zobrazeny-rocnik";

export const dynamic = "force-dynamic";

const WEB = process.env.WEB_URL ?? "http://localhost:3000";

/**
 * Přepnutí ročníku (NA11). Archiv a Ladění pošlou v `na` slug, pruh nad
 * stránkou nic — a tím se vrátí aktuální ročník.
 *
 * <b>Jen POST</b>, ze stejného důvodu jako `/rezim`. Přepne se jen na ročník,
 * který existuje a na který má přihlášený právo; cokoliv jiného přepnutí
 * ruší. Cookie nemá `maxAge`, takže skončí zavřením prohlížeče.
 */
export async function POST(pozadavek: NextRequest) {
  const na = String((await pozadavek.formData()).get("na") ?? "");
  const verejne = (await nactiSerie().catch(() => null)) ?? [];
  const { ja } = await nactiJa();
  const cil = prepnutelny(na, prava(ja), verejne, await nactiTrenink());

  const kam = cil
    ? cil.druh === "trenink"
      ? "/sprava"
      : `/serie/${encodeURIComponent(cil.rocnik.slug)}`
    : kamZpatky(odkud(pozadavek.headers.get("referer")), verejne[0]?.slug ?? "");

  const odpoved = NextResponse.redirect(new URL(kam, WEB), { status: 303 });
  if (cil)
    odpoved.cookies.set(COOKIE_ROCNIK, cil.rocnik.slug, {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: WEB.startsWith("https://"),
    });
  else odpoved.cookies.delete({ name: COOKIE_ROCNIK, path: "/" });

  return odpoved;
}

/** Kdo sem přijde odkazem, ať neskončí na prázdné stránce. Nic nemění. */
export async function GET() {
  return NextResponse.redirect(new URL("/historie", WEB));
}

/** Cesta, odkud formulář přišel — jen v rámci webu, jinak úvod. */
function odkud(referer: string | null): string {
  try {
    const cil = new URL(referer ?? "/", WEB);
    // Dvě lomítka na začátku by z cesty udělala cizí adresu.
    if (cil.origin === new URL(WEB).origin && !cil.pathname.startsWith("//")) return cil.pathname;
  } catch {
    // Nesmyslný Referer: prostě domů.
  }
  return "/";
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { naWebu } from "@/lib/oidc";
import {
  COOKIE_FORMULAR,
  COOKIE_REGISTRACE,
  prihlasLodDoPoharu,
  type RozdelanaRegistrace,
  type RozepsanaPrihlaska,
} from "@/lib/registrace-lodi";

export const dynamic = "force-dynamic";

/**
 * Konec registrace nového kapitána: sem vede návrat z přihlášení. Loď
 * čeká v cookie od odeslání formuláře a teprve teď, s tokenem nového
 * účtu, jde do API.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const formular = `/serie/${encodeURIComponent(slug)}/prihlaska`;
  const jar = await cookies();

  let rozdelana: RozdelanaRegistrace | null = null;
  try {
    const surova = jar.get(COOKIE_REGISTRACE)?.value;
    rozdelana = surova ? (JSON.parse(surova) as RozdelanaRegistrace) : null;
  } catch {
    rozdelana = null;
  }

  // Bez rozdělané lodi (vypršela, nebo sem člověk přišel odjinud) se jen
  // ukáže formulář — přihlášený ho vyplní znovu.
  if (!rozdelana || rozdelana.serie !== slug) return NextResponse.redirect(naWebu(formular), 303);

  const chyba = await prihlasLodDoPoharu(slug, rozdelana.lod, rozdelana.prevzeti);
  const q = new URLSearchParams(
    chyba
      ? { chyba }
      : {
          hotovo: rozdelana.prevzeti ? "prevzeti" : rozdelana.lod.pujcovna ? "pujcovna" : "1",
          lod: rozdelana.lod.lod,
          ucet: "novy",
        },
  );
  if (!chyba && rozdelana.zavod) q.set("zavod", rozdelana.zavod);

  const odpoved = NextResponse.redirect(naWebu(`${formular}?${q}`), 303);
  odpoved.cookies.delete({ name: COOKIE_REGISTRACE, path: "/" });
  // Po chybě se formulář vyplní z cookie, ne z adresy (ZAVER bod 14).
  if (chyba) {
    const r: RozepsanaPrihlaska = { serie: slug, lod: rozdelana.lod, zavod: rozdelana.zavod };
    odpoved.cookies.set(COOKIE_FORMULAR, JSON.stringify(r), {
      httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 1800,
    });
  }
  return odpoved;
}

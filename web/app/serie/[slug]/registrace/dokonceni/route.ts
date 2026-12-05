import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { naWebu } from "@/lib/oidc";
import { COOKIE_REGISTRACE, zaregistrujLod, type RozdelanaRegistrace } from "@/lib/registrace-lodi";

export const dynamic = "force-dynamic";

/**
 * Konec registrace nového kapitána: sem vede návrat z přihlášení. Loď
 * čeká v cookie od odeslání formuláře a teprve teď, s tokenem nového
 * účtu, jde do API.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const registrace = `/serie/${encodeURIComponent(slug)}/registrace`;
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
  if (!rozdelana || rozdelana.serie !== slug) return NextResponse.redirect(naWebu(registrace), 303);

  const chyba = await zaregistrujLod(slug, rozdelana.lod, rozdelana.prevzeti);
  const q = new URLSearchParams(
    chyba
      ? { chyba }
      : { hotovo: rozdelana.prevzeti ? "prevzeti" : "1", lod: rozdelana.lod.lod },
  );
  if (chyba) for (const [k, v] of Object.entries(rozdelana.lod)) if (v) q.set(k, String(v));

  const odpoved = NextResponse.redirect(naWebu(`${registrace}?${q}`), 303);
  odpoved.cookies.delete({ name: COOKIE_REGISTRACE, path: "/" });
  return odpoved;
}

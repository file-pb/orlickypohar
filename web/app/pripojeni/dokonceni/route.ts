import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { naWebu, tokenZeSezeni } from "@/lib/oidc";
import { pripoj } from "@/lib/pripojeni";
import { COOKIE_ZAMLUVENI, precti } from "@/lib/zamluveni";

export const dynamic = "force-dynamic";

/**
 * Návrat z přihlášení po účtu z kapitánova kódu (ZAVER bod 4): přihlášený
 * účet uplatní zamluvené místo a stane se posádkou. Sem vede i „Už máš
 * účet? Přihlas se" z obrazovky účtu — zamluvení pak uplatní existující účet.
 */
export async function GET() {
  const jar = await cookies();
  const z = precti(jar.get(COOKIE_ZAMLUVENI)?.value);
  const presmeruj = (kam: string) => NextResponse.redirect(naWebu(kam), 303);

  if (!z) return presmeruj("/pripojeni");
  if (!(await tokenZeSezeni()))
    return presmeruj(`/prihlaseni?kam=${encodeURIComponent("/pripojeni/dokonceni")}`);

  const { pripojeni, chyba } = await pripoj("", z.token);
  const odpoved = chyba
    ? presmeruj(`/pripojeni?${new URLSearchParams({ chyba })}`)
    : presmeruj(`/moje-lode?lod=${pripojeni!.lodId}&stav=${pripojeni!.jizBylo ? "uz" : "nove"}`);
  odpoved.cookies.delete({ name: COOKIE_ZAMLUVENI, path: "/" });
  return odpoved;
}

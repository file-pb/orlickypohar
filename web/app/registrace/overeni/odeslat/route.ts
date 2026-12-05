import { NextResponse } from "next/server";
import { naWebu } from "@/lib/oidc";
import { overEmail } from "@/lib/prihlaseni-heslem";

export const dynamic = "force-dynamic";

/** Ověří e-mail kódem z odkazu a vrátí se na stránku ověření. */
export async function POST(request: Request) {
  const f = await request.formData();
  const uzivatel = String(f.get("uzivatel") ?? "");
  const kod = String(f.get("kod") ?? "");

  const chyba = await overEmail(uzivatel, kod);
  const q = new URLSearchParams(chyba ? { uzivatel, kod, chyba } : { hotovo: "1" });
  return NextResponse.redirect(naWebu(`/registrace/overeni?${q}`), 303);
}

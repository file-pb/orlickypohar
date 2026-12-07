"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { pozadejOLod, pripoj } from "@/lib/pripojeni";
import { zapamatujRozepsany, zapomenRozepsany } from "@/lib/kod-v-cookie";
import { zamluvKod } from "@/lib/limit-vstupu";
import { COOKIE_ZAMLUVENI, volbyZamluveni } from "@/lib/zamluveni";

/**
 * Uplatnění kódu. Přihlášení se řeší přesměrováním, ne hláškou: kdo přišel
 * z QR a není přihlášený, má se nejdřív přihlásit a vrátit se sem s kódem.
 *
 * Kód se přes přesměrování nese v cookie, ne v adrese — adresa končí
 * v logu proxy (`lib/kod-v-cookie.ts`).
 */
export async function pripojAkce(formular: FormData) {
  const kod = String(formular.get("kod") ?? "").trim();
  const kam = (zprava: Record<string, string>) => `/pripojeni?${new URLSearchParams(zprava)}`;

  if (!kod) redirect(kam({ chyba: "Zadej kód, který jsi dostal." }));

  const { pripojeni, chyba, neprihlasen } = await pripoj(kod);
  if (neprihlasen || chyba) await zapamatujRozepsany(kod);
  if (neprihlasen) {
    // <b>Bez účtu</b> (ZAVER bod 4): kód se ověří a zamluví dřív, než se
    // ukážou pole účtu — vyplnění se do čtvrt hodiny platnosti vejít nemusí.
    // Kdo účet má, přihlásí se z obrazovky účtu a zamluvení uplatní tím.
    const z = await zamluvKod(kod);
    if ("chyba" in z) redirect(kam({ chyba: z.chyba }));
    (await cookies()).set(
      COOKIE_ZAMLUVENI,
      JSON.stringify(z.zamluveni),
      volbyZamluveni(z.zamluveni.platiDo),
    );
    redirect("/pripojeni?krok=ucet");
  }
  if (chyba) redirect(kam({ chyba }));

  await zapomenRozepsany();

  redirect(`/moje-lode?lod=${pripojeni!.lodId}&stav=${pripojeni!.jizBylo ? "uz" : "nove"}`);
}

/**
 * Žádost o loď, když člověk kód nemá. Kapitán ji potvrdí — do té doby
 * žádost nedává žádné právo.
 */
export async function pozadejAkce(formular: FormData) {
  const lodId = Number(formular.get("lod") ?? 0);
  const poznamka = String(formular.get("poznamka") ?? "").trim() || undefined;
  const kam = (zprava: Record<string, string>) => `/pripojeni?${new URLSearchParams(zprava)}`;

  if (!lodId) redirect(kam({ chyba: "Vyber loď, ke které patříš." }));

  const chyba = await pozadejOLod(lodId, poznamka);
  redirect(chyba ? kam({ chyba }) : kam({ zadost: "podana" }));
}

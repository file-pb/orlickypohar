"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prihlasZUctu } from "@/lib/prihlaska-kapitana";
import { ROZEPSANA, type Rozepsana } from "./rozepsana";

/**
 * Odeslání přihlášky z účtu kapitána. Serverová akce, „POST, pak
 * přesměruj": obnovení stránky nesmí přihlásit loď podruhé.
 */

const kam = (serie: string, zavod: string, zprava: Record<string, string>) =>
  `/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/prihlaska?${new URLSearchParams(zprava)}`;

const text = (formular: FormData, klic: string) =>
  String(formular.get(klic) ?? "").trim() || undefined;

/** Přihláška schváleného kapitána z účtu: vybraná loď, posádka, souhlas. */
export async function prihlasZUctuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const lodId = Number(formular.get("lodId") ?? 0);
  // U lodi z půjčovny se loď vybírá ze seznamu: pole `lod` tam není,
  // jméno vybrané lodi nese skryté pole `nazev-{id}`.
  const lod = String(formular.get("lod") ?? "") || String(formular.get(`nazev-${lodId}`) ?? "");

  const vstup = {
    lodId,
    posadka: text(formular, "posadka") ?? null,
    poznamka: text(formular, "poznamka") ?? null,
    souhlas: formular.get("souhlas") === "on",
    kormidelnik: text(formular, "kormidelnik") ?? null,
    pocetOsob: Number(formular.get("pocetOsob")) || null,
  };
  const chyba = await prihlasZUctu(serie, zavod, vstup);

  // Po odmítnutí se vrací vyplněný formulář (revize webu, 3-ux nález 6
  // a 7-psycholog): jeden překlep nesmí znamenat psát posádku znovu.
  // Do krátké httpOnly cookie, ne do adresy — jsou to jména lidí.
  const jar = await cookies();
  if (chyba) {
    const rozepsana: Rozepsana = {
      serie,
      zavod,
      lodId,
      kormidelnik: vstup.kormidelnik,
      pocetOsob: vstup.pocetOsob,
      posadka: vstup.posadka,
      poznamka: vstup.poznamka,
    };
    jar.set(ROZEPSANA, JSON.stringify(rozepsana), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    redirect(`${kam(serie, zavod, { chyba })}#${String(formular.get("kotva") ?? "") || `lod-${lodId}`}`);
  }

  jar.delete(ROZEPSANA);
  redirect(kam(serie, zavod, { stav: "prijato", lod }));
}

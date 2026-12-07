"use server";

import { redirect } from "next/navigation";
import { prihlasZUctu } from "@/lib/prihlaska-kapitana";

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
  const lod = String(formular.get("lod") ?? "");

  const chyba = await prihlasZUctu(serie, zavod, {
    lodId: Number(formular.get("lodId") ?? 0),
    posadka: text(formular, "posadka") ?? null,
    poznamka: text(formular, "poznamka") ?? null,
    souhlas: formular.get("souhlas") === "on",
    kormidelnik: text(formular, "kormidelnik") ?? null,
  });

  redirect(chyba ? kam(serie, zavod, { chyba }) : kam(serie, zavod, { stav: "prijato", lod }));
}

"use server";

import { redirect } from "next/navigation";
import { nastavPoradatelskyTym } from "@/lib/kalendar";

/** Přepne jeden z přepínačů pořadatelského týmu a vrátí se do okna regaty. */
export async function poradatelskyTymAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const chyba = await nastavPoradatelskyTym(
    serie,
    zavod,
    formular.get("zvladneSam") === "ano",
    formular.get("smiUznat") === "ano",
  );
  const kam = `/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(zavod)}`;
  redirect(`${kam}?${new URLSearchParams(chyba ? { chyba } : { stav: "tym" })}#poradatelsky-tym`);
}

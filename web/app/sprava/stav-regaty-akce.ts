"use server";

import { redirect } from "next/navigation";
import { prepniStav, publikuj, type StavZavodu } from "@/lib/kalendar";

/**
 * Zápisy z oddílu „Stav regaty" v okně regaty (`stav-regaty.tsx`).
 *
 * <b>Po zápisu se vrací tam, kde se klepnulo</b> — to je celý důvod, proč
 * tyhle akce nejsou ty kalendářové. Kalendář po kroku zpět vracel na
 * začátek seznamu všech regat bez kotvy (3-ux, konzilium 27. 11. 2026);
 * tady zůstane člověk na agendě té jedné regaty a oddíl se otevře s větou,
 * co se stalo.
 *
 * <b>Chyba jde nahoru, úspěch dolů.</b> Odmítnutí nese `chyba`, kterou
 * každá obrazovka okna už ukazuje pod nadpisem jako výstrahu; úspěch nese
 * `regata` a kotvu na oddíl, protože jeho záhlaví samo říká nový stav.
 */

/** Obrazovky okna, na které se smí vrátit. Cokoliv jiného jde na rozcestník. */
const USEKY = ["vysledky", "prihlasky", "smernice", "vypsani", "boje", "tracker", "zavod"];

function zpet(formular: FormData, naRozcestnik = false) {
  const serie = encodeURIComponent(String(formular.get("serie") ?? ""));
  const zavod = encodeURIComponent(String(formular.get("zavod") ?? ""));
  const chteny = String(formular.get("zpet") ?? "");
  // Úsek přichází z formuláře, takže se nebere tak, jak je: adresa
  // přesměrování složená z cizího textu by vedla, kam si kdo napíše.
  const usek = !naRozcestnik && USEKY.includes(chteny) ? chteny : "zavod";
  return `/sprava/${serie}/${usek}/${zavod}`;
}

export async function stavRegatyAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const stav = String(formular.get("stav") ?? "") as StavZavodu;

  const chyba = await prepniStav(serie, zavod, stav);
  if (chyba) redirect(`${zpet(formular)}?${new URLSearchParams({ chyba })}`);

  // Zrušená regata nemá výsledky ani přihlášky a API je odmítne — vrátit
  // na ně by znamenalo poslat člověka na obrazovku, která spadne. Stránka
  // regaty zrušenou unese a oddíl na ní nabídne cestu zpět.
  redirect(`${zpet(formular, stav === "Zruseny")}?regata=prepnuto#stav-regaty`);
}

export async function publikaceRegatyAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const publikovano = String(formular.get("publikovano") ?? "") === "ano";

  const chyba = await publikuj(serie, zavod, publikovano);
  if (chyba) redirect(`${zpet(formular)}?${new URLSearchParams({ chyba })}`);

  redirect(`${zpet(formular)}?regata=${publikovano ? "venku" : "skryto"}#stav-regaty`);
}

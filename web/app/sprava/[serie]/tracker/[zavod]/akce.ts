"use server";

import { redirect } from "next/navigation";
import {
  stahniZpravu,
  vydejZpravu,
  type DruhZpravy,
  prepniSledovaniVRegate,
  procNejde,
  rozprava,
  ulozNastaveni,
  uzavri,
  vratDen,
  type CoVidiPosadky,
} from "@/lib/tracker";
import { kamTrackeru } from "@/lib/kam-trackeru";

/**
 * Zápisy z obrazovky trackeru. Serverové akce, ne javascript v prohlížeči:
 * formulář odešle prohlížeč sám a token přitom nikam neputuje.
 *
 * Po zápisu se přesměrovává — vzor „POST, pak přesměruj". Bez něj by
 * obnovení stránky poslalo tentýž zásah znovu, a u rozpravy to zrovna
 * není nevinné.
 */

const kam = kamTrackeru;

/**
 * Rozpravou se otevře okno závodního dne.
 *
 * <b>Je to ten okamžik, od kterého telefony smějí zaznamenávat</b> — bez
 * okna server trasu nevezme a appka hlásí „čeká na rozpravu". Zároveň tím
 * zaklapne nastavení zobrazení, takže co nikdo nenastavil, platí dál.
 */
export async function rozpravaAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const zadane = String(formular.get("trvaniHodin") ?? "").trim();
  const trvani = zadane ? Number(zadane) : null;

  if (trvani !== null && (!Number.isFinite(trvani) || trvani <= 0))
    redirect(kam(serie, zavod, { chyba: "Trvání se zadává v hodinách, číslem." }, formular));

  // <b>Viditelnost se volí v témž formuláři jako otevření</b> (konzilium
  // Průvodce dnem, bod 5): Den regaty ji posílá s druhým klepnutím, takže
  // se nejdřív uloží ona a teprve pak rozprava zamkne. Neprojde-li, den se
  // neotevře — zamklo by se něco jiného, než člověk vybral.
  if (formular.has("coVidiPosadky")) {
    const ulozeno = await ulozNastaveni(serie, zavod, {
      coVidiPosadky: String(formular.get("coVidiPosadky")) as CoVidiPosadky,
      zivyPrenosVen: formular.get("zivyPrenosVen") === "ano",
      jizdyPoRegateVerejne: formular.get("jizdyPoRegateVerejne") === "ano",
      duvod: null,
    });
    if (ulozeno.stav !== "ok")
      redirect(kam(serie, zavod, { chyba: procNejde(ulozeno.stav, ulozeno.chyba) }, formular));
  }

  const { stav, chyba } = await rozprava(serie, zavod, trvani);

  redirect(
    kam(
      serie,
      zavod,
      stav === "ok" ? { stav: "otevreno" } : { chyba: procNejde(stav, chyba) },
      formular,
    ),
  );
}

/** Omylem otevřený den zpátky — do 15 minut, dokud se nic nestalo. */
export async function vratDenAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");

  const { stav, chyba } = await vratDen(serie, zavod);

  redirect(
    kam(serie, zavod, stav === "ok" ? { stav: "vraceno" } : { chyba: procNejde(stav, chyba) }, formular),
  );
}

/** Ukončí záznam poloh. Mezi dny se nesleduje. */
export async function uzavriAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");

  const { stav, chyba, data } = await uzavri(serie, zavod);

  // <b>Co zůstalo otevřené, se řekne</b> (konzilium Lodě živě, bod 12);
  // dřív se `zbylo` z odpovědi zahazovalo.
  const zbylo = data?.zbylo;
  redirect(
    kam(
      serie,
      zavod,
      stav === "ok"
        ? {
            stav: "zavreno",
            zbylo: zbylo?.rozjizdky.length ? zbylo.rozjizdky.join(",") : undefined,
            trasy: zbylo?.rozdelaneTrasy ? String(zbylo.rozdelaneTrasy) : undefined,
          }
        : { chyba: procNejde(stav, chyba) },
    ),
  );
}

/**
 * Změna toho, co je vidět.
 *
 * <b>Po rozpravě jde jen zpřísnit</b> a zásah chce důvod — je to doklad ke
 * sporu *„vy jste nás viděli a my vás ne"*. Rozhodnutí drží API; tady se
 * jen posílá, co člověk vybral, a vrací se jeho odpověď.
 */
export async function nastaveniAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const duvod = String(formular.get("duvod") ?? "").trim() || null;
  const mez = Number(formular.get("mezSporuM") ?? "");

  const { stav, chyba } = await ulozNastaveni(serie, zavod, {
    coVidiPosadky: String(formular.get("coVidiPosadky") ?? "JenSebe") as CoVidiPosadky,
    zivyPrenosVen: formular.get("zivyPrenosVen") === "ano",
    jizdyPoRegateVerejne: formular.get("jizdyPoRegateVerejne") === "ano",
    duvod,
    // Prázdné nebo nesmyslné pole mez nechá, jak je.
    mezSporuM: Number.isFinite(mez) && mez > 0 ? Math.round(mez) : null,
  });

  redirect(
    kam(
      serie,
      zavod,
      stav === "ok" ? { stav: "nastaveno" } : { chyba: procNejde(stav, chyba) },
      formular,
      // Uložené nastavení se vrací ke svému oddílu; chyba zůstává nahoře,
      // kde je hláška vidět (DR15).
      stav === "ok" ? "#kdo-uvidi" : "",
    ),
  );
}

/** Telefon, který zůstal v autě. Posádka v lodi zůstává. */
export async function sledovaniAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const klic = Number(formular.get("klic") ?? 0);
  const sleduje = formular.get("sleduje") === "ano";

  const { stav, chyba } = await prepniSledovaniVRegate(serie, zavod, klic, sleduje);

  redirect(
    kam(
      serie,
      zavod,
      stav === "ok" ? { stav: sleduje ? "pripnuto" : "odepnuto" } : { chyba: procNejde(stav, chyba) },
      undefined,
      // Detail lodi zůstane otevřený (DR16): kotva vybírá loď v seznamu.
      /^\d+$/.test(String(formular.get("lod") ?? "")) ? `#lod-${formular.get("lod")}` : "",
    ),
  );
}

/**
 * Vydání zprávy na vývěsku regaty.
 *
 * <b>Pořadatel ji píše za chodu, často na vodě</b>, takže formulář nic
 * nevymýšlí: text, druh a volitelná lhůta. Rozhodnutí, co je ještě
 * platné, drží API — tady se jen posílá, co člověk napsal, a vrací se
 * jeho odpověď.
 */
export async function vydejZpravuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const text = String(formular.get("text") ?? "").trim();
  const druh = String(formular.get("druh") ?? "Informace") as DruhZpravy;
  const zadane = String(formular.get("platiHodin") ?? "").trim();

  if (!text) redirect(kam(serie, zavod, { chyba: "Zpráva bez textu nedává smysl." }));

  const platiHodin = zadane ? Number(zadane) : null;
  if (platiHodin !== null && (!Number.isFinite(platiHodin) || platiHodin <= 0))
    redirect(kam(serie, zavod, { chyba: "Platnost se zadává v hodinách, číslem." }));

  const { stav, chyba } = await vydejZpravu(serie, zavod, { text, druh, platiHodin });

  redirect(
    kam(serie, zavod, stav === "ok" ? { stav: "vydano" } : { chyba: procNejde(stav, chyba) }),
  );
}

/** Stažení je odvolání, ne smazání — řádek i historie zůstávají. */
export async function stahniZpravuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const id = Number(formular.get("id") ?? 0);

  const { stav, chyba } = await stahniZpravu(serie, zavod, id);

  redirect(
    kam(serie, zavod, stav === "ok" ? { stav: "stazeno" } : { chyba: procNejde(stav, chyba) }),
  );
}

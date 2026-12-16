"use server";

import { redirect } from "next/navigation";
import { NEJVIC_MB, nahrajObrazekDoTela } from "@/lib/fotky";
import { prepniStav, uloz, zaloz, type StavClanku } from "@/lib/clanky";
import { cestaClanku, regataZPole } from "@/lib/novinky-regaty";

/**
 * Zápisy z obrazovky blogu. Serverové akce, ne javascript v prohlížeči:
 * formulář odešle prohlížeč sám a token přitom nikam neputuje.
 *
 * Po zápisu se přesměrovává — vzor „POST, pak přesměruj". Bez něj by
 * obnovení stránky poslalo tentýž formulář znovu a článek by se založil
 * podruhé.
 */

/** Pole formuláře na vstup pro API. Prázdné je „nevyplněno", ne hodnota. */
function vstupZFormulare(formular: FormData) {
  const text = (klic: string) => String(formular.get(klic) ?? "").trim() || undefined;

  return {
    titulek: String(formular.get("titulek") ?? "").trim(),
    telo: String(formular.get("telo") ?? "").trim(),
    perex: text("perex"),
    autor: text("autor"),
    // Prázdná volba znamená celý ročník. `undefined`, ne prázdný řetězec —
    // ten by API přeložilo na regatu se jménem "" a nenašlo ji.
    zavod: text("zavod"),
    // Zaškrtnuté políčko znamená „vložil jsem to odjinud" — server text
    // vyčistí a uloží jako bloky. Nezaškrtnuté je prostý text jako doteď.
    format: formular.get("vlozene") ? ("Html" as const) : ("Text" as const),
    // Úvodník regaty. Nezaškrtnuté políčko se v `FormData` vůbec neposílá,
    // takže `false` tu musí stát výslovně — jinak by odškrtnutí neudělalo
    // nic a příznak by se nedal sundat.
    uvodnik: formular.get("uvodnik") === "ano",
  };
}

export async function zalozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const regata = regataZPole(formular.get("regata"));
  const vstup = vstupZFormulare(formular);

  if (!vstup.titulek) redirect(cestaClanku(serie, { regata }, { chyba: "Vyplň titulek.", kde: "novy" }));
  if (!vstup.telo) redirect(cestaClanku(serie, { regata }, { chyba: "Vyplň text článku.", kde: "novy" }));

  const { chyba, slug } = await zaloz(serie, vstup);
  if (chyba) redirect(cestaClanku(serie, { regata }, { chyba, kde: "novy" }));

  // Rovnou do úprav: po založení chce člověk psát dál, ne koukat na seznam.
  // Z okna regaty zpátky k ní (NA12), publikovat jde i odtamtud.
  redirect(cestaClanku(serie, regata ? { regata } : { slug }, { stav: "zalozeno" }));
}

export async function ulozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const slug = String(formular.get("slug") ?? "");

  const regata = regataZPole(formular.get("regata"));

  const chyba = await uloz(serie, slug, vstupZFormulare(formular));
  redirect(
    chyba
      ? cestaClanku(serie, { slug, regata }, { chyba })
      : cestaClanku(serie, regata ? { regata } : { slug }, { stav: "ulozeno" }),
  );
}

export async function stavAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const slug = String(formular.get("slug") ?? "");
  const stav = String(formular.get("stav") ?? "") as StavClanku;
  const regata = regataZPole(formular.get("regata"));
  // Odkud se klikalo: ze seznamu zpátky na seznam, z článku na článek —
  // z článku otevřeného u regaty do jejích Novinek.
  const naClanek = String(formular.get("zpet") ?? "") === "clanek" && !regata;

  const chyba = await prepniStav(serie, slug, stav);

  redirect(
    cestaClanku(serie, naClanek ? { slug } : { regata }, chyba ? { chyba } : { stav: "prepnuto", nastav: stav }),
  );
}

/**
 * Nahraje obrázek do těla článku. Nic nenahrazuje — v textu jich může být
 * víc; adresu si autor vloží do textu sám.
 *
 * Bez javascriptu, jako zbytek správy: soubor odešle prohlížeč obyčejným
 * formulářem a server webu ho předá API, kde projde přepočtem na WebP.
 */
export async function nahrajDoTelaAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const slug = String(formular.get("slug") ?? "");
  const regata = regataZPole(formular.get("regata"));
  const kamZpet = (zprava: Record<string, string>) => cestaClanku(serie, { slug, regata }, zprava);

  const soubor = formular.get("soubor");
  const autor = String(formular.get("autor") ?? "").trim();
  const popis = String(formular.get("popis") ?? "").trim() || undefined;
  // Zaškrtávátko posílá prohlížeč jen zaškrtnuté, s hodnotou „on".
  const souhlas = formular.get("souhlas") === "on";

  if (!(soubor instanceof File) || soubor.size === 0)
    redirect(kamZpet({ chyba: "Vyber soubor s fotkou." }));
  if (soubor.size > NEJVIC_MB * 1024 * 1024)
    redirect(kamZpet({ chyba: `Fotka může mít nejvýš ${NEJVIC_MB} MB.` }));
  if (!autor) redirect(kamZpet({ chyba: "Vyplň autora fotky." }));
  if (!souhlas) redirect(kamZpet({ chyba: "Bez potvrzeného souhlasu fotku nahrát nejde." }));

  const { chyba } = await nahrajObrazekDoTela(serie, slug, { soubor, autor, popis, souhlas });
  redirect(kamZpet(chyba ? { chyba } : { stav: "obrazek-nahran" }));
}

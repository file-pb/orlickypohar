"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  prepniStav,
  publikuj,
  uloz,
  zaloz,
  type StavZavodu,
  type Vyhodnoceni,
} from "@/lib/kalendar";
import { publikujRocnik } from "@/lib/rocnik";
import { ROZEPSANY } from "./rozepsany";

/**
 * Zápisy z obrazovky kalendáře. Serverové akce, ne javascript v prohlížeči:
 * formulář odešle prohlížeč sám a token přitom nikam neputuje.
 *
 * Po zápisu se přesměrovává — vzor „POST, pak přesměruj". Bez něj by
 * obnovení stránky poslalo tentýž formulář znovu a regata by se založila
 * podruhé.
 *
 * <b>Přesměrování drží tab.</b> Kdo spravuje komunitní akce, nemá se po
 * každém kliknutí ocitnout zpátky mezi koly poháru — formuláře proto nesou
 * pole `zpet`.
 */

const kam = (serie: string, zprava: Record<string, string | undefined>) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";
  return `/sprava/${encodeURIComponent(serie)}/kalendar${konec}`;
};

/** Tab, na který se po zápisu vrací: `akce`, nebo nic (pohár). */
const tab = (formular: FormData) =>
  String(formular.get("zpet") ?? "") === "akce" ? "akce" : undefined;

/** Pole formuláře na vstup pro API. Prázdné je „nevyplněno", ne hodnota. */
function vstupZFormulare(formular: FormData) {
  const text = (klic: string) => String(formular.get(klic) ?? "").trim() || undefined;

  // Číslo z formuláře. Prázdné pole je `undefined` (neměnit), nesmysl taky:
  // raději ať API nechá, co má, než aby dostalo `NaN`.
  const cislo = (klic: string) => {
    const zadano = text(klic);
    if (zadano === undefined) return undefined;
    const n = Number(zadano.replace(",", "."));
    return Number.isFinite(n) ? n : undefined;
  };

  return {
    nazev: String(formular.get("nazev") ?? "").trim(),
    datum: String(formular.get("datum") ?? "").trim(),
    // Prázdný konec znamená jednodenní závod. `undefined`, ne prázdný
    // řetězec — ten by API četlo jako neplatné datum.
    datumKonce: text("datumKonce"),
    typ: text("typ"),
    poradatel: text("poradatel"),
    // Jak se regata vyhodnocuje. Body do poháru to nemění — rozhoduje to
    // jen o tom, jestli se vyhlašuje i celkové pořadí napříč kategoriemi.
    vyhodnoceni: (text("vyhodnoceni") ?? "PoKategoriich") as Vyhodnoceni,
    // Počty do poháru. <b>Prázdné pole je „neměnit"</b>, ne nula: API je
    // bere jako nepovinná právě proto, aby úprava termínu nepřepsala
    // hodnoty, které do ročníku přišly importem.
    pocetSkrtu: cislo("pocetSkrtu"),
    koeficientDoSerie: cislo("koeficientDoSerie"),
    // Procesní děj je výběr se dvěma hodnotami, takže se posílá vždycky —
    // na rozdíl od počtů výš tu „neměnit" nepotřebujeme.
    procesniDej: text("procesniDej") === "ano",
    // Totéž co procesní děj: výběr se dvěma hodnotami, posílá se vždycky.
    poradatelZapisujeVysledky: text("poradatelZapisujeVysledky") === "ano",
    // Uznání pořadatelem, výchozí vypnuto (Filip, 4. 12. 2026).
    poradatelUznava: text("poradatelUznava") === "ano",
    // Druh platí jen při založení; úprava ho v API nemění.
    druh: tab(formular) === "akce" ? ("Akce" as const) : ("Pohar" as const),
  };
}

/** Pole, která formulář termínu nese a po chybě se mají vrátit. */
const POLE = [
  "nazev", "datum", "datumKonce", "typ", "poradatel", "vyhodnoceni", "pocetSkrtu",
  "koeficientDoSerie", "procesniDej", "poradatelZapisujeVysledky", "poradatelUznava",
];

/** Odmítnutý zápis si formulář zapamatuje, úspěšný ho zapomene. */
async function zapamatuj(serie: string, zavod: string, formular: FormData | null) {
  const jar = await cookies();
  if (!formular) {
    jar.delete(ROZEPSANY);
    return;
  }
  const pole = Object.fromEntries(POLE.map((k) => [k, String(formular.get(k) ?? "").slice(0, 200)]));
  jar.set(ROZEPSANY, JSON.stringify({ serie, zavod, pole }), {
    httpOnly: true, secure: true, sameSite: "lax", maxAge: 600,
  });
}

export async function zalozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const druh = tab(formular);
  const vstup = vstupZFormulare(formular);

  // `kde` drží zakládání otevřené, až se chyba vrátí na obrazovku: formulář
  // je od 16. 11. 2026 sbalený a bez téhle značky by se zavřel i s chybou,
  // kterou má člověk opravit. Rozlišit to podle `chyba` nejde — tu samou
  // hlásí i úprava termínu jiné regaty.
  const kdeZalozeni = { druh, kde: "zalozeni" };

  const chyba = !vstup.nazev
    ? "Vyplň název."
    : !vstup.datum
      ? "Vyplň termín."
      : await zaloz(serie, vstup);
  await zapamatuj(serie, "", chyba ? formular : null);
  redirect(
    kam(serie, chyba ? { chyba, ...kdeZalozeni } : { stav: "zalozeno", co: vstup.nazev, druh }),
  );
}

export async function ulozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const druh = tab(formular);
  const vstup = vstupZFormulare(formular);

  const chyba = !vstup.datum ? "Vyplň termín." : await uloz(serie, zavod, vstup);
  await zapamatuj(serie, zavod, chyba ? formular : null);
  // Po chybě zpátky k té regatě: formulář úpravy je u ní, ne nahoře.
  redirect(
    chyba
      ? `${kam(serie, { chyba, druh, kde: zavod })}#termin-${zavod}`
      : kam(serie, { stav: "ulozeno", co: vstup.nazev, druh }),
  );
}

export async function stavAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const stav = String(formular.get("stav") ?? "") as StavZavodu;
  const nazev = String(formular.get("nazev") ?? "");
  const druh = tab(formular);

  const chyba = await prepniStav(serie, zavod, stav);
  redirect(kam(serie, chyba ? { chyba, druh } : { stav: "prepnuto", co: nazev, nastav: stav, druh }));
}

export async function publikaceAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const nazev = String(formular.get("nazev") ?? "");
  const publikovano = String(formular.get("publikovano") ?? "") === "ano";
  const druh = tab(formular);

  const chyba = await publikuj(serie, zavod, publikovano);

  redirect(
    kam(serie, chyba ? { chyba, druh } : { stav: publikovano ? "venku" : "stazeno", co: nazev, druh }),
  );
}

/**
 * Publikace celého ročníku. Nepublikovaný ročník veřejné čtení nevydává
 * vůbec — ani jeho regaty a výsledky — takže je to jedno tlačítko
 * s velkým dosahem a stránka u něj říká, co udělá.
 */
export async function publikaceRocnikuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const publikovano = String(formular.get("publikovano") ?? "") === "ano";

  const chyba = await publikujRocnik(serie, publikovano);

  redirect(
    kam(serie, chyba ? { chyba } : { stav: publikovano ? "rocnikVenku" : "rocnikSkryty" }),
  );
}

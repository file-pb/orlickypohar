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
import { adresaOkna } from "@/app/sprava/useky-okna";
import { ROZEPSANY } from "./rozepsany";

/**
 * Zápisy z tabu Regaty: založení, termín, krok vpřed na řádku a zveřejnění
 * ročníku. Serverové akce, ne javascript v prohlížeči: formulář odešle
 * prohlížeč sám a token přitom nikam neputuje.
 *
 * Po zápisu se přesměrovává — vzor „POST, pak přesměruj". Bez něj by
 * obnovení stránky poslalo tentýž formulář znovu a regata by se založila
 * podruhé.
 *
 * <b>Vrací se na řádek, ne na začátek</b> (konzilium nad navigací ročníku,
 * 10. 12. 2026; postaveno 11. 12. 2026, kdy se Kalendář rozpustil
 * v Regatách). V lednu se potvrzuje osm termínů po sobě; návrat nahoru po
 * každém z nich by znamenal osmkrát hledat, kde člověk stál. `kde` nese
 * slug regaty a stránka u ní ukáže hlášku, kotva k ní doskočí
 * (`KotvaPoNavigaci` v layoutu správy, i po měkké navigaci).
 *
 * <b>Pole `zpet=akce` se nesmí ztratit</b>: podle něj se nová akce zakládá
 * jako komunitní, ne jako regata poháru (rizika, *Co se při stavbě
 * zapomene první*), a po zápisu se otevře oddíl komunitních akcí.
 *
 * <b>Pole `okno`</b> nese formulář termínu z paty okna regaty (odjetá
 * a zrušená regata, H1). Po zápisu se pak vrací tam, ne do seznamu.
 */

type Zprava = Record<string, string | undefined>;

const kam = (serie: string, zprava: Zprava, kotva?: string) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";
  return `/sprava/${encodeURIComponent(serie)}/regaty${konec}${kotva ? `#${kotva}` : ""}`;
};

/** Oddíl, který se po zápisu otevře: `akce`, nebo nic (pohár). */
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
    // Důvod přesunu jde jen do upozornění o přesunu (R46); bez přesunu ho
    // API nečte a neukládá.
    duvodPresunu: text("duvodPresunu"),
    // Druh platí jen při založení; úprava ho v API nemění.
    druh: tab(formular) === "akce" ? ("Akce" as const) : ("Pohar" as const),
  };
}

/** Pole, která formulář termínu nese a po chybě se mají vrátit. */
const POLE = [
  "nazev", "datum", "datumKonce", "typ", "poradatel", "vyhodnoceni", "pocetSkrtu",
  "koeficientDoSerie", "procesniDej", "poradatelZapisujeVysledky", "poradatelUznava", "duvodPresunu",
];

/**
 * Odmítnutý zápis si formulář zapamatuje, úspěšný ho zapomene. Hláška jde
 * do cookie s ním: pata okna regaty ji ukáže u formuláře, kam kotva doskočí,
 * ne jen nahoře pod nadpisem.
 */
async function zapamatuj(serie: string, zavod: string, formular: FormData | null, chyba?: string) {
  const jar = await cookies();
  if (!formular) {
    jar.delete(ROZEPSANY);
    return;
  }
  const pole = Object.fromEntries(POLE.map((k) => [k, String(formular.get(k) ?? "").slice(0, 200)]));
  jar.set(ROZEPSANY, JSON.stringify({ serie, zavod, pole, chyba: chyba?.slice(0, 300) }), {
    httpOnly: true, secure: true, sameSite: "lax", maxAge: 600,
  });
}

export async function zalozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const druh = tab(formular);
  const vstup = vstupZFormulare(formular);

  // `kde` drží zakládání otevřené, až se chyba vrátí na obrazovku: formulář
  // je sbalený a bez téhle značky by se zavřel i s chybou, kterou má člověk
  // opravit. Rozlišit to podle `chyba` nejde — tu samou hlásí i úprava
  // termínu jiné regaty.
  const chyba = !vstup.nazev
    ? "Vyplň název."
    : !vstup.datum
      ? "Vyplň termín."
      : await zaloz(serie, vstup);
  await zapamatuj(serie, "", chyba ? formular : null, chyba ?? undefined);
  redirect(
    chyba
      ? kam(serie, { chyba, druh, kde: "zalozeni" }, druh ? "akce" : "nova-regata")
      : kam(serie, { stav: "zalozeno", co: vstup.nazev, druh }, druh ? "akce" : undefined),
  );
}

export async function ulozAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const druh = tab(formular);
  const okno = String(formular.get("okno") ?? "");
  const vstup = vstupZFormulare(formular);

  const chyba = !vstup.datum ? "Vyplň termín." : await uloz(serie, zavod, vstup);
  await zapamatuj(serie, zavod, chyba ? formular : null, chyba ?? undefined);

  // Z paty okna regaty zpátky do okna, k oddílu „Stav regaty".
  if (okno) {
    const zpatky = adresaOkna(serie, zavod, okno);
    redirect(
      chyba
        ? `${zpatky}?${new URLSearchParams({ chyba, regata: "termin" })}#stav-regaty`
        : `${zpatky}?regata=ulozeno#stav-regaty`,
    );
  }

  // Po chybě i po úspěchu zpátky k té regatě: formulář úpravy je u ní.
  redirect(
    chyba
      ? kam(serie, { chyba, druh, kde: zavod }, `termin-${zavod}`)
      : kam(serie, { stav: "ulozeno", co: vstup.nazev, druh, kde: zavod }, zavod),
  );
}

export async function stavAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const stav = String(formular.get("stav") ?? "") as StavZavodu;
  const nazev = String(formular.get("nazev") ?? "");
  const druh = tab(formular);

  const chyba = await prepniStav(serie, zavod, stav);
  redirect(
    kam(
      serie,
      chyba ? { chyba, druh, kde: zavod } : { stav: "prepnuto", co: nazev, nastav: stav, druh, kde: zavod },
      zavod,
    ),
  );
}

export async function publikaceAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const nazev = String(formular.get("nazev") ?? "");
  const publikovano = String(formular.get("publikovano") ?? "") === "ano";
  const druh = tab(formular);

  const chyba = await publikuj(serie, zavod, publikovano);

  redirect(
    kam(
      serie,
      chyba
        ? { chyba, druh, kde: zavod }
        : { stav: publikovano ? "venku" : "stazeno", co: nazev, druh, kde: zavod },
      zavod,
    ),
  );
}

/**
 * Publikace celého ročníku. Nepublikovaný ročník veřejné čtení nevydává
 * vůbec — ani jeho regaty a výsledky — takže je to jedno tlačítko
 * s velkým dosahem a stránka u něj říká, co udělá. Vrací se do patky tabu,
 * kde tlačítko stojí.
 */
export async function publikaceRocnikuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const publikovano = String(formular.get("publikovano") ?? "") === "ano";

  const chyba = await publikujRocnik(serie, publikovano);

  redirect(
    kam(
      serie,
      chyba ? { chyba, kde: "rocnik" } : { stav: publikovano ? "rocnikVenku" : "rocnikSkryty", kde: "rocnik" },
      "rocnik",
    ),
  );
}

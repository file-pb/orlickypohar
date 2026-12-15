"use server";

import { redirect } from "next/navigation";
import {
  prepniStav,
  zapisProtest,
  type KodVysledku,
  pridejRozjizdku,
  nastavOrientacniStart,
  zaradDoPoharu,
  zkratLhutu,
  type StavVysledku,
} from "@/lib/vysledky";
import { okamzikZMistniho } from "@/lib/cas-praha";
import { uznej, vezmiZpet, zapisPoznamku, type RevizeRozjizdky } from "@/lib/uznani";
import { klonujTrat, nactiTrate, odvazTrat, posunTrat, priradTrat, zalozDalsiTrat } from "@/lib/trat";

/**
 * Zápisy z obrazovky výsledků. Serverové akce, ne javascript v prohlížeči:
 * formulář odešle prohlížeč sám a token přitom nikam neputuje.
 *
 * Po zápisu se přesměrovává — vzor „POST, pak přesměruj". Bez něj by
 * obnovení stránky poslalo tentýž posun znovu.
 */

const kam = (serie: string, zavod: string, zprava: Record<string, string | undefined>) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";

  return `/sprava/${encodeURIComponent(serie)}/vysledky/${encodeURIComponent(zavod)}${konec}`;
};

/**
 * Zpátky do Dne regaty: brána uznání i zápis protestu bydlí v kroku 13
 * (Filip, 10. 12. 2026).
 */
const kamDen = (serie: string, zavod: string, zprava: Record<string, string | undefined>) =>
  kam(serie, zavod, zprava).replace(`/vysledky/${encodeURIComponent(zavod)}`, `/zavod/${encodeURIComponent(zavod)}`);

/**
 * Zpátky na kartu rozjížďky, které se úkon týkal. Hláška se ukáže v ní
 * a stránka neodskočí nahoru (Filip, 7. 12. 2026).
 */
const naKartu = (serie: string, zavod: string, cislo: number, zprava: Record<string, string | undefined>) =>
  cislo > 0
    ? `${kam(serie, zavod, { ...zprava, cislo: String(cislo) })}#rozjizdka-${cislo}`
    : kam(serie, zavod, zprava);

export async function stavAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const stav = String(formular.get("stav") ?? "") as StavVysledku;
  const napsany = String(formular.get("duvod") ?? "").trim() || undefined;
  // Náprava zrušením rozjížďky (ZPJ 61.4(c), R13): rozhodnutí komise po
  // projednání, ne zrušení na vodě. Pozná se z důvodu, který jde do
  // zápisu, do zprávy posádkám i do záznamu „kdo co udělal".
  const duvod =
    napsany && stav === "Eliminovano" && formular.get("naprava") ? `Náprava (ZPJ 61.4(c)): ${napsany}` : napsany;

  // Důvod chce jen vrácení k revizi. Kontroluje to i API, ale bez téhle
  // odbočky by se tlačítko odeslalo a vrátilo hlášku z druhé strany drátu —
  // a rozepsaný důvod by se cestou ztratil.
  if (stav === "KRevizi" && !duvod)
    redirect(naKartu(serie, zavod, cislo, { chyba: "Napiš, co je špatně.", revize: String(cislo) }));

  // Zrušená se vrací jen ze dvou důvodů (VY6); prázdnou volbu odmítne API.
  const volba = formular.get("vraceni");
  const vraceni = volba === "OmylVZapisu" || volba === "RozhodlaKomise" ? volba : undefined;

  const chyba = await prepniStav(serie, zavod, cislo, stav, duvod, vraceni);

  redirect(
    naKartu(serie, zavod, cislo, chyba ? { chyba } : { stav: "prepnuto", nastav: stav, ze: String(formular.get("ze") ?? "") }),
  );
}

/**
 * <b>Zapsat rozhodnutí protestu</b> (ZAVER uznání, bod 3; maketa řízení
 * rozjížděk 7. 12. 2026). Formulář nese u každé lodi vlastní volbu
 * `kod-{přihláška}`; prázdná znamená „beze změny". Server uloží jen
 * vybrané lodě a označí je kladívkem.
 */
export async function protestAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const revize = Number(formular.get("revize") ?? 0);
  const pravidlo = String(formular.get("pravidlo") ?? "").trim() || null;

  // „Zprostena" není kód: zproštění viny (ZPJ 43.1(a)) jde do API jako
  // rozhodnutí bez kódu, pravidlo doplní server, když ho komise nenapíše.
  const lode: { prihlaskaId: number; kod: KodVysledku | null; pravidlo: string | null }[] = [];
  for (const [klic, hodnota] of formular.entries()) {
    const m = /^kod-(\d+)$/.exec(klic);
    if (m && typeof hodnota === "string" && hodnota)
      lode.push({
        prihlaskaId: Number(m[1]),
        kod: hodnota === "Zprostena" ? null : (hodnota as KodVysledku),
        pravidlo,
      });
  }

  const zpet = (zprava: Record<string, string>) => `${kamDen(serie, zavod, zprava)}#protest`;
  if (lode.length === 0) redirect(zpet({ chyba: "Vyber aspoň u jedné lodi, co komise rozhodla.", protest: String(cislo) }));

  const chyba = await zapisProtest(serie, zavod, cislo, lode, revize);
  if (chyba) redirect(zpet({ chyba, protest: String(cislo) }));

  redirect(`${kamDen(serie, zavod, { stav: "protest", cislo: String(cislo) })}#uznani`);
}

/**
 * Uznání výsledků regaty — druhé klepnutí ze souhrnu.
 *
 * <b>Otisk jde zpátky beze změny</b>: je to to, co rozhodčí v souhrnu
 * viděl. Při 409 se ukáže věta, která rozjížďka se změnila, a nový souhrn.
 * Důvod zkrácení je předvyplněný; „Jiný důvod…" ho nahradí textem z pole.
 */
export async function uznejAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const zkratit = formular.get("zkratit") === "ano";

  let otisk: RevizeRozjizdky[] = [];
  try {
    otisk = JSON.parse(String(formular.get("otisk") ?? "[]")) as RevizeRozjizdky[];
  } catch {
    redirect(kamDen(serie, zavod, { chyba: "Souhrn se nedal přečíst. Načti ho znovu.", uznat: "souhrn" }));
  }

  let duvod: string | undefined;
  if (zkratit) {
    duvod =
      formular.get("volba") === "jiny"
        ? String(formular.get("jinyDuvod") ?? "").trim()
        : String(formular.get("predvyplneny") ?? "").trim();
    if (!duvod)
      redirect(kamDen(serie, zavod, { chyba: "Napiš, proč se lhůta zkracuje.", uznat: "souhrn", jiny: "ano" }));
  }

  const { chyba, konflikt } = await uznej(serie, zavod, otisk, duvod);
  if (chyba) redirect(kamDen(serie, zavod, { chyba, uznat: konflikt ? "souhrn" : undefined }));

  redirect(kamDen(serie, zavod, { stav: "uznano" }));
}

/** Vzetí uznání zpět. Povinný důvod hlídá i server. */
export async function vezmiZpetAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const duvod = String(formular.get("duvod") ?? "").trim();

  if (!duvod) redirect(kamDen(serie, zavod, { chyba: "Napiš, proč se uznání bere zpět.", zpet: "ano" }));

  const { chyba } = await vezmiZpet(serie, zavod, duvod);
  redirect(kamDen(serie, zavod, chyba ? { chyba, zpet: "ano" } : { stav: "vzatoZpet" }));
}

/**
 * Věta pro veřejnost u předběžných výsledků (Z4): zapsat, změnit, nebo
 * smazat. Nepovinná, takže prázdné pole není chyba — je to smazání.
 */
export async function poznamkaAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const smazat = formular.get("smazat") === "ano";
  const poznamka = smazat ? "" : String(formular.get("poznamka") ?? "").trim();

  const { chyba } = await zapisPoznamku(serie, zavod, poznamka);
  redirect(kamDen(serie, zavod, chyba ? { chyba } : { stav: poznamka ? "poznamka" : "poznamkaSmazana" }));
}

/**
 * Zkrácení protestní lhůty. <b>Důvod je povinný</b> — bez něj je to
 * nedoložené zkrácení lhůty, kterou mají závodníci z pravidel
 * (ZPJ 60.3(b)), a právě proto se zapisuje kdo, kdy a proč.
 *
 * Prázdný čas znamená „končí hned": server dosadí přítomnost. Jinak se
 * místní zápis z `datetime-local` přeloží na okamžik v čase Orlíku —
 * bez toho by „18:30" znamenalo 18:30 UTC, tedy o hodinu až dvě později,
 * než rozhodčí myslel.
 */
export async function zkraceniLhutyAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const duvod = String(formular.get("duvod") ?? "").trim();
  const mistni = String(formular.get("do") ?? "").trim();

  // Stejná odbočka jako u revize: kdyby se na prázdný důvod přišlo až
  // z druhé strany drátu, rozepsaný text by se cestou ztratil.
  if (!duvod)
    redirect(kam(serie, zavod, { chyba: "Napiš, proč se lhůta zkracuje.", lhuta: String(cislo) }));

  // <b>Neplatný zápis se nedosazuje na „hned"</b>: prázdné pole je pokyn,
  // rozbitý tvar je nedorozumění, a zkrátit lhůtu omylem na přítomnost by
  // bylo horší než nic neudělat.
  const doKdy = mistni ? okamzikZMistniho(mistni) : null;
  if (mistni && !doKdy)
    redirect(kam(serie, zavod, { chyba: "Času nerozumím. Zkus to znovu.", lhuta: String(cislo) }));

  const chyba = await zkratLhutu(serie, zavod, cislo, doKdy, duvod);

  redirect(
    kam(
      serie,
      zavod,
      chyba ? { chyba, lhuta: String(cislo) } : { stav: "lhutaZkracena", cislo: String(cislo) },
    ),
  );
}

/** Nová rozjížďka jde rovnou na svůj zápis — kvůli tomu se přidává. */
export async function pridejRozjizdkuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  // Zaškrtávátko neodeslané = odškrtnuté. Výchozí je zaškrtnuté.
  const doSerie = formular.get("doSerie") === "ano";
  // Na vodě se jde rovnou do cílové obrazovky, doma na formulář z papíru.
  // *Připravit* rozjížďku jen založí s orientačním časem a nechá ji na
  // kartě: start pak řídí appka (Filip, 10. 12. 2026).
  const cil = formular.get("kam") === "cil";
  const pripravit = formular.get("kam") === "pripravit";
  const orientacni = pripravit ? okamzikZMistniho(String(formular.get("orientacni") ?? "")) : null;

  const vysledek = await pridejRozjizdku(serie, zavod, doSerie, orientacni);

  if ("chyba" in vysledek) redirect(kam(serie, zavod, { chyba: vysledek.chyba }));

  if (pripravit)
    redirect(naKartu(serie, zavod, vysledek.cislo, { stav: orientacni ? "pripravena" : "pripravenaBezCasu" }));

  const zaklad = `/sprava/${encodeURIComponent(serie)}/vysledky/${encodeURIComponent(zavod)}/${vysledek.cislo}`;
  redirect(cil ? `${zaklad}/cil` : `${zaklad}?stav=nova`);
}

/**
 * Orientační čas startu: zpřesnění, nebo smazání prázdným polem. Jen
 * informace pro posádky; API ho po startu odmítne.
 */
export async function orientacniStartAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const smazat = formular.get("smazat") === "ano";
  const zadany = String(formular.get("orientacni") ?? "");
  const okamzik = smazat ? null : okamzikZMistniho(zadany);

  if (!smazat && !okamzik)
    redirect(naKartu(serie, zavod, cislo, { chyba: "Vyplň den a čas, kdy se zhruba začne." }));

  const chyba = await nastavOrientacniStart(serie, zavod, cislo, okamzik);
  redirect(naKartu(serie, zavod, cislo, chyba ? { chyba } : { stav: okamzik ? "orientacni" : "orientacniSmazan" }));
}

export async function poharAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const doSerie = String(formular.get("doSerie") ?? "") === "ano";

  const chyba = await zaradDoPoharu(serie, zavod, cislo, doSerie);

  redirect(
    naKartu(serie, zavod, cislo, chyba ? { chyba } : { stav: doSerie ? "vPoharu" : "mimoPohar" }),
  );
}

/**
 * Přiřadí rozjížďce postavenou trať.
 *
 * <b>Patří to sem, ne k bójím</b> (Filip, 15. 10. 2026: *„tady bych
 * umožnil rozjížďce možnost vybrat z postavených tratí, nebo se
 * prokliknout na editor nové trati"*). Rozjížďka vzniká pod výsledky,
 * takže i vazba na trať patří k ní; obrazovka stavby o ní jen říká.
 *
 * <b>Přiřadit, nebo naklonovat, rozhoduje server.</b> Volná trať se
 * přiřadí; trať, která už nějaké rozjížďce patří, se naklonuje —
 * odebrat ji té původní by přepsalo, podle čeho se jelo. Obrazovka to
 * nehádá, posílá jen id a číslo.
 */
export async function tratRozjizdceAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const trat = Number(formular.get("trat") ?? 0);

  if (!Number.isInteger(cislo) || cislo <= 0 || !Number.isInteger(trat) || trat <= 0)
    redirect(kam(serie, zavod, { chyba: "Vyber, která trať se pojede." }));

  const trate = await nactiTrate(serie, zavod);
  // Výpadek čtení není „taková trať tu není" — ta hláška by poslala
  // pořadatele hledat chybu v tom, co vybral.
  if (trate === null)
    redirect(kam(serie, zavod, { chyba: "Seznam tratí se teď nepodařilo načíst. Zkus to prosím znovu." }));

  const vybrana = trate.find((t) => t.id === trat);
  if (!vybrana) redirect(kam(serie, zavod, { chyba: "Taková trať u téhle regaty není." }));

  // Klon začíná jako hotová: je to tvrzení stavitele, že stojí totéž co
  // minule. Přijmout ji smí jen rozhodčí, a to na obrazovce trati.
  const chyba = vybrana.jdePriradit
    ? await priradTrat(serie, zavod, trat, cislo)
    : await klonujTrat(serie, zavod, trat, cislo, "Hotovo");

  redirect(naKartu(serie, zavod, cislo, chyba ? { chyba } : { stav: "trat-prirazena" }));
}

/**
 * Odpojí trať od rozjížďky (Filip, 15. 10. 2026: *„take možnost ji
 * odepnout z rozjížďky… jakmile je rozjížďka odjetá, trať nepůjde
 * odepnout"*).
 *
 * <b>Odjetou hlídá server</b>, obrazovka ji jen nenabízí. Dvě místa,
 * která o témže rozhodují zvlášť, se dřív nebo později rozejdou.
 */
export async function odpojTratAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const trat = Number(formular.get("trat") ?? 0);
  const cislo = Number(formular.get("cislo") ?? 0);
  const potvrzeno = String(formular.get("potvrzeno") ?? "") === "ano";
  if (!trat) redirect(naKartu(serie, zavod, cislo, { chyba: "Kterou trať odpojit?" }));

  const { chyba, potvrdit } = await odvazTrat(serie, zavod, trat, potvrzeno);
  if (!chyba) redirect(naKartu(serie, zavod, cislo, { stav: "trat-odpojena" }));

  // Server se ptá, ne odmítá: dřív to obrazovka hlásila jako chybu
  // a uživatel neměl jak odpovědět.
  redirect(naKartu(serie, zavod, cislo, potvrdit ? { potvrdit: String(trat), chyba } : { chyba }));
}

/**
 * Založí rozjížďce novou prázdnou trať a odejde ji stavět.
 *
 * <b>Založit a přiřadit v jednom</b>: trať bez vazby by se musela
 * přiřazovat zvlášť a právě ten krok navíc byl na přiřazování
 * matoucí.
 */
export async function novaTratAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  if (!cislo) redirect(kam(serie, zavod, { chyba: "Pro kterou rozjížďku?" }));

  const chyba = await zalozDalsiTrat(serie, zavod);
  if (chyba) redirect(naKartu(serie, zavod, cislo, { chyba }));

  // `null` je výpadek čtení, ne „žádné tratě" — rozlišuje to `nactiTrate`.
  const trate = await nactiTrate(serie, zavod);
  if (!trate) redirect(kam(serie, zavod, { chyba: "Tratě se teď nedaří načíst. Zkus to za chvíli." }));

  const prazdna = trate.find((t) => t.cisloRozjizdky === null && t.pocetPrvku === 0);
  if (!prazdna) redirect(kam(serie, zavod, { chyba: "Prázdná trať se nenašla." }));

  const potiz = await priradTrat(serie, zavod, prazdna.id, cislo);
  if (potiz) redirect(naKartu(serie, zavod, cislo, { chyba: potiz }));

  // Rovnou na stavbu: kdo zakládá trať, jde ji postavit.
  redirect(`/sprava/${encodeURIComponent(serie)}/boje/${encodeURIComponent(zavod)}?trat=${prazdna.id}`);
}

/**
 * Rozhodčí přijme trať rozjížďky, nebo ji vrátí stavitelům — <b>rovnou
 * od rozjížďky</b> (Filip, 15. 10. 2026: *„je-li vybrána a připojena,
 * tak musí umožnit její schválení nebo zadání k přepracování"*).
 * Chodit kvůli tomu na obrazovku bójí znamenalo odejít od zápisu.
 */
export async function stavTratiURozjizdkyAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const trat = Number(formular.get("trat") ?? 0);
  const cislo = Number(formular.get("cislo") ?? 0);
  const krok = String(formular.get("krok") ?? "");
  const duvod = String(formular.get("duvod") ?? "").trim();

  if (!trat) redirect(naKartu(serie, zavod, cislo, { chyba: "Které trati?" }));
  if (krok !== "prijeti" && krok !== "vraceni")
    redirect(naKartu(serie, zavod, cislo, { chyba: "Neznámý krok se stavem trati." }));

  // Novou trať tudy založit nejde: odsud se jen přijímá a vrací.
  const { chyba } = await posunTrat(serie, zavod, krok, duvod || undefined, trat);
  redirect(naKartu(serie, zavod, cislo, chyba ? { chyba } : { stav: `trat-${krok}` }));
}

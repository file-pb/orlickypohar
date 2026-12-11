import { tokenZeSezeni } from "@/lib/oidc";
import type { Stav } from "@/lib/sprava";
import type { components } from "./schema";

/**
 * Jak dlouho se čeká na API, než se to vzdá.
 *
 * <b>Bez limitu se čeká navždy</b>, a na vodě to vypadá jako zamrzlá
 * obrazovka: tlačítko zůstane na „Zapisuji…" a nikdo se nedozví, že se
 * nic neděje (Filip, 11. 10. 2026: *„zapisování startu z mapy po
 * přiřazení bodu zamrzne"*). Patnáct sekund je stejná mez jako
 * u radaru a větru — přes mobilní signál u přehrady je to dost
 * i na pomalé spojení.
 */
export const CEKAT_MS = 15_000;

/**
 * Proč volání selhalo, slovy. <b>Vypršení se pozná od nedostupnosti</b>:
 * „nedaří se zavolat" u pomalého API lže a pořadatel u vody pak neví,
 * jestli to má zkusit znovu, nebo jestli se zápis možná povedl.
 */
function duvodSelhani(chyba: unknown): string {
  const jmeno = chyba instanceof Error ? chyba.name : "";
  return jmeno === "TimeoutError" || jmeno === "AbortError"
    ? `Server neodpověděl do ${Math.round(CEKAT_MS / 1000)} s. Zkus to znovu.`
    : "Server teď neodpovídá. Zkus to znovu.";
}

export type BarvaBoje = components["schemas"]["BarvaBoje"];
export type TvarBoje = components["schemas"]["TvarBoje"];
/** Čím je značka značená — bóje, znak dráhy, plavidlo, objekt na břehu. */
export type DruhZnaceni = components["schemas"]["DruhZnaceni"];

/**
 * Bóje na trati — pípnutí polohy, přenastavení a sebrání.
 *
 * <b>Pípá ten, kdo bóji staví</b>, a nikdo jiný nemá přesnější polohu
 * (plán, oddíl *Trať staví pořadatel, pípnutím u bóje*). Proto je to
 * jediná obrazovka správy, která potřebuje javascript: polohu umí dát
 * jen prohlížeč.
 *
 * <b>Nic se nepřepisuje.</b> Přenastavení je nový záznam a ten starý se
 * označí za nahrazený; sebrání je razítko, ne smazání. Trasa lodi z té
 * doby se jinak nedá přečíst — vztahuje se k trati tak, jak stála tehdy.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

export type Boje = components["schemas"]["BojeDto"];
export type ZdrojPolohy = components["schemas"]["ZdrojPolohy"];
export type Obrazek = components["schemas"]["ObrazekDto"];

/** Jak se zdroj polohy jmenuje na obrazovce. */
export const NAZVY_ZDROJU: Record<ZdrojPolohy, string> = {
  Telefon: "pípnuto u bóje",
  Mapa: "z mapy",
  Qr: "z QR kódu",
};

/**
 * Tytéž hranice jako v `Pipnuti` v API. Hlídají se i tady, aby člověk
 * dostal odpověď hned u tlačítka a neposílalo se, co API stejně odmítne.
 * Zdroj pravdy zůstává server; tohle je jen předstih.
 */
export const NEJHORSI_PRESNOST_M = 100;

/** Tatáž délka jako `Pipnuti.NazevNejvic` v API. */
export const NAZEV_NEJVIC = 60;

/** Tatáž délka jako `Pipnuti.PopisNejvic` v API. */
export const POPIS_NEJVIC = 200;

const cesta = (serie: string, zavod: string) =>
  `${API}/sprava/serie/${encodeURIComponent(serie)}/zastavky/${encodeURIComponent(zavod)}/boje`;

/** Hláška, když se do cesty má složit něco, co číslo bóje být nemůže. */
const SPATNE_CISLO = "Tohle není platné číslo bóje.";

/**
 * Číslo bóje jako kus cesty. <b>Ověřuje se tady, u odchozího
 * požadavku</b>, ačkoliv každá serverová akce tutéž podmínku hlídá už
 * dřív, aby člověk dostal hlášku u tlačítka.
 *
 * <b>Proč dvakrát:</b> `boje: number` je slib překladače, ne záruka za
 * běhu — hodnota přitéká z formuláře přes `Number(…)`, takže se sem může
 * dostat `NaN`, `Infinity` i desetinné číslo, a příští volající téhle
 * funkce o kontrole v akci nemusí vědět. Je to jedna podmínka na jednom
 * řádku; rozejít se nemá jak. (CodeQL `js/request-forgery`, 14. 11. 2026.)
 */
function cisloBoje(boje: number): string | null {
  return Number.isSafeInteger(boje) && boje > 0 ? String(boje) : null;
}

/**
 * Cesta k jedné bóji. <b>Kóduje se každý kus, který přišel zvenčí</b> —
 * i ten, o kterém `cisloBoje` právě rozhodla, že je to číslice. Výjimka
 * „tohle je přece číslo" je přesně to místo, kde se příště udělá chyba,
 * a u číslic `encodeURIComponent` stejně nic nemění.
 *
 * Je to zároveň jediné, co uzná skener: `Number.isSafeInteger` jako
 * bariéru nebere a `js/request-forgery` hlásil dál (ověřeno na větvi
 * 15. 11. 2026, pull request 543). Kódování kusu cesty je pro něj
 * sanitizace — proto `serie` ani `zavod` nikdy nehlásil.
 */
const cestaBoje = (serie: string, zavod: string, boje: string) =>
  `${cesta(serie, zavod)}/${encodeURIComponent(boje)}`;

async function hlaska(odpoved: Response) {
  try {
    const telo = (await odpoved.json()) as { error?: string };
    if (telo?.error) return telo.error;
  } catch {
    // Tělo nemusí být JSON — 401 z ověřování ho nemá vůbec.
  }

  if (odpoved.status === 401) return "Přihlášení vypršelo. Přihlas se prosím znovu.";
  if (odpoved.status === 403) return "Bóje smí stavět pořadatel téhle regaty nebo rozhodčí ročníku.";
  if (odpoved.status === 404) return "Tahle regata neexistuje.";
  return `Nepovedlo se (chyba ${odpoved.status}). Zkus to znovu.`;
}

async function nacti(
  serie: string,
  zavod: string,
  historie: boolean,
): Promise<{ stav: Stav; data?: Boje[] }> {
  const t = await tokenZeSezeni();
  if (!t) return { stav: "neprihlasen" };

  const adresa = historie ? `${cesta(serie, zavod)}?historie=true` : cesta(serie, zavod);

  let odpoved: Response;
  try {
    odpoved = await fetch(adresa, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
  } catch {
    return { stav: "vypadek" };
  }

  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (odpoved.status === 404) return { stav: "neni" };
  if (!odpoved.ok) return { stav: "vypadek" };

  return { stav: "ok", data: (await odpoved.json()) as Boje[] };
}

/** Jedna bóje z historie a čím skončila. */
export type Byvala = { boje: Boje; proc: "sebraná" | "přenastavená" };

/**
 * Trať a historie k ní.
 *
 * <b>Čte se dvakrát a je to schválně.</b> `BojeDto` nese jen `sebrana`,
 * takže přenastavený záznam se v odpovědi nepozná od platného — vypadá
 * stejně, jen stojí v řazení za ním. Historie se proto spočítá rozdílem
 * dvou seznamů: co je v `historie=true` a není v platných, už neplatí.
 * Kdyby DTO neslo i „nahrazená", stačilo by jedno čtení; dokud ho nenese,
 * je tohle jediný způsob, jak **nelhat** o tom, co na trati stojí.
 *
 * Bóje sebraná i přenastavená zároveň se vypíše jako sebraná — DTO víc
 * neřekne a je to ten vzácnější případ.
 */
export async function nactiTrat(
  serie: string,
  zavod: string,
): Promise<{ stav: Stav; trat?: Boje[]; byvale?: Byvala[] }> {
  const platne = await nacti(serie, zavod, false);
  if (platne.stav !== "ok" || !platne.data) return { stav: platne.stav };

  const vse = await nacti(serie, zavod, true);
  // Výpadek druhého čtení trať nezahodí: bez historie se obrazovka obejde.
  if (vse.stav !== "ok" || !vse.data) return { stav: "ok", trat: platne.data, byvale: [] };

  const stoji = new Set(platne.data.map((b) => b.id));
  const byvale: Byvala[] = vse.data
    .filter((b) => !stoji.has(b.id))
    .map((boje) => ({ boje, proc: boje.sebrana ? "sebraná" : "přenastavená" }));

  return { stav: "ok", trat: platne.data, byvale };
}

/** Vrací chybu k zobrazení, nebo `null`, když se pípnutí povedlo. */
export async function pipni(
  serie: string,
  zavod: string,
  vstup: {
    nazev: string;
    poradi: number;
    sirka: number;
    delka: number;
    presnostM: number | null;
    nahrazujeId: number | null;
    tratId?: number | null;
    zdroj?: ZdrojPolohy;
    barva?: BarvaBoje;
    tvar?: TvarBoje;
    znaceni?: DruhZnaceni;
    popis?: string;
  },
): Promise<{ chyba: string | null; boje: Boje | null }> {
  const t = await tokenZeSezeni();
  if (!t) return { chyba: "Přihlášení vypršelo. Přihlas se prosím znovu.", boje: null };

  try {
    const odpoved = await fetch(cesta(serie, zavod), {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(vstup),
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    // Vrací se i zapsaná bóje: průvodce stavbou z ní potřebuje `id`, aby
    // z pípnutých bodů hned složil prvek.
    if (!odpoved.ok) return { chyba: await hlaska(odpoved), boje: null };
    return { chyba: null, boje: (await odpoved.json()) as Boje };
  } catch (e) {
    return { chyba: duvodSelhani(e), boje: null };
  }
}

/** Tratě, které po přesunu bóje ještě stojí na její staré poloze. */
export type KlonyNaStareBoji = components["schemas"]["KlonyNaStareBojiDto"];
export type TratNaStareBoji = components["schemas"]["TratNaStareBojiDto"];

/**
 * <b>Nejeté rozjížďky na staré poloze bóje</b> (Filip, 11. 12. 2026).
 * `boje` je ta stará, přenastavená. Podklad pro otázku „přesunout i
 * tam?" hned po přesunu; když se nedá přečíst, otázka se nepoloží.
 */
export async function nactiKlony(
  serie: string,
  zavod: string,
  boje: number,
): Promise<KlonyNaStareBoji | null> {
  const t = await tokenZeSezeni();
  const c = cisloBoje(boje);
  if (!t || !c) return null;

  try {
    const odpoved = await fetch(`${cestaBoje(serie, zavod, c)}/klony`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    if (!odpoved.ok) return null;
    return (await odpoved.json()) as KlonyNaStareBoji;
  } catch {
    return null;
  }
}

/** Vybrané tratě převezmou přesun bóje. Vrací chybu, nebo počet přepojených. */
export async function prepojKlony(
  serie: string,
  zavod: string,
  boje: number,
  trate: number[],
): Promise<{ chyba: string | null; pocet: number }> {
  const t = await tokenZeSezeni();
  if (!t) return { chyba: "Přihlášení vypršelo. Přihlas se prosím znovu.", pocet: 0 };
  const c = cisloBoje(boje);
  if (!c) return { chyba: SPATNE_CISLO, pocet: 0 };

  try {
    const odpoved = await fetch(`${cestaBoje(serie, zavod, c)}/prepoj`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${t}`,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ trate }),
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    if (!odpoved.ok) return { chyba: await hlaska(odpoved), pocet: 0 };
    const telo = (await odpoved.json()) as { pocet?: number };
    return { chyba: null, pocet: telo.pocet ?? 0 };
  } catch (e) {
    return { chyba: duvodSelhani(e), pocet: 0 };
  }
}

/** Označí bóji za sebranou. Vrací chybu k zobrazení, nebo `null`. */
export async function seber(
  serie: string,
  zavod: string,
  boje: number,
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  const c = cisloBoje(boje);
  if (!c) return SPATNE_CISLO;

  try {
    const odpoved = await fetch(`${cestaBoje(serie, zavod, c)}/sebrana`, {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    return odpoved.ok ? null : await hlaska(odpoved);
  } catch (e) {
    return duvodSelhani(e);
  }
}

/** Stejná hranice jako v API (`Nahravani.NejvicBajtu`). */
export const FOTKA_NEJVIC_MB = 15;

/**
 * Přiloží k bóji fotku. <b>Fotek může být víc</b> — jedna zblízka
 * neukáže, co je za bójí na břehu.
 *
 * Soubor jde přes server webu, ne z prohlížeče do úložiště: API ho
 * přepočítá na WebP dřív, než se cokoliv uloží, takže se originál
 * z telefonu nikam neukládá.
 */
export async function nahrajFotku(
  serie: string,
  zavod: string,
  boje: number,
  soubor: File,
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  const c = cisloBoje(boje);
  if (!c) return SPATNE_CISLO;

  const telo = new FormData();
  telo.set("soubor", soubor, soubor.name);

  try {
    const odpoved = await fetch(`${cestaBoje(serie, zavod, c)}/fotky`, {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      body: telo,
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    if (odpoved.status === 413) return `Fotka může mít nejvýš ${FOTKA_NEJVIC_MB} MB.`;
    return odpoved.ok ? null : await hlaska(odpoved);
  } catch (e) {
    return duvodSelhani(e);
  }
}

/** Odebere jednu fotku bóje i její soubory. */
export async function odeberFotku(
  serie: string,
  zavod: string,
  boje: number,
  fotka: string,
): Promise<string | null> {
  const t = await tokenZeSezeni();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  const c = cisloBoje(boje);
  if (!c) return SPATNE_CISLO;

  try {
    const odpoved = await fetch(
      `${cestaBoje(serie, zavod, c)}/fotky/${encodeURIComponent(fotka)}`,
      {
        method: "DELETE",
        headers: { authorization: `Bearer ${t}`, accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(CEKAT_MS),
      },
    );
    return odpoved.ok ? null : await hlaska(odpoved);
  } catch (e) {
    return duvodSelhani(e);
  }
}

/**
 * Kolik záznamů historie je k zahození. <b>Nic nemaže</b> — zahazuje je
 * server sám 30 dní po uznání regaty (ZADANI-ZJEDNODUSENI, Z6); obrazovka
 * to jen oznámí. Při výpadku vrací <c>null</c> a obrazovka nic neříká.
 */
export async function nactiKUklizeni(serie: string, zavod: string): Promise<number | null> {
  const t = await tokenZeSezeni();
  if (!t) return null;

  try {
    const odpoved = await fetch(`${cesta(serie, zavod)}/uklid`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CEKAT_MS),
    });
    if (!odpoved.ok) return null;
    return ((await odpoved.json()) as { pocet: number }).pocet;
  } catch {
    return null;
  }
}

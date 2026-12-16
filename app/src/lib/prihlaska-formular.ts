// NEEDITUJ TENHLE SOUBOR. Je to kopie z `packages/stavba/prihlaska-formular.ts`,
// kterou vyrábí `packages/stavba/rozkopiruj.sh`. Změna patří do zdroje;
// tahle kopie se při příštím běhu přepíše a CI rozdíl ohlásí.
/**
 * <b>Jednotná přihláška: pravidla formuláře bez prohlížeče</b> (PL1,
 * Filip 15. 12. 2026). Formulář je serverový a bez javascriptu, takže co
 * by jinde dělal skript — přepočet počtu osob, odpověď na mezikrok —,
 * dělá tahle čistá funkce nad odeslanými poli. Testy:
 * `web/testy/prihlaska-formular.test.ts`.
 *
 * <b>Sdílí ho web a appka</b> (ZA2-3): appka má nativní formulář, ale táž
 * pravidla, takže tělo požadavku skládá z týchž polí touž funkcí.
 */
import type { components } from "./schema";

type Vstup = components["schemas"]["PrihlaskaKapitanaVstup"];
type DruhApi = NonNullable<Vstup["druh"]>;
type LodKapitana = components["schemas"]["LodKapitanaNaRegatuDto"];
type ClenLodi = components["schemas"]["ClenLodiDto"];

/** Druh lodi v adrese (`?druh=`) a na přepínači (PL1-2). */
export type Druh = "vlastni" | "pujcovna" | "majitel";

export const DRUHY: readonly { druh: Druh; text: string }[] = [
  { druh: "vlastni", text: "Vlastní" },
  { druh: "pujcovna", text: "Z půjčovny" },
  { druh: "majitel", text: "Půjčená od majitele" },
];

const NA_API: Record<Druh, DruhApi> = {
  vlastni: "Vlastni",
  pujcovna: "ZPujcovny",
  majitel: "PujcenaOdMajitele",
};

export function druhZAdresy(hodnota: string | undefined | null): Druh {
  return hodnota === "pujcovna" || hodnota === "majitel" ? hodnota : "vlastni";
}

export function druhZApi(hodnota: string | null | undefined): Druh {
  return hodnota === "ZPujcovny" ? "pujcovna" : hodnota === "PujcenaOdMajitele" ? "majitel" : "vlastni";
}

/** Pole formuláře, jak přišla: jednou hodnotou, nebo seznamem (`jedou`). */
export type Pole = Record<string, string | string[] | undefined>;

const text = (p: Pole, klic: string) => {
  const v = p[klic];
  const s = (Array.isArray(v) ? v[0] : v)?.trim();
  return s ? s : undefined;
};

/**
 * Z odeslaných polí tělo pro `POST`/`PUT /ja/serie/{r}/zavody/{z}/prihlaska`.
 *
 * - `odpoved` je tlačítko mezikroku: `ona` (Ano, je to ona) pošle nalezenou
 *   loď, `jina` (Ne, jiná loď) novou loď s `jinaLod`.
 * - Počet osob, který vznikl ze zapnutých přepínačů (PL1-6), se bez skriptu
 *   nepřepočítá, když kapitán přepínač přepne. Nepřepsaný ho proto spočítá
 *   server z `jedou`. Pozná se podle `pocetPuvodni`, které formulář pošle
 *   jen u takového čísla (`predvyplnenyPocet`); každé jiné platí, jak stojí.
 * - `jedou` se posílá, jen když formulář přepínače měl (`posadkaPoslana`):
 *   bez nich by prázdný seznam z posádky všechny vyřadil.
 */
export function vstupZFormulare(p: Pole): Vstup {
  const druh = druhZAdresy(text(p, "druh"));
  // Tlačítko „Ne, jiná loď“ přijde vedle skrytého „ona“ z mezikroku:
  // odeslané tlačítko vyhrává, protože se pošle jen to, na které se klepne.
  const odpoved = [p.odpoved ?? []].flat().includes("jina") ? "jina" : text(p, "odpoved");
  const lod = text(p, "lodId");
  const shoda = Number(text(p, "shodaLodId") ?? 0);
  const nazev = text(p, "nazev");

  const novaLod = odpoved !== "ona" && (lod === "nova" || (druh === "majitel" && !Number(lod))) && nazev;
  const lodId = odpoved === "ona" && shoda ? shoda : novaLod ? 0 : Number(lod ?? 0);

  const jedou = p.posadkaPoslana ? [p.jedou ?? []].flat().filter((x): x is string => !!x) : null;
  const zadany = Number(text(p, "pocetOsob")) || null;
  const puvodni = Number(text(p, "pocetPuvodni")) || null;
  const pocetOsob = jedou && zadany !== null && zadany === puvodni ? null : zadany;

  const zmena = text(p, "zmenaKapitana");
  return {
    lodId,
    druh: NA_API[druh],
    novaLod: novaLod
      ? { nazev: nazev!, cisloPlachty: text(p, "plachtaNove") ?? null, jinaLod: odpoved === "jina" }
      : null,
    kategorie: text(p, "kategorie") ?? null,
    zmenaKapitana: zmena === "koupe" ? "Koupe" : zmena === "pujceni" || druh === "majitel" ? "Pujceni" : null,
    jedou,
    kapitan: text(p, "kapitan") ?? null,
    // Prázdné pole plachtu smaže, chybějící pole nemění nic.
    cisloPlachty: p.cisloPlachty === undefined ? null : (text(p, "cisloPlachty") ?? ""),
    poznavaciZnak: text(p, "znak") ?? null,
    pocetOsob,
    poznamka: text(p, "poznamka") ?? null,
    souhlas: text(p, "souhlas") === "on",
  };
}

/**
 * Počet osob k předvyplnění a odkud je (PL1-6): rozepsaný, z podané
 * přihlášky, z minulé regaty lodi, a teprve když nic z toho není, zapnutí
 * lidé. Jen ten poslední smí server přepočítat z přepínačů. Číslo z minula
 * se dřív vydávalo za spočítané, a tak kapitán viděl 3 a uložila se 1
 * (hlášeno z provozu 16. 12. 2026).
 */
export function predvyplnenyPocet(
  zapnuti: number,
  odkud: { rozepsany?: string; podany?: number | null; zMinula?: number | null },
): { pocet: string; puvod: "rozepsany" | "podany" | "zMinula" | "prepinace" } {
  if (odkud.rozepsany) return { pocet: odkud.rozepsany, puvod: "rozepsany" };
  if (odkud.podany != null) return { pocet: String(odkud.podany), puvod: "podany" };
  if (odkud.zMinula != null) return { pocet: String(odkud.zMinula), puvod: "zMinula" };
  return { pocet: String(Math.max(1, zapnuti)), puvod: "prepinace" };
}

/** Tlačítko nese jméno lodi (PL1-9). */
export function tlacitkoOdeslani(lod: string | null | undefined, uprava: boolean): string {
  const jmeno = lod?.trim();
  if (uprava) return jmeno ? `Uložit přihlášku ${jmeno}` : "Uložit přihlášku";
  return jmeno ? `Odeslat přihlášku ${jmeno}` : "Odeslat přihlášku";
}

/**
 * Lodě pod zvoleným druhem: přihláška půjčené lodi patří pod „Půjčená od
 * majitele“, volné lodě z půjčovny až za už podané.
 */
export function lodeDruhu(moje: readonly LodKapitana[], zPujcovny: readonly LodKapitana[], druh: Druh): LodKapitana[] {
  const podDruhem = moje.filter((l) =>
    l.podana ? druhZApi(l.podana.druh) === druh : druh === "vlastni" && !l.vedeJiny,
  );
  if (druh !== "pujcovna") return podDruhem;
  return [...podDruhem, ...zPujcovny.filter((l) => !podDruhem.some((p) => p.lodId === l.lodId))];
}

/** Kterou loď formulář ukáže: vybranou, jedinou, novou, nebo výběr. */
export function vyberLod(
  lode: readonly LodKapitana[],
  zvolena: string | undefined,
  druh: Druh,
): LodKapitana | "nova" | "vyber" | null {
  if (zvolena === "nova") return druh === "pujcovna" ? "vyber" : "nova";
  const podleId = lode.find((l) => String(l.lodId) === zvolena);
  if (podleId) return podleId;
  // Půjčená od majitele se hledá jménem: formulář s polem pro název.
  if (druh === "majitel") return "nova";
  if (lode.length === 1) return lode[0];
  if (lode.length === 0) return druh === "pujcovna" ? null : "nova";
  return "vyber";
}

/** Kdo z lodi může být kapitánem místo mě: jen lidé s účtem. */
export const mozniKapitani = (lide: readonly ClenLodi[]) => lide.filter((c) => !c.ja && c.klic.startsWith("u:"));

/**
 * Kapitán k předvyplnění: rozepsaný, podaný, nebo z minulé regaty lodi
 * (PL11-1) — ten jen když je mezi lidmi lodi, jinak by výběr ukázal něco,
 * co nejde poslat. Prázdný řetězec jsem já.
 */
export function kapitanKPredvyplneni(
  kapitani: readonly ClenLodi[],
  lod: LodKapitana | null,
  rozepsany: string | undefined,
): string {
  const podana = lod?.podana ?? null;
  const navrh = rozepsany ?? podana?.kapitan ?? (podana ? null : lod?.kapitanZMinula) ?? "";
  return kapitani.some((c) => c.klic === navrh) ? navrh : "";
}

/** Je přihláška schválená? Pak telefony na loď a věta o návratu k rozhodčímu. */
export const jePrihlasena = (stav: string | null | undefined) => stav === "Prihlasena" || stav === "Potvrzena";

/**
 * Věta místo seznamu posádky: u lodi, která v poháru ještě není, a u půjčené.
 * Kapitánem na regatu je ten, kdo přihlašuje, takže posádku připojí sám.
 * Po schválení už pod větou stojí tlačítko s QR.
 */
export function vetaBezPosadky(novaLod: boolean, schvalena: boolean): string {
  if (schvalena) return "Posádku připojíš přes QR. Tady stačí počet osob na palubě.";
  return novaLod
    ? "Posádku přidáš přes QR, až rozhodčí loď do poháru schválí. Teď stačí počet osob na palubě."
    : "Posádku připojíš přes QR, až rozhodčí přihlášku schválí. Teď stačí počet osob na palubě.";
}

/**
 * <b>Prezence u stolu jako průvodce lodí</b> (varianta A, Filip 12. 12. 2026;
 * maketa `docs/makety/prezence-pruvodce.html`). Čisté funkce: z toho, co
 * vrací `LodNaZastavceDto`, telefony z veřejné účasti a stav polohy,
 * spočítá osu kroků lodi, krok na řadě, co zbývá a jestli je odbavená.
 *
 * <b>Odbavená</b> (Filip, rozhodnutí 1): na místě + startovné + souhlas +
 * kapitán (trvalý nebo dočasný) + aspoň jeden telefon vysílá.
 * <b>Přeskočený krok</b> (rozhodnutí 2) loď do odbavené pustí, ale
 * s oranžovou značkou, dokud se nedořeší. Přeskočit jdou jen doklady —
 * startovné a souhlas; bez příjezdu, kapitána a telefonu loď neodplouvá.
 *
 * Kroky, které splnila už přihláška z webu (souhlas, kapitán lodi s účtem),
 * jsou hotové samy — nic se u nich nečeká a do „zbývá“ nepatří.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";

type Stav = NonNullable<components["schemas"]["StavUcasti"]>;
type StavPolohy = components["schemas"]["StavPolohy"];

export const KROKY = ["zapis", "prijezd", "startovne", "souhlas", "kapitan", "telefony", "odbavena"] as const;
export type Krok = (typeof KROKY)[number];

/** Kroky, které jde odložit „Později“: doklady, ne loď sama. */
export const PRESKOCITELNE: readonly Krok[] = ["startovne", "souhlas"];

/** Co o lodi prezence potřebuje. Pole `LodNaZastavceDto` a dvě odjinud. */
export type VstupLodi = {
  stav?: Stav | null;
  zaplaceno?: boolean;
  souhlasV?: string | null;
  bezKapitana?: boolean;
  docasnyKapitan?: boolean;
  pujcovni?: boolean;
  /** Spárované a zapnuté telefony z veřejné účasti. */
  telefonu: number;
  /**
   * Stav polohy z trackeru; `undefined`, když se tracker nepodařilo
   * přečíst — pak stačí spárovaný telefon.
   */
  poloha?: StavPolohy | null;
};

export type StavKroku = "ok" | "na-rade" | "chybi" | "zbyva";

/** Vysílá aspoň jeden telefon? Spárovaný a s čerstvou polohou. */
export const vysila = (l: VstupLodi) =>
  l.telefonu > 0 && (l.poloha === undefined || l.poloha === "Cerstva");

/** Který krok je u lodi hotový — z dat, ne z pořadí. */
export function hotove(l: VstupLodi): Record<Krok, boolean> {
  const h = {
    zapis: l.stav === "Prihlasena" || l.stav === "Potvrzena" || l.stav === "Vyloucena",
    prijezd: l.stav === "Potvrzena" || l.stav === "Vyloucena",
    startovne: !!l.zaplaceno,
    souhlas: !!l.souhlasV,
    // Půjčovní loď kapitána s účtem mít nesmí; hotová je jen s dočasným.
    kapitan: !!l.docasnyKapitan || (!l.pujcovni && !l.bezKapitana),
    telefony: vysila(l),
    odbavena: false,
  };
  h.odbavena = h.prijezd && h.startovne && h.souhlas && h.kapitan && h.telefony;
  return h;
}

/**
 * Odbavená, i když s dlužným dokladem: na místě, kapitán a telefon.
 * Chybějící startovné nebo souhlas pak nese oranžová značka (`dluzi`).
 */
export function odbavena(l: VstupLodi) {
  const h = hotove(l);
  return l.stav === "Potvrzena" && h.kapitan && h.telefony;
}

/** Doklady, které odbavené lodi chybí — oranžová značka v řádku i na ose. */
export const dluzi = (l: VstupLodi): Krok[] => {
  const h = hotove(l);
  return PRESKOCITELNE.filter((k) => !h[k]);
};

/** Nehotové kroky bez „odbavené“ — „zbývá: …“ v řádku. */
export const zbyva = (l: VstupLodi): Krok[] => {
  const h = hotove(l);
  return KROKY.filter((k) => k !== "odbavena" && !h[k]);
};

/**
 * Osa kroků lodi. Na řadě je první nehotový krok, který pořadatel
 * neodložil (`preskocene` z adresy); odložený nebo přeskočený doklad
 * před krokem na řadě je oranžový. U lodi mimo závod není na řadě nic.
 */
export function osaLodi(l: VstupLodi, preskocene: readonly Krok[] = [], nesmi: readonly Krok[] = []) {
  const h = hotove(l);
  const vHre = l.stav === "Pozadavek" || l.stav === "KDoplneni" || l.stav === "Prihlasena" || l.stav === "Potvrzena";
  const naRade = vHre
    ? KROKY.find(
        (k) =>
          k !== "odbavena" && !h[k] && !nesmi.includes(k) && !(PRESKOCITELNE.includes(k) && preskocene.includes(k)),
      )
    : undefined;
  const iNaRade = naRade ? KROKY.indexOf(naRade) : KROKY.length;
  const ob = odbavena(l);
  return KROKY.map((krok, i): { krok: Krok; stav: StavKroku } => {
    if (krok === "odbavena")
      return { krok, stav: h.odbavena ? "ok" : ob ? "chybi" : "zbyva" };
    if (h[krok]) return { krok, stav: "ok" };
    if (krok === naRade) return { krok, stav: "na-rade" };
    // Krok, na který ten, kdo se dívá, nemá právo (DR14): nikdy na řadě,
    // jen „zbývá" — udělá ho někdo jiný.
    if (nesmi.includes(krok)) return { krok, stav: "zbyva" };
    return { krok, stav: PRESKOCITELNE.includes(krok) && i < iNaRade ? "chybi" : "zbyva" };
  });
}

/** Kde loď u stolu stojí: fronta podle toho, co blokuje start. */
export type Skupina = "ty" | "vr" | "ceka" | "chybi" | "ok" | "vyl" | "mimo";

export function skupina(l: VstupLodi): Skupina {
  switch (l.stav) {
    case "Pozadavek":
      return "ty";
    case "KDoplneni":
      return "vr";
    case "Prihlasena":
      return "ceka";
    case "Potvrzena":
      return odbavena(l) ? "ok" : "chybi";
    case "Vyloucena":
      return "vyl";
    default:
      return "mimo";
  }
}

/** Pás prezence: kolik lodí je ve které části cesty. Vrácené a mimo nepočítá. */
export function pasPrezence(lode: VstupLodi[]) {
  const n = (s: Skupina) => lode.filter((l) => skupina(l) === s).length;
  const ty = n("ty"), ceka = n("ceka"), chybi = n("chybi"), ok = n("ok");
  return { ty, ceka, chybi, ok, celkem: ty + ceka + chybi + ok };
}

/** Slovo kroku do „zbývá:“ a do oranžové značky. */
export function slovoKroku(k: Krok, pujcovni = false) {
  switch (k) {
    case "zapis":
      return "zapsat";
    case "prijezd":
      return "příjezd";
    case "startovne":
      return "startovné";
    case "souhlas":
      return "souhlas";
    case "kapitan":
      return pujcovni ? "dočasný kapitán" : "kapitán";
    case "telefony":
      return "telefon";
    case "odbavena":
      return "odbavení";
  }
}

/** `?preskoc=startovne,souhlas` → kroky; neznámé slovo se zahodí. */
export const preskoceneZAdresy = (hodnota?: string): Krok[] =>
  (hodnota ?? "").split(",").filter((k): k is Krok => (PRESKOCITELNE as readonly string[]).includes(k));

/**
 * <b>Moje lodě jako seznam</b> (NA8, Filip 14. 12. 2026): souhrn, mřížka
 * lodě × regaty, skupiny a osa přihlášky. Stránka z toho jen kreslí; čistá
 * funkce, ať jde pravidlo vyzkoušet bez prohlížeče (`testy/moje-lode.test.ts`).
 */
import type { MojePrihlaska } from "./radek-kalendare.ts";

export type LodNaStrance = {
  lodId: number;
  nazev: string;
  role: string;
  /** Stav přihlášky do poháru (`StavPrihlasky`), `null` = letos nepodaná. */
  stav?: string | null;
  duvod?: string | null;
  /** Nejbližší regata podle API; nese prezenci, kterou přihlášky neznají. */
  regata?: { slug: string; ucast?: string | null } | null;
};

export type RegataNaStrance = {
  slug: string;
  nazev: string;
  datum: string;
  datumKonce?: string | null;
  stav: string;
};

/** Přihlašovat a opravovat smí majitel a kapitán, posádka ne. */
export const smiPrihlasit = (l: { role: string }) => l.role === "Majitel" || l.role === "Kapitan";

/**
 * <b>Komu patří Moje lodě do nabídky účtu</b> (NA8-1): kdo vede dvě a víc
 * lodí. S jednou lodí stačí kalendář a přihláška; stránka sama funguje dál
 * pro každého, vedou na ni odkazy z mailů.
 */
export const patriDoNabidky = (lode: readonly { role: string }[]) => lode.filter(smiPrihlasit).length >= 2;

/** Regata poháru, která se jede dnes, nebo první, která ještě přijde. */
export function nejblizsiRegata<Z extends RegataNaStrance>(zavody: readonly Z[], dnes: string): Z | null {
  return (
    [...zavody]
      .sort((a, b) => a.datum.localeCompare(b.datum))
      .find((z) => z.stav !== "Zruseny" && z.stav !== "Odjety" && (z.datumKonce ?? z.datum) >= dnes) ?? null
  );
}

export type Tecka = "jela" | "nejela" | "prihlasena" | "ceka" | "vracena" | "neprihlasena";

export const POPIS_TECKY: Record<Tecka, string> = {
  jela: "jela",
  nejela: "nejela",
  prihlasena: "přihlášená",
  ceka: "čeká na rozhodčího",
  vracena: "vrácená",
  neprihlasena: "nepřihlášená",
};

/**
 * Jedno políčko mřížky. `bodovala` je záznam v pořadí poháru: schválená loď,
 * která na regatu nepřijela, je pro kapitána pořád „schváleno“, ale nejela.
 * Bez pořadí (`undefined`) se věří přihlášce.
 */
export function tecka(regata: RegataNaStrance, p: MojePrihlaska | undefined, bodovala?: boolean): Tecka {
  if (regata.stav === "Odjety") return (bodovala ?? p?.stav === "Schvaleno") ? "jela" : "nejela";
  if (p?.stav === "Schvaleno") return "prihlasena";
  if (p?.stav === "Ceka") return "ceka";
  if (p?.stav === "Vraceno") return "vracena";
  return "neprihlasena";
}

/** Účast z API slovem přihlášky — jediný zdroj pro posádku, ta přihlášky nečte. */
function zUcasti(ucast: string | null | undefined): MojePrihlaska["stav"] {
  if (ucast === "Pozadavek") return "Ceka";
  if (ucast === "KDoplneni") return "Vraceno";
  if (ucast === "Prihlasena" || ucast === "Potvrzena") return "Schvaleno";
  return null;
}

export type Skupina = "tah" | "jede" | "nejede";

export type RadekLodi<L extends LodNaStrance> = {
  lod: L;
  skupina: Skupina;
  /** Co je potřeba opravit a kde; jen ve skupině „Na tahu jsi ty“. */
  oprava: { co: "pohar" | "regata"; zavod?: string; duvod: string | null } | null;
  /** Osa na nejbližší regatu: kolik ze tří zastávek je hotových. */
  osa: 0 | 1 | 2 | 3;
  /** Přihláška na nejbližší regatu. */
  naRegate: MojePrihlaska["stav"];
};

/**
 * Seřadí lodě do skupin podle toho, co se po kapitánovi chce. Vrácená
 * přihláška brzdí všechno ostatní, proto je první, ať do poháru, nebo na
 * kteroukoli regatu, která ještě neproběhla.
 */
export function radkyLodi<L extends LodNaStrance>(
  lode: readonly L[],
  prihlasky: readonly MojePrihlaska[],
  zavody: readonly RegataNaStrance[],
  dnes: string,
): RadekLodi<L>[] {
  const nejblizsi = nejblizsiRegata(zavody, dnes);
  const pred = [...zavody]
    .filter((z) => z.stav === "Vypsany" && (z.datumKonce ?? z.datum) >= dnes)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  return lode.map((lod) => {
    const moje = prihlasky.filter((p) => p.lodId === lod.lodId);
    const ucast = nejblizsi && lod.regata?.slug === nejblizsi.slug ? lod.regata.ucast : null;
    const naRegate = (nejblizsi && moje.find((p) => p.zavod === nejblizsi.slug)?.stav) || zUcasti(ucast);
    const osa = ucast === "Potvrzena" ? 3 : naRegate === "Schvaleno" ? 2 : naRegate === "Ceka" ? 1 : 0;

    let oprava: RadekLodi<L>["oprava"] = null;
    if (smiPrihlasit(lod)) {
      if (lod.stav === "KDoplneni") oprava = { co: "pohar", duvod: lod.duvod?.trim() || null };
      else
        for (const z of pred) {
          const v = moje.find((p) => p.zavod === z.slug && p.stav === "Vraceno" && !p.procNejde);
          if (v) {
            oprava = { co: "regata", zavod: z.slug, duvod: v.duvod?.trim() || null };
            break;
          }
        }
    }
    const skupina: Skupina = oprava ? "tah" : naRegate === "Schvaleno" || naRegate === "Ceka" ? "jede" : "nejede";
    return { lod, skupina, oprava, osa, naRegate };
  });
}

/** Kolik lodí čeká na kapitána — číslo v nabídce účtu (NA8-9). */
export const pocetNaTahu = (
  lode: readonly LodNaStrance[],
  prihlasky: readonly MojePrihlaska[],
  zavody: readonly RegataNaStrance[],
  dnes: string,
) => radkyLodi(lode, prihlasky, zavody, dnes).filter((r) => r.skupina === "tah").length;

/** Vypsaná regata, na kterou loď ještě není přihlášená a přihlásit jde. */
export function kamPrihlasit<Z extends RegataNaStrance>(
  lodId: number,
  prihlasky: readonly MojePrihlaska[],
  zavody: readonly Z[],
  dnes: string,
): Z | null {
  return (
    [...zavody]
      .sort((a, b) => a.datum.localeCompare(b.datum))
      .find((z) => {
        if (z.stav !== "Vypsany" || (z.datumKonce ?? z.datum) < dnes) return false;
        const p = prihlasky.find((x) => x.lodId === lodId && x.zavod === z.slug);
        return !p?.stav && !p?.procNejde;
      }) ?? null
  );
}

/** „1 loď“, „3 lodě“, „5 lodí“. */
export const lodi = (n: number) => `${n} ${n === 1 ? "loď" : n >= 2 && n <= 4 ? "lodě" : "lodí"}`;

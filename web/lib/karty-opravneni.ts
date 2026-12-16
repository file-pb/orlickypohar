/**
 * <b>Oprávnění v kartách</b> (NA15, Filip 16. 12. 2026; zadání
 * `docs/srovnani/opravneni-karty/SROVNANI.md`): karta místa = kdo je v které
 * roli. Kdo smí roli udělit, se tu nerozhoduje — to říká server.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";

type S = components["schemas"];
type Role = S["Role"];

export type Clovek = { id: number; uzivatelId: string; zobrazovane: string; email: string | null; role: Role; zavod: string | null };
export type RegataMista = {
  slug: string;
  nazev: string;
  /** Z kalendáře; bez něj (výpadek) karta nemá datum a regata se počítá. */
  datum?: string;
  datumKonce?: string | null;
  poradatel?: string | null;
  stav?: S["StavZavodu"];
  druh?: string;
};

export type Skupina<C> = { role: Role; lide: C[] };
export type Misto<C> = RegataMista & {
  skupiny: Skupina<C>[];
  /** Má ji kdo vést: vlastní pořadatel, nebo pořadatel celého ročníku. */
  maPoradatele: boolean;
  /** Patří mezi „nikoho nemá": jen regata poháru, která teprve bude. */
  chybi: boolean;
  /** Rámeček „Chybí pořadatel" — jen nejbližší regata. */
  upozornit: boolean;
};

const PORADI: Role[] = ["Spravce", "Rozhodci", "Organizator", "Editor", "Ctenar"];

/** Role v pevném pořadí; `vzdy` se ukážou i prázdné, ostatní jen s lidmi. */
export function skupiny<C extends Clovek>(lide: readonly C[], vzdy: readonly Role[]): Skupina<C>[] {
  return PORADI.map((role) => ({ role, lide: lide.filter((c) => c.role === role) })).filter(
    (s) => s.lide.length > 0 || vzdy.includes(s.role),
  );
}

export function mistaOpravneni<C extends Clovek>(
  opravneni: readonly C[],
  regaty: readonly RegataMista[],
): {
  rocnik: Skupina<C>[];
  mista: Misto<C>[];
  pas: { maji: number; celkem: number } | null;
} {
  const naRocnik = opravneni.filter((o) => !o.zavod);
  const naCelek = naRocnik.some((o) => o.role === "Organizator");

  const mista: Misto<C>[] = [...regaty]
    .sort((a, b) => (a.datum ?? "").localeCompare(b.datum ?? ""))
    .map((r) => {
      const lide = opravneni.filter((o) => o.zavod === r.slug);
      const maPoradatele = naCelek || lide.some((o) => o.role === "Organizator");
      const pocitaSe = r.druh !== "Akce" && r.stav !== "Odjety" && r.stav !== "Zruseny";
      return { ...r, skupiny: skupiny(lide, ["Organizator", "Editor"]), maPoradatele, chybi: pocitaSe && !maPoradatele, upozornit: false };
    });

  const pocitane = mista.filter((m) => m.chybi || (m.druh !== "Akce" && m.stav !== "Odjety" && m.stav !== "Zruseny"));
  if (pocitane[0]?.chybi) pocitane[0].upozornit = true;

  return {
    rocnik: skupiny(naRocnik, ["Spravce", "Rozhodci", "Editor"]),
    mista,
    pas: pocitane.length > 0 ? { maji: pocitane.filter((m) => m.maPoradatele).length, celkem: pocitane.length } : null,
  };
}

/** Kdo se přihlásil a v ročníku nemá roli, v pořadí ze serveru (naposledy přihlášení první). */
export const cekajiNaRoli = <U extends { id: string }>(ucty: readonly U[], opravneni: readonly Clovek[]): U[] =>
  ucty.filter((u) => !opravneni.some((o) => o.uzivatelId === u.id));

/** Kolik různých lidí má v ročníku roli. */
export const pocetLidi = (opravneni: readonly Clovek[]) => new Set(opravneni.map((o) => o.uzivatelId)).size;

import type { ReactNode } from "react";
import { nactiJa } from "@/lib/ja";
import { polozkyLadeni, polozkyWebu, prava, type Polozka, type Udelena } from "@/lib/co-smim";
import { smiTrenink } from "@/lib/prepnuti-rocniku";
import { DlazdiceSekci } from "@/app/prepinac-sekci";

/** Klíč tabu z adresy: `/sprava/web/clanky` → `clanky`, `/sprava/posta` → `posta`. */
export const tabWebu = (kam: string) => kam.split("/").pop()!;

/**
 * Taby Ladění: přepnutí na testovací pohár a k němu, co je o chodu webu.
 * Přepínač má vlastní právo — kdo má roli jen v testovacím poháru, vidí
 * právě jeho.
 */
function tabyLadeni(udelena: Udelena[]): Polozka[] {
  return [
    ...(smiTrenink(udelena)
      ? [
          {
            nazev: "Testovací pohár",
            uzky: "Trénink",
            popis: "Vyzkoušet si závodní den nanečisto.",
            kam: "/sprava/ladeni",
            role: "Ctenar" as const,
          },
        ]
      : []),
    ...polozkyLadeni(udelena),
  ];
}

const LADENI = new Set(["ladeni", "naklady", "posta"]);

/** Patro, do kterého tab patří, a jeho sousedé (NA11). */
const patro = (udelena: Udelena[], tab: string) =>
  LADENI.has(tab)
    ? { jmeno: "Ladění", taby: tabyLadeni(udelena) }
    : { jmeno: "Web", taby: polozkyWebu(udelena) };

/**
 * <b>Pruh tabů Webu a Ladění</b> — totéž ovládání jako o patro níž u ročníku.
 * Patro pozná podle otevřeného tabu. Zbude-li jediná dlaždice, pruh se
 * nekreslí, stejně jako u ročníku.
 */
export async function PruhWebu({
  aktivni,
}: {
  /** Klíč otevřeného tabu: `clanky`, `opravneni-webu`, `flotila`; `ladeni`, `naklady`, `posta`. */
  aktivni: string;
}) {
  const { ja } = await nactiJa();
  if (!ja) return null;

  const { jmeno, taby } = patro(prava(ja), aktivni);
  if (taby.length < 2) return null;

  return (
    <DlazdiceSekci
      popisek={jmeno}
      aktivni={aktivni}
      polozky={taby.map((t) => ({
        klic: tabWebu(t.kam),
        nazev: t.nazev,
        nazevKratky: t.uzky,
        kam: t.kam,
        popis: t.popis,
      }))}
    />
  );
}

/**
 * Nadpis okna: <b>Web — {agenda}</b>, <b>Ladění — {agenda}</b>. Táž apozice
 * jako u ročníku; váhu nese agenda, protože ta se mezi taby mění.
 */
export async function NadpisWebu({
  tab,
  podtitulek,
  children,
}: {
  tab: string;
  podtitulek?: ReactNode;
  children?: ReactNode;
}) {
  const { ja } = await nactiJa();
  const { jmeno, taby } = patro(prava(ja), tab);
  const nazev = taby.find((t) => tabWebu(t.kam) === tab)?.nazev;

  return (
    <div className="radek-nadpisu vybrany-ukon" data-ukon={tab}>
      <h1>
        <span className="nadpis-ukonu">
          <span className="ctvrt">{jmeno}&nbsp;—</span>{" "}
          {nazev && <strong className="agenda">{nazev}</strong>}
        </span>
        {children}
      </h1>
      {podtitulek && <p className="podtitulek">{podtitulek}</p>}
    </div>
  );
}

import type { PrvekNaMape } from "@/app/mapka-trati";
import { stranaPatri, type Prvek } from "@/lib/trat";
import type { Boje } from "@/lib/boje";
import { spojniceTrati, type UzelTrati } from "@/lib/voda";
import { DLAZDICE } from "@/lib/mapa";
import { vyrezNahledu } from "@/lib/nahled-trati";

/**
 * <b>Náhled trati na mapě</b>: malý výřez s bójemi, čárou startu a cíle
 * a dráhou po vodě. Bez popisků — v náhledu by byly nečitelné; čísla prvků
 * ukáže detail s velkou mapkou. Serverový, bez javascriptu, dlaždice přes
 * `/dlazdice` jako u velké mapky. Geometrie je v `lib/nahled-trati.ts`.
 */
export function NahledTrati({
  prvky,
  sirka = 240,
  vyska = 180,
  popis,
}: {
  prvky: PrvekNaMape[];
  sirka?: number;
  vyska?: number;
  /** Co náhled ukazuje, pro čtečku. Bez něj je obrázek jen ozdoba. */
  popis?: string;
}) {
  const vyrez = vyrezNahledu(prvky.flatMap((p) => p.konce), sirka, vyska);
  if (!vyrez) {
    return (
      <svg viewBox={`0 0 ${sirka} ${vyska}`} className="nahled-trati prazdny" aria-hidden="true">
        <text x={sirka / 2} y={vyska / 2} textAnchor="middle">bez bójí</text>
      </svg>
    );
  }

  const vPoradi = [...prvky].sort((a, b) => a.poradi - b.poradi);
  const body = vPoradi.map((p) => {
    const konce = p.konce.map((k) => vyrez.naPlatno(k.sirka, k.delka));
    return {
      p,
      konce,
      uzel: {
        sirka: p.konce.reduce((s, k) => s + k.sirka, 0) / p.konce.length,
        delka: p.konce.reduce((s, k) => s + k.delka, 0) / p.konce.length,
      },
    };
  });

  const uzly: UzelTrati[] = body.map((b) => ({
    poloha: b.uzel,
    bok: stranaPatri(b.p.typ) ? (b.p.strana ?? null) : null,
    otaci: b.p.typ === "OtocnaBoje",
  }));
  const tahy = spojniceTrati(uzly, vyrez.metruNaPixel).map((tah) =>
    tah
      .map((q) => {
        const x = vyrez.naPlatno(q.sirka, q.delka);
        return `${x.x.toFixed(1)},${x.y.toFixed(1)}`;
      })
      .join(" "),
  );

  return (
    <svg
      viewBox={`0 0 ${sirka} ${vyska}`}
      className="nahled-trati"
      role={popis ? "img" : undefined}
      aria-label={popis}
      aria-hidden={popis ? undefined : true}
    >
      {vyrez.dlazdice.map((d) => (
        <image key={d.klic} href={d.cesta} x={d.x} y={d.y} width={DLAZDICE} height={DLAZDICE} />
      ))}
      {tahy.map((t, i) => (
        <polyline key={i} points={t} className="nt-draha" />
      ))}
      {body
        .filter((b) => b.konce.length === 2)
        .map((b) => (
          <line
            key={`c-${b.p.klic}`}
            x1={b.konce[0].x}
            y1={b.konce[0].y}
            x2={b.konce[1].x}
            y2={b.konce[1].y}
            className="nt-cara"
          />
        ))}
      {body.flatMap((b) =>
        b.konce.map((k, i) => <circle key={`${b.p.klic}-${i}`} cx={k.x} cy={k.y} r={5} className="nt-boje" />),
      )}
    </svg>
  );
}

/**
 * Prvek ze správy pro mapku. <b>Barvu si dohledá ze seznamu bójí</b>:
 * `KonecBojeDto` ji nenese a kvůli jednomu poli by se měnil kontrakt.
 * Veřejná strana ji v DTO má, protože tam žádný seznam bójí k ruce není.
 * Sdílí ho editor bójí a výběr trati v kartě rozjížďky.
 */
export function prvekNaMapu(p: Prvek, boje: Boje[]): PrvekNaMape {
  const znak = (id: number) => {
    const b = boje.find((x) => x.id === id);
    return { barva: b?.barva, tvar: b?.tvar, znaceni: b?.znaceni };
  };
  const konce = [{ nazev: p.a.nazev, sirka: p.a.sirka, delka: p.a.delka, ...znak(p.a.id) }];
  if (p.b) konce.push({ nazev: p.b.nazev, sirka: p.b.sirka, delka: p.b.delka, ...znak(p.b.id) });
  return { klic: p.id, typ: p.typ, poradi: p.poradi, konce, smer: p.smer, strana: p.strana };
}

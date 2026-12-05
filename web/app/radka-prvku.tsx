import type { ReactNode } from "react";
import { PiktogramPrvku } from "@/app/nahled-prvku";
import { NAZVY_BAREV, NAZVY_ZNACENI, ZnakVRadku } from "@/app/znak-boje";
import type { BarvaBoje, DruhZnaceni, TvarBoje } from "@/lib/boje";
import { stopaProPrvek, typStavbyProPrvek } from "@/lib/stavba-prvku";
import { nadpisRadky, predpisPrvku, predpisRadky, type RadkaPrvku } from "@/lib/radka-trati";
import type { StranaPrvku, TypPrvku } from "@/lib/trat";

/** Konec prvku, jak ho řádka potřebuje: jméno a jak vypadá na vodě. */
export type KonecRadky = {
  nazev: string;
  barva?: BarvaBoje | null;
  tvar?: TvarBoje | null;
  znaceni?: DruhZnaceni | null;
};

export type PrvekVRadce = {
  poradi: number;
  typ: TypPrvku;
  strana: StranaPrvku;
  a: KonecRadky;
  b: KonecRadky | null;
};

/** Jak se konec jmenuje v podtitulku: značení, barva, jinak jméno bóje. */
function popisKonce(k: KonecRadky): string {
  const z = k.znaceni ? NAZVY_ZNACENI[k.znaceni] : "";
  if (z) return z;
  if (k.barva) return `${NAZVY_BAREV[k.barva]} bóje`;
  return k.nazev;
}

/** Druhá řádka: u dvojice z čeho je, u jedné značky jak se kolem ní jede. */
export function podtitulRadky(r: RadkaPrvku<PrvekVRadce>): string {
  const prvni = r.clenove[0];
  return prvni.b
    ? [prvni.a, prvni.b].map(popisKonce).join(" · ")
    : (predpisRadky(r.clenove.map((p) => predpisPrvku(p.typ, p.strana))) ?? "");
}

/**
 * Obsah jedné řádky seznamu trati — <b>varianta A z appky</b>
 * (`app/src/components/radka-trati.tsx`, `RadkaPrvku`; Filip, 4. 12. 2026:
 * *„ta A. To je výborný"*). Táž řádka stojí ve staviteli ve správě i ve
 * veřejném náhledu trati, aby se trať všude četla stejně:
 *
 * - <b>řádka = věc ve vodě</b>, bóje nebo dvojice; start a cíl na týchž
 *   bójích jsou jedna řádka „1. start · 5. cíl", otočná dvakrát
 *   „2. · 4. bóje 1" — stejně jako popisek na mapce;
 * - na ose <b>čtvereček s piktogramem průjezdu</b>, týž obrázek jako
 *   v průvodci;
 * - vpravo <b>malé skutečné značky</b> (tvar a barva) a náhled fotky,
 *   když je;
 * - stav jen když brání: „chybí druhý konec". „Z plánu" ani „chybí
 *   fotka" řádka nepíše (Filip, 4. 12. 2026) a u zamčené trati mlčí.
 *
 * Obal (`summary`, `label`) dodává volající — ve správě řádka rozbaluje
 * detail, ve veřejném náhledu otevírá okno.
 */
export function ObsahRadky({
  radka,
  stav,
  doplnek,
  vpravo,
}: {
  radka: RadkaPrvku<PrvekVRadce>;
  /** Jedno slovo, nebo nic. */
  stav?: string | null;
  /** Co se ještě vejde pod podtitulek — poznámka, štítek zkrácení. */
  doplnek?: ReactNode;
  /** Pravý okraj za značkami — náhled fotky. */
  vpravo?: ReactNode;
}) {
  const prvni = radka.clenove[0];
  const konce = prvni.b ? [prvni.a, prvni.b] : [prvni.a];
  return (
    <>
      <span className="osa-radky" aria-hidden="true">
        <span className="ctverecek">
          <PiktogramPrvku
            typ={typStavbyProPrvek(prvni.typ)}
            stopa={stopaProPrvek(prvni.typ, prvni.strana)}
          />
        </span>
      </span>
      <span className="karta-radky">
        <span className="stred">
          <span className="nadpis-radky">{nadpisRadky(radka)}</span>
          <span className="podtitul-radky">{podtitulRadky(radka)}</span>
          {doplnek}
        </span>
        {stav && <span className="stav-radky">{stav}</span>}
        <span className="male-znacky">
          {konce.map((k, i) => (
            <ZnakVRadku
              key={i}
              barva={k.barva ?? undefined}
              tvar={k.tvar ?? undefined}
              znaceni={k.znaceni ?? undefined}
            />
          ))}
        </span>
        {vpravo}
      </span>
    </>
  );
}

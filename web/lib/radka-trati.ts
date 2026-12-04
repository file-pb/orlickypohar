/**
 * Řádky seznamu trati — <b>kopie z appky</b> (`app/src/lib/radka-trati.ts`,
 * `radkyPrvku`, `nadpisRadky`, `predpisPrvku`, `predpisRadky`, `dvoukonec`).
 *
 * Seznam trati má vypadat stejně ve staviteli v appce, ve staviteli na webu
 * i ve veřejném náhledu trati (Filip, 4. 12. 2026: *„sjednotit … abychom to
 * měli jednotný"*). Pravidla jsou tu opsaná, ne sdílená přes
 * `packages/stavba`, protože appková verze stojí na typech jejího
 * `schema.d.ts` a do appky tahle změna nesahá. Když se v appce změní, změň
 * to i tady — obě obrazovky musí trať psát stejnými slovy.
 *
 * <b>Jediný rozdíl</b>: veřejná trať nevydává id bójí, takže klíč konce
 * (`klicKonce`) volí volající — ve správě id, ve veřejném náhledu jméno.
 */

/** Prvek, jak ho řádka potřebuje. Konce nesou jen to, co řádka ukazuje. */
export type PrvekRadky<K> = {
  poradi: number;
  typ: string;
  strana?: string | null;
  a: K;
  b?: K | null;
};

/**
 * Má ten typ dva konce? <b>Opsáno ze serveru</b> (`PrvekTrati.Dvoukonec`),
 * i s tím, že je to pravidlo negativní — nový typ je dvoukoncový, dokud se
 * neřekne jinak.
 */
export function dvoukonec(typ: string): boolean {
  return typ !== "OtocnaBoje" && typ !== "PrujezdniBoje";
}

/**
 * Jak se kolem té značky jede, slovy — <b>z pohledu lodi</b> (Filip,
 * 26. 11. 2026). Sloveso říká, jestli se značka obeplouvá, nebo jen míjí.
 */
export function predpisPrvku(typ: string, strana?: string | null): string {
  const bok = strana === "PoLeve" ? "levoboku" : strana === "PoPrave" ? "pravoboku" : null;
  switch (typ) {
    case "OtocnaBoje":
    case "Odskok":
      return bok ? `obeplout po ${bok}` : "obeplout";
    case "PrujezdniBoje":
      return bok ? `minout po ${bok}` : "minout";
    case "Brana":
      return "projet bránou";
    case "OtocnaBrana":
      return "projet bránou a obeplout";
    case "OtocnaZona":
      return "otočit se za linií";
    case "Start":
      return "start";
    case "Cil":
      return "cíl";
    default:
      return typ;
  }
}

const RADY = ["", "podruhé", "potřetí", "počtvrté", "popáté", "pošesté"];

/**
 * Druhá řádka: celá cesta kolem té značky v pořadí jetí. Opakování se píše
 * větou („podruhé po pravoboku"), ne značkou `2×` (Filip, 26. 11. 2026).
 */
export function predpisRadky(predpisy: string[], porad = false): string | null {
  if (predpisy.length === 0) return null;
  const ruzne = predpisy.filter((p, i) => i === 0 || p !== predpisy[i - 1]);

  if (ruzne.length === 1) {
    if (porad) return `${ruzne[0]}, a tak pokaždé`;
    if (predpisy.length === 2) return `${ruzne[0]}, podruhé stejně`;
    if (predpisy.length > 2) return `${ruzne[0]}, a tak pokaždé`;
    return ruzne[0];
  }

  const slova = ruzne.map((p) => p.split(" "));
  let spolecnych = 0;
  while (slova.every((x) => x.length > spolecnych + 2 && x[spolecnych] === slova[0][spolecnych]))
    spolecnych += 1;

  const dalsi = slova
    .slice(1)
    .map((x, i) => `${RADY[i + 1] ?? "pak"} ${x.slice(spolecnych).join(" ")}`);

  return [ruzne[0], ...dalsi].join(", ");
}

/**
 * Řádka seznamu po <b>věcech ve vodě</b> (varianta A, Filip, 4. 12. 2026):
 * jedna řádka = jedna bóje, nebo jedna dvojice. Prvky se stejnými konci —
 * start a cíl na týchž bójích, otočná objížděná dvakrát — jsou jedna řádka
 * s oběma čísly průjezdu, stejně jako popisek na mapce („1. start · 5. cíl").
 */
export type RadkaPrvku<P> = {
  klic: string;
  /** Prvky té řádky v pořadí jetí. */
  clenove: P[];
};

export function radkyPrvku<P extends PrvekRadky<unknown>>(
  prvky: readonly P[],
  klicKonce: (k: P["a"]) => string | number,
): RadkaPrvku<P>[] {
  const poradi: string[] = [];
  const podleKlice = new Map<string, RadkaPrvku<P>>();
  for (const p of [...prvky].sort((x, y) => x.poradi - y.poradi)) {
    const konce = p.b ? [p.a, p.b] : [p.a];
    const klic = konce.map((k) => String(klicKonce(k))).sort().join("|");
    let r = podleKlice.get(klic);
    if (!r) {
      r = { klic, clenove: [] };
      podleKlice.set(klic, r);
      poradi.push(klic);
    }
    r.clenove.push(p);
  }
  return poradi.map((k) => podleKlice.get(k)!);
}

/** Jméno prvku v řádce: u jedné bóje její jméno, u dvojice druh prvku. */
const NAZVY_PRVKU: Record<string, string> = {
  Brana: "brána",
  OtocnaBrana: "otočná brána",
  OtocnaZona: "otočná zóna",
  Odskok: "odskok",
  Start: "start",
  Cil: "cíl",
};

/** Jméno jednoho průjezdu tak, jak ho píše řádka i mapka. */
export function jmenoPrvku<K extends { nazev: string }>(p: PrvekRadky<K>): string {
  return p.b ? (NAZVY_PRVKU[p.typ] ?? p.typ) : p.a.nazev;
}

/**
 * Nadpis řádky: čísla průjezdu a jméno, jako na mapce. Když mají všechny
 * průjezdy stejné jméno (otočná dvakrát), jméno se neopakuje: „2. · 4. bóje 1".
 */
export function nadpisRadky<K extends { nazev: string }>(r: RadkaPrvku<PrvekRadky<K>>): string {
  const jmena = r.clenove.map(jmenoPrvku);
  if (jmena.every((j) => j === jmena[0]))
    return `${r.clenove.map((p) => `${p.poradi}.`).join(" · ")} ${jmena[0]}`;
  return r.clenove.map((p, i) => `${p.poradi}. ${jmena[i]}`).join(" · ");
}

import type { PrvekSpravy, PrvekVstup } from '../api';
import { dlazdiceNabidky, dvaBody, jmenaBodu, kolmice, type Dlazdice } from '../stavba-prvku';

/**
 * <b>Vyměnit za…</b>: prvek změní druh a nechá si místo v trati
 * (Filip, 11. 12. 2026: *„do detailu prvku ‚Vyměnit za…' Souhlas"*).
 *
 * <para>
 * <b>Proč to není smazat a postavit.</b> Smazání nechá v číslech mezeru
 * (1, 2, 4, 5), nový prvek jde na konec a musí se přerovnat — tři úkony
 * a pípání na místo, kde značka už stojí. Výměna je jeden PUT na týž
 * prvek: pořadí, poznámka i značky zůstávají, mění se druh.
 * </para>
 *
 * <para>
 * <b>Brána ↔ jedna bóje.</b> Ze dvou konců na jeden se nechává
 * <b>ta značka, jejíž detail je otevřený</b> — na tu se člověk dívá, když
 * výměnu volí. Druhá zůstane ve vodě jako záznam značky mimo trať:
 * neodebírá se ani nesbírá, protože výměna je rozhodnutí o trati, ne
 * o tom, co leží ve vodě (sebrat ji jde z jejího detailu). Opačný směr se
 * nenabízí: druhý konec by se musel pípnout, a výměna nemá kde měřit.
 * </para>
 *
 * <para>
 * <b>Jméno značky jde s druhem</b> (Filip, 11. 12. 2026: *„nesmí to být
 * matoucí, určitě je potřeba přejmenovat, a pokud jsou tam problémy
 * s čísly, přejmenuj i ostatní, aby to navazovalo"*). Značka dostane
 * jméno, jaké by jí dal průvodce u nové stavby na tomtéž místě, a ostatní
 * značky s číslem, které nesedí na pořadí jejich prvku, se přečíslují.
 * <b>Jméno patří prvku v téhle trati, ne značce</b> (`PrvekTrati.NazevA`
 * na serveru): značku sdílí vzor i klony trati, a klon je kopie pro jednu
 * rozjížďku bez vazby na vzor. Přejmenování tedy nezmění jméno v jiném
 * prvku, v jiné trati ani v záznamu značky.
 * </para>
 */

export type MoznostVymeny = Dlazdice & { klic: string };

/** Klíč dlaždice — jméno je v nabídce jedinečné. */
const klic = (d: Dlazdice) => d.jmeno;

/** Odpovídá ta dlaždice tomu, čím prvek už je? */
export function jeTotez(p: Pick<PrvekSpravy, 'typ' | 'strana' | 'druhStartu'>, d: Dlazdice): boolean {
  return (
    p.typ === d.volba.typ &&
    (p.strana ?? null) === (d.volba.strana ?? null) &&
    (p.druhStartu ?? null) === (d.volba.druhStartu ?? null)
  );
}

/** Jméno druhu, jak ho říká dlaždice „Co stavíš". */
export function jmenoDruhu(p: Pick<PrvekSpravy, 'typ' | 'strana' | 'druhStartu'>): string | null {
  return dlazdiceNabidky().find((d) => jeTotez(p, d))?.jmeno ?? null;
}

/**
 * Za co se prvek dá vyměnit: dlaždice „Co stavíš" bez té, čím už je,
 * a u jednokoncového prvku bez dvoukoncových (druhý konec by se musel
 * pípnout). Pořadí je pořadí nabídky, ať se neučí dvakrát.
 */
export function moznostiVymeny(p: PrvekSpravy): MoznostVymeny[] {
  const maDva = !!p.b;
  return dlazdiceNabidky()
    .filter((d) => !jeTotez(p, d))
    .filter((d) => maDva || !dvaBody(d.volba.typ))
    .map((d) => ({ ...d, klic: klic(d) }));
}

/** Chybí-li u výměny na start nebo cíl směr, tyhle dva připadají v úvahu. */
export function smeryVymeny(p: PrvekSpravy, d: Dlazdice) {
  const cil = d.volba.typ === 'Start' || d.volba.typ === 'Cil';
  if (!cil) return null;
  // Start ↔ cíl si směr nechá: linie se nehnula, jen se jinak jmenuje.
  if (p.smer && (p.typ === 'Start' || p.typ === 'Cil')) return null;
  if (!p.b) return null;
  return kolmice(p.a, p.b) ?? [];
}

/**
 * Tělo PUT pro výměnu. <b>Pořadí, poznámka a značky zůstávají</b>;
 * strana, směr a druh startu se berou z dlaždice, protože k jinému druhu
 * patří jiné (u brány strana být nesmí, u otočné ano).
 *
 * @param ponechat id značky, jejíž detail je otevřený — u výměny na
 *   jednu bóji zůstane právě ta.
 * @param smer vybraný směr, když výměna na start nebo cíl ho potřebuje.
 */
export function vstupVymeny(
  p: PrvekSpravy,
  d: Dlazdice,
  ponechat: number,
  smer: PrvekVstup['smer'] = null,
): PrvekVstup {
  const naDva = dvaBody(d.volba.typ);
  const linie = d.volba.typ === 'Start' || d.volba.typ === 'Cil';
  const a = naDva ? p.a.id : p.b && p.b.id === ponechat ? p.b.id : p.a.id;
  const konecA = a === p.a.id ? p.a : p.b!;
  const jmena = jmenaBodu(d.typ, d.volba, p.poradi);
  const nove = (k: { id: number; nazev: string } | null | undefined, jmeno: string | undefined) =>
    k && jmeno && jmeno !== k.nazev ? jmeno : null;
  return {
    nazevA: nove(konecA, jmena[0]),
    nazevB: naDva ? nove(p.b, jmena[1]) : null,
    typ: d.volba.typ,
    poradi: p.poradi,
    bojeAId: a,
    bojeBId: naDva ? (p.b?.id ?? null) : null,
    strana: d.volba.strana ?? null,
    poznamka: p.poznamka ?? null,
    smer: linie ? (smer ?? (p.typ === 'Start' || p.typ === 'Cil' ? (p.smer ?? null) : null)) : null,
    druhStartu: d.volba.druhStartu ?? null,
  };
}

const velke = (t: string) => t.charAt(0).toLocaleUpperCase('cs') + t.slice(1);

/** Věta následku pod volbou: co se stane, než se klepne „Ano". */
export function vetaVymeny(
  p: PrvekSpravy,
  d: Dlazdice,
  ponechat: number,
  prvky: readonly PrvekSpravy[] = [p],
): string {
  const odchazi = p.b && !dvaBody(d.volba.typ) ? (p.b.id === ponechat ? p.a : p.b) : null;
  const v = vstupVymeny(p, d, ponechat, null);
  const jmena = [v.nazevA, v.nazevB].filter((j): j is string => !!j).map((j) => `„${j}“`);
  const vety = [`Zůstane ${p.poradi}. v trati, značky se nepípají.`];
  if (jmena.length === 1) vety.push(`Značka se přejmenuje na ${jmena[0]}.`);
  if (jmena.length === 2) vety.push(`Značky se přejmenují na ${jmena.join(' a ')}.`);
  if (odchazi) vety.push(`${velke(odchazi.nazev)} z prvku vypadne a zůstane ve vodě jako značka mimo trať.`);
  const dalsi = precislovani(prvky, p.id).length;
  if (dalsi > 0)
    vety.push(
      dalsi === 1
        ? 'U jednoho dalšího prvku se číslo ve jménu značky srovná s pořadím.'
        : `U ${dalsi} dalších prvků se čísla ve jménech značek srovnají s pořadím.`,
    );
  return vety.join(' ');
}

/** Jména, která skládá průvodce: druh, pořadí, u dvou konců který. */
const CISLOVANE = /^(otočná|průjezdní|brána|linie|značka) (\d+)( první konec| druhý konec)?$/;

/**
 * Jméno se správným číslem, když je to jméno od průvodce a číslo nesedí
 * na pořadí. Jména, která někdo napsal jinak (import, starší stavba),
 * nechá být — nevíme, co znamenají.
 */
export function precisluj(nazev: string, poradi: number): string | null {
  const m = CISLOVANE.exec(nazev);
  if (!m || Number(m[2]) === poradi) return null;
  return `${m[1]} ${poradi}${m[3] ?? ''}`;
}

/** Tělo PUT, které prvek nechá, jak je — jen přejmenuje značky. */
export function vstupBezZmeny(q: PrvekSpravy, nazevA: string | null, nazevB: string | null): PrvekVstup {
  return {
    typ: q.typ,
    poradi: q.poradi,
    bojeAId: q.a.id,
    bojeBId: q.b?.id ?? null,
    strana: q.strana ?? null,
    poznamka: q.poznamka ?? null,
    smer: q.smer ?? null,
    druhStartu: q.druhStartu ?? null,
    nazevA,
    nazevB,
  };
}

/**
 * Ostatní prvky, jejichž značky nesou číslo jiného místa v trati
 * (po přerovnání nebo smazání), a čím je přečíslovat. Jména jsou
 * prvků, takže i značka ve dvou prvcích dostane v každém své číslo.
 * <c>krome</c> je prvek, který se právě vyměňuje.
 */
export function precislovani(
  prvky: readonly PrvekSpravy[],
  krome: number,
): { prvek: PrvekSpravy; vstup: PrvekVstup }[] {
  const ven: { prvek: PrvekSpravy; vstup: PrvekVstup }[] = [];
  for (const q of prvky) {
    if (q.id === krome) continue;
    const nove = (k: { nazev: string } | null | undefined) => (k ? precisluj(k.nazev, q.poradi) : null);
    const nA = nove(q.a);
    const nB = nove(q.b);
    if (nA || nB) ven.push({ prvek: q, vstup: vstupBezZmeny(q, nA, nB) });
  }
  return ven;
}

/**
 * Srovnání čísel po odstranění prvku (15. 12. 2026): 1, 2, 4, 5 → 1 až 4,
 * i ve jménech značek. <b>Posílá je appka, ne server při mazání</b>:
 * pořadí jde po síti jako celé číslo, takže kdyby ho server posunul sám,
 * telefon se starším seznamem by jím dva prvky postavil na jedno místo.
 * Je to totéž, co posílá „Změnit pořadí" po prvním posunu.
 */
export function srovnaniPoOdstraneni(
  prvky: readonly PrvekSpravy[],
  odstranene: ReadonlySet<number>,
): { prvek: number; vstup: PrvekVstup }[] {
  return [...prvky]
    .filter((p) => !odstranene.has(p.id))
    .sort((x, y) => x.poradi - y.poradi)
    .flatMap((p, i) => {
      const q = { ...p, poradi: i + 1 };
      const [zmena] = precislovani([q], -1);
      if (zmena) return [{ prvek: p.id, vstup: zmena.vstup }];
      return p.poradi === i + 1 ? [] : [{ prvek: p.id, vstup: vstupBezZmeny(q, null, null) }];
    });
}

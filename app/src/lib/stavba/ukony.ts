import {
  pipni,
  seberBoji,
  smazPrvek,
  upravPrvek,
  zalozPrvek,
  znaceniBoje,
  type PipnutiVstup,
  type PrvekVstup,
  type ZnaceniBoje,
} from '../api';
import { cekajici, vyprazdni, zarad, type Odesilatele } from '../outbox';
import { nahrajFotkuBoje } from './fotka';

/**
 * Úkony stavitele, které se nesmějí ztratit bez signálu.
 *
 * <para>
 * <b>Proč tudy.</b> Do 22. 11. 2026 volal detail značky API přímo, takže
 * bez signálu spadl a stavitel se dozvěděl „nepovedlo se to". Jenže on je
 * na vodě a signál se mu nevrátí tím, že to zkusí potřetí — tohle je
 * přesně ten případ, kvůli kterému fronta existuje.
 * </para>
 *
 * <para>
 * <b>Každý druh má svůj klíč a ten nese záměr</b>, ne náhodu: dvakrát
 * zmáčknuté sebrání téže bóje je jeden úkon, kdežto dvě přebarvení za
 * sebou jsou dva a musí dojít v pořadí.
 * </para>
 */

export const SEBRANI = 'boje-sebrani';
export const ZNACENI = 'boje-znaceni';
export const PRESUN = 'boje-presun';
export const SMAZANI = 'prvek-smazani';
export const PORADI = 'prvek-poradi';
export const ZNOVU = 'prvek-znovu';
export const VYMENA = 'prvek-vymena';
export const ODSTRANENI = 'prvek-odstraneni';
export const FOTKA = 'boje-fotka';

type Kam = { serie: string; zavod: string };

export function zaradSebrani(kam: Kam, boje: number, nazev: string): void {
  // Sebrání je razítko: dvakrát zmáčknuté je pořád jedno.
  zarad(SEBRANI, `${SEBRANI}:${kam.serie}:${kam.zavod}:${boje}`, `Sebrat ${nazev}`, {
    ...kam,
    boje,
  });
}

export function zaradZnaceni(
  kam: Kam,
  boje: number,
  nazev: string,
  vstup: ZnaceniBoje,
  kdy = Date.now(),
): void {
  // Dvě přebarvení za sebou jsou dva úkony a pořadí mezi nimi rozhoduje,
  // takže klíč nese i okamžik stisku.
  zarad(ZNACENI, `${ZNACENI}:${boje}:${kdy}`, `Přebarvit ${nazev}`, { ...kam, boje, vstup });
}

export function zaradPresun(
  kam: Kam,
  nazev: string,
  vstup: PipnutiVstup,
  kdy = Date.now(),
): void {
  zarad(PRESUN, `${PRESUN}:${vstup.nahrazujeId}:${kdy}`, `Přesunout ${nazev}`, {
    ...kam,
    vstup,
  });
}

export function zaradSmazani(kam: Kam, prvek: number, popis: string): void {
  zarad(SMAZANI, `${SMAZANI}:${prvek}`, `Smazat ${popis}`, { ...kam, prvek });
}

/**
 * <b>Odstranit z trati</b> (TR3c-2, 14. 12. 2026): smaže prvek a sebere
 * bóje, které nezůstaly v jiném prvku — totéž, co dělá web.
 *
 * <para>
 * <b>Jeden úkon, ne dva.</b> Fronta se zastavuje po druzích, takže
 * smazání a sebrání jako dva druhy by se mohly rozejít: odmítnuté
 * smazání a přitom sebraná bóje, na kterou prvek dál ukazuje. Tady jde
 * sebrání až po smazání, a opakování po napůl doběhlém pokusu je
 * bezpečné — smazaný prvek vrátí 404 a sebrání je razítko.
 * </para>
 */
export function zaradOdstraneni(kam: Kam, prvek: number, popis: string, boje: number[]): void {
  zarad(ODSTRANENI, `${ODSTRANENI}:${prvek}`, `Odstranit ${popis}`, { ...kam, prvek, boje });
}

/** Prvky, jejichž odstranění ještě leží ve frontě — seznam je dál ukazuje. */
export function odstranovanePrvky(): Set<number> {
  return new Set(cekajici(ODSTRANENI).map((u) => Number((u.telo as { prvek?: number }).prvek)));
}

export async function odstranPrvek(
  u: Kam & { prvek: number; boje: number[] },
  smaz: typeof smazPrvek = smazPrvek,
  seber: typeof seberBoji = seberBoji,
): Promise<void> {
  try {
    await smaz(u.serie, u.zavod, u.prvek);
  } catch (e) {
    // Prvek už je pryč: předchozí pokus ho smazal a ztratila se odpověď.
    if ((e as { stav?: number }).stav !== 404) throw e;
  }
  for (const b of u.boje) await seber(u.serie, u.zavod, b);
}

export function zaradPoradi(kam: Kam, prvek: number, vstup: PrvekVstup): void {
  // Klíč nese i pořadí: dvě přerovnání téhož prvku jsou dva úkony.
  zarad(PORADI, `${PORADI}:${prvek}:${vstup.poradi}`, `Přerovnat prvek ${prvek}`, {
    ...kam,
    prvek,
    vstup,
  });
}

export function zaradZnovu(kam: Kam, popis: string, vstup: PrvekVstup, kdy = Date.now()): void {
  // Dva průjezdy po téže bóji jsou dva úkony, klíč proto nese okamžik.
  // <b>Pozor na ztracenou odpověď</b>: založení není idempotentní, takže
  // kdyby server zapsal a odpověď se ztratila, fronta pošle znovu a vznikne
  // dvojí průjezd. Je vidět v seznamu a smaže se; `postav` s klíčem tu
  // nejde, protože staví vždycky nové bóje.
  zarad(ZNOVU, `${ZNOVU}:${vstup.bojeAId}:${kdy}`, `Projet znovu ${popis}`, { ...kam, vstup });
}

export function zaradVymenu(
  kam: Kam,
  prvek: number,
  popis: string,
  vstup: PrvekVstup,
  kdy = Date.now(),
): void {
  // Dvě výměny téhož prvku za sebou jsou dva úkony a musí dojít v pořadí
  // (brána → otočná → průjezdní), klíč proto nese okamžik stisku.
  zarad(VYMENA, `${VYMENA}:${prvek}:${kdy}`, `Vyměnit ${popis}`, { ...kam, prvek, vstup });
}

/**
 * Fotka k bóji (TR6). Soubor už leží u appky (`ulozFotku`), ve frontě je
 * jen jeho adresa. Dvě fotky téže bóje jsou dvě, klíč proto nese okamžik.
 */
export function zaradFotku(
  kam: Kam,
  boje: number,
  nazev: string,
  soubor: string,
  typ: string,
  kdy = Date.now(),
): void {
  zarad(FOTKA, `${FOTKA}:${boje}:${kdy}`, `Fotka ${nazev}`, { ...kam, boje, soubor, typ });
}

/**
 * Kdo umí který druh odeslat.
 *
 * <b>Těla jsou prostá data</b>, protože přežívají konec appky: v tabulce
 * leží jako JSON a odesílatel z nich skládá volání znovu.
 */
export const ODESILATELE: Odesilatele = {
  [SEBRANI]: (t: never) => {
    const u = t as unknown as Kam & { boje: number };
    return seberBoji(u.serie, u.zavod, u.boje);
  },
  [ZNACENI]: (t: never) => {
    const u = t as unknown as Kam & { boje: number; vstup: ZnaceniBoje };
    return znaceniBoje(u.serie, u.zavod, u.boje, u.vstup);
  },
  [PRESUN]: (t: never) => {
    const u = t as unknown as Kam & { vstup: PipnutiVstup };
    return pipni(u.serie, u.zavod, u.vstup);
  },
  [SMAZANI]: (t: never) => {
    const u = t as unknown as Kam & { prvek: number };
    return smazPrvek(u.serie, u.zavod, u.prvek);
  },
  [ODSTRANENI]: (t: never) =>
    odstranPrvek(t as unknown as Kam & { prvek: number; boje: number[] }),
  [ZNOVU]: (t: never) => {
    const u = t as unknown as Kam & { vstup: PrvekVstup };
    return zalozPrvek(u.serie, u.zavod, u.vstup);
  },
  [VYMENA]: (t: never) => {
    const u = t as unknown as Kam & { prvek: number; vstup: PrvekVstup };
    return upravPrvek(u.serie, u.zavod, u.prvek, u.vstup);
  },
  [FOTKA]: (t: never) => {
    const u = t as unknown as Kam & { boje: number; soubor: string; typ: string };
    return nahrajFotkuBoje(u.serie, u.zavod, u.boje, u.soubor, u.typ);
  },
  [PORADI]: (t: never) => {
    const u = t as unknown as Kam & { prvek: number; vstup: PrvekVstup };
    return upravPrvek(u.serie, u.zavod, u.prvek, u.vstup);
  },
};

/** Pošle, co z úkonů stavitele jde. */
export const posliUkony = () => vyprazdni(ODESILATELE);

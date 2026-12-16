/**
 * Vyměnit za…: prvek změní druh a nechá si místo v trati
 * (Filip, 11. 12. 2026). Měří se, co jde na server: pořadí a poznámka
 * zůstávají, u brány na jednu bóji zůstane otevřený konec, a z jedné
 * bóje na dvoukoncový prvek se výměna nenabízí.
 */
import assert from 'node:assert/strict';

import { akceDetailu } from '../src/lib/detail-prvku.ts';
import {
  moznostiVymeny,
  precislovani,
  precisluj,
  smeryVymeny,
  srovnaniPoOdstraneni,
  vetaVymeny,
  vstupVymeny,
} from '../src/lib/stavba/vymena.ts';
import { prerovnani } from '../src/lib/stavba/poradi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try {
    f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

const konec = (id: number, nazev: string, sirka: number, delka: number) =>
  ({ id, nazev, sirka, delka, zdroj: 'Telefon' }) as any;

const brana = {
  id: 7, typ: 'Brana', poradi: 3, strana: null, poznamka: 'u ostrova', smer: null, druhStartu: null,
  a: konec(11, 'brána levá', 49.5188, 14.1739), b: konec(12, 'brána pravá', 49.5190, 14.1745),
} as any;
const otocna = {
  id: 8, typ: 'OtocnaBoje', poradi: 2, strana: 'PoLeve', poznamka: null, smer: null, druhStartu: null,
  a: konec(13, 'bóje 1', 49.52, 14.17), b: null,
} as any;
const start = { ...brana, id: 9, typ: 'Start', poradi: 1, smer: 'S', druhStartu: 'PevnaLinie', poznamka: null } as any;

const za = (p: any, jmeno: string) => {
  const d = moznostiVymeny(p).find((m) => m.jmeno === jmeno);
  assert.ok(d, `v nabídce chybí ${jmeno}`);
  return d!;
};

zkus('nabídka je „Co stavíš" bez toho, čím prvek už je', () => {
  const jmena = moznostiVymeny(brana).map((m) => m.jmeno);
  assert.ok(!jmena.includes('Brána'));
  assert.equal(jmena.length, 11);
});

zkus('z jedné bóje se na dvoukoncový prvek nevyměňuje — druhý konec by se musel pípnout', () => {
  const typy = moznostiVymeny(otocna).map((m) => m.volba.typ);
  assert.deepEqual([...new Set(typy)].sort(), ['OtocnaBoje', 'PrujezdniBoje']);
  assert.ok(!moznostiVymeny(otocna).some((m) => m.jmeno === 'Otočná — levobokem'));
});

zkus('brána na otočnou: pořadí a poznámka zůstanou, zůstane otevřený konec', () => {
  const v = vstupVymeny(brana, za(brana, 'Otočná — pravobokem'), 12);
  assert.equal(v.typ, 'OtocnaBoje');
  assert.equal(v.poradi, 3);
  assert.equal(v.poznamka, 'u ostrova');
  assert.equal(v.bojeAId, 12);
  assert.equal(v.bojeBId, null);
  assert.equal(v.strana, 'PoPrave');
  assert.match(vetaVymeny(brana, za(brana, 'Otočná — pravobokem'), 12), /Brána levá z prvku vypadne/);
});

zkus('brána na otočnou bránu: oba konce zůstanou, strana se nezapisuje', () => {
  const v = vstupVymeny(brana, za(brana, 'Otočná brána'), 11);
  assert.equal(v.bojeAId, 11);
  assert.equal(v.bojeBId, 12);
  assert.equal(v.strana, null);
  assert.doesNotMatch(vetaVymeny(brana, za(brana, 'Otočná brána'), 11), /vypadne/);
});

zkus('start na cíl si směr nechá, brána na start se na něj zeptá', () => {
  assert.equal(smeryVymeny(start, za(start, 'Cíl')), null);
  assert.equal(vstupVymeny(start, za(start, 'Cíl'), 11).smer, 'S');
  assert.equal(vstupVymeny(start, za(start, 'Cíl'), 11).druhStartu, null);
  const smery = smeryVymeny(brana, za(brana, 'Start — pevná linie'));
  assert.equal(smery?.length, 2);
  const v = vstupVymeny(brana, za(brana, 'Start — pevná linie'), 11, smery![0]);
  assert.equal(v.smer, smery![0]);
  assert.equal(v.druhStartu, 'PevnaLinie');
});

zkus('výměnu nabízí jen tam, kde se smí mazat', () => {
  const z = { naServeru: true, zamceno: false, opakuje: false, jePomocnik: false };
  assert.ok(akceDetailu(z).includes('vymenit'));
  assert.ok(!akceDetailu({ ...z, jePomocnik: true }).includes('vymenit'));
  assert.ok(!akceDetailu({ ...z, opakuje: true }).includes('vymenit'));
  assert.ok(!akceDetailu({ ...z, zamceno: true }).includes('vymenit'));
});


zkus('výměna přejmenuje značku jako průvodce u nové stavby na tomtéž místě', () => {
  const v = vstupVymeny(brana, za(brana, 'Otočná — pravobokem'), 12);
  assert.equal(v.nazevA, 'otočná 3');
  assert.equal(v.nazevB, null);
  const s = vstupVymeny(brana, za(brana, 'Start — pevná linie'), 12, 'S');
  assert.deepEqual([s.nazevA, s.nazevB], ['start u plavidla', 'start u bóje']);
  assert.match(vetaVymeny(brana, za(brana, 'Otočná — pravobokem'), 12, [brana]), /přejmenuje na „otočná 3“/);
});

zkus('jméno patří prvku: značka sdílená s jiným prvkem se v tomhle přejmenuje taky', () => {
  const jinde = { ...otocna, id: 20, poradi: 5, a: brana.b } as any;
  const v = vstupVymeny(brana, za(brana, 'Otočná — pravobokem'), 12);
  assert.equal(v.nazevA, 'otočná 3');
  // Přečíslování posuzuje každý prvek zvlášť, i když značku sdílí.
  const r = precislovani([brana, { ...jinde, a: { ...brana.b, nazev: 'otočná 3' } }], brana.id);
  assert.equal(r[0].vstup.nazevA, 'otočná 5');
});

zkus('čísla ve jménech ostatních značek se srovnají s pořadím, cizí jména zůstanou', () => {
  assert.equal(precisluj('otočná 4', 2), 'otočná 2');
  assert.equal(precisluj('brána 5 druhý konec', 3), 'brána 3 druhý konec');
  assert.equal(precisluj('otočná 2', 2), null);
  assert.equal(precisluj('bóje u hráze', 2), null);
  const posunuta = { ...otocna, id: 21, poradi: 2, a: konec(30, 'otočná 4', 49.5, 14.1) } as any;
  const r = precislovani([brana, posunuta, otocna], brana.id);
  assert.equal(r.length, 1);
  assert.equal(r[0].prvek.id, 21);
  assert.equal(r[0].vstup.nazevA, 'otočná 2');
  assert.equal(r[0].vstup.typ, 'OtocnaBoje');
  assert.equal(r[0].vstup.poradi, 2);
  assert.equal(r[0].vstup.strana, 'PoLeve');
});

zkus('po „Hotovo, pořadí sedí" dostanou prohozené prvky číslo nového místa', () => {
  const prvni = { ...otocna, id: 31, poradi: 1, a: konec(41, 'otočná 1', 49.5, 14.1) } as any;
  const druhy = { ...otocna, id: 32, poradi: 2, a: konec(42, 'otočná 2', 49.5, 14.2) } as any;
  const ukony = prerovnani([prvni, druhy], 32, true);
  const po = [prvni, druhy].map((p) => {
    const u = ukony.find((x) => x.prvek === p.id);
    return u ? { ...p, poradi: u.vstup.poradi } : p;
  });
  const r = precislovani(po, -1);
  assert.deepEqual(
    r.map((x) => [x.prvek.id, x.vstup.poradi, x.vstup.nazevA]),
    [[31, 2, 'otočná 2'], [32, 1, 'otočná 1']],
  );
});

zkus('po odstranění se čísla srovnají i ve jménech a nic navíc se neposílá', () => {
  const p = (id: number, poradi: number, nazev: string) =>
    ({ ...otocna, id, poradi, a: konec(id + 100, nazev, 49.5, 14.1) }) as any;
  const trat = [p(1, 1, 'start'), p(2, 2, 'otočná 2'), p(3, 3, 'brána'), p(4, 4, 'otočná 4'), p(5, 5, 'cíl')];
  const u = srovnaniPoOdstraneni(trat, new Set([3]));
  assert.deepEqual(
    u.map((x) => [x.prvek, x.vstup.poradi, x.vstup.nazevA]),
    [[4, 3, 'otočná 3'], [5, 4, null]],
  );
  // Bóje a strana se s číslem neztratí, server sadu přepisuje celou.
  assert.equal(u[0].vstup.bojeAId, 104);
  assert.equal(u[0].vstup.strana, 'PoLeve');
  // Odebraný poslední prvek žádnou mezeru nenechá.
  assert.deepEqual(srovnaniPoOdstraneni(trat, new Set([5])), []);
});

console.log(`  ${prosly} prošlo`);

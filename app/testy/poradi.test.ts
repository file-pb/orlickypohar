/**
 * Přerovnání prvku v seznamu trati (`src/lib/stavba/poradi.ts`).
 */
import assert from 'node:assert/strict';

import { moznostiPosunu, prerovnani } from '../src/lib/stavba/poradi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const prvek = (id: number, poradi: number) =>
  ({ id, typ: 'OtocnaBoje' as const, poradi, a: { id: 100 + id }, b: null });
const trat = [prvek(1, 1), prvek(2, 2), prvek(3, 3)];

zkus('výš prohodí se sousedem a pošle jen ty dva', () => {
  const u = prerovnani(trat, 3, true);
  assert.deepEqual(u.map((x) => [x.prvek, x.vstup.poradi]), [[3, 2], [2, 3]]);
  assert.equal(u[0].vstup.bojeAId, 103);
});

zkus('níž u posledního a výš u prvního nedělá nic', () => {
  assert.deepEqual(prerovnani(trat, 3, false), []);
  assert.deepEqual(prerovnani(trat, 1, true), []);
});

zkus('přerovnání drží zbytek tvaru prvku', () => {
  const start = { ...prvek(1, 1), typ: 'Start' as const, smer: 'S' as const, b: { id: 9 } };
  const u = prerovnani([start, prvek(2, 2)], 1, false);
  const s = u.find((x) => x.prvek === 1)!;
  assert.equal(s.vstup.smer, 'S');
  assert.equal(s.vstup.bojeBId, 9);
});

zkus('šipky podle místa v trati', () => {
  assert.deepEqual(moznostiPosunu([{ id: 1 }], trat, false), { prvek: 1, vys: false, niz: true });
  assert.deepEqual(moznostiPosunu([{ id: 2 }], trat, false), { prvek: 2, vys: true, niz: true });
  assert.deepEqual(moznostiPosunu([{ id: 3 }], trat, false), { prvek: 3, vys: true, niz: false });
});

zkus('značka s opakovaným průjezdem, pomocník ani prvek mimo server se nepřerovnává', () => {
  assert.equal(moznostiPosunu([{ id: 1 }, { id: 3 }], trat, false), null);
  assert.equal(moznostiPosunu([{ id: 1 }], trat, true), null);
  assert.equal(moznostiPosunu([{}], trat, false), null);
});

console.log(`\n${prosly} prošlo`);

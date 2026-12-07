/**
 * Náhled trati ve výběru: trať se musí vejít na šířku i na výšku a stejný
 * předpis je jedna dlaždice, za kterou se posílá volná trať.
 */
import assert from 'node:assert/strict';

import { skupinyTrati, vyrezNahledu } from '../lib/nahled-trati.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

console.log('Náhled trati');

zkus('bez bodů žádný výřez', () => {
  assert.equal(vyrezNahledu([], 240, 150), null);
});

zkus('dlouhá trať od severu k jihu se vejde na výšku', () => {
  const body = [{ sirka: 49.55, delka: 14.20 }, { sirka: 49.51, delka: 14.205 }];
  const v = vyrezNahledu(body, 240, 150)!;
  for (const b of body) {
    const p = v.naPlatno(b.sirka, b.delka);
    assert.ok(p.x >= 0 && p.x <= 240, `x ${p.x}`);
    assert.ok(p.y >= 0 && p.y <= 150, `y ${p.y}`);
  }
  assert.ok(v.dlazdice.length > 0);
});

zkus('jedna bóje nepřiblíží na maximum, nechá vodu kolem', () => {
  const v = vyrezNahledu([{ sirka: 49.5, delka: 14.2 }], 240, 150)!;
  assert.ok(v.metruNaPixel * 240 >= 300, `${v.metruNaPixel * 240} m na šířku`);
});

zkus('stejný otisk = jedna dlaždice, posílá se volná', () => {
  const s = skupinyTrati([
    { id: 4, otisk: 'A', jdePriradit: false },
    { id: 3, otisk: 'B', jdePriradit: false },
    { id: 2, otisk: 'A', jdePriradit: true },
    { id: 1, otisk: null, jdePriradit: true },
  ]);
  assert.equal(s.length, 3);
  assert.equal(s[0].za.id, 2);
  assert.deepEqual(s[0].clenove.map((t) => t.id), [4, 2]);
  assert.equal(s[2].za.id, 1);
});

zkus('bez volné se posílá nejnovější', () => {
  const s = skupinyTrati([{ id: 7, otisk: 'X', jdePriradit: false }, { id: 5, otisk: 'X', jdePriradit: false }]);
  assert.equal(s[0].za.id, 7);
});

console.log(`\n${prosly} prošlo`);

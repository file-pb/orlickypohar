/**
 * Rozložení mapky trati (`src/lib/mapka-trati.ts`): že se trať vejde,
 * že detail soustředí bóji doprostřed a že dráha po vodě vznikne.
 */
import assert from 'node:assert/strict';

import { kulateMetry, naMapuZeSpravy, rozlozMapku, type PrvekNaMape } from '../src/lib/mapka-trati.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

// Trojúhelník u Velkého Víru: start, dvě otočné, cíl na startu.
const plavidlo = { id: 1, nazev: 'start u plavidla', sirka: 49.5195, delka: 14.1702 };
const bojeStartu = { id: 2, nazev: 'start u bóje', sirka: 49.5193, delka: 14.1688 };
const trat: PrvekNaMape[] = [
  { klic: 1, typ: 'Start', poradi: 1, konce: [plavidlo, bojeStartu], smer: 'S' },
  { klic: 2, typ: 'OtocnaBoje', poradi: 2, konce: [{ id: 3, nazev: 'návětrná', sirka: 49.5260, delka: 14.1640 }], strana: 'PoLeve' },
  { klic: 3, typ: 'OtocnaBoje', poradi: 3, konce: [{ id: 4, nazev: 'odvětrná', sirka: 49.5230, delka: 14.1675 }], strana: 'PoLeve' },
  { klic: 4, typ: 'Cil', poradi: 4, konce: [plavidlo, bojeStartu] },
];

zkus('celá trať se vejde do výřezu', () => {
  const r = rozlozMapku(trat, 360)!;
  for (const s of r.skupiny) for (const k of s.konce) {
    assert.ok(k.x > 0 && k.x < 360, `x mimo: ${k.x}`);
    assert.ok(k.y > 0 && k.y < r.vyska, `y mimo: ${k.y}`);
  }
  assert.ok(r.dlazdice.length > 0);
});

zkus('trať sever–jih se na tabletu vejde i na výšku', () => {
  const dlouha: PrvekNaMape[] = [
    { klic: 1, typ: 'OtocnaBoje', poradi: 1, konce: [{ id: 1, nazev: 'jih', sirka: 49.5195, delka: 14.17 }] },
    { klic: 2, typ: 'OtocnaBoje', poradi: 2, konce: [{ id: 2, nazev: 'sever', sirka: 49.5332, delka: 14.17 }] },
  ];
  for (const sirka of [358, 712, 992]) {
    const r = rozlozMapku(dlouha, sirka)!;
    for (const s of r.skupiny) for (const k of s.konce)
      assert.ok(k.y > 10 && k.y < r.vyska - 10, `šířka ${sirka}: y=${k.y.toFixed(0)} mimo výšku ${r.vyska}`);
  }
});

zkus('start a cíl na týchž bójích jsou jedna skupina se dvěma členy', () => {
  const r = rozlozMapku(trat, 360)!;
  const linie = r.skupiny.find((s) => s.konce.length === 2)!;
  assert.deepEqual(linie.clenove.map((c) => c.typ), ['Start', 'Cil']);
  assert.equal(r.skupiny.length, 3);
});

zkus('dráha po vodě vznikne a vede přes uzly', () => {
  const r = rozlozMapku(trat, 360)!;
  assert.ok(r.tahy.length >= 1 && r.tahy.flat().length > 4, 'žádná spojnice');
});

zkus('detail dá bóji doprostřed a zvýrazní ji', () => {
  const r = rozlozMapku(trat, 360, { soustredit: 3, nejniz: 200 })!;
  assert.equal(r.vyska, 200);
  assert.ok(Math.abs(r.zvyraznena!.x - 180) < 1);
  assert.ok(Math.abs(r.zvyraznena!.y - 100) < 1);
});

zkus('neznámá bóje ani prázdná trať mapku nedají', () => {
  assert.equal(rozlozMapku(trat, 360, { soustredit: 99 }), null);
  assert.equal(rozlozMapku([], 360), null);
});

zkus('přiblížení míří na bóji, ne do středu obdélníku kolem trati', () => {
  // Trať do L: střed obdélníku (49.62, 14.22) leží mimo dráhu, třeba na
  // poloostrově (Izolepa, trať 4; Filip 10. 12. 2026).
  const lko: PrvekNaMape[] = [
    { klic: 1, typ: 'OtocnaBoje', poradi: 1, konce: [{ id: 1, nazev: 'a', sirka: 49.60, delka: 14.20 }], strana: 'PoLeve' },
    { klic: 2, typ: 'OtocnaBoje', poradi: 2, konce: [{ id: 2, nazev: 'b', sirka: 49.60, delka: 14.24 }], strana: 'PoLeve' },
    { klic: 3, typ: 'OtocnaBoje', poradi: 3, konce: [{ id: 3, nazev: 'c', sirka: 49.64, delka: 14.24 }], strana: 'PoLeve' },
  ];
  const cela = rozlozMapku(lko, 360)!;
  assert.ok(Math.abs(cela.stred.sirka - 49.62) < 1e-9, 'celá trať zůstává na středu');
  const blizko = rozlozMapku(lko, 360, { pribliz: 1 })!;
  assert.deepEqual(blizko.stred, { sirka: 49.60, delka: 14.24 });
  // Posun prstem má přednost.
  const posunuto = rozlozMapku(lko, 360, { pribliz: 1, stred: { sirka: 49.61, delka: 14.21 } })!;
  assert.deepEqual(posunuto.stred, { sirka: 49.61, delka: 14.21 });
});

zkus('bod jen z mapy si mapka nese, ať ho nakreslí kroužkem (TR1-3)', () => {
  const m = naMapuZeSpravy([
    {
      id: 1,
      typ: 'Brana',
      poradi: 1,
      a: { id: 10, nazev: 'L', sirka: 49.5, delka: 14.1, zdroj: 'Mapa' },
      b: { id: 11, nazev: 'P', sirka: 49.5, delka: 14.11, zdroj: 'Telefon' },
    },
  ]);
  assert.deepEqual(m[0].konce.map((k) => k.zMapy), [true, false]);
});

zkus('měřítko je kulaté číslo', () => {
  assert.equal(kulateMetry(137), 100);
  assert.equal(kulateMetry(260), 200);
  assert.equal(kulateMetry(730), 500);
});

console.log(`\n${prosly} prošlo`);

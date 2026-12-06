/**
 * Podobná loď, než vznikne druhá. Server páruje jen přesné jméno, takže
 * tohle je jediné místo, které „Far Star 3" a „FAR STAR III" pozná jako
 * jednu loď — a zároveň nesmí podobnost vyrábět tam, kde žádná není.
 */
import assert from 'node:assert/strict';

import { normalizujJmeno, podobneLode } from '../lib/podobne-lode.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const lode = [
  { lod: 'FAR STAR III', cisloPlachty: 'CZE 434' },
  { lod: 'Anička', cisloPlachty: 'CZE 1' },
  { lod: 'Bóra', cisloPlachty: null },
];

console.log('Podobné lodě');

zkus('římská číslovka, velikost písmen a pomlčka jsou jedno jméno', () => {
  assert.equal(normalizujJmeno('Far-Star 3'), normalizujJmeno('FAR STAR III'));
});

zkus('diakritika jméno nemění', () => {
  assert.deepEqual(podobneLode('Anicka', null, lode).map((l) => l.lod), ['Anička']);
});

zkus('stejné číslo plachty najde loď i pod jiným jménem', () => {
  assert.deepEqual(podobneLode('Hvězda', 'cze-434', lode).map((l) => l.lod), ['FAR STAR III']);
});

zkus('číslo plachty napsané do pole se jménem se hledá taky', () => {
  assert.deepEqual(podobneLode('CZE434', null, lode).map((l) => l.lod), ['FAR STAR III']);
});

zkus('přesně stejné jméno není podobná loď, ale tatáž', () => {
  assert.deepEqual(podobneLode('FAR STAR III', null, lode), []);
});

zkus('jiná loď nic nenajde', () => {
  assert.deepEqual(podobneLode('Vlnka', 'CZE 999', lode), []);
});

zkus('krátké číslo plachty nepáruje naslepo', () => {
  // „1" by sedělo na půlku poháru; páruje se až od tří znaků.
  assert.deepEqual(podobneLode('Vlnka', '1', lode), []);
});

zkus('číslo plachty bez předpony země je tatáž plachta', () => {
  assert.deepEqual(podobneLode('Hvězda', '434', lode).map((l) => l.lod), ['FAR STAR III']);
});

console.log(`\n  ${prosly} v pořádku`);

/**
 * Jeden vstup pro všechny druhy kódu (ZAVER rozcestníku appky, B-2).
 * Měří se, co appka rozhodne sama, než se zeptá serveru: osm znaků je kód
 * k účtu, šest rozhodne server, jiná délka se neposílá vůbec.
 */
import assert from 'node:assert/strict';

import { kodZeVstupu } from '../src/lib/klic-uctu.ts';
import { coSKodem } from '../src/lib/rozpoznani-kodu.ts';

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

zkus('kód k účtu jde rovnou na napojení', () => {
  assert.equal(coSKodem(kodZeVstupu('jkm6 2q7p')), 'ucet');
});

zkus('šest znaků rozhodne server — pozvánka i kód do posádky', () => {
  assert.equal(coSKodem(kodZeVstupu('abc-def')), 'zeptat');
});

zkus('prázdno a jiná délka se neposílají', () => {
  assert.equal(coSKodem(''), 'prazdny');
  assert.equal(coSKodem(kodZeVstupu('ABC23')), 'delka');
  assert.equal(coSKodem(kodZeVstupu('ABCDEFGHJ')), 'delka');
});

console.log(`  ${prosly} prošlo`);

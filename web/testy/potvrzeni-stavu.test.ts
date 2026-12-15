/**
 * Potvrzení po přepnutí stavu rozjížďky říká, co se stalo (DR15-1 až 3).
 *
 * Hlídá, aby se nevrátil popis tlačítka („Vrátit zpátky s důvodem…")
 * a aby důvod patřil stavu, o kterém věta mluví.
 */
import assert from 'node:assert/strict';

import { potvrzeniPrepnuti } from '../lib/potvrzeni-stavu.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}
const KDO = '1. rozjížďka';

zkus('vrácená k opravě zopakuje důvod', () => {
  assert.equal(
    potvrzeniPrepnuti(KDO, 'KRevizi', 'Schvaleno', { stavVysledku: 'KRevizi', duvodRevize: 'U PEZI sedí čas, ne pořadí.' }),
    '1. rozjížďka je vrácená k opravě — „U PEZI sedí čas, ne pořadí.“ Zápis je odemčený a zamkne ho uznání regaty.',
  );
});

zkus('žádný přechod nemluví rozkazem ani popisem tlačítka', () => {
  for (const na of ['Navrzeno', 'Schvaleno', 'Potvrzeno', 'KRevizi', 'Eliminovano'] as const) {
    const v = potvrzeniPrepnuti(KDO, na);
    assert.match(v, /^1\. rozjížďka je /, na);
    assert.doesNotMatch(v, /Vrátit/, na);
  }
});

zkus('návrat ze zrušené není otevření k opravě', () => {
  assert.match(potvrzeniPrepnuti(KDO, 'Navrzeno', 'Eliminovano'), /zpátky ve hře/);
  assert.match(potvrzeniPrepnuti(KDO, 'Navrzeno', 'KRevizi'), /otevřená k opravě/);
});

zkus('důvod jiného stavu se do věty nedostane', () => {
  const r = { stavVysledku: 'Eliminovano' as const, duvodRevize: 'stará chyba', duvodZruseni: 'Přešla bouřka' };
  assert.match(potvrzeniPrepnuti(KDO, 'Eliminovano', 'Navrzeno', r), /zrušená — „Přešla bouřka“ Nepočítá/);
  assert.doesNotMatch(potvrzeniPrepnuti(KDO, 'KRevizi', 'Schvaleno', r), /stará chyba/);
});

zkus('dlouhý důvod se zkrátí na 120 znaků', () => {
  const v = potvrzeniPrepnuti(KDO, 'KRevizi', '', { stavVysledku: 'KRevizi', duvodRevize: 'ř'.repeat(400) });
  assert.equal([...v.match(/„(.*)“/)![1]].length, 120);
});

console.log(`\n${prosly} prošlo`);

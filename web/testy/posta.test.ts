/**
 * Fronta e-mailů ve správě (Filip 11. 12. 2026): kolik čeká a kdy odejde.
 */
import assert from 'node:assert/strict';

import { vetaPosty } from '../lib/posta-veta.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('vyčerpaná dávka řekne čas v Praze', () => {
  assert.equal(vetaPosty({ zapnuto: true, ceka: 3, dalsiDavkaV: '2026-12-12T09:34:00Z' }),
    'Dávka je vyčerpaná. Další maily odejdou v 10:34.');
});
zkus('volná dávka pošle do minuty', () => {
  assert.equal(vetaPosty({ zapnuto: true, ceka: 3, dalsiDavkaV: null }), 'Odejdou do minuty.');
});
zkus('vypnutá pošta s frontou řekne, že nic neztratí', () => {
  assert.match(vetaPosty({ zapnuto: false, ceka: 2 }), /čekají a odejdou/);
});
zkus('prázdná fronta nic neslibuje o čase dávky', () => {
  assert.equal(vetaPosty({ zapnuto: true, ceka: 0, dalsiDavkaV: '2026-12-12T09:34:00Z' }),
    'Nic nečeká. Co přibude, odejde do minuty.');
});

console.log(`\n${prosly} prošlo`);

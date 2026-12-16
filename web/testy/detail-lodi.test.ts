/** NA9-3: staré adresy tabu Lodě vedou na detail lodi i s hláškou. */
import assert from 'node:assert/strict';

import { adresaDetailuLodi, staraAdresaLodi } from '../lib/detail-lodi.ts';

assert.equal(adresaDetailuLodi('2026', 14), '/sprava/2026/lode/14');
assert.equal(staraAdresaLodi('2026', { lod: '14' }), '/sprava/2026/lode/14');
assert.equal(
  staraAdresaLodi('2026', { lod: '14', chyba: 'Napiš důvod' }),
  '/sprava/2026/lode/14?chyba=Napi%C5%A1+d%C5%AFvod',
);
// Bez lodi, s nesmyslem i se starou kotvou řádku do Kalendáře.
assert.equal(staraAdresaLodi('2026', {}), '/sprava/2026?odkud=lode');
assert.equal(staraAdresaLodi('2026', { lod: 'x' }), '/sprava/2026?odkud=lode');
assert.equal(staraAdresaLodi('2026', { lod: '-1', stav: 'Schvalena', p: '7' }), '/sprava/2026?stav=Schvalena&odkud=lode');

console.log('  ok   staré adresy lodí');

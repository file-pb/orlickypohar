/**
 * Nabídka „přesunout i tam" po přenastavení bóje (Filip, 11. 12. 2026).
 * Věty jsou na webu a v appce dvakrát — appka web importovat nemůže —
 * takže se tu hlídá i to, že se obě kopie neroztáhly.
 */
import assert from 'node:assert/strict';

import * as web from '../lib/klony-boje.ts';
import * as appka from '../../app/src/lib/stavba/klony.ts';

assert.equal(web.popisTrati({ rozjizdka: 4, stav: 'Hotovo' }), '4. rozjížďka · trať hotová');
assert.equal(web.popisTrati({ rozjizdka: 2, stav: 'Rozestaveno' }), '2. rozjížďka · trať rozestavěná');
assert.equal(web.popisTrati({ rozjizdka: null, stav: 'Hotovo' }), 'trať bez rozjížďky · hotová');

assert.equal(
  web.vetaNabidky('bóje 1', 1),
  'Jedna nejetá rozjížďka má trať pořád se starou polohou bóje 1. Přesunout ji i tam?',
);
assert.equal(
  web.vetaNabidky('bóje 1', 2),
  'Nejeté rozjížďky (2) mají trať pořád se starou polohou bóje 1. Přesunout ji i tam?',
);

assert.equal(web.tlacitkoPrevzeti(0), 'Nic nevybráno');
assert.equal(web.tlacitkoPrevzeti(1), 'Přesunout i tam');
assert.equal(web.tlacitkoPrevzeti(3), 'Přesunout i tam (3)');

// Obě kopie říkají totéž.
for (const t of [
  { rozjizdka: 4, stav: 'Hotovo' },
  { rozjizdka: null, stav: 'Rozestaveno' },
] as const)
  assert.equal(web.popisTrati(t), appka.popisTrati(t));
for (const n of [1, 2, 5]) assert.equal(web.vetaNabidky('brána', n), appka.vetaNabidky('brána', n));
for (const n of [0, 1, 2]) assert.equal(web.tlacitkoPrevzeti(n), appka.tlacitkoPrevzeti(n));

console.log('klony-boje: ok');

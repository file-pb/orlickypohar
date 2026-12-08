/**
 * Výzva k přihlášce lodi se schová jen kapitánovi, jehož všechny lodě
 * v ročníku výzvy jsou (Filip, 8. 12. 2026).
 */
import assert from 'node:assert/strict';

import { uzVPoharu } from '../lib/uz-v-poharu.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}
const r = { rok: 2027 };

zkus('nepřihlášený a bez lodí výzvu vidí', () => {
  assert.equal(uzVPoharu(null, 2027), false);
  assert.equal(uzVPoharu({ rocnik: r, lode: [] }, 2027), false);
});
zkus('loď schválená, čekající nebo k doplnění: výzva pryč', () => {
  assert.equal(uzVPoharu({ rocnik: r, lode: [{ stav: 'Schvalena' }, { stav: 'Ceka' }, { stav: 'KDoplneni' }] }, 2027), true);
});
zkus('jedna loď nepřihlášená nebo zamítnutá: výzva zůstává', () => {
  assert.equal(uzVPoharu({ rocnik: r, lode: [{ stav: 'Schvalena' }, { stav: null }] }, 2027), false);
  assert.equal(uzVPoharu({ rocnik: r, lode: [{ stav: 'Odmitnuta' }] }, 2027), false);
  assert.equal(uzVPoharu({ rocnik: r, lode: [{ stav: 'Deaktivovana' }] }, 2027), false);
});
zkus('loňský ročník letošní výzvu nekryje', () => {
  assert.equal(uzVPoharu({ rocnik: { rok: 2026 }, lode: [{ stav: 'Schvalena' }] }, 2027), false);
});

console.log(`\n${prosly} prošlo`);

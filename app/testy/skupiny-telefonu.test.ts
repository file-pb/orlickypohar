/**
 * Telefony lodi po skupinách (ergonomie posádek, bod 6; krok 4c).
 */
import assert from 'node:assert/strict';

import { skupinyTelefonu } from '../src/lib/skupiny-telefonu.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

console.log('Skupiny telefonů');

const stalyA = { id: 1, zavodId: null, regata: null };
const stalyB = { id: 2 };
const naJarni = { id: 3, zavodId: 10, regata: 'Jarní vítr' };
const naStare = { id: 4, zavodId: 7, regata: 'Loňská' };

zkus('stálá posádka první, pak regaty podle serveru', () => {
  const s = skupinyTelefonu([naJarni, stalyA, stalyB], [{ zavodId: 10, nazev: 'Jarní vítr', clenove: ['Jarda'] }]);
  assert.deepEqual(s.map((x) => x.nadpis), ['Stálá posádka', 'Na regatu Jarní vítr']);
  assert.deepEqual(s[0].telefony.map((k) => k.id), [1, 2]);
  assert.deepEqual(s[1].jmena, ['Jarda']);
});

zkus('regata se jmény a bez telefonu se ukáže, prázdná ne', () => {
  const s = skupinyTelefonu([], [
    { zavodId: 10, nazev: 'Jarní vítr', clenove: ['Jarda'] },
    { zavodId: 11, nazev: 'Letní', clenove: [] },
  ]);
  assert.deepEqual(s.map((x) => x.nadpis), ['Na regatu Jarní vítr']);
});

zkus('telefon na regatu, kterou server už nevydává, má vlastní skupinu', () => {
  const s = skupinyTelefonu([naStare], []);
  assert.deepEqual(s.map((x) => x.nadpis), ['Na regatu Loňská']);
  assert.equal(s[0].telefony.length, 1);
});

zkus('žádné telefony, žádné regaty = žádná skupina', () => {
  assert.deepEqual(skupinyTelefonu([], []), []);
});

console.log(`\n${prosly} prošlo`);

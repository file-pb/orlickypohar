/**
 * Pruh uznání v appce kapitána (revize průchodů, Z2 a Z4): po dojezdu je
 * pořadí venku jako předběžné a appka to musí říct týmiž slovy jako web.
 * Věta rozhodčího patří jen k neuznaným výsledkům.
 */
import assert from 'node:assert/strict';

import { pruhUznani, type UznaniVerejne } from '../src/lib/uznani-pruh.ts';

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

const uznana: UznaniVerejne = {
  uznano: true, uznanoV: '2025-06-14T14:41:00Z', uznal: 'Miloš', vzatoZpetV: null,
  duvodVzetiZpet: null, opravuje: [], platiUznaneZ: '2025-06-14T14:41:00Z', zeSnimku: true,
};
const vOprave: UznaniVerejne = {
  ...uznana, uznano: false, uznanoV: null, uznal: null,
  vzatoZpetV: '2025-06-15T08:14:00Z', duvodVzetiZpet: 'Pozdní protest.', opravuje: [2],
};
const VETA = 'Uznání čekám do neděle, kontroluji papírový zápis.';

zkus('bez uznání je pořadí předběžné, stejnými slovy jako web', () => {
  const p = pruhUznani(null);
  assert.equal(p.druh, 'predbezne');
  assert.equal(p.titulek, 'Předběžné výsledky');
  assert.equal(p.radek, 'Po protestech se ještě mohou změnit.');
  assert.equal(p.poznamka, null);
});

zkus('regata bez protestů o nich nemluví, stejnými slovy jako web (12. 12. 2026)', () => {
  assert.equal(pruhUznani(null, null, false).radek, 'Do uznání se ještě mohou změnit.');
  assert.equal(pruhUznani(null, null, true).radek, 'Po protestech se ještě mohou změnit.');
});

zkus('věta rozhodčího se ukáže u předběžných i v opravě', () => {
  assert.equal(pruhUznani(null, VETA).poznamka, VETA);
  assert.equal(pruhUznani(vOprave, VETA).titulek, 'Uznané výsledky se opravují');
  assert.equal(pruhUznani(vOprave, VETA).poznamka, VETA);
  assert.equal(pruhUznani(null, '  ').poznamka, null);
});

zkus('uznané řeknou kdo, a věta s uznáním zmizí', () => {
  const p = pruhUznani(uznana, VETA);
  assert.equal(p.druh, 'uznane');
  assert.equal(p.radek, 'Uznal Miloš');
  assert.equal(p.poznamka, null);
});

console.log(`  ${prosly} prošlo`);

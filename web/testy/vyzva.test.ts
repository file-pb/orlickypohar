/**
 * Výzva kapitánům na úvodu (konzilium vstup návštěvníka, ZAVER bod 3):
 * podle stavu roku, v den regaty ustoupí, po sezóně nic nezve.
 */
import assert from 'node:assert/strict';

import { vyzvaKPrihlasce } from '../lib/vyzva.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const z = (datum: string, stav = 'Vypsany', datumKonce: string | null = null) => ({ datum, stav, datumKonce });

zkus('před první regatou zve výrazně', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01'), z('2027-06-01')], '2027-01-15'), 'vyrazna');
});
zkus('dokud není vypsaná žádná regata, přihlásit se není kam', () => {
  assert.equal(vyzvaKPrihlasce([], '2027-01-15'), 'pred-vypsanim');
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Planovany'), z('2027-06-01', 'Potvrzeny')], '2027-01-15'), 'pred-vypsanim');
});
zkus('stačí jedna vypsaná, i když není první', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Planovany'), z('2027-06-01')], '2027-01-15'), 'vyrazna');
});
zkus('po první regatě se před vypsání nevrací', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Odjety'), z('2027-06-01', 'Planovany')], '2027-05-10'), 'druhotna');
});
zkus('v den regaty ustoupí, i u dvoudenní', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01'), z('2027-06-01')], '2027-05-01'), 'den-regaty');
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Vypsany', '2027-05-02')], '2027-05-02'), 'den-regaty');
});
zkus('zrušená regata den regaty nedělá', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Zruseny'), z('2027-06-01')], '2027-05-01'), 'vyrazna');
});
zkus('po první regatě druhotně', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Odjety'), z('2027-06-01')], '2027-05-10'), 'druhotna');
});
zkus('potvrzený termín je regata před námi, ne za námi', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Potvrzeny'), z('2027-06-01', 'Potvrzeny')], '2027-01-15'), 'pred-vypsanim');
});
zkus('všechno odjeté nebo zrušené — skončil', () => {
  assert.equal(vyzvaKPrihlasce([z('2027-05-01', 'Odjety'), z('2027-06-01', 'Zruseny')], '2027-12-07'), 'skoncil');
});

console.log(`\n${prosly} prošlo`);

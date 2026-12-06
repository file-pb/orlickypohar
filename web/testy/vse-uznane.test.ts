/**
 * Karta „Všechno uznané" v Co teď (ZADANI-ZJEDNODUSENI, Z6, R47).
 *
 * Hlídá, že karta neřekne „hotovo" dřív, než hotovo je: regata v plánu,
 * neuznaná nebo s uznáním vzatým zpět ji musí sebrat.
 */
import assert from 'node:assert/strict';

import { vseUznane } from '../lib/vse-uznane.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const UZNANO = '2027-06-01T10:00:00Z';
const regata = (o: Partial<Parameters<typeof vseUznane>[0][number]> = {}) =>
  ({ stav: 'Odjety', druh: 'Pohar', vysledkyUznanoV: UZNANO, ...o }) as Parameters<typeof vseUznane>[0][number];

console.log('Všechno uznané');

zkus('všechny regaty uznané vrátí jejich počet', () => {
  assert.equal(vseUznane([regata(), regata(), regata()]), 3);
});

zkus('jedna neuznaná kartu sebere', () => {
  assert.equal(vseUznane([regata(), regata({ vysledkyUznanoV: null })]), null);
});

zkus('regata v plánu kartu sebere — ročník ještě běží', () => {
  assert.equal(vseUznane([regata(), regata({ stav: 'Planovany', vysledkyUznanoV: null })]), null);
});

zkus('zrušená regata a komunitní akce se nepočítají', () => {
  assert.equal(
    vseUznane([
      regata(),
      regata({ stav: 'Zruseny', vysledkyUznanoV: null }),
      regata({ druh: 'Akce', vysledkyUznanoV: null }),
    ]),
    1,
  );
});

zkus('starší řádek bez druhu je kolo poháru', () => {
  assert.equal(vseUznane([regata({ druh: undefined, vysledkyUznanoV: null })]), null);
});

zkus('ročník bez regaty k uznání kartu nedostane', () => {
  assert.equal(vseUznane([]), null);
  assert.equal(vseUznane([regata({ stav: 'Zruseny', vysledkyUznanoV: null })]), null);
});

console.log(`\n${prosly} prošlo`);

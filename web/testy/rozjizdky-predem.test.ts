/** Rozjížďky předem ve vypsání (VR6, 14. 12. 2026). */
import assert from 'node:assert/strict';

import { rozjizdkyPredem } from '../lib/rozjizdky-predem.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

const r = (cislo: number, vic = {}) => ({ cislo, stav: 'Planovana', startV: null, ...vic });

zkus('plánovaná nese orientační čas Orlíku a bez tratě nabízí naplánování', () => {
  const p = rozjizdkyPredem([r(1, { orientacniStartV: '2027-05-15T09:00:00Z' })], [], 'Vypsany');
  assert.deepEqual(p, {
    radky: [{ cislo: 1, popis: 'plánovaná · start zhruba v 11:00', trat: undefined }],
  });
});
zkus('trať té rozjížďky se pozná, cizí ne', () => {
  const trate = [{ id: 7, cisloRozjizdky: 2 }, { id: 8, cisloRozjizdky: null }];
  const p = rozjizdkyPredem([r(1), r(2)], trate, 'Vypsany');
  assert.deepEqual(p?.radky.map((x) => x.trat), [undefined, 7]);
});
zkus('výpadek seznamu tratí řádky nechá', () => {
  assert.equal(rozjizdkyPredem([r(1)], null, 'Vypsany')?.radky.length, 1);
});
zkus('odstartovaná a zrušená v seznamu nejsou', () => {
  const jine = [r(1, { startV: '2027-05-15T09:00:00Z' }), r(2, { stav: 'Zrusena' }), r(3)];
  assert.deepEqual(rozjizdkyPredem(jine, [], 'Vypsany')?.radky.map((x) => x.cislo), [3]);
  assert.equal(rozjizdkyPredem(jine.slice(0, 2), [], 'Vypsany'), null);
});
zkus('bez rozjížděk řekne, čím první vznikne', () => {
  assert.match(rozjizdkyPredem([], [], 'Vypsany')?.veta ?? '', /uložením vypsání/);
  assert.match(rozjizdkyPredem([], [], 'Potvrzeny')?.veta ?? '', /až závod vypíšeš/);
});
zkus('odjetá, zrušená a nenačtená regata oddíl nemá', () => {
  assert.equal(rozjizdkyPredem([r(1)], [], 'Odjety'), null);
  assert.equal(rozjizdkyPredem([], [], 'Zruseny'), null);
  assert.equal(rozjizdkyPredem(undefined, [], 'Vypsany'), null);
});

console.log(`\n${prosly} prošlo`);

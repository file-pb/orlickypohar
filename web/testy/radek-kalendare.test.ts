/**
 * Řádek regaty v kalendáři (PL14, VR1, PL4): kdy svítí Přihlásit, kdy věta
 * místo něj a co se píše pod regatou za mou loď.
 */
import assert from 'node:assert/strict';

import { DOKUD_NEVYPSANO, radekKalendare } from '../lib/radek-kalendare.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}
const joy = (stav: any, jine: object = {}) => ({ zavod: 'z', lodId: 1, lod: 'JOY', stav, ...jine });

zkus('návštěvník u vypsané regaty vidí Přihlásit', () => {
  assert.equal(radekKalendare('Vypsany', false, null).prihlasit, true);
});
zkus('plánovaná a potvrzená regata: věta místo tlačítka (VR1)', () => {
  for (const s of ['Planovany', 'Potvrzeny']) {
    const r = radekKalendare(s, false, null);
    assert.equal(r.prihlasit, false);
    assert.equal(r.proc, DOKUD_NEVYPSANO);
  }
});
zkus('odjetá, zrušená a akce: nic', () => {
  for (const [s, a] of [['Odjety', false], ['Zruseny', false], ['Vypsany', true]] as const) {
    const r = radekKalendare(s, a, null);
    assert.equal(r.prihlasit, false);
    assert.equal(r.proc, null);
  }
});
zkus('kapitán s přihlášenou lodí tlačítko nemá, s druhou nepřihlášenou ano', () => {
  assert.equal(radekKalendare('Vypsany', false, [joy('Ceka')]).prihlasit, false);
  assert.equal(radekKalendare('Vypsany', false, [joy('Ceka'), { ...joy(null), lodId: 2 }]).prihlasit, true);
});
zkus('půjčená loď tlačítko nerozsvítí', () => {
  assert.equal(radekKalendare('Vypsany', false, [joy('Ceka'), joy(null, { pujcena: true })]).prihlasit, false);
});
zkus('stavy pod regatou čtyřmi větami', () => {
  const r = radekKalendare('Vypsany', false, [
    joy('Ceka'),
    joy('Vraceno', { duvod: 'doplň poznávací znak' }),
    joy('Schvaleno'),
    joy(null),
  ]);
  assert.deepEqual(r.stavy.map((s) => s.veta), [
    'čeká na rozhodčího',
    'vráceno: „doplň poznávací znak“',
    'schváleno, je na listině',
  ]);
  assert.equal(r.stavy[1].opravit, true);
  assert.equal(r.stavy[0].opravit, false);
});
zkus('vrácenou po rozpravě opravit nejde', () => {
  assert.equal(radekKalendare('Vypsany', false, [joy('Vraceno', { procNejde: 'Rozprava už proběhla' })]).stavy[0].opravit, false);
});
zkus('čekající a schválenou jde upravit, vrácenou opravit (PL4-2)', () => {
  const r = radekKalendare('Vypsany', false, [joy('Ceka'), joy('Vraceno'), joy('Schvaleno'), joy('Neprijato')]);
  assert.deepEqual(r.stavy.map((s) => s.upravit), [true, false, true, false]);
  assert.equal(radekKalendare('Odjety', false, [joy('Schvaleno')]).stavy[0].upravit, false);
  assert.equal(radekKalendare('Vypsany', false, [joy('Ceka', { procNejde: 'Rozprava už proběhla' })]).stavy[0].upravit, false);
});
zkus('Telefony na loď u schválené lodi před regatou, i půjčené (NA8-4)', () => {
  const r = radekKalendare('Vypsany', false, [joy('Ceka'), joy('Schvaleno'), joy('Schvaleno', { pujcena: true })]);
  assert.deepEqual(r.stavy.map((s) => s.telefony), [false, true, true]);
  assert.deepEqual(r.stavy.map((s) => s.pujcena), [false, false, true]);
  assert.equal(radekKalendare('Odjety', false, [joy('Schvaleno')]).stavy[0].telefony, false);
});
zkus('u odjeté regaty schválená loď „jela“', () => {
  assert.equal(radekKalendare('Odjety', false, [joy('Schvaleno')]).stavy[0].veta, 'jela');
});

console.log(`\n${prosly} zkoušek prošlo`);

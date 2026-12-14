/**
 * Jednotná přihláška (PL1): z odeslaných polí formuláře bez javascriptu
 * tělo pro API — druh lodi, mezikrok, přepínače posádky a počet osob.
 */
import assert from 'node:assert/strict';

import { druhZAdresy, druhZApi, pocetKPredvyplneni, tlacitkoOdeslani, vstupZFormulare } from '../lib/prihlaska-formular.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

zkus('druh z adresy i z API, neznámý je vlastní', () => {
  assert.equal(druhZAdresy('pujcovna'), 'pujcovna');
  assert.equal(druhZAdresy('majitel'), 'majitel');
  assert.equal(druhZAdresy('cokoliv'), 'vlastni');
  assert.equal(druhZApi('PujcenaOdMajitele'), 'majitel');
  assert.equal(druhZApi(null), 'vlastni');
});

zkus('nová loď nese název, plachtu a znak', () => {
  const v = vstupZFormulare({ druh: 'vlastni', lodId: 'nova', nazev: ' Bára ', plachtaNove: 'CZE 7', kategorie: 'Kajutové', znak: 'modrý trup', pocetOsob: '2', souhlas: 'on' });
  assert.equal(v.lodId, 0);
  assert.deepEqual(v.novaLod, { nazev: 'Bára', cisloPlachty: 'CZE 7', jinaLod: false });
  assert.equal(v.druh, 'Vlastni');
  assert.equal(v.poznavaciZnak, 'modrý trup');
  assert.equal(v.souhlas, true);
  assert.equal(v.jedou, null);
});

zkus('mezikrok: „Ano, je to ona“ pošle nalezenou loď, „Ne, jiná“ novou s jinaLod', () => {
  const ona = vstupZFormulare({ lodId: 'nova', nazev: 'Joy', shodaLodId: '42', odpoved: 'ona' });
  assert.equal(ona.lodId, 42);
  assert.equal(ona.novaLod, null);
  const jina = vstupZFormulare({ lodId: 'nova', nazev: 'Joy 2', shodaLodId: '42', odpoved: 'jina' });
  assert.equal(jina.lodId, 0);
  assert.equal(jina.novaLod?.jinaLod, true);
  // U lodi jiného kapitána stojí skryté „ona“ a klepnuté „jina“ vedle sebe.
  const obe = vstupZFormulare({ lodId: 'nova', nazev: 'Joy 2', shodaLodId: '42', odpoved: ['ona', 'jina'] });
  assert.equal(obe.lodId, 0);
  assert.equal(obe.novaLod?.jinaLod, true);
});

zkus('koupil(a) / půjčil(a); půjčená od majitele je vždy půjčení', () => {
  assert.equal(vstupZFormulare({ lodId: '5', zmenaKapitana: 'koupe' }).zmenaKapitana, 'Koupe');
  assert.equal(vstupZFormulare({ lodId: '5', zmenaKapitana: 'pujceni' }).zmenaKapitana, 'Pujceni');
  assert.equal(vstupZFormulare({ lodId: '5' }).zmenaKapitana, null);
  const m = vstupZFormulare({ druh: 'majitel', lodId: 'nova', nazev: 'Joy' });
  assert.equal(m.zmenaKapitana, 'Pujceni');
  assert.equal(m.druh, 'PujcenaOdMajitele');
});

zkus('přepínače posádky: posílají se jen z formuláře, který je měl', () => {
  assert.deepEqual(vstupZFormulare({ lodId: '5', posadkaPoslana: '1', jedou: ['u:a', 'k:3'] }).jedou, ['u:a', 'k:3']);
  assert.deepEqual(vstupZFormulare({ lodId: '5', posadkaPoslana: '1' }).jedou, []);
  assert.equal(vstupZFormulare({ lodId: '5', jedou: 'u:a' }).jedou, null);
});

zkus('počet osob: nepřepsaný spočítá server, přepsaný se pošle', () => {
  assert.equal(vstupZFormulare({ lodId: '5', posadkaPoslana: '1', pocetOsob: '3', pocetPuvodni: '3' }).pocetOsob, null);
  assert.equal(vstupZFormulare({ lodId: '5', posadkaPoslana: '1', pocetOsob: '5', pocetPuvodni: '3' }).pocetOsob, 5);
  assert.equal(vstupZFormulare({ lodId: '5', pocetOsob: '4' }).pocetOsob, 4);
  assert.equal(pocetKPredvyplneni(0, null), 1);
  assert.equal(pocetKPredvyplneni(3, null), 3);
  assert.equal(pocetKPredvyplneni(3, 6), 6);
});

zkus('plachta: prázdné pole ji smaže, chybějící nemění', () => {
  assert.equal(vstupZFormulare({ lodId: '5', cisloPlachty: '' }).cisloPlachty, '');
  assert.equal(vstupZFormulare({ lodId: '5' }).cisloPlachty, null);
});

zkus('tlačítko nese jméno lodi (PL1-9)', () => {
  assert.equal(tlacitkoOdeslani('JOY', false), 'Odeslat přihlášku JOY');
  assert.equal(tlacitkoOdeslani('JOY', true), 'Uložit přihlášku JOY');
  assert.equal(tlacitkoOdeslani('', false), 'Odeslat přihlášku');
});

console.log(`\n${prosly} zkoušek prošlo`);

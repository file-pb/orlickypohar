/**
 * Úkoly k zápisu výsledků v Co teď (konzilium nad navigací ročníku, bod 7).
 *
 * Hlídá vadu, kvůli které by po zrušení tabu Zápis výsledků zmizela cesta
 * k rozepsaným výsledkům: druhá regata víkendu a odjetá neuznaná regata.
 */
import assert from 'node:assert/strict';

import { regatyKZapisu } from '../lib/regaty-k-zapisu.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

type Z = { zavod: string; datum: string; stav: 'Planovany' | 'Potvrzeny' | 'Vypsany' | 'Odjety' | 'Zruseny'; pocetRozjizdek: number };
const z = (zavod: string, datum: string, stav: Z['stav'], pocetRozjizdek = 0): Z => ({ zavod, datum, stav, pocetRozjizdek });
const slugy = (xs: Z[]) => xs.map((x) => x.zavod);

console.log('Regaty k zápisu');

zkus('dvě regaty téhož dne dostanou úkol obě', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Vypsany'), z('b', '2027-05-15', 'Vypsany')], new Set(), '2027-05-15');
  assert.deepEqual(slugy(r.jede), ['a', 'b']);
  assert.deepEqual(r.chystaSe, []);
});

zkus('vypsaná regata po svém dni zůstává „jede se" (zapomenuté Odjeto)', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Vypsany')], new Set(), '2027-05-16');
  assert.deepEqual(slugy(r.jede), ['a']);
});

zkus('odjetá neuznaná regata s rozjížďkami čeká na uznání', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Odjety', 4)], new Set(), '2027-05-20');
  assert.deepEqual(slugy(r.cekaNaUznani), ['a']);
});

zkus('uznaná regata úkol nedává', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Odjety', 4)], new Set(['a']), '2027-05-20');
  assert.deepEqual(r.cekaNaUznani, []);
});

zkus('odjetá regata bez rozjížďky úkol nedává, uznat ji nejde', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Odjety', 0)], new Set(), '2027-05-20');
  assert.deepEqual(r.cekaNaUznani, []);
});

zkus('nepřečtené uznání úkol nevymýšlí', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Odjety', 4)], null, '2027-05-20');
  assert.deepEqual(r.cekaNaUznani, []);
});

zkus('chystá se nejbližší regata i neděle téhož víkendu, ne další týden', () => {
  const r = regatyKZapisu(
    [z('so', '2027-06-26', 'Vypsany'), z('ne', '2027-06-27', 'Vypsany'), z('dal', '2027-07-03', 'Vypsany')],
    new Set(), '2027-06-20');
  assert.deepEqual(slugy(r.chystaSe), ['so', 'ne']);
});

zkus('když se jede, „chystá se" mlčí', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Vypsany'), z('b', '2027-06-26', 'Vypsany')], new Set(), '2027-05-15');
  assert.deepEqual(r.chystaSe, []);
});

zkus('plánovaná a potvrzená regata se nepočítá', () => {
  const r = regatyKZapisu([z('a', '2027-05-15', 'Planovany'), z('b', '2027-05-16', 'Potvrzeny')], new Set(), '2027-05-10');
  assert.deepEqual(r, { jede: [], cekaNaUznani: [], chystaSe: [] });
});

console.log(`  ${prosly} prošlo`);

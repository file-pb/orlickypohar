/**
 * Úkoly k zápisu výsledků v Co teď (konzilium nad navigací ročníku, bod 7).
 *
 * Hlídá vadu, kvůli které by po zrušení tabu Zápis výsledků zmizela cesta
 * k rozepsaným výsledkům: druhá regata víkendu a odjetá neuznaná regata.
 */
import assert from 'node:assert/strict';

import { oddilyRegat, regatyKZapisu } from '../lib/regaty-k-zapisu.ts';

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

console.log('Tab Regaty po oddílech');

const oddily = (xs: Z[], dnes: string) => {
  const o = oddilyRegat(xs, dnes);
  return { aktualni: slugy(o.aktualni), minule: o.minule?.zavod ?? null, dalsi: slugy(o.dalsi), odjete: slugy(o.odjeteAZrusene) };
};

zkus('nahoře nejbližší regata před námi, jedna', () => {
  const o = oddily([z('a', '2027-05-15', 'Potvrzeny'), z('b', '2027-06-12', 'Planovany')], '2027-05-01');
  assert.deepEqual(o.aktualni, ['a']);
  assert.deepEqual(o.dalsi, ['b']);
});

zkus('sobota a neděle téhož víkendu jsou nahoře obě', () => {
  const o = oddily([z('so', '2027-06-19', 'Vypsany'), z('ne', '2027-06-20', 'Potvrzeny'), z('pak', '2027-06-26', 'Vypsany')], '2027-06-01');
  assert.deepEqual(o.aktualni, ['so', 'ne']);
  assert.deepEqual(o.dalsi, ['pak']);
});

zkus('sobota, která se jede, vezme nahoru i neděli; další víkend jde mezi další', () => {
  const o = oddily([z('so', '2027-05-15', 'Vypsany'), z('ne', '2027-05-16', 'Potvrzeny'), z('pristi', '2027-05-22', 'Vypsany')], '2027-05-15');
  assert.deepEqual(o.aktualni, ['so', 'ne']);
  assert.deepEqual(o.dalsi, ['pristi']);
});

zkus('zapomenuté Odjeto drží regatu nahoře i po jejím dni', () => {
  const o = oddily([z('a', '2027-05-15', 'Vypsany'), z('b', '2027-06-12', 'Potvrzeny')], '2027-05-17');
  assert.deepEqual(o.aktualni, ['a']);
});

zkus('odjetá neuznaná regata nahoře nezůstává; je v Minule', () => {
  const o = oddily([z('a', '2027-05-15', 'Odjety', 4), z('b', '2027-06-12', 'Potvrzeny')], '2027-05-16');
  assert.deepEqual(o.aktualni, ['b']);
  assert.equal(o.minule, 'a');
  assert.deepEqual(o.odjete, []);
});

zkus('Minule je poslední odjetá, ne zrušená; ostatní minulé jsou v zavřeném oddílu od nejnovější', () => {
  const o = oddily([
    z('duben', '2027-04-10', 'Odjety', 3), z('kveten', '2027-05-15', 'Odjety', 2),
    z('cerven', '2027-06-12', 'Zruseny'), z('cervenec', '2027-07-10', 'Planovany'),
  ], '2027-06-20');
  assert.equal(o.minule, 'kveten');
  assert.deepEqual(o.odjete, ['cerven', 'duben']);
  assert.deepEqual(o.aktualni, ['cervenec']);
});

zkus('plánovaná regata s prošlým termínem jde mezi další, ne nahoru ani mezi odjeté', () => {
  const o = oddily([z('stara', '2027-04-10', 'Planovany'), z('nova', '2027-06-12', 'Potvrzeny')], '2027-05-01');
  assert.deepEqual(o.aktualni, ['nova']);
  assert.deepEqual(o.dalsi, ['stara']);
});

zkus('vícedenní potvrzená regata, která právě běží, je nahoře', () => {
  const o = oddilyRegat([{ ...z('dlouha', '2027-05-14', 'Potvrzeny'), datumKonce: '2027-05-16' }], '2027-05-15');
  assert.deepEqual(slugy(o.aktualni), ['dlouha']);
});

zkus('starý ročník: nahoře nic, všechno minulé', () => {
  const o = oddily([z('a', '2026-05-15', 'Odjety', 2), z('b', '2026-06-12', 'Zruseny')], '2027-01-10');
  assert.deepEqual(o.aktualni, []);
  assert.equal(o.minule, 'a');
  assert.deepEqual(o.odjete, ['b']);
});

console.log(`  ${prosly} prošlo`);

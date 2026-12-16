/**
 * Úvod webu: věta o stavu ročníku a tlačítko podle fáze (NA7-1 až NA7-6).
 */
import assert from 'node:assert/strict';

import { uvodRocniku, type RozjizdkaUvodu } from '../lib/uvod.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const z = (slug: string, datum: string, stav = 'Vypsany', datumKonce: string | null = null) =>
  ({ slug, nazev: slug.toUpperCase(), datum, stav, datumKonce });
const uvod = (
  zavody: ReturnType<typeof z>[], dnes: string,
  { vedouci = [] as string[], rozjizdky = [] as RozjizdkaUvodu[], ted = `${dnes}T09:00:00Z` } = {},
) => {
  const u = uvodRocniku({
    slug: '2027', rok: 2027, zavody, vedouci, rozjizdky, dnes, ted: Date.parse(ted),
    denAMesic: (d) => `${Number(d.slice(8))}. ${Number(d.slice(5, 7))}.`,
  });
  return { ...u, text: u.veta.map((c) => c.text).join(' · ') };
};

zkus('před sezónou: první regata a přihlášky podle vypsání', () => {
  const otevrene = uvod([z('b', '2027-06-01', 'Planovany'), z('a', '2027-04-18')], '2027-01-15');
  assert.equal(otevrene.text, 'Ročník 2027: první regata 18. 4., přihlášky otevřené');
  assert.deepEqual(otevrene.tlacitko, { text: 'Přihlásit loď', kam: '/serie/2027#kalendar' });
});
zkus('před vypsáním první regaty: kalendář místo přihlášení', () => {
  const kalendar = { text: 'Kalendář 2027', kam: '/serie/2027#kalendar' };
  const nevypsano = uvod([z('a', '2027-04-18', 'Planovany'), z('b', '2027-06-01', 'Potvrzeny')], '2027-01-15');
  assert.equal(nevypsano.text, 'Ročník 2027: první regata 18. 4., přihlášky se otevřou s vypsáním');
  assert.deepEqual(nevypsano.tlacitko, kalendar);
  const prazdny = uvod([], '2027-01-15');
  assert.equal(prazdny.text, 'Ročník 2027 se chystá, přihlášky se otevřou s vypsáním');
  assert.deepEqual(prazdny.tlacitko, kalendar);
  // Zrušená vypsaná regata přihlášky neotevírá.
  assert.deepEqual(uvod([z('a', '2027-04-18', 'Zruseny'), z('b', '2027-06-01', 'Planovany')], '2027-01-15').tlacitko, kalendar);
});
zkus('potvrzené termíny nejsou konec ročníku', () => {
  const u = uvod([z('a', '2027-04-18', 'Potvrzeny'), z('b', '2027-06-01', 'Potvrzeny')], '2027-01-15');
  assert.equal(u.tlacitko.text, 'Kalendář 2027');
});
zkus('zrušená první regata se jako první nehlásí', () => {
  assert.match(uvod([z('a', '2027-04-18', 'Zruseny'), z('b', '2027-06-01')], '2027-01-15').text, /první regata 1\. 6\./);
});

const den = [z('a', '2027-04-18'), z('b', '2027-06-01')];
zkus('den regaty: která rozjížďka jede a tlačítko na tabuli', () => {
  const u = uvod(den, '2027-04-18', {
    rozjizdky: [
      { cislo: 1, stav: 'Dokoncena' },
      { cislo: 2, stav: 'Probiha', startV: '2027-04-18T08:50:00Z' },
      { cislo: 3, stav: 'Planovana' },
    ],
  });
  assert.equal(u.text, 'Dnes se jede A, 2. rozjížďka');
  assert.deepEqual(u.tlacitko, { text: 'Sledovat regatu', kam: '/serie/2027/zavody/a/tabule' });
});
zkus('den regaty: mezi rozjížďkami, před startem, bez údajů', () => {
  assert.equal(
    uvod(den, '2027-04-18', { rozjizdky: [{ cislo: 1, stav: 'Dokoncena' }, { cislo: 2, stav: 'Planovana' }] }).text,
    'Dnes se jede A, po 1. rozjížďce',
  );
  const rano = [{ cislo: 1, stav: 'Planovana', orientacniStartV: '2027-04-18T08:30:00Z' }];
  assert.equal(uvod(den, '2027-04-18', { rozjizdky: rano, ted: '2027-04-18T06:00:00Z' }).text, 'Dnes se jede A, start v 10:30');
  assert.equal(uvod(den, '2027-04-18', { rozjizdky: rano }).text, 'Dnes se jede A');
  assert.equal(uvod(den, '2027-04-18').text, 'Dnes se jede A');
});
zkus('den regaty: odjetá se už nejede', () => {
  const u = uvod([z('a', '2027-04-18', 'Odjety'), z('b', '2027-06-01')], '2027-04-18');
  assert.equal(u.text, 'Dnes se jela A');
});

const mezi = [z('a', '2027-04-18', 'Odjety'), z('b', '2027-05-01', 'Odjety'), z('c', '2027-06-01', 'Planovany')];
zkus('mezi regatami: vedoucí všech kategorií a další regata', () => {
  const u = uvod(mezi, '2027-05-10', { vedouci: ['SEA MOUSE III', 'PEZI', 'LUNA'] });
  assert.equal(u.text, 'Po 2 regatách vedou SEA MOUSE III, PEZI a LUNA · další C 1. 6.');
  assert.deepEqual(u.veta.map((c) => c.kam), ['/serie/2027/poradi', '/serie/2027/zavody/c']);
  assert.deepEqual(u.tlacitko, { text: 'Pořadí poháru', kam: '/serie/2027/poradi' });
});
zkus('mezi regatami: jedna regata, jedna kategorie, bez pořadí', () => {
  assert.match(uvod(mezi.slice(0, 1).concat(mezi.slice(2)), '2027-05-10', { vedouci: ['JOY'] }).text, /^Po 1 regatě vede JOY ·/);
  assert.match(uvod(mezi, '2027-05-10').text, /^Odjeto 2 z 3 regat ·/);
});
zkus('regata po termínu, kterou nikdo neuzavřel, není další', () => {
  const u = uvod([z('a', '2027-04-18', 'Odjety'), z('b', '2027-05-01'), z('c', '2027-06-01')], '2027-05-10', { vedouci: ['JOY'] });
  assert.match(u.text, /další C /);
});

zkus('po sezóně: uzavřený, výsledky, příští rok drobně pod tlačítkem', () => {
  const u = uvod([z('a', '2027-04-18', 'Odjety'), z('b', '2027-05-01', 'Zruseny')], '2027-12-01', { vedouci: ['JOY'] });
  assert.equal(u.text, 'Ročník 2027 je uzavřený');
  assert.deepEqual(u.tlacitko, { text: 'Výsledky ročníku', kam: '/serie/2027/poradi' });
  assert.match(u.pod ?? '', /2028/);
});

console.log(`\n${prosly} prošlo`);

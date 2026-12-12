/**
 * Podoba startu — co ví o proceduře, která zrovna běží.
 *
 * Deska `Main` z konzilia *Režie tabule* (S4) dává startovní proceduře
 * vlastní obrazovku: fázi, odpočet a osu signálů. Pravidlo za tím stojí
 * v `rozjizdky-tabule.ts`, aby se dalo změřit bez prohlížeče — z běžící
 * tabule se to okem nespočítá, protože okno trvá pět minut jednou za
 * hodinu a půl.
 */
import assert from 'node:assert/strict';

import { nazevFaze, startNaRade, PROCEDURA_S } from '../lib/rozjizdky-tabule.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const TED = Date.parse('2027-05-15T10:00:00Z');
const za = (vterin: number) => new Date(TED + vterin * 1000).toISOString();
type Snimek = Parameters<typeof startNaRade>[0];
const snimek = (...rozjizdky: { cislo: number; stav: string; startV: string | null }[]): Snimek =>
  ({ rozjizdky }) as unknown as Snimek;
const planovana = (cislo: number, startV: string | null) => ({ cislo, stav: 'Planovana', startV });

console.log('Podoba startu');

zkus('mimo proceduru nevrací nic', () => {
  assert.equal(startNaRade(snimek(planovana(2, za(3600))), TED), null, 'hodina do startu');
  assert.equal(startNaRade(snimek(planovana(2, za(-10))), TED), null, 'už se odstartovalo');
  assert.equal(startNaRade(snimek(planovana(2, null)), TED), null, 'bez času startu');
  assert.equal(startNaRade(snimek(), TED), null, 'bez rozjížděk');
});

zkus('rozjetá rozjížďka proceduru nezakládá', () => {
  const s = snimek({ cislo: 2, stav: 'Probiha', startV: za(60) });
  assert.equal(startNaRade(s, TED), null);
});

zkus('v proceduře vrátí číslo rozjížďky a odpočet', () => {
  const na = startNaRade(snimek(planovana(3, za(228))), TED);
  assert.ok(na, 'procedura běží');
  assert.equal(na.cislo, 3);
  assert.equal(na.zbyva, 228);
});

zkus('bere nejbližší start, ne první v poli', () => {
  const na = startNaRade(snimek(planovana(4, za(240)), planovana(3, za(90))), TED);
  assert.equal(na?.cislo, 3);
});

zkus('fáze se mění podle toho, kolik zbývá', () => {
  const faze = (vterin: number) => startNaRade(snimek(planovana(1, za(vterin))), TED)?.faze;
  assert.equal(faze(PROCEDURA_S), 'vyzva', 'na začátku procedury');
  assert.equal(faze(PROCEDURA_S - 59), 'vyzva', 'vteřinu před přípravným ještě výzva');
  assert.equal(faze(PROCEDURA_S - 60), 'pripravny', 'minutu po výzvě');
  assert.equal(faze(90), 'pripravny', 'minuta a půl do startu');
  assert.equal(faze(60), 'minuta', 'poslední minuta');
  assert.equal(faze(1), 'minuta', 'vteřina do startu');
});

zkus('osa signálů sedí na čas startu', () => {
  const na = startNaRade(snimek(planovana(2, za(228))), TED);
  assert.ok(na);
  const [vyzva, pripravny, start] = na.signaly;
  assert.equal(start.kdy - na.start, 0, 'start je start');
  assert.equal((start.kdy - vyzva.kdy) / 1000, PROCEDURA_S, 'výzva na začátku procedury');
  assert.equal((pripravny.kdy - vyzva.kdy) / 1000, 60, 'přípravný minutu po výzvě');
});

zkus('signál, který už nastal, je označený', () => {
  const signaly = (vterin: number) =>
    startNaRade(snimek(planovana(1, za(vterin))), TED)!.signaly.map((s) => s.bylo);
  assert.deepEqual(signaly(PROCEDURA_S), [true, false, false], 'výzva právě byla');
  assert.deepEqual(signaly(90), [true, true, false], 'přípravný už byl');
  // Start se nikdy neoznačí: jakmile nastane, procedura skončí a podoba
  // zmizí — rozsvícená tečka u startu by svítila jen v nedosažitelném
  // okamžiku a mátla by tím, že se už odstartovalo.
  assert.deepEqual(signaly(1), [true, true, false], 'start ještě ne');
});

zkus('délka procedury je parametr regaty', () => {
  const na = startNaRade(snimek(planovana(1, za(500))), TED, 10 * 60);
  assert.ok(na, 'desetiminutová procedura už běží');
  assert.equal(na.faze, 'pripravny');
  assert.equal((na.signaly[2].kdy - na.signaly[0].kdy) / 1000, 600, 'osa je dlouhá jako procedura');
});

zkus('fáze mají jména, která rozhodčí pozná', () => {
  assert.equal(nazevFaze('vyzva'), 'Výzva');
  assert.equal(nazevFaze('pripravny'), 'Přípravný signál');
  assert.equal(nazevFaze('minuta'), 'Poslední minuta');
});

console.log(`\n${prosly} prošlo`);

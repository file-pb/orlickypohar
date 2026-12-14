/**
 * Lodě na vodě jako tabule (DR16): okno panelu od prezence do uznání,
 * jedna trať na mapě a piktogramy lodi.
 */
import assert from 'node:assert/strict';
import { oknoLodiNaVode } from '../lib/okno-lnv.ts';
import { vyberTrati, type TratKVyberu } from '../lib/trat-panelu.ts';
import { odznakyLodi, stavPole, type VstupLodi } from '../lib/lode-na-vode.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly++;
  console.log(`  ok   ${nazev}`);
}

// --- okno ---------------------------------------------------------------
const den = { datum: '2026-12-12', stav: 'Vypsany' };
zkus('den před regatou panel neukáže', () =>
  assert.deepEqual(oknoLodiNaVode(den, Date.parse('2026-12-11T22:30:00Z')), { vidi: false, proc: 'pred', od: '2026-12-12' }));
zkus('pražská půlnoc už je den regaty', () =>
  assert.equal(oknoLodiNaVode(den, Date.parse('2026-12-11T23:30:00Z')).vidi, true));
zkus('druhý den vícedenní regaty pořád běží', () =>
  assert.equal(oknoLodiNaVode(den, Date.parse('2026-12-13T09:00:00Z')).vidi, true));
zkus('uznáním panel zmizí', () =>
  assert.equal(oknoLodiNaVode({ ...den, vysledkyUznanoV: '2026-12-12T17:40:00Z' }, Date.parse('2026-12-12T18:00:00Z')).vidi, false));
zkus('zrušená regata panel nemá', () =>
  assert.equal(oknoLodiNaVode({ ...den, stav: 'Zruseny' }, Date.parse('2026-12-12T10:00:00Z')).vidi, false));

// --- trať ---------------------------------------------------------------
const t = (id: number, x: Partial<TratKVyberu> = {}): TratKVyberu => ({ id, cisloRozjizdky: null, odjeta: false, pocetPrvku: 4, ...x });
const r = (cislo: number, stav: string, startV: string | null = null) => ({ cislo, stav, startV });
zkus('před první rozjížďkou předběžná', () =>
  assert.deepEqual(vyberTrati([t(1)], [r(1, 'Planovana')]), { id: 1, druh: 'predbezna', cisloRozjizdky: null }));
zkus('trať s jedním prvkem se nekreslí', () => assert.equal(vyberTrati([t(1, { pocetPrvku: 1 })], []), null));
zkus('běžící rozjížďka má aktuální svou trať', () =>
  assert.equal(vyberTrati([t(2), t(1, { cisloRozjizdky: 1 })], [r(1, 'Probiha', 'x')])?.id, 1));
zkus('po první rozjížďce nová trať je aktuální', () =>
  assert.deepEqual(vyberTrati([t(2), t(1, { cisloRozjizdky: 1, odjeta: true })], [r(1, 'Dojeta', 'x')]), { id: 2, druh: 'aktualni', cisloRozjizdky: null }));
zkus('přiřazená nejbližší rozjížďce má přednost před zásobou', () =>
  assert.equal(vyberTrati([t(3), t(2, { cisloRozjizdky: 2 }), t(1, { cisloRozjizdky: 1, odjeta: true })], [r(1, 'Dojeta', 'x')])?.id, 2));
zkus('bez jiné zůstane poslední odjetá', () =>
  assert.deepEqual(
    vyberTrati([t(2, { cisloRozjizdky: 2, odjeta: true }), t(1, { cisloRozjizdky: 1, odjeta: true })], [r(2, 'Dojeta', 'x')]),
    { id: 2, druh: 'odjeta', cisloRozjizdky: 2 }));

// --- piktogramy ---------------------------------------------------------
const TED = Date.parse('2026-12-12T11:42:00Z');
const pred = (s: number) => new Date(TED - s * 1000).toISOString();
const lod = (lodId: number, x: Partial<VstupLodi> = {}): VstupLodi => ({
  lodId, lod: `L${lodId}`, cisloPlachty: null, kategorie: null, sirka: 49.6, delka: 14.2, casGps: pred(10), stav: 'Cerstva', ...x,
});
const jedna = (l: VstupLodi) => stavPole({ ted: TED, oknoBezi: true, lode: [l], klice: null, stare: false }).lode[0];
const k = (id: number, x = {}) => ({ id, jmeno: `T${id}`, sleduje: true, odebran: false, ...x });

zkus('zdravá loď: jen „hlásí se", bez zásahu', () => {
  const o = odznakyLodi(jedna(lod(1)), { klice: [k(1, { baterieProcent: 80 })], spor: false, zdroje: [], oknoBezi: true });
  assert.equal(o.zasah, false);
  assert.deepEqual(o.odznaky.map((x) => x.druh), ['hlasi']);
});
zkus('mlčící loď nese minuty a chce zásah', () => {
  const o = odznakyLodi(jedna(lod(1, { casGps: pred(420), stav: 'Nedostupna' })), { klice: null, spor: false, zdroje: [], oknoBezi: true });
  assert.equal(o.zasah, true);
  assert.equal(o.odznaky[0].druh, 'nehlasi');
  assert.equal(o.odznaky[0].cislo, '7′');
});
zkus('poloha z jiné aplikace (DR7) jen podle posledního bodu sledovaného telefonu', () => {
  const l = jedna(lod(1));
  const z = { klicId: 1, bodu: 380, podvrzenych: 214, posledniPodvrzeny: true };
  assert.equal(odznakyLodi(l, { klice: [k(1)], spor: false, zdroje: [z], oknoBezi: true }).odznaky[0].druh, 'podvrh');
  assert.equal(odznakyLodi(l, { klice: [k(1, { sleduje: false })], spor: false, zdroje: [z], oknoBezi: true })
    .odznaky.some((x) => x.druh === 'podvrh'), false);
  assert.equal(odznakyLodi(l, { klice: [k(1)], spor: false, zdroje: [{ ...z, posledniPodvrzeny: false }], oknoBezi: true })
    .odznaky.some((x) => x.druh === 'podvrh'), false);
});
zkus('slabá baterie pod 15 % s číslem, 15 % ještě ne', () => {
  const l = jedna(lod(1));
  assert.equal(odznakyLodi(l, { klice: [k(1, { baterieProcent: 12 })], spor: false, zdroje: [], oknoBezi: true }).odznaky[0].cislo, '12');
  assert.equal(odznakyLodi(l, { klice: [k(1, { baterieProcent: 15 })], spor: false, zdroje: [], oknoBezi: true }).zasah, false);
});
zkus('odebraný telefon se do baterie nepočítá (DR15)', () =>
  assert.equal(odznakyLodi(jedna(lod(1)), { klice: [k(1, { odebran: true, baterieProcent: 3 })], spor: false, zdroje: [], oknoBezi: true }).zasah, false));
zkus('dva telefony, dvě místa je zásah', () =>
  assert.equal(odznakyLodi(jedna(lod(1)), { klice: [k(1), k(2)], spor: true, zdroje: [], oknoBezi: true }).odznaky[0].druh, 'spor'));

console.log(`\n${prosly} zkoušek prošlo`);

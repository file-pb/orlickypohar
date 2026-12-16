/**
 * Nativní formulář přihlášky (ZA2-3, ZA2-5): pošle totéž, co web
 * z téhož stavu, a počet osob jde s přepínači.
 */
import assert from 'node:assert/strict';

import { kapitanKPredvyplneni, lodeDruhu, vstupZFormulare, vyberLod } from '../src/lib/prihlaska-formular.ts';
import { coChybi, kategorieVPoli, pocetOsob, poleFormulare, prepniClena, vetaOdebrani, type Formular } from '../src/lib/prihlaska-pole.ts';
import { cestaTelefonu } from '../src/lib/prihlaska-cesta.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try {
    f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

const lod = (jine: object = {}) =>
  ({ lodId: 7, lod: 'JOY', cisloPlachty: 'CZE 1', rocnik: 'Schvalena', regata: null, procNe: null,
    kategorie: 'RACE', poznavaciZnak: 'modrý trup', vedeJiny: false, ...jine }) as NonNullable<Formular['lod']>;
const podana = (jine: object = {}) =>
  ({ stav: 'Pozadavek', druh: 'Vlastni', zmenaKapitana: null, pocetOsob: 4, poznamka: 'pozdě', poznavaciZnak: null,
    kapitan: null, smiUpravit: true, ...jine });
const clen = (klic: string, jede: boolean, jine: object = {}) =>
  ({ klic, jmeno: klic, role: null, naposledyJel: null, jede, maTelefon: false, smimOdebrat: true, ja: false, ...jine }) as
    NonNullable<Formular['lide']>[number];
const LIDE = [clen('u:ja', true, { ja: true }), clen('u:pavla', true), clen('k:1', false)];
const form = (jine: Partial<Formular> = {}): Formular =>
  ({ druh: 'vlastni', lod: lod(), lide: LIDE, shoda: null, r: {}, ...jine });
const telo = (f: Formular, o?: 'ona' | 'jina') => vstupZFormulare(poleFormulare(f, o));
const shoda = (jine: object = {}) =>
  ({ error: '', lodId: 9, lod: 'LUNA', cisloPlachty: null, kategorie: null, kapitan: 'Jan', vedeJiny: false, ...jine }) as
    NonNullable<Formular['shoda']>;

zkus('vlastní loď beze změny: předvyplněné, kapitán jsem já, souhlas', () => {
  const v = telo(form());
  assert.equal(v.lodId, 7);
  assert.equal(v.druh, 'Vlastni');
  assert.equal(v.novaLod, null);
  assert.equal(v.kategorie, null, 'kategorii schválené lodi mění rozhodčí');
  assert.equal(v.cisloPlachty, 'CZE 1');
  assert.equal(v.poznavaciZnak, 'modrý trup');
  assert.deepEqual(v.jedou, ['u:pavla']);
  assert.equal(v.pocetOsob, 2);
  assert.equal(v.kapitan, null);
  assert.equal(v.souhlas, true);
});
zkus('přepnutí hne počtem i seznamem', () => {
  const f = form();
  const r = prepniClena(f, LIDE[2]);
  const v = telo({ ...f, r });
  assert.deepEqual(v.jedou, ['u:pavla', 'k:1']);
  assert.equal(v.pocetOsob, 3);
});
zkus('kdo jede bez appky, v počtu po přepnutí zůstane', () => {
  const f = form({ r: { pocetOsob: '5' } });
  assert.equal(prepniClena(f, LIDE[1]).pocetOsob, '4');
  const podane = form({ lod: lod({ podana: podana() }) });
  assert.equal(pocetOsob(podane), '4');
  assert.equal(prepniClena(podane, LIDE[2]).pocetOsob, '5');
});
zkus('smazaná plachta se pošle prázdná, poznámka se drží z podané', () => {
  const v = telo(form({ lod: lod({ podana: podana() }), r: { plachta: '' } }));
  assert.equal(v.cisloPlachty, '');
  assert.equal(v.poznamka, 'pozdě');
});
zkus('nová loď: jméno, kategorie, znak; bez nich se neodešle', () => {
  const f = form({ lod: null, lide: null });
  assert.match(coChybi(f, kategorieVPoli(f))!, /název/);
  const g = { ...f, r: { nazev: 'Nová' } };
  assert.match(coChybi(g, kategorieVPoli(g))!, /kategorii/);
  const h = { ...f, r: { nazev: 'Nová', kategorie: 'RACE' } };
  assert.match(coChybi(h, kategorieVPoli(h))!, /znak/);
  const plna = { ...f, r: { nazev: 'Nová', kategorie: 'RACE', znak: 'bílá', plachta: 'CZE 9' } };
  assert.equal(coChybi(plna, kategorieVPoli(plna)), null);
  const v = telo(plna);
  assert.deepEqual(v.novaLod, { nazev: 'Nová', cisloPlachty: 'CZE 9', jinaLod: false });
  assert.equal(v.cisloPlachty, null);
  assert.equal(v.jedou, null, 'bez přepínačů se posádka neposílá');
  assert.equal(v.pocetOsob, 1);
});
zkus('mezikrok shoda jména: ano pošle nalezenou loď, ne novou', () => {
  const f = form({ lod: null, lide: null, shoda: shoda(), r: { nazev: 'luna', kategorie: 'RACE' } });
  assert.equal(telo(f, 'ona').lodId, 9);
  assert.equal(telo(f, 'ona').novaLod, null);
  assert.equal(telo(f, 'jina').lodId, 0);
  assert.equal(telo(f, 'jina').novaLod?.jinaLod, true);
});
zkus('loď vede jiný: koupil, nebo půjčil, odeslání znamená ano', () => {
  const f = form({ lod: null, lide: null, shoda: shoda({ vedeJiny: true }), r: { nazev: 'luna', kategorie: 'RACE' } });
  assert.match(coChybi(f, 'RACE')!, /proč/);
  const v = telo({ ...f, r: { ...f.r, zmenaKapitana: 'koupe' } });
  assert.equal(v.lodId, 9);
  assert.equal(v.zmenaKapitana, 'Koupe');
});
zkus('půjčená od majitele a z půjčovny: údaje lodi se neposílají', () => {
  const m = telo(form({ druh: 'majitel', lod: null, lide: null, r: { nazev: 'LUNA' } }));
  assert.equal(m.druh, 'PujcenaOdMajitele');
  assert.equal(m.zmenaKapitana, 'Pujceni');
  const p = telo(form({ druh: 'pujcovna', lide: null }));
  assert.equal(p.druh, 'ZPujcovny');
  assert.equal(p.cisloPlachty, null);
  assert.equal(p.poznavaciZnak, null);
});
zkus('úprava koupené lodi drží změnu kapitána', () => {
  assert.equal(telo(form({ lod: lod({ podana: podana({ zmenaKapitana: 'Koupe' }) }) })).zmenaKapitana, 'Koupe');
});
zkus('počet osob mimo 1 až 30 se neodešle', () => {
  for (const x of ['', '0', '31']) assert.match(coChybi(form({ r: { pocetOsob: x } }), null)!, /1 do 30/);
});
zkus('výběr lodi podle druhu (sdílené s webem)', () => {
  const pujcena = lod({ lodId: 8, podana: podana({ druh: 'PujcenaOdMajitele' }) });
  assert.deepEqual(lodeDruhu([lod(), pujcena], [], 'vlastni').map((l) => l.lodId), [7]);
  assert.deepEqual(lodeDruhu([lod(), pujcena], [], 'majitel').map((l) => l.lodId), [8]);
  assert.equal(vyberLod([], undefined, 'vlastni'), 'nova');
  assert.equal(vyberLod([], undefined, 'pujcovna'), null);
  assert.equal(vyberLod([lod(), pujcena], undefined, 'vlastni'), 'vyber');
  assert.equal((vyberLod([lod(), pujcena], '8', 'vlastni') as { lodId: number }).lodId, 8);
});
zkus('kapitán z minula, jen když je mezi lidmi lodi', () => {
  const lide = [clen('u:pavla', true)];
  assert.equal(kapitanKPredvyplneni(lide, lod({ kapitanZMinula: 'u:pavla' }), undefined), 'u:pavla');
  assert.equal(kapitanKPredvyplneni(lide, lod({ kapitanZMinula: 'u:kdosi' }), undefined), '');
  assert.equal(kapitanKPredvyplneni(lide, lod({ kapitanZMinula: 'u:pavla' }), ''), '', 'výslovně já');
});
zkus('věta odebrání řekne, co zanikne (ZA2-7)', () => {
  const ucet = { ...clen('u:pavla', true), jmeno: 'Pavla', vazbaId: 1, maTelefon: true };
  const v = vetaOdebrani(ucet, 'JOY', true, true);
  assert.match(v, /Pavla už nebude v posádce lodi JOY/);
  assert.match(v, /přestane vysílat polohu/);
  assert.match(v, /až přihlášku uložíš/);
  const telefon = { ...clen('k:5', false), klicId: 5, maTelefon: true };
  assert.doesNotMatch(vetaOdebrani(telefon, 'JOY', false, true), /v posádce|uložíš/);
  assert.doesNotMatch(vetaOdebrani({ ...ucet, maTelefon: false }, 'JOY', true, false), /Telefon|uložíš/);
});
zkus('Telefony na loď: vlastní stálý QR, půjčená jen na regatu (ZA2-8)', () => {
  assert.equal(cestaTelefonu('2027', 'jaro', { lodId: 7, pujcena: false }), '/lode/7?qr=1');
  assert.equal(cestaTelefonu('2027', 'jaro', { lodId: 7, pujcena: true }), '/prihlaska/2027/jaro?lod=7&qr=1');
});

console.log(`  ${prosly} prošlo`);

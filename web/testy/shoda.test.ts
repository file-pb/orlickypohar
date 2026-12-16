/**
 * Shoda v cíli v klepacím listu (nález K7, ZPJ A7).
 *
 * Appka to umí od 7. 11. 2026, klepací list webu do 18. 11. ne — čísloval
 * místa jako `i + 1`, takže dvě stejná čísla v něm vzniknout nemohla a
 * rozhodčí u stolu shodu zapsat nedokázal. Okrajové případy (odebrání
 * prostřední lodi ze skupiny, shoda na prvním místě, přehazování šipkami)
 * se proklikat dají, ale ne pokaždé znovu.
 */
import assert from 'node:assert/strict';

import {
  cislaMist,
  cislaVKategoriich,
  odeberMisto,
  prepniShodu,
  posunRadku,
  radkyPoradi,
  rozdelRadku,
  shodyZCisel,
  zeZapisu,
  type MistoVCili,
} from '../lib/cil-shoda.ts';
import { radkyKonceptu, rozdily } from '../app/sprava/[serie]/vysledky/[zavod]/[cislo]/koncept.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

/** Místo: id lodi, a jestli dojela shodně s tou nad sebou. */
const m = (id: number, shoda = false): MistoVCili =>
  ({ id, v: null, shodneSPredchozim: shoda });

console.log('Shoda v cíli');

zkus('bez shody se čísluje od jedničky', () => {
  assert.deepEqual(cislaMist([m(1), m(2), m(3)]), [1, 2, 3]);
});

zkus('dvě lodě třetí a za nimi pátá', () => {
  // A7 dělí body za obsazená místa: třetí a čtvrté berou 3,5 a další je
  // pátá. Kdyby se přečíslovalo, zmizelo by jedno obsazené místo.
  assert.deepEqual(cislaMist([m(1), m(2), m(3), m(4, true), m(5)]), [1, 2, 3, 3, 5]);
});

zkus('tři lodě na témž místě', () => {
  assert.deepEqual(cislaMist([m(1), m(2, true), m(3, true), m(4)]), [1, 1, 1, 4]);
});

zkus('shoda na prvním místě se ignoruje', () => {
  // Zbyde tam po odebrání lodi, se kterou se vázala. Číslo 1 je jediné
  // možné — s ničím nad sebou se shodovat nedá.
  assert.deepEqual(cislaMist([m(1, true), m(2)]), [1, 2]);
});

zkus('přepnutí shodu zapne a zruší', () => {
  const a = prepniShodu([m(1), m(2)], 1);
  assert.deepEqual(cislaMist(a), [1, 1]);
  assert.deepEqual(cislaMist(prepniShodu(a, 1)), [1, 2]);
});

zkus('na prvním místě přepnutí nic nedělá', () => {
  assert.equal(prepniShodu([m(1), m(2)], 0)[0].shodneSPredchozim, false);
});

zkus('vstup se nemění — vrací se nová sada', () => {
  const vstup = [m(1), m(2)];
  prepniShodu(vstup, 1);
  odeberMisto(vstup, 0);
  posunRadku(vstup, 0, 1);
  rozdelRadku(vstup, 0);
  assert.deepEqual(cislaMist(vstup), [1, 2]);
});

zkus('odebraná loď ze skupiny předá shodu následníkovi', () => {
  // 1 · 2 = 3: lodě 2 a 3 jsou shodné. Odebere-li se dvojka, nesmí trojka
  // zůstat „shodná s předchozí" — to by ji přilepilo k jedničce, o které
  // nikdo nic netvrdil.
  const po = odeberMisto([m(1), m(2), m(3, true)], 1);
  assert.deepEqual(po.map((x) => x.id), [1, 3]);
  assert.deepEqual(cislaMist(po), [1, 2]);
});

zkus('odebraná první ze dvojice nechá shodu platit dál', () => {
  // 1 = 2 = 3, tedy všechny tři na témž místě. Odebráním dvojky zůstává
  // trojka shodná s jedničkou, a to je pravda.
  const po = odeberMisto([m(1), m(2, true), m(3, true)], 1);
  assert.deepEqual(cislaMist(po), [1, 1]);
});

zkus('odebrání mimo řadu nic nerozbije', () => {
  assert.deepEqual(odeberMisto([m(1)], 5).map((x) => x.id), [1]);
});

zkus('shodná dvojice se posune celá a čas zůstane u místa', () => {
  // Dřív šipka vzala ze shody jednu loď a druhá zůstala (CI4-3).
  const vstup: MistoVCili[] = [
    { id: 1, v: 'a' },
    { id: 2, v: 'b' },
    { id: 3, v: 'c', shodneSPredchozim: true },
  ];
  const po = posunRadku(vstup, 1, -1);
  assert.deepEqual(po.map((x) => x.id), [2, 3, 1]);
  assert.deepEqual(po.map((x) => x.v), ['a', 'b', 'c']);
  assert.deepEqual(cislaMist(po), [1, 1, 3]);
  // A zpátky: dvě šipky proti sobě nic nezmění.
  assert.deepEqual(cislaMist(posunRadku(po, 0, 1)), [1, 2, 2]);
  assert.deepEqual(posunRadku(po, 0, 1).map((x) => x.id), [1, 2, 3]);
});

zkus('za kraj řady se řádka neposune', () => {
  const vstup = [m(1), m(2), m(3, true)];
  assert.deepEqual(posunRadku(vstup, 1, 1), vstup);
  assert.deepEqual(posunRadku(vstup, 0, -1), vstup);
});

zkus('řádky pořadí: shoda je jedna řádka, příznak na prvním místě nic neznamená', () => {
  const radky = radkyPoradi([m(1, true), m(2), m(3, true), m(4, true), m(5)]);
  assert.deepEqual(radky.map((r) => [r.od, r.mista.map((x) => x.id)]), [[0, [1]], [1, [2, 3, 4]], [4, [5]]]);
});

zkus('rozdělit rozpojí celou trojici a sousedů se nedotkne', () => {
  const po = rozdelRadku([m(1), m(2, true), m(3), m(4, true), m(5, true)], 1);
  assert.deepEqual(cislaMist(po), [1, 1, 3, 4, 5]);
});

zkus('shoda se pozná z čísel ze serveru', () => {
  assert.deepEqual(shodyZCisel([1, 2, 3, 3, 5]), [false, false, false, true, false]);
});

zkus('kategorie: shodné lodě téže kategorie mají v ní totéž číslo', () => {
  const kat = (id: number) => (id % 2 === 1 ? 'RACE' : 'do 7 m');
  // 1 RACE · 3 RACE shodná s 1 → v RACE obě první, a 5 je třetí.
  const mista = [m(1), m(3, true), m(5)];
  assert.deepEqual(cislaVKategoriich(mista, kat), [1, 1, 3]);
});

zkus('kategorie: shoda s jinou kategorií se v ní neprojeví', () => {
  const kat = (id: number) => (id % 2 === 1 ? 'RACE' : 'do 7 m');
  // Dvojka (do 7 m) je shodná s jedničkou (RACE). Mezi sebou se nepředjely,
  // ale ve své kategorii je každá první.
  assert.deepEqual(cislaVKategoriich([m(1), m(2, true)], kat), [1, 1]);
});

zkus('ze zápisu: lodě bez pořadí se vynechají a pořadí se seřadí', () => {
  const m = zeZapisu([
    { prihlaskaId: 3, poradiVCili: 2, dojezdV: '2026-05-01T10:02:00Z' },
    { prihlaskaId: 9, poradiVCili: null, dojezdV: null },
    { prihlaskaId: 1, poradiVCili: 1, dojezdV: '2026-05-01T10:01:00Z' },
  ]);
  assert.deepEqual(m.map((x) => x.id), [1, 3]);
  assert.deepEqual(cislaMist(m), [1, 2]);
});

zkus('ze zápisu: shodu pozná ze stejných čísel', () => {
  const m = zeZapisu([
    { prihlaskaId: 1, poradiVCili: 1, dojezdV: null },
    { prihlaskaId: 2, poradiVCili: 2, dojezdV: '2026-05-01T10:02:00Z' },
    { prihlaskaId: 3, poradiVCili: 2, dojezdV: '2026-05-01T10:02:30Z' },
  ]);
  assert.deepEqual(m.map((x) => x.shodneSPredchozim), [false, false, true]);
  assert.deepEqual(cislaMist(m), [1, 2, 2]);
});

zkus('ze zápisu: uvnitř shody rozhoduje čas, ne pořadí z databáze', () => {
  // Zjištěno 20. 11. 2026 na produkci: zapnutí a vypnutí shody prohodilo
  // dvě lodě, protože obě měly totéž číslo a server je vydal jinak než
  // posledně. Na bodech to nesejde, ale po zrušení shody rozhoduje, která
  // zůstane vepředu — a to nesmí viset na pořadí řádků v odpovědi.
  const pozde = { prihlaskaId: 7, poradiVCili: 2, dojezdV: '2026-05-01T10:02:30Z' };
  const brzy = { prihlaskaId: 4, poradiVCili: 2, dojezdV: '2026-05-01T10:02:00Z' };
  assert.deepEqual(zeZapisu([pozde, brzy]).map((x) => x.id), [4, 7]);
  assert.deepEqual(zeZapisu([brzy, pozde]).map((x) => x.id), [4, 7]);
});

zkus('ze zápisu: loď bez času jde ve shodě za ty s časem', () => {
  const bezCasu = { prihlaskaId: 8, poradiVCili: 3, dojezdV: null };
  const sCasem = { prihlaskaId: 2, poradiVCili: 3, dojezdV: '2026-05-01T10:05:00Z' };
  assert.deepEqual(zeZapisu([bezCasu, sCasem]).map((x) => x.id), [2, 8]);
});

zkus('koncept z telefonu: shodná loď se nehlásí jako posunutá', () => {
  // CI4, 14. 12. 2026: koncept číslovál `i + 1`, takže dvě lodě třetí
  // shodně vycházely jako třetí a čtvrtá a hláška nad cílem slibovala
  // „přejde na 4. místo".
  const koncept = {
    otisk: 'x',
    kdy: 0,
    dojeti: [
      { id: 1, v: null },
      { id: 2, v: null },
      { id: 3, v: null },
      { id: 4, v: null, shodneSPredchozim: true },
      { id: 5, v: null },
    ],
    kody: {},
  };
  assert.deepEqual(radkyKonceptu(koncept).map((r) => r.poradi), [1, 2, 3, 3, 5]);
  const ulozene = [1, 2, 3, 3, 5].map((poradi, i) => ({ id: i + 1, poradi, kod: null }));
  assert.deepEqual(rozdily(koncept, ulozene), []);
});

console.log(`\n  ${prosly} v pořádku`);

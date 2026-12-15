/**
 * Lodě na vodě — stav pole ze snímku (konzilium Lodě živě, body 2, 3, 8, 9).
 * Sabotážní zkoušky z oddílu „Co se při stavbě zapomene": stará data
 * a spadlá složka snímku nad zdravým polem vypadají obě zeleně.
 */
import assert from 'node:assert/strict';
import { kdeVuciTrati, stavPole, vetaUzavreni, type VstupLodi, type VstupPole } from '../lib/lode-na-vode.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly++;
  console.log(`  ok   ${nazev}`);
}

const TED = Date.parse('2026-12-12T11:42:00Z');
const pred = (s: number) => new Date(TED - s * 1000).toISOString();
const lod = (lodId: number, nazev: string, x: Partial<VstupLodi> = {}): VstupLodi => ({
  lodId, lod: nazev, cisloPlachty: null, kategorie: 'Pod 7 m',
  sirka: 49.6, delka: 14.2, casGps: pred(10), stav: 'Cerstva', ...x,
});
const klic = (sleduje = true) => [{ id: 1, jmeno: 'Petra', sleduje, odebran: false }];
const vstup = (x: Partial<VstupPole> = {}): VstupPole => ({
  ted: TED,
  oknoBezi: true,
  lode: [
    lod(1, 'JOY'),
    lod(2, 'LUNA', { casGps: pred(420), stav: 'Nedostupna' }),
    lod(3, 'SENDY', { casGps: pred(190), stav: 'Starne' }),
    lod(4, 'VARIANTA', { sirka: null, delka: null, casGps: null, stav: 'Nedostupna' }),
  ],
  klice: new Map([[1, klic()], [2, klic()], [3, klic()], [4, []]]),
  stare: false,
  ...x,
});

zkus('jediná výstraha: hlásila se, teď mlčí, bez dojezdu', () => {
  const p = stavPole(vstup());
  assert.equal(p.verdikt, '1 loď se přestala hlásit: LUNA.');
  assert.equal(p.vystraha, true);
  assert.deepEqual(p.lode.map((l) => l.slovo), ['přestala se hlásit', 'telefon mlčí 3 min', 'bez telefonu', 'hlásí se']);
  assert.deepEqual(p.fronta.map((l) => l.lod), ['LUNA', 'SENDY', 'VARIANTA']);
});

zkus('dojezd i kód pustí z výstrahy, ale kód neodškrtává', () => {
  const p = stavPole(vstup({
    dojezdy: { cislo: 2, lode: new Map([['LUNA', { dojel: true, kod: null }], ['SENDY', { dojel: false, kod: 'RET' }]]) },
  }));
  assert.equal(p.vystraha, false);
  const luna = p.lode.find((l) => l.lod === 'LUNA')!;
  const sendy = p.lode.find((l) => l.lod === 'SENDY')!;
  assert.equal(luna.slovo, 'v cíli');
  assert.equal(sendy.slovo, 'mimo závod · RET');
  assert.equal(sendy.uroven, 'mimo');
});

zkus('sabotáž: stará data nejsou zelená ani červená', () => {
  const p = stavPole(vstup({ stare: true }));
  assert.equal(p.vystraha, false);
  assert.ok(p.lode.every((l) => l.uroven === 'nezname'));
  assert.deepEqual(p.pocty, [{ skupina: 'neznámo', tvar: 'nez', pocet: 4 }]);
  assert.equal(p.fronta.length, 0);
});

zkus('sabotáž: spadlé klíče nejsou „bez telefonu"', () => {
  const p = stavPole(vstup({ klice: null }));
  assert.equal(p.lode.find((l) => l.lod === 'VARIANTA')!.slovo, 'zatím nic');
  assert.ok(!p.lode.some((l) => l.slovo === 'bez telefonu'));
});

zkus('sabotáž: spadlé dojezdy nikoho nepustí do cíle ani z výstrahy', () => {
  // `null` = složka snímku spadla. Kdyby se vyplnila prázdnou mapou, vyšlo by
  // to stejně, ale obrazovka by neměla jak říct „dojezdy se nedaří načíst".
  const p = stavPole(vstup({ dojezdy: null }));
  assert.equal(p.vystraha, true);
  assert.ok(!p.lode.some((l) => l.slovo === 'v cíli' || l.slovo.startsWith('mimo závod')));
  assert.equal(p.lode.find((l) => l.lod === 'LUNA')!.uroven, 'vystraha');
});

zkus('odepnutý telefon není výstraha', () => {
  const p = stavPole(vstup({ klice: new Map([[2, klic(false)]]) }));
  assert.equal(p.lode.find((l) => l.lod === 'LUNA')!.slovo, 'telefon odepnutý');
  assert.equal(p.vystraha, false);
});

zkus('odebraný telefon po odeslané poloze: bez telefonu, ale poslední poloha zůstává (DR15)', () => {
  const p = stavPole(vstup({ klice: new Map([[1, [{ ...klic()[0], odebran: true }]]]), kde: () => 'u 3' }));
  const joy = p.lode.find((l) => l.lod === 'JOY')!;
  assert.equal(joy.slovo, 'bez telefonu');
  assert.equal(joy.kde, 'naposled u 3, před 10 s');
  // Před uzavřením dne se s ní pořád počítá.
  assert.match(vetaUzavreni(p), /JOY/);
});

zkus('celé pole hlásí: verdikt s počtem', () => {
  const p = stavPole(vstup({ lode: [lod(1, 'A'), lod(2, 'B'), lod(3, 'C')] }));
  assert.equal(p.verdikt, 'Hlásí se všech 3 lodě.');
});

zkus('den neběží: nikdo není výstraha', () => {
  const p = stavPole(vstup({ oknoBezi: false }));
  assert.equal(p.vystraha, false);
  assert.match(p.verdikt, /^Den neběží/);
});

zkus('věta před uzavřením počítá i mlčící, „podle telefonů"', () => {
  const v = vetaUzavreni(stavPole(vstup()));
  assert.match(v, /^Podle telefonů jsou na vodě ještě 3 lodě: LUNA \(přestala se hlásit\), SENDY, JOY\./);
});

// Rovinné měření v metrech (sirka = y, delka = x): stačí na slova, ne na mapu.
const roviny = {
  vzdalenostM: (a: { sirka: number; delka: number }, b: { sirka: number; delka: number }) =>
    Math.hypot(a.sirka - b.sirka, a.delka - b.delka),
  smer: () => 'JZ',
};
const trat = [
  { poradi: 1, nazev: 'start', typ: 'Start', sirka: 0, delka: 0 },
  { poradi: 2, nazev: '2', typ: 'OtocnaBoje', sirka: 1000, delka: 0 },
  { poradi: 3, nazev: '3', typ: 'OtocnaBoje', sirka: 1000, delka: 1000 },
];

zkus('poloha vůči trati: u bóje, u startu, mezi sousedními, daleko s čárkou', () => {
  const kde = kdeVuciTrati(trat, roviny);
  assert.equal(kde({ sirka: 1050, delka: 20 }), 'u 2');
  assert.equal(kde({ sirka: 10, delka: 10 }), 'u startu');
  assert.equal(kde({ sirka: 1000, delka: 450 }), 'mezi 2 a 3');
  assert.equal(kde({ sirka: -1200, delka: 0 }), '1,2 km JZ od startu');
  assert.equal(kde({ sirka: -400, delka: 0 }), '400 m JZ od startu');
  assert.equal(kde({ sirka: 500, delka: 30 }), 'mezi startem a 2');
});

zkus('poloha vůči trati: bez polohy nebo bez trati nic nevymýšlí', () => {
  assert.equal(kdeVuciTrati(trat, roviny)({ sirka: null, delka: null }), null);
  assert.equal(kdeVuciTrati([], roviny)({ sirka: 1, delka: 1 }), null);
});

zkus('za výpadku věta před uzavřením neříká „0 lodí"', () => {
  const v = vetaUzavreni(stavPole(vstup({ stare: true })));
  assert.match(v, /nevíme, kdo je ještě na vodě/);
});

console.log(`\n${prosly} prošlo`);

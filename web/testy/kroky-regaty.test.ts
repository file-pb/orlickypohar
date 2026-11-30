/**
 * Kroky mezi stavy regaty: co je krok vpřed a co zpět.
 *
 * <b>Na tomhle dělení stojí, kde se úkon vůbec nabídne</b> (konzilium nad
 * revizí webu, 27. 11. 2026, body 1 a 2): krok vpřed na kartě v kalendáři,
 * zbytek v oddílu „Stav regaty" v okně regaty. Krok, který nespadne ani do
 * jedné půlky, zmizí z webu, přestože ho server dovolí — a zrušení mezi
 * kroky vpřed by stálo na kartě na jedno klepnutí.
 */
import assert from 'node:assert/strict';

import {
  jeKrokVpred,
  nasledekKroku,
  nasledekSkryti,
  nazevKrokuSeJmenem,
  PRECHODY,
} from '../lib/kroky-regaty.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

type Stav = keyof typeof PRECHODY;
const STAVY = Object.keys(PRECHODY) as Stav[];

console.log('Kroky regaty');

zkus('vpřed je jen další stav v řadě', () => {
  assert.equal(jeKrokVpred('Planovany', 'Potvrzeny'), true);
  assert.equal(jeKrokVpred('Potvrzeny', 'Vypsany'), true);
  assert.equal(jeKrokVpred('Vypsany', 'Odjety'), true);
});

zkus('návrat vpřed není', () => {
  assert.equal(jeKrokVpred('Odjety', 'Vypsany'), false);
  assert.equal(jeKrokVpred('Vypsany', 'Potvrzeny'), false);
  assert.equal(jeKrokVpred('Potvrzeny', 'Planovany'), false);
});

zkus('zrušení není krok vpřed z žádného stavu', () => {
  for (const ze of STAVY) assert.equal(jeKrokVpred(ze, 'Zruseny'), false, ze);
});

zkus('ani návrat ze zrušené do plánu', () => {
  for (const na of STAVY) assert.equal(jeKrokVpred('Zruseny', na), false, na);
});

// Kroky zpět, které server opravdu pustí (`Kalendar.ProcNejde`): o jeden
// stav zpátky v řadě, zrušení všeho, co se nejelo, a zrušená zpět do plánu.
// Jiné dvojice se nikdy nenabídnou, takže na jejich větě nezáleží.
const ZPET: [Stav, Stav][] = [
  ['Potvrzeny', 'Planovany'], ['Vypsany', 'Potvrzeny'], ['Odjety', 'Vypsany'],
  ['Planovany', 'Zruseny'], ['Potvrzeny', 'Zruseny'], ['Vypsany', 'Zruseny'],
  ['Zruseny', 'Planovany'],
];

zkus('žádný z nich se nepočítá mezi kroky vpřed', () => {
  for (const [ze, na] of ZPET) assert.equal(jeKrokVpred(ze, na), false, `${ze} → ${na}`);
});

zkus('každý krok zpět má vlastní větu následku, ne popis cílového stavu', () => {
  for (const [ze, na] of ZPET)
    for (const druh of ['Pohar', 'Akce'] as const) {
      const veta = nasledekKroku(ze, na, druh);
      assert.ok(veta.length > 20, `${ze} → ${na} (${druh}): „${veta}"`);
      assert.notEqual(veta, PRECHODY[na].popis, `${ze} → ${na} (${druh})`);
    }
});

zkus('vrácení odjeté říká, že se pohne pořadí — jen když je regata venku', () => {
  assert.match(nasledekKroku('Odjety', 'Vypsany', 'Pohar', true), /pořadí se tím může pohnout/);
  assert.match(nasledekKroku('Odjety', 'Vypsany', 'Pohar', false), /nic nepohne/);
});

zkus('skrytí odjeté regaty mluví o poháru, neodjeté ne', () => {
  assert.match(nasledekSkryti('Odjety', 'Pohar'), /z průběžného pořadí vypadne/);
  assert.doesNotMatch(nasledekSkryti('Vypsany', 'Pohar'), /pořadí/);
  assert.doesNotMatch(nasledekSkryti('Odjety', 'Akce'), /pořadí/);
});

zkus('tlačítko nese jméno regaty a název zůstává v prvním pádě', () => {
  assert.equal(nazevKrokuSeJmenem('Vypsany', 'Zruseny', 'Jarní vítr', 'Pohar'), 'Zrušit regatu Jarní vítr');
  assert.equal(nazevKrokuSeJmenem('Odjety', 'Vypsany', 'Izolepa', 'Pohar'), 'Vrátit regatu Izolepa mezi vypsané');
  assert.equal(nazevKrokuSeJmenem('Zruseny', 'Planovany', 'Izolepa', 'Pohar'), 'Vrátit regatu Izolepa do plánu');
  assert.equal(nazevKrokuSeJmenem('Odjety', 'Vypsany', 'Setkání', 'Akce'), 'Vrátit akci Setkání mezi oznámené');
});

zkus('každý krok zpět jméno regaty opravdu nese', () => {
  for (const [ze, na] of ZPET)
    assert.ok(nazevKrokuSeJmenem(ze, na, 'Jarní vítr', 'Pohar').includes('Jarní vítr'), `${ze} → ${na}`);
});

console.log(`  ${prosly} prošlo`);

/**
 * Karta rozjížďky v okně regaty: kde rozjížďka stojí a na koho se čeká.
 * Tlačítko smí dostat jen ten, na koho se čeká — a nikdy nad rozjížďkou,
 * která se nejela.
 */
import assert from 'node:assert/strict';

import { cislaTrati, mnozne, obrazKarty, polohaNaOse, vysledku, type VstupKarty } from '../lib/karta-rozjizdky.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const r = (x: Partial<VstupKarty>): VstupKarty => ({
  stav: 'Dokoncena', stavVysledku: 'Navrzeno', pocetVysledku: 8, maTrat: true, smiZapisovat: true, ...x,
});

console.log('Karta rozjížďky');

zkus('množné číslo: 1 výsledek, 2–4 výsledky, 5 a 0 výsledků', () => {
  assert.equal(vysledku(1), '1 výsledek');
  assert.equal(vysledku(3), '3 výsledky');
  assert.equal(vysledku(5), '5 výsledků');
  assert.equal(vysledku(0), '0 výsledků');
  assert.equal(mnozne(4, 'loď', 'lodě', 'lodí'), '4 lodě');
});

zkus('ohlášená bez trati: tah na tobě, tlačítko trať', () => {
  const o = obrazKarty(r({ stav: 'Planovana', maTrat: false, pocetVysledku: 0 }));
  assert.equal(o.ted, 'trat');
  assert.equal(o.tah.kdo, 'ty');
  assert.equal(o.tah.akce, 'trat');
});

zkus('ohlášená s tratí čeká na start, žádné tlačítko', () => {
  const o = obrazKarty(r({ stav: 'Planovana', pocetVysledku: 0 }));
  assert.equal(o.ted, 'start');
  assert.equal(o.tah.akce, null);
});

zkus('jede se: čeká se na vodu, cílová obrazovka jen tomu, kdo zapisuje', () => {
  assert.equal(obrazKarty(r({ stav: 'Probiha', pocetVysledku: 2 })).tah.akce, 'cil');
  assert.equal(obrazKarty(r({ stav: 'Probiha', pocetVysledku: 2, smiZapisovat: false })).tah.akce, null);
  assert.equal(obrazKarty(r({ stav: 'Probiha', pocetVysledku: 2 })).slovo, '2 v cíli');
});

zkus('odjetá bez výsledků: přepsat papír', () => {
  const o = obrazKarty(r({ pocetVysledku: 0 }));
  assert.equal(o.slovo, 'prázdné');
  assert.equal(o.tah.akce, 'zapsat');
});

zkus('předběžná nečeká na nikoho, zamkne ji konec dne', () => {
  const o = obrazKarty(r({}));
  assert.equal(o.tah.kdo, 'klid');
  assert.equal(o.tah.akce, null);
});

zkus('vrácená k opravě nese důvod a tlačítko opravy', () => {
  const o = obrazKarty(r({ stavVysledku: 'KRevizi', duvodRevize: 'U Aničky čas, ne pořadí.' }));
  assert.equal(o.ted, 'vysledky');
  assert.equal(o.tah.akce, 'opravit');
  assert.equal(o.tah.popis, 'U Aničky čas, ne pořadí.');
});

zkus('zamčená nad rozjížďkou, která nejela, je vada a tlačítko nemá', () => {
  const o = obrazKarty(r({ stav: 'Planovana', stavVysledku: 'Potvrzeno' }));
  assert.equal(o.vada, true);
  assert.equal(o.ted, 'start');
  assert.equal(o.slovo, 'nejela');
  assert.equal(o.tah.akce, null);
});

zkus('zrušená a uznaná nemají zvýrazněnou zastávku', () => {
  assert.equal(obrazKarty(r({ stav: 'Zrusena', stavVysledku: 'Eliminovano' })).zrusena, true);
  assert.equal(obrazKarty(r({ uznana: true })).ted, null);
  assert.equal(obrazKarty(r({ uznana: true })).hotovo, 5);
});

zkus('čísla tratí jako v editoru: nejstarší je jednička', () => {
  const c = cislaTrati([30, 20, 10]);
  assert.equal(c.get(10), 1);
  assert.equal(c.get(30), 3);
});

zkus('poloha na ose lhůty se ořízne do 0–100 %', () => {
  assert.equal(polohaNaOse(0, 100, 50), 50);
  assert.equal(polohaNaOse(0, 100, 150), 100);
  assert.equal(polohaNaOse(0, 100, -5), 0);
});

zkus('DR13: předběžná po přístavu zamkne uznání, ne „Jedeme do přístavu“', () => {
  const o = obrazKarty(r({ stav: 'Dokoncena', stavVysledku: 'Navrzeno', pocetVysledku: 3, poPristavu: true }));
  assert.equal(o.tah.nadpis, 'Čeká na uznání');
  assert.equal(obrazKarty(r({ stav: 'Dokoncena', stavVysledku: 'Navrzeno', pocetVysledku: 3 })).tah.nadpis, 'Zamkne se samo');
});

console.log(`  ${prosly} prošlo`);

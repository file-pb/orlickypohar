/**
 * Karta trati: kde trať stojí a na koho se čeká. Tah „na tobě" u hotové
 * trati jen pro toho, kdo smí přijmout — stavitel čeká na rozhodčího.
 */
import assert from 'node:assert/strict';

import { cipyKontroly, cislaTrati, obrazTrati, prvku, zamekJizdy } from '../lib/karta-trati.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

console.log('Karta trati');

zkus('prázdná rozestavěná: postav první prvek, nic hotového', () => {
  const o = obrazTrati({ stav: 'Rozestaveno', pocetPrvku: 0, smiPrijmout: false });
  assert.equal(o.tah.nadpis, 'Postav první prvek');
  assert.equal(o.hotovo, 0);
  assert.equal(o.pod, 'prázdná');
});

zkus('hotová: rozhodčí má tah, stavitel čeká', () => {
  assert.equal(obrazTrati({ stav: 'Hotovo', pocetPrvku: 5, smiPrijmout: true }).tah.kdo, 'ty');
  assert.equal(obrazTrati({ stav: 'Hotovo', pocetPrvku: 5, smiPrijmout: false }).tah.kdo, 'ceka');
  assert.equal(obrazTrati({ stav: 'Hotovo', pocetPrvku: 5, smiPrijmout: false }).hotovo, 2);
});

zkus('vrácená se pozná jen s důvodem', () => {
  assert.equal(obrazTrati({ stav: 'Rozestaveno', pocetPrvku: 3, smiPrijmout: false, duvodVraceni: 'Posunout start' }).faze, 'vraceno');
  assert.equal(obrazTrati({ stav: 'Rozestaveno', pocetPrvku: 3, smiPrijmout: false }).faze, 'stavi');
});

zkus('přijatá: celá osa hotová, nic nečeká', () => {
  const o = obrazTrati({ stav: 'Prijato', pocetPrvku: 3, smiPrijmout: true });
  assert.equal(o.hotovo, 3);
  assert.equal(o.tah.kdo, 'klid');
});

zkus('čísla tratí od nejstarší, API vydává od nejnovější', () => {
  const c = cislaTrati([{ id: 40 }, { id: 30 }, { id: 10 }]);
  assert.equal(c.get(10), 1);
  assert.equal(c.get(40), 3);
});

zkus('tvary: 1 prvek, 3 prvky, 5 prvků; 3 značky', () => {
  assert.equal(prvku(1), '1 prvek');
  assert.equal(prvku(3), '3 prvky');
  assert.equal(prvku(5), '5 prvků');
  const c = cipyKontroly([{ typ: 'Start', smer: 'S' }, { typ: 'Cil' }, { typ: 'Bod' }, { typ: 'Bod' }, { typ: 'Brana' }]);
  assert.deepEqual(c.map((x) => x.ok), [true, true, true]);
  assert.equal(c[2].text, '3 značky');
});

zkus('start bez směru je chyba s radou v title', () => {
  const c = cipyKontroly([{ typ: 'Start', smer: null }]);
  assert.equal(c[0].ok, false);
  assert.ok(c[0].rada);
  assert.equal(c[1].text, 'cíl chybí');
});

zkus('TR7: trať, na které se jede, říká proč je zamčená', () => {
  assert.equal(zamekJizdy(3), 'Zamčeno, jede se 3. rozjížďka');
  assert.equal(zamekJizdy(null), null);
  assert.equal(zamekJizdy(undefined), null);
});

console.log(`\n${prosly} prošlo`);

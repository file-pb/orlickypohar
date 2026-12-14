/** Přijetí trati ve staviteli (`src/lib/stavba/prijeti.ts`). */
import assert from 'node:assert/strict';

import { fazePrijeti, podminkyPrijeti, zamekJizdy } from '../src/lib/stavba/prijeti.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('fáze podle stavu trati a důvodu vrácení', () => {
  assert.equal(fazePrijeti({ stav: 'Rozestaveno', duvodVraceni: null }), 'stavi');
  assert.equal(fazePrijeti({ stav: 'Rozestaveno', duvodVraceni: 'Chybí bóje' }), 'vraceno');
  assert.equal(fazePrijeti({ stav: 'Hotovo', duvodVraceni: null }), 'ceka');
  assert.equal(fazePrijeti({ stav: 'Prijato', duvodVraceni: null }), 'prijato');
});

zkus('úplná trať má všechno zelené', () => {
  const p = podminkyPrijeti(
    [{ typ: 'Start', smer: 'S' }, { typ: 'OtocnaBoje' }, { typ: 'Cil' }], 0);
  assert.ok(p.every((x) => x.ok), JSON.stringify(p));
  assert.equal(p[0].pozn, 'směr S');
});

zkus('chybějící cíl, směr startu a fronta se ozvou', () => {
  const p = podminkyPrijeti([{ typ: 'Start', smer: null }, { typ: 'OtocnaBoje' }], 2);
  const spatne = p.filter((x) => !x.ok).map((x) => x.veta);
  assert.deepEqual(spatne, ['Cíl ještě není', 'Start nemá směr', '2 úkonů čeká na signál']);
  assert.equal(p.find((x) => x.ceka)?.ok, false);
});

zkus('prázdná trať: nic není', () => {
  assert.equal(podminkyPrijeti([], 0).filter((x) => !x.ok).length, 3);
});

zkus('TR7: trať, na které se jede, říká proč je zamčená', () => {
  assert.equal(zamekJizdy(2), 'Zamčeno, jede se 2. rozjížďka');
  assert.equal(zamekJizdy(null), null);
  assert.equal(zamekJizdy(undefined), null);
});

console.log(`\n${prosly} prošlo`);

/** Přijetí trati ve staviteli (`src/lib/stavba/prijeti.ts`). */
import assert from 'node:assert/strict';

import {
  fazePrijeti,
  podminkyPrijeti,
  prvkuZaCilem,
  vetaZaCilem,
  vetaZMapy,
  zamekJizdy,
  znacekZMapy,
} from '../src/lib/stavba/prijeti.ts';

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

const k = (id: number, zdroj = 'Telefon') => ({ id, zdroj });

zkus('přijetí upozorní na značky jen z mapy, ale nezakáže (TR1-5)', () => {
  const prvky = [
    { typ: 'Start', smer: 'S', a: k(1), b: k(2, 'Mapa') },
    { typ: 'OtocnaBoje', a: k(3, 'Mapa') },
    { typ: 'OtocnaBoje', a: k(4, 'Mapa') },
    { typ: 'Cil', smer: 'S', a: k(1), b: k(2, 'Mapa') },
  ];
  // Bóje startu i cíle je táž, počítá se jednou.
  assert.equal(znacekZMapy(prvky), 3);
  const p = podminkyPrijeti(prvky, 0);
  const u = p.find((x) => x.upozorneni);
  assert.equal(u?.veta, 'Tři značky jsou jen z mapy, nikdo je u vody nenapípal.');
  // Ostatní podmínky platí dál — upozornění nic neblokuje.
  assert.ok(p.filter((x) => !x.upozorneni).every((x) => x.ok));
});

zkus('napípaná trať upozornění nemá', () => {
  const p = podminkyPrijeti([{ typ: 'Start', smer: 'S', a: k(1), b: k(2) }], 0);
  assert.ok(!p.some((x) => x.upozorneni));
});

zkus('prvek za cílem upozorní, ale přijetí nezakáže', () => {
  const trat = [
    { typ: 'Start', poradi: 1, smer: 'S', a: k(1), b: k(2) },
    { typ: 'OtocnaBoje', poradi: 2, a: k(3) },
    { typ: 'Cil', poradi: 4, a: k(1), b: k(2) },
  ];
  assert.equal(prvkuZaCilem(trat), 0);
  const navic = [...trat, { typ: 'Brana', poradi: 5, a: k(4), b: k(5) }];
  const u = podminkyPrijeti(navic, 0).filter((x) => !x.ok);
  assert.equal(u.length, 1);
  assert.equal(u[0].upozorneni, true);
  assert.equal(u[0].veta, 'Jeden prvek je v pořadí až za cílem.');
  // Rozestavěná trať bez cíle se neozve.
  assert.equal(prvkuZaCilem(navic.filter((p) => p.typ !== 'Cil')), 0);
  assert.equal(vetaZaCilem(3), 'Tři prvky jsou v pořadí až za cílem.');
  assert.equal(vetaZaCilem(5), '5 prvků je v pořadí až za cílem.');
});

zkus('věta se skloňuje podle počtu', () => {
  assert.equal(vetaZMapy(1), 'Jedna značka je jen z mapy, nikdo ji u vody nenapípal.');
  assert.equal(vetaZMapy(4), 'Čtyři značky jsou jen z mapy, nikdo je u vody nenapípal.');
  assert.equal(vetaZMapy(7), '7 značek je jen z mapy, nikdo je u vody nenapípal.');
});

console.log(`\n${prosly} prošlo`);

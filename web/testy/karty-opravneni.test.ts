/** Oprávnění v kartách (NA15): místa, role, pás pořadatelů a kdo čeká na roli. */
import assert from 'node:assert/strict';

import { cekajiNaRoli, mistaOpravneni, pocetLidi, type Clovek, type RegataMista } from '../lib/karty-opravneni.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

let id = 0;
const c = (kdo: string, role: Clovek['role'], zavod: string | null = null): Clovek => ({
  id: ++id, uzivatelId: kdo, zobrazovane: kdo, email: `${kdo}@priklad.cz`, role, zavod,
});
const regaty: RegataMista[] = [
  { slug: 'b', nazev: 'B', datum: '2027-06-26', stav: 'Potvrzeny', druh: 'Pohar' },
  { slug: 'a', nazev: 'A', datum: '2027-05-15', stav: 'Planovany', druh: 'Pohar' },
  { slug: 'z', nazev: 'Z', datum: '2027-05-01', stav: 'Zruseny', druh: 'Pohar' },
  { slug: 'o', nazev: 'O', datum: '2027-04-01', stav: 'Odjety', druh: 'Pohar' },
  { slug: 'k', nazev: 'K', datum: '2027-04-10', stav: 'Vypsany', druh: 'Akce' },
];

zkus('regata bez lidí má kartu, pořadatele a editora prázdné', () => {
  const { mista } = mistaOpravneni([], regaty);
  assert.deepEqual(mista.map((m) => m.slug), ['o', 'k', 'z', 'a', 'b']);
  const a = mista.find((m) => m.slug === 'a')!;
  assert.deepEqual(a.skupiny.map((s) => [s.role, s.lide.length]), [['Organizator', 0], ['Editor', 0]]);
});
zkus('chybí jen regatám poháru, které teprve budou; rámeček má nejbližší', () => {
  const { mista, pas } = mistaOpravneni([], regaty);
  assert.deepEqual(mista.filter((m) => m.chybi).map((m) => m.slug), ['a', 'b']);
  assert.deepEqual(mista.filter((m) => m.upozornit).map((m) => m.slug), ['a']);
  assert.deepEqual(pas, { maji: 0, celkem: 2 });
});
zkus('má-li nejbližší pořadatele, rámeček nemá nikdo', () => {
  const { mista, pas } = mistaOpravneni([c('eva', 'Organizator', 'a')], regaty);
  assert.equal(mista.some((m) => m.upozornit), false);
  assert.deepEqual(pas, { maji: 1, celkem: 2 });
});
zkus('editor regaty pořadatele nenahradí', () => {
  assert.deepEqual(mistaOpravneni([c('tom', 'Editor', 'a')], regaty).pas, { maji: 0, celkem: 2 });
});
zkus('víc lidí v roli a jiná role u regaty se ukážou', () => {
  const { mista, rocnik } = mistaOpravneni(
    [c('jan', 'Rozhodci'), c('petr', 'Rozhodci'), c('filip', 'Spravce'), c('x', 'Rozhodci', 'a')], regaty,
  );
  assert.deepEqual(rocnik.map((s) => [s.role, s.lide.map((l) => l.zobrazovane)]), [
    ['Spravce', ['filip']], ['Rozhodci', ['jan', 'petr']], ['Editor', []],
  ]);
  assert.deepEqual(mista.find((m) => m.slug === 'a')!.skupiny.map((s) => s.role), ['Rozhodci', 'Organizator', 'Editor']);
});
zkus('pořadatel celého ročníku vede všechny regaty', () => {
  const { mista, rocnik, pas } = mistaOpravneni([c('karel', 'Organizator')], regaty);
  assert.equal(mista.some((m) => m.chybi), false);
  assert.deepEqual(pas, { maji: 2, celkem: 2 });
  assert.deepEqual(rocnik.map((s) => s.role), ['Spravce', 'Rozhodci', 'Organizator', 'Editor']);
});
zkus('po sezóně pás není; bez kalendáře se regata počítá', () => {
  assert.equal(mistaOpravneni([], regaty.slice(2)).pas, null);
  assert.deepEqual(mistaOpravneni([], [{ slug: 'a', nazev: 'A' }]).pas, { maji: 0, celkem: 1 });
});
zkus('čeká, kdo se přihlásil a roli nemá; lidé se počítají jednou', () => {
  const o = [c('eva', 'Organizator', 'a'), c('eva', 'Editor', 'b')];
  assert.deepEqual(cekajiNaRoli([{ id: 'eva' }, { id: 'martin' }], o).map((u) => u.id), ['martin']);
  assert.equal(pocetLidi(o), 1);
});

console.log(`\n${prosly} prošlo`);

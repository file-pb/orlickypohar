/**
 * Novinky regaty (NA12, 16. 12. 2026): kdo dlaždici vidí, zúžení na regatu
 * a kam se po zápisu vrací.
 */
import assert from 'node:assert/strict';

import { polozkyZastavky, type Udelena } from '../lib/co-smim.ts';
import { cestaClanku, clankyRegaty, regataZPole } from '../lib/novinky-regaty.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

const u = (role: Udelena['role'], serie: string | null, zavod: string | null = null): Udelena => ({ role, serie, zavod });
const dlazdice = (...p: Udelena[]) => polozkyZastavky(p, '2027', 'izolepa').map((x) => x.kam);
const NOVINKY = '/sprava/2027/novinky/izolepa';

zkus('pořadatel té regaty, editor a správce dlaždici mají', () => {
  for (const p of [u('Organizator', '2027', 'izolepa'), u('Organizator', '2027'), u('Editor', '2027'), u('Editor', '2027', 'izolepa'), u('Editor', null), u('Spravce', '2027'), u('Spravce', null)])
    assert.ok(dlazdice(p).includes(NOVINKY), JSON.stringify(p));
});
zkus('rozhodčí, čtenář a pořadatel jiné regaty ji nemají', () => {
  for (const p of [u('Rozhodci', '2027'), u('Ctenar', '2027'), u('Organizator', '2027', 'jina'), u('Editor', '2026')])
    assert.ok(!dlazdice(p).includes(NOVINKY), JSON.stringify(p));
});
zkus('rozhodčí s rolí editora ji má', () => {
  assert.ok(dlazdice(u('Rozhodci', '2027'), u('Editor', '2027')).includes(NOVINKY));
});
zkus('je osmá a poslední; čistý editor má jen ji', () => {
  const vse = dlazdice(u('Spravce', '2027'));
  assert.equal(vse.length, 8);
  assert.equal(vse.at(-1), NOVINKY);
  assert.deepEqual(dlazdice(u('Editor', '2027')), [NOVINKY]);
});
zkus('seznam je zúžený na regatu', () => {
  const c = [{ slug: 'a', zavod: 'izolepa' }, { slug: 'b', zavod: null }, { slug: 'c', zavod: 'jina' }];
  assert.deepEqual(clankyRegaty(c, 'izolepa').map((x) => x.slug), ['a']);
});
zkus('návrat drží regatu, bez ní vede do Novinek ročníku', () => {
  assert.equal(cestaClanku('2027', { regata: 'izolepa' }, { stav: 'ulozeno' }), `${NOVINKY}?stav=ulozeno`);
  assert.equal(cestaClanku('2027', { slug: 'x', regata: 'izolepa' }), '/sprava/2027/clanky/x?regata=izolepa');
  assert.equal(cestaClanku('2027', { slug: 'x' }, { chyba: undefined }), '/sprava/2027/clanky/x');
  assert.equal(cestaClanku('web', {}), '/sprava/web/clanky');
});
zkus('z pole projde jen slug', () => {
  assert.equal(regataZPole('24hodinovka'), '24hodinovka');
  for (const x of ['', '../x', 'a/b', '//zly.cz', null, undefined]) assert.equal(regataZPole(x), undefined);
});

console.log(`\n${prosly} prošlo`);

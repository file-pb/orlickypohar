/**
 * Kam ze `/sprava` a co je v nabídce ⋮ (NA4, 14. 12. 2026): rozhoduje jen
 * aktuální ročník, minulé jsou schované v nabídce.
 */
import assert from 'node:assert/strict';

import type { Udelena } from '../lib/co-smim.ts';
import { minuleRocnikySpravy, pristaniSpravy } from '../lib/pristani-spravy.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

const verejne = [2027, 2026, 2025].map((rok) => ({ slug: String(rok), nazev: `Pohár ${rok}`, rok }));
const u = (role: Udelena['role'], serie: string | null, zavod: string | null = null): Udelena => ({
  role, serie, zavod,
});
const kam = (...p: Udelena[]) => pristaniSpravy(p, verejne);
const minule = (...p: Udelena[]) => minuleRocnikySpravy(p, verejne).map((r) => r.slug);

zkus('pořadatel jedné regaty přistane v jejím okně', () => {
  assert.equal(kam(u('Organizator', '2027', 'izolepa')), '/sprava/2027/zavod/izolepa');
});
zkus('loňská regata letošní přistání neovlivní', () => {
  assert.equal(
    kam(u('Organizator', '2026', 'izolepa'), u('Organizator', '2027', 'izolepa')),
    '/sprava/2027/zavod/izolepa',
  );
});
zkus('dvě regaty, celý ročník i druhá role vedou do Kalendáře ročníku', () => {
  assert.equal(kam(u('Organizator', '2027', 'a'), u('Organizator', '2027', 'b')), '/sprava/2027');
  assert.equal(kam(u('Organizator', '2027')), '/sprava/2027');
  assert.equal(kam(u('Organizator', '2027', 'a'), u('Rozhodci', '2027', 'a')), '/sprava/2027');
  assert.equal(kam(u('Organizator', '2027', 'a'), u('Editor', '2027')), '/sprava/2027');
});
zkus('rozhodčí jedné regaty jde do ročníku, ne do okna', () => {
  assert.equal(kam(u('Rozhodci', '2027', 'a')), '/sprava/2027');
});
zkus('čtenář se k právům nepočítá', () => {
  assert.equal(kam(u('Ctenar', '2027'), u('Organizator', '2027', 'a')), '/sprava/2027/zavod/a');
  assert.equal(kam(u('Ctenar', '2027')), null);
});
zkus('role ve víc ročnících vede do aktuálního', () => {
  assert.equal(kam(u('Spravce', '2025'), u('Spravce', '2026'), u('Spravce', '2027')), '/sprava/2027');
  assert.equal(kam(u('Spravce', 'trenink'), u('Spravce', '2027')), '/sprava/2027');
});
zkus('role na celý web zůstává na přehledu', () => {
  assert.equal(kam(u('Spravce', null), u('Organizator', '2027', 'a')), null);
});
zkus('jen minulý ročník nikam nepřesměruje', () => {
  assert.equal(kam(u('Organizator', '2026', 'a')), null);
});
zkus('ročník mimo veřejný seznam minulý není', () => {
  assert.equal(kam(u('Spravce', '2028')), '/sprava/2028');
  assert.equal(kam(u('Spravce', '2026'), u('Spravce', 'trenink')), '/sprava/trenink');
  assert.deepEqual(minule(u('Spravce', '2028'), u('Spravce', 'trenink')), []);
});
zkus('bez seznamu ročníků rozhodne jediný', () => {
  assert.equal(pristaniSpravy([u('Spravce', '2027')], []), '/sprava/2027');
  assert.equal(pristaniSpravy([u('Spravce', '2027'), u('Spravce', '2026')], []), null);
});
zkus('nabídka ⋮ nese jen minulé ročníky s rolí', () => {
  assert.deepEqual(minule(u('Organizator', '2026', 'a'), u('Spravce', '2027')), ['2026']);
  assert.deepEqual(minule(u('Ctenar', '2026')), []);
  assert.deepEqual(minule(u('Editor', null)), ['2026', '2025']);
  assert.deepEqual(minule(), []);
});

console.log(`\n${prosly} prošlo`);

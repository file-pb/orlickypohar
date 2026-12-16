/**
 * Který ročník se ukazuje a kdy nad ním stojí pruh (NA11, 16. 12. 2026).
 */
import assert from 'node:assert/strict';

import type { Udelena } from '../lib/co-smim.ts';
import { jmenoRocniku, kamZpatky, minuleRocniky, pruhNad, zobrazenyRocnik } from '../lib/prepnuti-rocniku.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

const verejne = [2027, 2026, 2025].map((rok) => ({ slug: String(rok), nazev: `Pohár ${rok}`, rok }));
const trenink = { slug: 'trenink', nazev: 'Trénovací pohár', rok: 2026 };
const u = (role: Udelena['role'], serie: string | null, zavod: string | null = null): Udelena => ({
  role, serie, zavod,
});
const ukaz = (cookie: string | undefined, ...p: Udelena[]) => {
  const z = zobrazenyRocnik(cookie, p, verejne, trenink);
  return z && `${z.druh} ${z.rocnik.slug}`;
};

zkus('bez přepnutí je aktuální první z veřejného seznamu', () => {
  assert.equal(ukaz(undefined, u('Spravce', null)), 'aktualni 2027');
  assert.equal(ukaz(''), 'aktualni 2027');
  assert.equal(zobrazenyRocnik('2026', [], [], undefined), null);
});
zkus('přepnutí do historie a do tréninku s právem', () => {
  assert.equal(ukaz('2026', u('Spravce', null)), 'historie 2026');
  assert.equal(ukaz('2026', u('Organizator', '2026', 'a')), 'historie 2026');
  assert.equal(ukaz('trenink', u('Editor', null)), 'trenink trenink');
  assert.equal(ukaz('trenink', u('Rozhodci', 'trenink')), 'trenink trenink');
});
zkus('podvržená cookie nepřihlášenému nedá nic', () => {
  for (const c of ['2026', '2025', 'trenink', '../x']) assert.equal(ukaz(c), 'aktualni 2027');
});
zkus('bez práva, bez ročníku a na aktuální se nepřepne', () => {
  assert.equal(ukaz('2026', u('Spravce', '2027')), 'aktualni 2027');
  assert.equal(ukaz('2026', u('Ctenar', '2026')), 'aktualni 2027');
  assert.equal(ukaz('trenink', u('Spravce', '2026')), 'aktualni 2027');
  assert.equal(ukaz('2019', u('Spravce', null)), 'aktualni 2027');
  assert.equal(ukaz('2027', u('Spravce', null)), 'aktualni 2027');
  assert.equal(zobrazenyRocnik('trenink', [u('Spravce', null)], verejne, undefined)?.druh, 'aktualni');
});
zkus('v Archivu není aktuální ani testovací pohár', () => {
  assert.deepEqual(minuleRocniky([...verejne, trenink]).map((r) => r.slug), ['2026', '2025']);
  assert.deepEqual(minuleRocniky([]), []);
});
zkus('trénink se v hlavičce nejmenuje rokem', () => {
  assert.equal(jmenoRocniku({ rocnik: trenink, druh: 'trenink' }), 'Trénink');
  assert.equal(jmenoRocniku({ rocnik: verejne[1], druh: 'historie' }), 'Ročník 2026');
});

const stav = (druh: 'aktualni' | 'historie' | 'trenink', slug: string, rok: number) => ({
  zobrazeny: { slug, rok, druh },
  minule: minuleRocniky(verejne),
});
const bez = stav('aktualni', '2027', 2027);
const historie = stav('historie', '2026', 2026);
const tren = stav('trenink', 'trenink', 2026);

zkus('bez přepnutí pruh nestojí a minulý ročník v adrese ho má', () => {
  for (const c of ['/', '/serie/2027', '/sprava/2027/zavod/a', '/sprava/flotila', '/historie'])
    assert.equal(pruhNad(c, bez), null, c);
  assert.deepEqual(pruhNad('/serie/2026/poradi', bez), { druh: 'historie', rok: 2026 });
  assert.equal(pruhNad('/serie/trenink', bez)?.druh, 'trenink');
});
zkus('přepnutí svítí na úvodu, ve správě i na stránkách bez ročníku', () => {
  for (const c of ['/', '/sprava/2026', '/serie/2026', '/sprava/flotila', '/sprava/web/clanky', '/historie', '/napoveda'])
    assert.deepEqual(pruhNad(c, historie), { druh: 'historie', rok: 2026 }, c);
  for (const c of ['/', '/sprava/trenink', '/sprava/ladeni']) assert.equal(pruhNad(c, tren)?.druh, 'trenink', c);
});
zkus('ročník v adrese má přednost před přepnutím', () => {
  assert.equal(pruhNad('/serie/2027/zavody/a', tren), null);
  assert.equal(pruhNad('/sprava/2027', historie), null);
  assert.equal(pruhNad('/sprava/2028', tren), null);
  assert.deepEqual(pruhNad('/serie/2025', tren), { druh: 'historie', rok: 2025 });
  assert.equal(pruhNad('/sprava/trenink', historie)?.druh, 'trenink');
});
zkus('tabule a stránky s ostrým ročníkem pruh nemají', () => {
  for (const c of ['/tabule', '/ukazka', '/serie/2026/zavody/a/tabule', '/prihlaska', '/moje-lode', '/pripojeni', '/prihlaseni/login'])
    assert.equal(pruhNad(c, tren), null, c);
});
zkus('zpátky na aktuální vede do téhož místa', () => {
  assert.equal(kamZpatky('/serie/2026/poradi', '2027'), '/serie/2027');
  assert.equal(kamZpatky('/sprava/2026/zavod/a', '2027'), '/sprava');
  assert.equal(kamZpatky('/sprava/trenink', '2027'), '/sprava');
  for (const c of ['/', '/sprava/flotila', '/sprava/ladeni', '/historie', '/sprava/2027/lode'])
    assert.equal(kamZpatky(c, '2027'), c);
});

console.log(`\n${prosly} prošlo`);

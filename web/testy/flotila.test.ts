/**
 * Čtení flotily (revize 7. 12. 2026): verdikt nahoře, verze lidsky,
 * mrtvé zápisy mimo poplach.
 */
import assert from 'node:assert/strict';

import { jeAktivni, jedeNa, venku, verdikt, veta, type RadekCteni } from '../lib/flotila-cteni.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const TED = Date.parse('2026-12-07T12:00:00Z');
const r = (o: Partial<RadekCteni>): RadekCteni => ({
  stav: 'aktualni', hlasenoV: '2026-12-06T20:00:00Z', aktualizace: 'aaaa1111-0000', ceka: null,
  posledniAktualizace: 'aaaa1111-0000', spusteni: 'stazena', ...o,
});

zkus('stažená poslední verze čekající na restart není poplach', () => {
  const x = r({ stav: 'stara-aktualizace', aktualizace: 'old', ceka: 'aaaa1111-0000' });
  assert.equal(verdikt(x), 'restart');
  assert.equal(veta([x, r({})], TED).klid, true);
});

zkus('starý balíček je poplach a jmenuje obchod', () => {
  const v = veta([r({ stav: 'stary-balicek' }), r({})], TED);
  assert.equal(v.klid, false);
  assert.match(v.text, /starý balíček/);
});

zkus('mrtvý zápis se do verdiktu nepočítá', () => {
  const mrtvy = r({ stav: 'stary-balicek', hlasenoV: '2026-10-01T00:00:00Z' });
  assert.equal(jeAktivni(mrtvy, TED), false);
  assert.equal(veta([mrtvy, r({})], TED).klid, true);
});

zkus('bez aktivních telefonů to věta řekne', () => {
  assert.match(veta([r({ stav: 'bez-hlaseni', hlasenoV: null })], TED).text, /neozval/);
});

zkus('aktualizace se čte podle data a commitu z publikací', () => {
  const p = [{ platforma: 'android', kanal: 'production', aktualizace: 'aaaa1111-0000', commit: 'd60556fb', publikovanoV: '2026-12-06T21:00:00Z' }];
  assert.deepEqual(jedeNa(r({}), p), { text: 'aktualizace', commit: 'd60556fb', datum: '2026-12-06T21:00:00Z' });
  assert.equal(jedeNa(r({ spusteni: 'vestavena' }), p).text, 'kód z balíčku');
  assert.match(jedeNa(r({ aktualizace: 'bbbb2222-x' }), p).text, /neznámá aktualizace bbbb2222/);
});

zkus('venku je nejnovější publikace na kanál', () => {
  const v = venku([
    { platforma: 'android', kanal: 'production', aktualizace: 'a', commit: 'x', publikovanoV: '2026-12-01T00:00:00Z' },
    { platforma: 'android', kanal: 'production', aktualizace: 'b', commit: 'y', publikovanoV: '2026-12-06T00:00:00Z' },
    { platforma: 'android', kanal: 'preview', aktualizace: 'c', commit: 'z', publikovanoV: '2026-12-02T00:00:00Z' },
  ]);
  assert.deepEqual(v.map((p) => p.aktualizace), ['b', 'c']);
});

console.log(`\n${prosly} prošlo`);

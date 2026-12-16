/** Ukončení rozjížďky s kódy na webu (CI2) — totéž pravidlo jako v appce. */
import assert from 'node:assert/strict';

import { kodyPoUkonceni, napisUkonceni, praporek, pruhNavrhu, type Ukonceni } from '../lib/ukonceni.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('zbylá loď dostane DNF, nebo vybraný kód; cizí kód zůstane', () => {
  assert.deepEqual(kodyPoUkonceni({ 3: 'Ocs' }, [2, 4], { 3: 'Dns', 4: 'Ret' }), { 2: 'Dnf', 3: 'Ocs', 4: 'Ret' });
});

zkus('tlačítko nese, co se zapíše', () => {
  assert.equal(napisUkonceni(2, [2, 4, 5], { 4: 'Ret' }), 'Ukončit 2. rozjížďku · 2× DNF, 1× RET');
  assert.equal(napisUkonceni(2, [], { 4: 'Ret' }), 'Ukončit 2. rozjížďku');
});

const stav = (navrh: Ukonceni['navrh'], rozhodujesTy = false): Ukonceni =>
  ({ smiUkoncit: rozhodujesTy, rozhoduje: 'Miloš Novák', rozhodujesTy, navrh });
const jany = { kdo: 'Jana Nováková', navrzenoV: '2026-12-15T10:46:00Z', muj: false, zatimNe: null };

zkus('praporek pomocníka: navržený jde vzít zpět, cizí ne, po „ještě ne" znovu (CI5)', () => {
  assert.deepEqual(praporek(stav(null)), { veta: null, ukon: 'Navrhnout' });
  assert.deepEqual(praporek(stav({ ...jany, muj: true })), { veta: 'Navrženo 11:46 · rozhoduje Miloš', ukon: 'VzitZpet' });
  assert.equal(praporek(stav(jany)).ukon, null);
  assert.deepEqual(praporek(stav({ ...jany, zatimNe: 'Miloš Novák' })), { veta: 'Miloš zatím neukončuje.', ukon: 'Navrhnout' });
});

zkus('pruh s návrhem vidí jen ten, kdo rozhoduje (CI5)', () => {
  assert.equal(pruhNavrhu(stav(jany, true)), 'Jana navrhuje ukončit · 11:46');
  assert.equal(pruhNavrhu(stav(jany)), null);
  assert.equal(pruhNavrhu(stav({ ...jany, zatimNe: 'Miloš' }, true)), null);
  assert.equal(pruhNavrhu(null), null);
});

console.log(`\n${prosly} prošlo`);

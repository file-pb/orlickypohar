/** Ukončení rozjížďky s kódy na webu (CI2) — totéž pravidlo jako v appce. */
import assert from 'node:assert/strict';

import { kodyPoUkonceni, napisUkonceni } from '../lib/ukonceni.ts';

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

console.log(`\n${prosly} prošlo`);

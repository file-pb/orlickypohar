/**
 * Záznam „kdo to udělal" lidsky (Filip 11. 12. 2026).
 */
import assert from 'node:assert/strict';

import { kdoAKdy, vetaZaznamu, type ZaznamVeta } from '../lib/zaznamy-veta.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const z = (o: Partial<ZaznamVeta>): ZaznamVeta => ({ kdy: '2026-12-12T09:34:00Z', predmet: 'Regata', co: 'stav', ...o });

zkus('vyloučení lodi řekne loď, rozjížďku a kód', () => {
  assert.equal(vetaZaznamu(z({ predmet: 'Rozjizdka', rozjizdka: 2, co: 'kod', na: 'Dsq', poznamka: 'Relax' })),
    '2. rozjížďka, Relax: bez kódu → DSQ');
});
zkus('stav regaty česky', () => {
  assert.equal(vetaZaznamu(z({ ze: 'Vypsany', na: 'Zruseny' })), 'Stav regaty: vypsáno → zrušeno');
});
zkus('stažení regaty a ročníku', () => {
  assert.equal(vetaZaznamu(z({ co: 'publikace', ze: 'venku', na: 'stazeno' })), 'Regata stažena z webu');
  assert.equal(vetaZaznamu(z({ predmet: 'Rocnik', co: 'publikace', na: 'venku' })), 'Ročník zveřejněn na webu');
});
zkus('role s komu', () => {
  assert.equal(vetaZaznamu(z({ predmet: 'Rocnik', co: 'role', ze: 'Rozhodci', poznamka: 'Jan <jan@x.cz>' })),
    'Odebrána role rozhodčí: Jan <jan@x.cz>');
});
zkus('odebraný pořadatel odškrtnut jako pomocník', () => {
  assert.equal(vetaZaznamu(z({ co: 'pomocnik', ze: 'zaskrtnut', na: 'odskrtnut', poznamka: 'Jan <jan@x.cz>, odebrána role pořadatele' })),
    'Pomocník u startu a cíle odškrtnut: Jan <jan@x.cz>, odebrána role pořadatele');
});
zkus('čas v Praze a server místo prázdného kdo', () => {
  assert.equal(kdoAKdy(z({})), '12. 12. 10:34 · server');
});

console.log(`\n${prosly} prošlo`);

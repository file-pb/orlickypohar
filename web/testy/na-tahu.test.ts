/**
 * DR9: „na tahu jsi ty" — jeden výpočet pro badge tabu, řádek regaty
 * i Den regaty (`lib/na-tahu.ts`). Hlídá hlavně DR9-5: úkon se počítá jen
 * tomu, kdo ho smí, a informace bez úkonu badge nedělá.
 */
import assert from 'node:assert/strict';

import { odznakyTabu, ukolyNaTahu, ukolyRegaty, vetaNaTahu, type VstupNaTahu } from '../lib/na-tahu.ts';
import type { Udelena } from '../lib/co-smim.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const S = 'rocnik';
const DNES = '2026-12-14';
const z = (zavod: string, extra: Partial<VstupNaTahu['zastavky'][number]> = {}) => ({
  zavod, nazev: zavod.toUpperCase(), datum: DNES, stav: 'Vypsany', kRevizi: [], kPodpisu: [],
  pocetRozjizdek: 0, ...extra,
}) as unknown as VstupNaTahu['zastavky'][number];

const vstup = (udelena: Udelena[], extra: Partial<VstupNaTahu> = {}): VstupNaTahu => ({
  udelena, serie: S, zastavky: [], cekaji: new Map(), uznane: new Set(), lodeDoPoharu: null, dnes: DNES, ...extra,
});
const rozhodci: Udelena[] = [{ role: 'Rozhodci', serie: S, zavod: null }];
const poradatelA: Udelena[] = [{ role: 'Organizator', serie: S, zavod: 'a' }];

zkus('rozhodčí: přihlášky, uznání a lodě do poháru; badge Regaty = úkony, ne věci', () => {
  const u = ukolyNaTahu(vstup(rozhodci, {
    zastavky: [z('a', { kPodpisu: [1, 2], pocetRozjizdek: 3 }), z('b', { datum: '2026-12-20' })],
    cekaji: new Map([['a', 3], ['b', 1]]),
    lodeDoPoharu: 2,
  }));
  assert.deepEqual(odznakyTabu(u), { regaty: 3, lode: 1 });
  assert.equal(vetaNaTahu(ukolyRegaty(u, 'a')), 'na tahu jsi ty: vyřídit 3 přihlášky · uznat výsledky');
  assert.deepEqual(ukolyRegaty(u, 'a').map((x) => x.krok), ['prihlasky', 'uznani']);
});

zkus('DR9-5: pořadatel regaty nedostane uznání ani cizí regatu', () => {
  const u = ukolyNaTahu(vstup(poradatelA, {
    zastavky: [z('a', { kPodpisu: [1] }), z('b', { kRevizi: [2] })],
  }));
  // Dnes se jede a: zapsat dojezdy. Uznání je rozhodčího, b není jeho.
  assert.deepEqual(u.map((x) => `${x.zavod}:${x.krok}`), ['a:rozjizdky']);
});

zkus('vrácené výsledky dostane jen pořadatel té regaty', () => {
  const u = ukolyNaTahu(vstup(poradatelA, {
    zastavky: [z('a', { kRevizi: [2], stav: 'Odjety', datum: '2026-12-01' })],
  }));
  assert.equal(u.length, 1);
  assert.equal(u[0].krok, 'vysledky');
  assert.ok(u[0].kam.endsWith('/vysledky/a/2'));
  assert.equal(ukolyNaTahu(vstup(rozhodci, { zastavky: [z('a', { kRevizi: [2], stav: 'Odjety' })] })).length, 0);
});

zkus('regata, která se chystá, ani čekání na rozhodčího badge nedělá', () => {
  const u = ukolyNaTahu(vstup(poradatelA, {
    zastavky: [z('a', { datum: '2026-12-20' })],
    uznane: new Set(),
  }));
  assert.deepEqual(u, []);
  const odjeta = ukolyNaTahu(vstup(poradatelA, {
    zastavky: [z('a', { stav: 'Odjety', datum: '2026-12-01', pocetRozjizdek: 2 })],
  }));
  assert.deepEqual(odjeta, []);
});

zkus('bez úkonů je prázdno: žádný badge, žádná věta', () => {
  assert.deepEqual(odznakyTabu([]), { regaty: 0, lode: 0 });
  assert.equal(vetaNaTahu([]), null);
});

console.log(`  ${prosly} prošlo`);

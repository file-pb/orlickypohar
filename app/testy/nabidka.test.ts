/**
 * Co je v nabídce pod třemi tečkami.
 *
 * <b>Od 9. 12. 2026 podle stavu telefonu, ne podle role</b> (konzilium
 * `docs/konzilium/rozcestnik-appky/ZAVER.md`, oddíl B). Měří se, že
 * nabídka zeštíhlela, že podmíněné řádky jsou jen ve svém stavu a že
 * z ní nevypadla cesta k výsledkům.
 */
import assert from 'node:assert/strict';

import { KONEC_UKAZKY, nabidka, type StavTelefonu } from '../src/lib/nabidka.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try {
    f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

const zaklad: StavTelefonu = { prihlasen: true, ukazka: false, vysila: false, cesta: '/rocniky/x', verze: null };
const texty = (s: Partial<StavTelefonu>) => nabidka({ ...zaklad, ...s }).map((k) => k.text);

zkus('přihlášený v klidu má čtyři řádky', () => {
  assert.deepEqual(texty({}), ['Domů', 'Sledování', 'Moje lodě a posádka', 'Účet a nastavení']);
});

zkus('nepřihlášený navíc klíč k lodi', () => {
  assert.deepEqual(texty({ prihlasen: false }), [
    'Domů',
    'Sledování',
    'Moje lodě a posádka',
    'Klíč k lodi',
    'Účet a nastavení',
  ]);
});

zkus('co odešlo, tu není', () => {
  const t = texty({ prihlasen: false, ukazka: true, vysila: true });
  for (const pryc of ['Mám kód', 'Záznam trasy', 'Ukázkový režim', 'Ukázka pro závodníka', 'orlickypohar.klihovka.cz'])
    assert.ok(!t.includes(pryc), `${pryc} zůstalo`);
});

zkus('ukončit ukázku je první, jen když běží', () => {
  const p = nabidka({ ...zaklad, ukazka: true });
  assert.equal(p[0].text, 'Ukončit ukázku');
  assert.equal(p[0].cil, KONEC_UKAZKY);
  assert.ok(!texty({}).includes('Ukončit ukázku'));
});

zkus('vysílání polohy jen při vysílání', () => {
  assert.ok(texty({ vysila: true }).includes('Vysílání polohy'));
  assert.ok(!texty({}).includes('Vysílání polohy'));
});

zkus('řádek na otevřenou obrazovku se nekreslí', () => {
  assert.ok(!texty({ cesta: '/' }).includes('Domů'));
  assert.ok(!texty({ cesta: '/ucet' }).includes('Účet a nastavení'));
});

zkus('sledování z nabídky nevypadlo', () => {
  // Komu se rozcestník přeskakuje, je tohle jediná cesta k výsledkům.
  const s = nabidka(zaklad).find((k) => k.cil === '/rocniky');
  assert.equal(s?.text, 'Sledování');
});

zkus('verze je v popisu účtu celá a beze změny', () => {
  const v = 'Balíček č. 21 · nová verze čeká';
  assert.equal(nabidka({ ...zaklad, verze: v }).find((k) => k.cil === '/ucet')?.popis, v);
});

zkus('žádná položka nevede dvakrát na totéž', () => {
  const cile = nabidka({ ...zaklad, prihlasen: false, ukazka: true, vysila: true }).map((k) => k.cil);
  assert.equal(new Set(cile).size, cile.length);
});

console.log(`  ${prosly} prošlo`);

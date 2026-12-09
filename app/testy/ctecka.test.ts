/**
 * Jedna čtečka (konzilium *posádky-ergonomie*, ZÁVĚR bod 2): co appka
 * pozná v QR a kam ho pošle. Pozvánka ke klíči a kód do posádky se musí
 * poznat dřív než účet — `kodZeSkenu` by si z jejich adresy vyškrábal
 * osm znaků a poslal je serveru jako kód k účtu.
 */
import assert from 'node:assert/strict';

import { adresaPripojeni, poznejQr } from '../src/lib/ctecka.ts';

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

const DLOUHE = 'aB3_-xYz9QwErTyUiOpAsDfGhJkLzXcVbNm1234567';

zkus('pozvánka ke klíči s ?kod=', () => {
  assert.deepEqual(poznejQr(`https://orlickypohar.klihovka.cz/klic?kod=${DLOUHE}`), {
    druh: 'klic',
    kod: DLOUHE,
  });
});

zkus('pozvánka ke klíči s #kod= (web, kód v kotvě)', () => {
  assert.deepEqual(poznejQr(`https://orlickypohar.klihovka.cz/klic#kod=${DLOUHE}`), {
    druh: 'klic',
    kod: DLOUHE,
  });
});

zkus('pozvánka ve schématu appky', () => {
  assert.deepEqual(poznejQr('orlickypohar://klic?kod=abc'), { druh: 'klic', kod: 'abc' });
});

zkus('pozvánka: procenta se rozkódují', () => {
  assert.deepEqual(poznejQr('https://web.cz/klic?kod=a%2Bb'), { druh: 'klic', kod: 'a+b' });
});

zkus('kód do posádky z /pripojeni#kod=', () => {
  assert.deepEqual(poznejQr('https://orlickypohar.klihovka.cz/pripojeni#kod=K7M2QX'), {
    druh: 'posadka',
    kod: 'K7M2QX',
  });
});

zkus('napojení účtu z adresy', () => {
  assert.deepEqual(poznejQr('https://orlickypohar.klihovka.cz/napojeni?kod=JJJ6226Q'), {
    druh: 'ucet',
    kod: 'JJJ6226Q',
  });
});

zkus('napojení účtu holým kódem', () => {
  assert.deepEqual(poznejQr('JJJ6 226Q'), { druh: 'ucet', kod: 'JJJ6226Q' });
});

zkus('cizí adresa není náš QR', () => {
  assert.equal(poznejQr('https://example.com/nic'), null);
  assert.equal(poznejQr('https://a.cz'), null);
});

zkus('/klicenka?kod= není pozvánka', () => {
  // Cesta se porovnává celá, ne jako předpona.
  assert.notEqual(poznejQr('https://web.cz/klicenka?kod=abc')?.druh, 'klic');
});

zkus('prázdno', () => {
  assert.equal(poznejQr(''), null);
});

zkus('adresa pro přidání do posádky nese kód v kotvě', () => {
  const a = adresaPripojeni('K7M2QX');
  assert.ok(a.startsWith('https://'), a);
  assert.ok(a.endsWith('/pripojeni#kod=K7M2QX'), a);
});

console.log(`\n${prosly} kontrol prošlo.`);

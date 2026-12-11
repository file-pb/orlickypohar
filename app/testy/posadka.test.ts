/**
 * Kód do posádky v appce (Filip, 11. 12. 2026): s účtem se člověk přidá
 * tady, bez účtu jde na web. Rozcestí je čistá funkce `coPoNahledu`; volání
 * se zkouší proti falešnému serveru — hlavně že náhled nic nepřidá a kód
 * jde jen v těle, nikdy v adrese.
 */
import assert from 'node:assert/strict';
import * as Trezor from 'expo-secure-store';

import { coPoNahledu, nahledPosadky, pridejSeDoPosadky } from '../src/lib/posadka.ts';

let prosly = 0;
async function zkus(nazev: string, f: () => void | Promise<void>) {
  try { await f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const LOD = { lodId: 7, nazev: 'BORA', role: 'Posadka' as const, jizBylo: false };

await zkus('bez účtu → web', () => {
  assert.deepEqual(coPoNahledu({ bezUctu: true }), { krok: 'web' });
});

await zkus('s účtem → loď a tlačítko, nic se nepřidává samo', () => {
  assert.deepEqual(coPoNahledu({ lod: LOD }), { krok: 'potvrdit', lod: LOD });
});

await zkus('už v posádce → neutrální věta, ne chyba', () => {
  assert.deepEqual(coPoNahledu({ lod: { ...LOD, jizBylo: true } }), {
    krok: 'uz',
    veta: 'V posádce lodi BORA už jsi.',
  });
});

await zkus('chyba ze serveru → jeho věta', () => {
  assert.deepEqual(coPoNahledu({ chyba: 'Kód neplatí. Nech si vystavit nový.' }), {
    krok: 'chyba',
    veta: 'Kód neplatí. Nech si vystavit nový.',
  });
});

type Volani = { url: string; metoda?: string; telo: unknown };
function server(stav: number, telo: unknown) {
  const volani: Volani[] = [];
  globalThis.fetch = (async (url: string, init?: { method?: string; body?: string }) => {
    volani.push({ url: String(url), metoda: init?.method, telo: init?.body ? JSON.parse(init.body) : null });
    return new Response(telo === null ? null : JSON.stringify(telo), { status: stav });
  }) as typeof fetch;
  return volani;
}

const trezor = Trezor as unknown as { nastav(k: string, v: string): void; smaz?(k: string): void };

await zkus('bez klíče účtu na server nic nejde a vrátí se bezUctu', async () => {
  const volani = server(200, LOD);
  assert.deepEqual(await nahledPosadky('ABC234'), { bezUctu: true });
  assert.equal(volani.length, 0);
});

trezor.nastav('op_klic_uctu', 'KLICUCTU');

await zkus('náhled jde na /ja/pripojeni/nahled, kód v těle, ne v adrese', async () => {
  const volani = server(200, LOD);
  assert.deepEqual(await nahledPosadky('ABC234'), { lod: LOD });
  assert.equal(volani.length, 1);
  assert.match(volani[0].url, /\/ja\/pripojeni\/nahled$/);
  assert.equal(volani[0].metoda, 'POST');
  assert.deepEqual(volani[0].telo, { kod: 'ABC234' });
  assert.ok(!volani[0].url.includes('ABC234'));
});

await zkus('přidání jde na /ja/pripojeni', async () => {
  const volani = server(200, LOD);
  assert.deepEqual(await pridejSeDoPosadky('ABC234'), { lod: LOD });
  assert.match(volani[0].url, /\/ja\/pripojeni$/);
});

await zkus('400 s větou → věta ze serveru', async () => {
  server(400, { error: 'Půjčovní loď kapitána ani stálou posádku nemá.' });
  assert.deepEqual(await pridejSeDoPosadky('ABC234'), {
    chyba: 'Půjčovní loď kapitána ani stálou posádku nemá.',
  });
});

await zkus('401 (klíč přestal platit) → web', async () => {
  server(401, null);
  assert.deepEqual(await nahledPosadky('ABC234'), { bezUctu: true });
});

await zkus('výpadek spojení → věta o spojení, ne web', async () => {
  globalThis.fetch = (async () => {
    throw new TypeError('Network request failed');
  }) as typeof fetch;
  const o = await nahledPosadky('ABC234');
  assert.ok('chyba' in o);
});

console.log(`\n${prosly} prošlo`);

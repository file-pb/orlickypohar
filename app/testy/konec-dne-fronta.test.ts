/**
 * Fronta konce dne (`konec-dne-fronta.ts`) proti ukázce — celá cesta od
 * zařazení po odpověď, bez serveru. Kontrola 29. 11. 2026 našla, že starý
 * konec „pro dnešek“ z fronty by doletěl do dalšího dne a že výpadek při
 * nasazení (404) by konec smazal; tohle hlídá obojí.
 */
import assert from 'node:assert/strict';
import * as Trezor from 'expo-secure-store';

import { cekajiciKonec, posliKonec, zahodKonec, zaradKonec } from '../src/lib/konec-dne-fronta.ts';
import { cekajici } from '../src/lib/outbox.ts';
import { kamVUkazce, ukazkaOdpovez, vypniUkazku, zapniUkazku } from '../src/lib/ukazka.ts';

let prosly = 0;
const testy: [string, () => Promise<void>][] = [];

function ukazka() {
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde, 'ukázka nemá závod');
  return kde;
}

testy.push(['konec dne z fronty dojde a z fronty zmizí', async () => {
  const kde = ukazka();
  zaradKonec(kde.serie, kde.zavod, 'Pocasi', false);
  assert.ok(cekajiciKonec(kde.serie, kde.zavod), 'konec ve frontě není');

  const v = await posliKonec(kde.serie, kde.zavod);
  assert.equal(v.co, 'odeslano');
  assert.equal(cekajiciKonec(kde.serie, kde.zavod), null);
  vypniUkazku();
}]);

testy.push(['druhé klepnutí téhož dne nic nepřidá', async () => {
  zaradKonec('s', 'z', 'Pocasi', false);
  zaradKonec('s', 'z', 'Bezpecnost', false);
  assert.equal(cekajici('konec-dne').length, 1);
  zahodKonec('s', 'z');
  assert.equal(cekajici('konec-dne').length, 0);
}]);

testy.push(['starý konec pro dnešek se zahodí, konec regaty zůstane', async () => {
  const predevcirem = Date.now() - 2 * 86_400_000;
  zaradKonec('s', 'z', 'Pocasi', false, predevcirem);
  assert.equal(cekajiciKonec('s', 'z'), null, 'včerejší „pro dnešek“ se ukazuje jako čekající');
  assert.equal(cekajici('konec-dne').length, 0, 'včerejší „pro dnešek“ zůstal ve frontě');

  zaradKonec('s', 'z', 'Pocasi', true, predevcirem);
  assert.ok(cekajiciKonec('s', 'z'), 'konec regaty půlnocí nevyprší');
  zahodKonec('s', 'z');
}]);

testy.push(['odmítnutí serveru konec z fronty vyhodí a vrátí větu', async () => {
  const kde = ukazka();
  const sprava = `/sprava/serie/${kde.serie}/vysledky/${kde.zavod}`;
  const detail = await (await ukazkaOdpovez(`/serie/${kde.serie}/zavody/${kde.zavod}`)).json() as {
    rozjizdky: { cislo: number; stav: string }[];
  };
  const cislo = detail.rozjizdky.find((r) => r.stav === 'Planovana')?.cislo;
  assert.ok(cislo, 'ukázka nemá plánovanou rozjížďku');
  await ukazkaOdpovez(`${sprava}/rozjizdky/${cislo}/procedura`, {
    method: 'POST',
    body: JSON.stringify({ druh: 'Spustit', zapsanoV: new Date().toISOString() }),
  });

  zaradKonec(kde.serie, kde.zavod, 'Pocasi', false);
  const v = await posliKonec(kde.serie, kde.zavod);

  assert.equal(v.co, 'odmitnuto');
  if (v.co === 'odmitnuto') assert.match(v.proc, /procedura/);
  assert.equal(cekajiciKonec(kde.serie, kde.zavod), null, 'odmítnutý konec zůstal ve frontě');
  vypniUkazku();
}]);

testy.push(['výpadek při nasazení (404) konec ve frontě nechá', async () => {
  // Mimo ukázku, proti „serveru“, který během nasazení vrací 404.
  vypniUkazku();
  (Trezor as unknown as { nastav(k: string, v: string): void }).nastav('op_klic_uctu', 'tajemstvi');
  const puvodni = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: false,
    status: 404,
    json: async () => ({}),
  })) as unknown as typeof fetch;
  try {
    zaradKonec('s', 'z', 'Pocasi', false);
    const v = await posliKonec('s', 'z');
    assert.equal(v.co, 'ceka', '404 se brala jako konečné odmítnutí');
    assert.ok(cekajiciKonec('s', 'z'), 'konec po 404 z fronty zmizel');
  } finally {
    globalThis.fetch = puvodni;
    zahodKonec('s', 'z');
  }
}]);

void (async () => {
  for (const [nazev, f] of testy) {
    try {
      await f();
      prosly += 1;
      console.log('  ok   ' + nazev);
    } catch (e) {
      console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
      process.exitCode = 1;
    }
  }
  console.log(`  ${prosly} prošlo`);
})();

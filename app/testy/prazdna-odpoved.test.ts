/**
 * Úkony stavitele proti serveru, který odpoví `204 No Content`.
 *
 * Tak server potvrzuje změnu značení, sebrání bóje i smazání prvku —
 * úspěch bez těla. `posliZaSebe` ho četl jako JSON, parsování prázdného
 * těla spadlo bez čísla stavu a fronta to vzala jako „není signál“:
 * úkon zůstal viset, zablokoval za sebou všechny stejného druhu a novější
 * barva se na server nikdy nedostala. Filip to 4. 12. 2026 natočil jako
 * „barva se nemění“ a „31 úkonů čeká“. Ukázkový režim to schoval, protože
 * jeho odpovědi tělo mají.
 */
import assert from 'node:assert/strict';
import * as Trezor from 'expo-secure-store';

import { cekajici } from '../src/lib/outbox.ts';
import { posliUkony, zaradSebrani, zaradZnaceni } from '../src/lib/stavba/ukony.ts';

let prosly = 0;
async function zkus(nazev: string, f: () => Promise<void>) {
  try { await f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

/** Falešný server: na každý zápis odpoví 204 bez těla, jako produkce. */
function server204() {
  const zapisy: { cesta: string; telo: unknown }[] = [];
  globalThis.fetch = (async (
    url: string,
    init?: { method?: string; body?: string },
  ) => {
    const cesta = String(url).replace(/^https?:\/\/[^/]+/, '');
    zapisy.push({ cesta, telo: init?.body ? JSON.parse(init.body) : null });
    return new Response(null, { status: 204 });
  }) as typeof fetch;
  return zapisy;
}

(Trezor as unknown as { nastav(k: string, v: string): void }).nastav('op_klic_uctu', 'KLICUCTU');
const kam = { serie: 'rocnik', zavod: 'regata' };

console.log('Prázdná odpověď serveru');

await zkus('změna barvy s odpovědí 204 odejde a z fronty zmizí', async () => {
  const zapisy = server204();
  // Okamžik stisku je v klíči úkonu; dvě klepnutí ve stejné milisekundě
  // by splynula, a to se u člověka nestane.
  zaradZnaceni(kam, 7, 'průjezdní 2', { barva: 'Zluta', tvar: 'Valcova' } as never, 1000);
  zaradZnaceni(kam, 7, 'průjezdní 2', { barva: 'Cervena', tvar: 'Valcova' } as never, 2000);

  const v = await posliUkony();

  assert.deepEqual(v.stoji, [], 'něco zůstalo stát: ' + JSON.stringify(v.stoji));
  assert.equal(cekajici().length, 0, 'fronta se nevyprázdnila');
  // Poslední klepnutí musí na server dojít jako poslední — to je barva, která platí.
  const posledni = zapisy.filter((z) => z.cesta.endsWith('/boje/7/znaceni')).at(-1);
  assert.equal((posledni?.telo as { barva?: string })?.barva, 'Cervena');
});

await zkus('sebrání bóje s odpovědí 204 se nebere jako výpadek signálu', async () => {
  server204();
  zaradSebrani(kam, 9, 'otočná 3');
  const v = await posliUkony();
  assert.equal(v.odeslano, 1);
  assert.equal(cekajici().length, 0);
});

console.log(`\n${prosly} prošlo`);

/**
 * TR6: fotka značky ze stavby jde frontou úkonů. Bez signálu čeká
 * i se souborem, po doručení soubor zmizí, věta serveru (400) se neopakuje.
 */
import assert from 'node:assert/strict';
import * as Trezor from 'expo-secure-store';
import * as Soubory from 'expo-file-system';

import { cekajici } from '../src/lib/outbox.ts';
import { ulozFotku } from '../src/lib/stavba/fotka.ts';
import { FOTKA, posliUkony, zaradFotku } from '../src/lib/stavba/ukony.ts';

const S = Soubory as unknown as {
  File: new (dir: string, name?: string) => { uri: string; exists: boolean; write(t: string): void };
  nastavNahrani(f: ((u: { url: string; volby: { fieldName: string } }) => unknown) | null): void;
};

let prosly = 0;
async function zkus(nazev: string, f: () => Promise<void>) {
  try { await f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

(Trezor as unknown as { nastav(k: string, v: string): void }).nastav('op_klic_uctu', 'KLICUCTU');
const kam = { serie: 'rocnik', zavod: 'regata' };

function vyfoceno(jmeno: string): string {
  const f = new S.File('/tmp', jmeno);
  f.write('jpeg');
  return f.uri;
}

await zkus('fotka se zkopíruje k appce a zařadí do fronty', async () => {
  S.nastavNahrani(null);
  const soubor = ulozFotku(vyfoceno('a.jpg'), 1);
  assert.equal(soubor, '/doc/fotka-boje-1.jpg');
  zaradFotku(kam, 7, 'Návětrná', soubor, 'image/jpeg', 1);
  const u = cekajici().find((x) => x.druh === FOTKA);
  assert.ok(u);
  assert.deepEqual(u.telo, { ...kam, boje: 7, soubor, typ: 'image/jpeg' });
});

await zkus('bez signálu fotka čeká a soubor zůstává', async () => {
  const v = await posliUkony();
  const stoji = v.stoji.find((x) => x.druh === FOTKA);
  assert.ok(stoji);
  assert.equal(stoji.odmitnuto, false);
  assert.ok(new S.File('/doc', 'fotka-boje-1.jpg').exists);
});

await zkus('po doručení fronta zmizí i se souborem', async () => {
  const kam2: string[] = [];
  S.nastavNahrani((u) => {
    kam2.push(`${u.url}|${u.volby.fieldName}`);
    return { status: 201, body: '{}' };
  });
  const v = await posliUkony();
  assert.equal(v.stoji.length, 0);
  assert.equal(cekajici().filter((x) => x.druh === FOTKA).length, 0);
  assert.ok(kam2[0].endsWith('/sprava/serie/rocnik/zastavky/regata/boje/7/fotky|soubor'));
  assert.equal(new S.File('/doc', 'fotka-boje-1.jpg').exists, false);
});

await zkus('věta serveru (400) se neopakuje', async () => {
  zaradFotku(kam, 8, 'Závětrná', ulozFotku(vyfoceno('b.jpg'), 2), 'image/jpeg', 2);
  S.nastavNahrani(() => ({ status: 400, body: JSON.stringify({ error: 'Fotka může mít nejvýš 15 MB.' }) }));
  const v = await posliUkony();
  const stoji = v.stoji.find((x) => x.druh === FOTKA);
  assert.ok(stoji);
  assert.equal(stoji.odmitnuto, true);
  assert.equal(stoji.proc, 'Fotka může mít nejvýš 15 MB.');
});

console.log(`  ${prosly} prošlo`);

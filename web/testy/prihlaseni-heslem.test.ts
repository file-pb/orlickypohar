/**
 * Přihlášení heslem proti podvrženému poskytovateli: dvojí odeslání téhož
 * formuláře (Filip, 16. 12. 2026) musí skončit přihlášením, ne chybou.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const vyrizene = new Set<string>();
let stavDokonceni = 0;

const server = createServer((req, res) => {
  const cesta = (req.url ?? '').split('?')[0];
  let telo = '';
  req.on('data', (d) => (telo += d));
  req.on('end', () => {
    const posli = (stav: number, data: unknown) => {
      res.writeHead(stav, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (cesta === '/v2/sessions') return posli(201, { sessionId: 's1', sessionToken: 't0' });
    if (cesta === '/v2/sessions/s1' && req.method === 'GET')
      return posli(200, { session: { factors: { user: { id: 'u1' } } } });
    if (cesta === '/v2/sessions/s1')
      return JSON.parse(telo).checks.password.password === 'dobre'
        ? posli(200, { sessionToken: 't1' })
        : posli(400, { message: 'Password is invalid' });
    if (cesta === '/v2/users/u1/authentication_methods')
      return posli(200, { authMethodTypes: ['AUTHENTICATION_METHOD_TYPE_PASSWORD'] });
    if (cesta === '/v2/settings/login') return posli(200, { settings: {} });
    const zadost = cesta.match(/^\/v2\/oidc\/auth_requests\/(V2_\d+)$/)?.[1];
    if (!zadost) return posli(404, {});
    if (stavDokonceni) return posli(stavDokonceni, {});
    if (vyrizene.has(zadost)) return posli(400, { message: 'Auth Request has already been handled' });
    vyrizene.add(zadost);
    return posli(200, { callbackUrl: `https://web.test/zpet?zadost=${zadost}` });
  });
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));

const soubor = join(mkdtempSync(join(tmpdir(), 'prihlaseni-')), 'token');
writeFileSync(soubor, 'zkouska');
process.env.IDENTITA_AUTHORITY = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
process.env.IDENTITA_LOGIN_TOKEN_FILE = soubor;
const { prihlasHeslem } = await import('../lib/prihlaseni-heslem.ts');

console.warn = () => {};
console.error = () => {};

async function zkus(nazev: string, f: () => Promise<void>) {
  await f();
  console.log('  ok   ' + nazev);
}

try {
  let zalozeno = 0;
  const znovu = async () => {
    zalozeno += 1;
    return `V2_90${zalozeno}`;
  };

  await zkus('první odeslání projde bez nové žádosti', async () => {
    assert.deepEqual(await prihlasHeslem('V2_1', 'a', 'dobre', znovu), { kam: 'https://web.test/zpet?zadost=V2_1' });
    assert.equal(zalozeno, 0);
  });
  await zkus('druhé odeslání téhož formuláře přihlásí přes novou žádost', async () => {
    assert.deepEqual(await prihlasHeslem('V2_1', 'a', 'dobre', znovu), { kam: 'https://web.test/zpet?zadost=V2_901' });
    assert.equal(zalozeno, 1);
  });
  await zkus('špatné heslo novou žádost nezakládá', async () => {
    assert.deepEqual(await prihlasHeslem('V2_1', 'a', 'spatne', znovu), { chyba: 'Jméno nebo heslo nesedí.' });
    assert.equal(zalozeno, 1);
  });
  await zkus('bez cookie rozdělaného přihlášení zůstane chyba', async () => {
    assert.ok('chyba' in (await prihlasHeslem('V2_1', 'a', 'dobre', async () => null)));
    assert.ok('chyba' in (await prihlasHeslem('V2_1', 'a', 'dobre')));
  });
  await zkus('zkusí se to znovu jen jednou', async () => {
    stavDokonceni = 400;
    assert.ok('chyba' in (await prihlasHeslem('V2_2', 'a', 'dobre', znovu)));
    assert.equal(zalozeno, 2);
  });
  await zkus('výpadek poskytovatele vede na jeho stránku', async () => {
    stavDokonceni = 503;
    assert.ok('jinde' in (await prihlasHeslem('V2_3', 'a', 'dobre', znovu)));
    assert.equal(zalozeno, 2);
  });
} finally {
  server.close();
}

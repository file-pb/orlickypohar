/**
 * Server neodpovídá — co appka řekne a co nesmí udělat.
 *
 * Filipovo video, 11. 12. 2026: během nasazení visela appka na „Moment…"
 * a *Moje lodě* byly prázdné, jako by se telefon odpojil. Účet připojený
 * byl. Měří se tři věci:
 *
 * 1. <b>Rozhodnutí obrazovky</b> (`coUkazat`): vypršení, 5xx, 404 proxy
 *    i holé selhání sítě jsou „server neodpovídá", ne „nikdo" a ne prázdno.
 * 2. <b>Klíč přežije</b> každou neodpověď i odmítnutí kódu. Zapomíná ho
 *    jen `zapomenKlic`.
 * 3. <b>Časový limit</b> doopravdy přeruší visící požadavek.
 */
import assert from 'node:assert/strict';

import { nactiMujPohar } from '../src/lib/api.ts';
import { klicUctu, napoj, vetaPoNapojeni, zapomenKlic } from '../src/lib/klic-uctu.ts';
import {
  ServerNeodpovida,
  coUkazat,
  dalsiPokusZa,
  jeNedostupnost,
  jeVypadek,
} from '../src/lib/neodpovida.ts';
import { sit } from '../src/lib/sit.ts';

let prosly = 0;
async function zkus(nazev: string, f: () => Promise<void> | void) {
  try {
    await f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

/** Server odpoví tímhle stavem (a u 200 tímhle tělem). */
function server(stav: number, telo: unknown = {}) {
  globalThis.fetch = (async () =>
    ({ ok: stav >= 200 && stav < 300, status: stav, json: async () => telo }) as unknown as Response) as unknown as typeof fetch;
}

/** Na server se nedovoláš — tak, jak to `fetch` hlásí v RN i v Node. */
function bezSite() {
  globalThis.fetch = (async () => {
    throw new TypeError('Network request failed');
  }) as unknown as typeof fetch;
}

/** Server spojení přijme a mlčí. Skončí jedině přerušením přes `signal`. */
function visi() {
  globalThis.fetch = ((_url: string, init?: { signal?: AbortSignal }) =>
    new Promise((_, odmitni) => {
      init?.signal?.addEventListener('abort', () => odmitni(new Error('Aborted')));
    })) as unknown as typeof fetch;
}

/** Telefon připojený k účtu, jako po úspěšném napojení. */
async function pripojeny() {
  server(200, { klic: 'tajny-klic', zobrazovane: 'Filip' });
  assert.equal(await napoj('JKM62Q7P', 'iPhone'), 'Filip');
  assert.equal(await klicUctu(), 'tajny-klic');
}

/* -------------------------------------------------------------------------
 * Rozhodnutí obrazovky
 * ---------------------------------------------------------------------- */

await zkus('vypršení je „server neodpovídá", ne „nikdo"', () => {
  const u = coUkazat({ nacita: false, data: null, chyba: new ServerNeodpovida('limit') });
  assert.deepEqual(u, { obsah: 'nic', neodpovida: true, chyba: null });
});

await zkus('5xx i 404 od proxy jsou „server neodpovídá"', () => {
  for (const stav of [502, 503, 520, 404]) {
    const u = coUkazat({ nacita: false, data: null, chyba: new ServerNeodpovida('server', stav) });
    assert.equal(u.neodpovida, true, String(stav));
    assert.notEqual(u.obsah, 'nikdo', String(stav));
  }
});

await zkus('holé selhání sítě je „server neodpovídá"', () => {
  const u = coUkazat({ nacita: false, data: null, chyba: new TypeError('Network request failed') });
  assert.equal(u.neodpovida, true);
  assert.equal(u.obsah, 'nic');
});

await zkus('při opakování karta stojí, točítko ji nepřebliká', () => {
  const u = coUkazat({ nacita: true, data: null, chyba: new ServerNeodpovida('limit') });
  assert.equal(u.obsah, 'nic');
  assert.equal(u.neodpovida, true);
});

await zkus('načtená data zůstanou vidět i pod výpadkem', () => {
  const u = coUkazat({ nacita: false, data: { lode: [] }, chyba: new ServerNeodpovida('server', 502) });
  assert.equal(u.obsah, 'data');
  assert.equal(u.neodpovida, true);
});

await zkus('„nikdo" jen tehdy, když server doopravdy odpověděl', () => {
  assert.deepEqual(coUkazat({ nacita: false, data: null, chyba: null }), {
    obsah: 'nikdo', neodpovida: false, chyba: null,
  });
  assert.equal(coUkazat({ nacita: true, data: null, chyba: null }).obsah, 'nacita');
  assert.equal(coUkazat({ nacita: false, data: 1, chyba: null }).obsah, 'data');
});

await zkus('jiná chyba se vypíše svou zprávou, kartu nedostane', () => {
  const u = coUkazat({ nacita: false, data: null, chyba: new Error('API /ja vrátilo 400') });
  assert.equal(u.neodpovida, false);
  assert.equal(u.chyba, 'API /ja vrátilo 400');
});

await zkus('výpadek jsou 408 a 5xx; 401 ani 404 obecně ne', () => {
  assert.equal(jeVypadek(502), true);
  assert.equal(jeVypadek(408), true);
  assert.equal(jeVypadek(401), false);
  assert.equal(jeVypadek(404), false);
  assert.equal(jeNedostupnost(new Error('cokoliv')), false);
});

await zkus('opakování: 5, 10, 20 s, pak po půl minutě', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(dalsiPokusZa), [5_000, 10_000, 20_000, 30_000, 30_000]);
});

/* -------------------------------------------------------------------------
 * Moje lodě za výpadku
 * ---------------------------------------------------------------------- */

await zkus('Moje lodě: 502 se vyhodí jako neodpověď, ne „nikdo"', async () => {
  await pripojeny();
  server(502);
  await assert.rejects(nactiMujPohar(), (e) => e instanceof ServerNeodpovida && e.stav === 502);
});

await zkus('Moje lodě: 404 od proxy při nasazení není „nikdo"', async () => {
  await pripojeny();
  server(404);
  await assert.rejects(nactiMujPohar(), (e) => e instanceof ServerNeodpovida && e.stav === 404);
});

await zkus('Moje lodě: 401 je „nikdo" (klíč na serveru odebraný)', async () => {
  await pripojeny();
  server(401);
  assert.equal(await nactiMujPohar(), null);
});

/* -------------------------------------------------------------------------
 * Napojení: klíč přežije každou neodpověď
 * ---------------------------------------------------------------------- */

await zkus('starý QR (401): vrátí null a klíč zůstane', async () => {
  await pripojeny();
  server(401);
  assert.equal(await napoj('STARYQR2', 'iPhone'), null);
  assert.equal(await klicUctu(), 'tajny-klic');
});

await zkus('502 při napojení: neodpověď a klíč zůstane', async () => {
  await pripojeny();
  server(502);
  await assert.rejects(napoj('JKM62Q7P', 'iPhone'), (e) => e instanceof ServerNeodpovida);
  assert.equal(await klicUctu(), 'tajny-klic');
});

await zkus('404 od proxy při napojení: neodpověď, ne „kód neplatí"', async () => {
  await pripojeny();
  server(404);
  await assert.rejects(napoj('JKM62Q7P', 'iPhone'), (e) => e instanceof ServerNeodpovida);
  assert.equal(await klicUctu(), 'tajny-klic');
});

await zkus('bez sítě: chyba ven a klíč zůstane', async () => {
  await pripojeny();
  bezSite();
  await assert.rejects(napoj('JKM62Q7P', 'iPhone'), (e) => jeNedostupnost(e));
  assert.equal(await klicUctu(), 'tajny-klic');
});

await zkus('visící server: limit přeruší napojení a klíč zůstane', async () => {
  await pripojeny();
  visi();
  const od = Date.now();
  await assert.rejects(
    napoj('JKM62Q7P', 'iPhone', 50),
    (e) => e instanceof ServerNeodpovida && e.proc === 'limit',
  );
  assert.ok(Date.now() - od < 2_000, 'limit nepřerušil požadavek');
  assert.equal(await klicUctu(), 'tajny-klic');
});

await zkus('čtení s limitem přeruší visící server', async () => {
  visi();
  await assert.rejects(sit('/ja', { method: 'GET' }, 50), (e) => e instanceof ServerNeodpovida);
});

await zkus('zápis bez limitu se nepřeruší (nahrání trasy smí trvat)', async () => {
  let signal: unknown = 'nic';
  globalThis.fetch = (async (_u: string, init?: { signal?: unknown }) => {
    signal = init?.signal;
    return { ok: true, status: 200, json: async () => ({}) };
  }) as unknown as typeof fetch;
  await sit('/trasa', { method: 'POST', body: '{}' });
  assert.equal(signal, undefined);
});

await zkus('klíč zapomene jedině zapomenKlic', async () => {
  await pripojeny();
  await zapomenKlic();
  assert.equal(await klicUctu(), null);
});

/* -------------------------------------------------------------------------
 * Věty
 * ---------------------------------------------------------------------- */

await zkus('starý QR nad připojeným telefonem: vypršel/použitý, co dál, kdo zůstává', () => {
  const v = vetaPoNapojeni(null, 'Filip');
  assert.match(v, /vypršel, nebo už byl jednou použitý/);
  assert.match(v, /Můj účet si vystav nový/);
  assert.match(v, /zůstává připojený jako Filip/);
});

await zkus('neodpověď při napojení neříká „kód neplatí"', () => {
  const v = vetaPoNapojeni(new ServerNeodpovida('limit'), null);
  assert.match(v, /Server teď neodpovídá/);
  assert.doesNotMatch(v, /neplatí/);
  assert.doesNotMatch(v, /připojený jako/);
});

console.log(`\n  ${prosly} prošlo`);

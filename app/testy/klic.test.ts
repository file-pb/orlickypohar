/**
 * Mobilní klíč k lodi — uplatnění pozvánky a co z toho telefon drží.
 *
 * Pozvánka je **jednorázová**: to hlídá server. Tady se měří appková
 * strana, tedy že se uplatnění uloží, že neplatná pozvánka není chyba
 * k zobrazení červeně, a že zapomenutí klíče telefon odpojí.
 */
import assert from 'node:assert/strict';
import * as Trezor from 'expo-secure-store';

import {
  adresaKlice,
  jeOdmitnuti,
  klic,
  kodPozvankyZeVstupu,
  kratkyKodProOko,
  nahled,
  tajemstvi,
  uplatni,
  vetaOdmitnuti,
  zapomen,
} from '../src/lib/klic.ts';

let prosly = 0;
async function zkus(nazev: string, f: () => Promise<void> | void) {
  try { await f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

/** Falešný server s jednou pozvánkou, kterou lze uplatnit jen jednou. */
function falesnyServer(platnePozvanky: string[]) {
  const zbyva = new Set(platnePozvanky);
  const pouzite = new Set<string>();
  const stav = { pokusy: 0, hlavicky: [] as (string | undefined)[] };

  globalThis.fetch = (async (
    url: string,
    init?: { method?: string; body?: string; headers?: Record<string, string> },
  ) => {
    const cesta = String(url).replace(/^https?:\/\/[^/]+/, '');
    assert.equal(cesta, '/klice/uplatnit');
    assert.equal(init?.method, 'POST');
    stav.pokusy += 1;
    // Uplatnění je jediný endpoint bez přihlášení — pozvánka je oprávnění.
    stav.hlavicky.push(init?.headers?.authorization);

    const kod = JSON.parse(init?.body ?? '{}').kod as string;
    if (!zbyva.delete(kod)) {
      const duvod = pouzite.has(kod) ? 'pouzita' : 'neplatna';
      return {
        ok: false,
        status: 400,
        json: async () => ({ chyba: 'Pozvánka neplatí.', duvod }),
      } as unknown as Response;
    }
    pouzite.add(kod);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        klic: 'tajne-' + kod, lodId: 7, lodNazev: 'LUNA', jmeno: 'Honza', cisloPlachty: 'CZE 12',
      }),
    } as unknown as Response;
  }) as unknown as typeof fetch;

  return stav;
}

console.log('Klíč k lodi');

await zkus('bez uplatnění není telefon spárovaný s ničím', async () => {
  await zapomen();
  assert.equal(await klic(), null);
  assert.equal(await tajemstvi(), null);
});

await zkus('uplatněná pozvánka uloží klíč i loď', async () => {
  await zapomen();
  falesnyServer(['abc']);

  const k = await uplatni('abc');
  const ocekavany = { lodId: 7, lodNazev: 'LUNA', jmeno: 'Honza', cisloPlachty: 'CZE 12' };
  assert.deepEqual(k, ocekavany);
  assert.deepEqual(await klic(), ocekavany, 'číslo plachty se uložilo s klíčem');
  assert.equal(await tajemstvi(), 'tajne-abc', 'tajemství se uložilo pro odesílání');
});

await zkus('kód se před odesláním ořeže', async () => {
  await zapomen();
  // Posádka ho opisuje z papíru nebo ho lepí ze schránky, takže mezera
  // na konci je normální a nesmí pozvánku zneplatnit.
  falesnyServer(['abc']);
  assert.ok(!jeOdmitnuti(await uplatni('  abc\n')));
});

await zkus('neplatná pozvánka vrací důvod, ne výjimku', async () => {
  await zapomen();
  falesnyServer([]);
  // Od 9. 12. 2026 server důvody rozlišuje (ZÁVĚR bod 7).
  assert.deepEqual(await uplatni('neexistuje'), { odmitnuto: true, duvod: 'neplatna' });
  assert.equal(await klic(), null, 'nic se neuložilo');
});

await zkus('druhé uplatnění téže pozvánky už neprojde', async () => {
  await zapomen();
  falesnyServer(['abc']);
  assert.ok(!jeOdmitnuti(await uplatni('abc')));
  await zapomen();
  assert.deepEqual(
    await uplatni('abc'),
    { odmitnuto: true, duvod: 'pouzita' },
    'pozvánka je jednorázová a druhý sken slyší proč',
  );
});

await zkus('uplatnění se neprokazuje účtem', async () => {
  await zapomen();
  const stav = falesnyServer(['abc']);
  await uplatni('abc');
  assert.deepEqual(stav.hlavicky, [undefined], 'žádná autorizační hlavička');
});

await zkus('nový klíč přepíše starý — telefon patří jedné lodi', async () => {
  await zapomen();
  falesnyServer(['prvni', 'druhy']);
  await uplatni('prvni');
  await uplatni('druhy');
  assert.equal(await tajemstvi(), 'tajne-druhy');
});

await zkus('zapomenutí klíče telefon odpojí', async () => {
  await zapomen();
  falesnyServer(['abc']);
  await uplatni('abc');
  await zapomen();

  assert.equal(await klic(), null);
  assert.equal(await tajemstvi(), null, 'tajemství nesmí v telefonu zůstat');
});

await zkus('server na nečekanou chybu se neskryje', async () => {
  await zapomen();
  globalThis.fetch = (async () =>
    ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response) as typeof fetch;
  // 400 je odpověď, 500 je porucha — ta se nesmí tvářit jako neplatná pozvánka.
  await assert.rejects(() => uplatni('abc'), /500/);
});

await zkus('QR vede na web, ne rovnou do appky', () => {
  // Vlastní schéma by u telefonu bez appky neudělalo nic. Stránka na webu
  // posádku buď přehodí do appky, nebo jí řekne, kde ji vzít.
  const a = adresaKlice('abc');
  assert.ok(a.startsWith('https://'), a);
  assert.ok(a.includes('/klic?kod=abc'), a);
});

await zkus('kód se do adresy zakóduje', () => {
  // Kód je tajemství z generátoru náhody; kdyby v něm někdy byl znak se
  // zvláštním významem v adrese, nesmí pozvánku rozbít.
  assert.ok(adresaKlice('a+b/c=').includes('kod=a%2Bb%2Fc%3D'), adresaKlice('a+b/c='));
});

await zkus('starý uložený klíč bez čísla plachty se načte s null', async () => {
  await zapomen();
  const t = Trezor as unknown as { setItemAsync(k: string, v: string): Promise<void> };
  await t.setItemAsync('op_klic_lodi', 'tajne-stare');
  await t.setItemAsync('op_klic_lod', '3');
  await t.setItemAsync('op_klic_lod_nazev', 'BORA');
  assert.deepEqual(await klic(), { lodId: 3, lodNazev: 'BORA', jmeno: null, cisloPlachty: null });
  await zapomen();
});

await zkus('odpověď bez čísla plachty (starší server) uloží null', async () => {
  await zapomen();
  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({ klic: 't', lodId: 1, lodNazev: 'A', jmeno: null }),
  })) as unknown as typeof fetch;
  const k = await uplatni('x');
  assert.ok(!jeOdmitnuti(k));
  assert.equal(k.cisloPlachty, null);
  await zapomen();
});

function odpovedChyby(status: number, telo: unknown) {
  globalThis.fetch = (async () => ({
    ok: false,
    status,
    json: async () => telo,
  })) as unknown as typeof fetch;
}

await zkus('429 je limit pokusů, ať server řekne cokoli', async () => {
  await zapomen();
  odpovedChyby(429, { chyba: 'x', duvod: 'limit' });
  assert.deepEqual(await uplatni('ABCDEF'), { odmitnuto: true, duvod: 'limit' });
  odpovedChyby(429, null);
  assert.deepEqual(await nahled('ABCDEF'), { odmitnuto: true, duvod: 'limit' });
});

await zkus('vypršelá pozvánka i z náhledu', async () => {
  odpovedChyby(400, { chyba: 'x', duvod: 'vyprsela' });
  assert.deepEqual(await nahled('ABCDEF'), { odmitnuto: true, duvod: 'vyprsela' });
});

await zkus('neznámý nebo chybějící důvod dá obecnou větu, ne výjimku', async () => {
  odpovedChyby(400, { chyba: 'x', duvod: 'novinka' });
  assert.deepEqual(await uplatni('a'), { odmitnuto: true, duvod: null });
  odpovedChyby(400, 'Pozvánka neplatí.');
  assert.deepEqual(await uplatni('a'), { odmitnuto: true, duvod: null });
  assert.equal(await klic(), null);
});

await zkus('náhled nic neuloží a vrátí loď', async () => {
  await zapomen();
  let cesta = '';
  globalThis.fetch = (async (url: string) => {
    cesta = String(url).replace(/^https?:\/\/[^/]+/, '');
    return {
      ok: true,
      status: 200,
      json: async () => ({ lodId: 9, lodNazev: 'VLNA', cisloPlachty: '7', jmeno: null, platiDo: 'x' }),
    };
  }) as unknown as typeof fetch;
  const n = await nahled('ABCDEF');
  assert.equal(cesta, '/klice/nahled');
  assert.ok(!jeOdmitnuti(n));
  assert.equal(n.lodNazev, 'VLNA');
  assert.equal(await klic(), null, 'náhled nic nespotřebuje ani neuloží');
});

await zkus('porucha náhledu se vyhodí (volající spadne na obecný dialog)', async () => {
  odpovedChyby(503, {});
  await assert.rejects(() => nahled('ABCDEF'), /503/);
});

await zkus('každý důvod má svou větu', () => {
  assert.equal(vetaOdmitnuti('pouzita'), 'Tenhle QR pro telefon už použil jiný telefon. Řekni si o nový.');
  assert.equal(vetaOdmitnuti('vyprsela'), 'Tenhle QR pro telefon vypršel. Řekni si o nový.');
  assert.equal(
    vetaOdmitnuti('neplatna'),
    'Tenhle kód neznáme. Zkontroluj ho, nebo si řekni o nový QR pro telefon.',
  );
  assert.equal(vetaOdmitnuti('limit'), 'Moc pokusů za sebou. Zkus to za hodinu, nebo naskenuj QR.');
  assert.match(vetaOdmitnuti(null), /QR pro telefon/);
});

await zkus('ruční zadání: krátký kód s mezerou i pomlčkou, malými písmeny', () => {
  assert.equal(kodPozvankyZeVstupu(' abc def '), 'ABCDEF');
  assert.equal(kodPozvankyZeVstupu('ABC-DEF'), 'ABCDEF');
});

await zkus('ruční zadání: dlouhé tajemství zůstane, jak je', () => {
  const dlouhe = 'aB3_-xYz9QwErTyUiOpAsDfGhJkLzXcVbNm1234567';
  assert.equal(kodPozvankyZeVstupu(`  ${dlouhe} `), dlouhe);
});

await zkus('ruční zadání: celá adresa z QR, s ? i s #', () => {
  assert.equal(kodPozvankyZeVstupu('https://web.cz/klic?kod=aB%2Bc'), 'aB+c');
  assert.equal(kodPozvankyZeVstupu('https://web.cz/klic#kod=aBc'), 'aBc');
});

await zkus('krátký kód pro oko po trojicích', () => {
  assert.equal(kratkyKodProOko('ABCDEF'), 'ABC DEF');
  assert.equal(kratkyKodProOko('ABCD'), 'ABCD');
});

console.log(`\n${prosly} kontrol prošlo.`);

// Náhrada SecureStore je v paměti; kontrola, že test nic nenechal za sebou.
assert.equal(await (Trezor as unknown as { getItemAsync(k: string): Promise<string | null> })
  .getItemAsync('op_klic_lodi'), null);

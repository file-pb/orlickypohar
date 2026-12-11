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
  denDoVety,
  denKratce,
  klicNaRegatu,
  kdyDoVety,
  kdyKratce,
  propadleQr,
  skonciNaRegate,
  stavKormidelnika,
  vydejQrPosadce,
  slotV,
  stalyKlic,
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

console.log('Klíč na regatu');

const OD = '2027-08-13T22:00:00.000Z';
const DO = '2027-08-16T10:00:00.000Z';
const vRegate = Date.parse('2027-08-14T09:00:00Z');

await zkus('slot: v době regaty platí klíč na regatu, před ní a po ní stálý', () => {
  const r = { platiOd: OD, platiDo: DO, ukoncenoV: null };
  assert.equal(slotV(true, r, vRegate), 'regata');
  assert.equal(slotV(true, r, Date.parse(OD) - 1), 'staly');
  assert.equal(slotV(true, r, Date.parse(DO)), 'staly');
  assert.equal(slotV(false, r, Date.parse(OD) - 1), null);
  assert.equal(slotV(false, null, vRegate), null);
});

await zkus('slot: po „Skončit na lodi B“ platí stálý, starší záznam patří dál lodi B', () => {
  const konec = '2027-08-14T15:00:00.000Z';
  const r = { platiOd: OD, platiDo: DO, ukoncenoV: konec };
  assert.equal(slotV(true, r, Date.parse(konec) - 60_000), 'regata');
  assert.equal(slotV(true, r, Date.parse(konec)), 'staly');
});

function serverSRegatou() {
  globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
    const kod = JSON.parse(init?.body ?? '{}').kod as string;
    const naRegatu = kod === 'regata';
    return {
      ok: true,
      status: 200,
      json: async () => ({
        klic: 'tajne-' + kod,
        lodId: naRegatu ? 9 : 7,
        lodNazev: naRegatu ? 'BORA' : 'LUNA',
        jmeno: null,
        cisloPlachty: null,
        ...(naRegatu
          ? { zavodId: 3, regata: 'FxCK Cancer', platiOd: OD, platiDo: DO, regataDo: '2027-08-15' }
          : {}),
      }),
    } as unknown as Response;
  }) as unknown as typeof fetch;
}

await zkus('QR na regatu stálý klíč nepřepíše a v době regaty vysílá za loď B', async () => {
  await zapomen();
  serverSRegatou();
  await uplatni('stala');
  const u = await uplatni('regata');
  assert.ok(!jeOdmitnuti(u) && u.naRegatu);

  assert.equal((await stalyKlic())?.lodNazev, 'LUNA');
  assert.equal((await klic(vRegate))?.lodNazev, 'BORA');
  assert.equal(await tajemstvi(vRegate), 'tajne-regata');
  assert.equal(await tajemstvi(Date.parse(OD) - 1), 'tajne-stala');
});

await zkus('„Skončit na lodi B“ vrátí telefon k lodi A a tajemství B nechá pro rozjetou trasu', async () => {
  await skonciNaRegate(vRegate);
  assert.equal((await klic(vRegate + 1))?.lodNazev, 'LUNA');
  assert.equal(await tajemstvi(vRegate - 60_000), 'tajne-regata');
  assert.ok((await klicNaRegatu(vRegate))?.ukoncenoV);
});

await zkus('po regatě klíč na regatu zanikne sám', async () => {
  assert.equal(await klicNaRegatu(Date.parse(DO)), null);
  assert.equal(await tajemstvi(vRegate), 'tajne-stala');
  await zapomen();
});

await zkus('den do věty celý, do pruhu krátce', () => {
  assert.equal(denDoVety('2027-08-14'), 'soboty 14. 8.');
  assert.equal(denKratce('2027-08-15'), 'ne 15. 8.');
});

/** Server s QR na regatu k půjčovní lodi (konzilium půjčovní lodi, bod 9). */
function serverSPujcovni(kormidelnik: boolean, hlavicky: (string | undefined)[] = []) {
  globalThis.fetch = (async (url: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => {
    const cesta = String(url).replace(/^https?:\/\/[^/]+/, '');
    if (cesta === '/klice/qr-na-regatu') {
      hlavicky.push(init?.headers?.['x-klic-lodi']);
      if (init?.method === 'POST')
        return {
          ok: false, status: 409,
          json: async () => ({ smi: false, strop: 3, zbyva: 0, vydavatDo: DO, chyba: 'QR na regatu pro loď ŤUK jsou vydaná všechna: 3. Další dá pořadatel u prezence.' }),
        } as unknown as Response;
      return { ok: true, status: 200, json: async () => ({ smi: true, strop: 3, zbyva: 2, vydavatDo: DO, chyba: null }) } as unknown as Response;
    }
    return {
      ok: true, status: 200,
      json: async () => ({
        klic: 'tajne-tuk', lodId: 11, lodNazev: 'ŤUK', jmeno: null, cisloPlachty: null,
        zavodId: 3, regata: 'Izolepa', platiOd: OD, platiDo: DO, regataDo: '2027-08-15',
        pujcovni: true, kormidelnik, serieSlug: 'pohar-2027', zavodSlug: 'izolepa',
      }),
    } as unknown as Response;
  }) as unknown as typeof fetch;
}

await zkus('kormidelník: stav i vydání jdou s tajemstvím QR na regatu, i předem', async () => {
  await zapomen();
  serverSRegatou();
  await uplatni('stala');
  const hlavicky: (string | undefined)[] = [];
  serverSPujcovni(true, hlavicky);
  const u = await uplatni('tuk');
  assert.ok(!jeOdmitnuti(u) && u.naRegatu?.pujcovni && u.naRegatu.kormidelnik);
  assert.equal((await stavKormidelnika())?.zbyva, 2);
  const odmitnuti = await vydejQrPosadce();
  assert.ok(odmitnuti && !('pozvanka' in odmitnuti) && /vydaná všechna/.test(odmitnuti.chyba ?? ''));
  // Před regatou vysílá telefon za stálý klíč, ale vydává klíčem na regatu.
  assert.deepEqual(hlavicky, ['tajne-tuk', 'tajne-tuk']);
});

await zkus('propadlé QR k půjčovní lodi: po regatě řádek týden, tajemství pryč', async () => {
  assert.equal(await propadleQr(vRegate), null);
  const po = Date.parse(DO);
  const p = await propadleQr(po);
  assert.deepEqual(p, { lodNazev: 'ŤUK', regata: 'Izolepa', platiDo: DO, serieSlug: 'pohar-2027', zavodSlug: 'izolepa' });
  assert.equal(await tajemstvi(po), 'tajne-stala');
  assert.ok(await propadleQr(po + 6 * 24 * 3600 * 1000));
  assert.equal(await propadleQr(po + 7 * 24 * 3600 * 1000), null);
});

await zkus('propadlé QR: po „Skončit“ ani u soukromé lodi nic, nové QR řádek smaže', async () => {
  serverSPujcovni(false);
  await uplatni('tuk');
  await skonciNaRegate(vRegate);
  assert.equal(await propadleQr(Date.parse(DO)), null);

  serverSRegatou();
  await uplatni('regata');
  assert.equal(await propadleQr(Date.parse(DO)), null);

  serverSPujcovni(false);
  await uplatni('tuk');
  assert.equal(await klicNaRegatu(Date.parse(DO)), null);
  serverSRegatou();
  await uplatni('regata');
  assert.equal(await propadleQr(vRegate), null);
  assert.equal(await klicNaRegatu(Date.parse(DO)), null);
  await zapomen();
});

await zkus('okamžik do věty a krátce, pražský čas', () => {
  assert.equal(kdyDoVety('2027-08-15T10:00:00Z'), 'v neděli ve 12:00');
  assert.equal(kdyDoVety('2027-08-13T07:30:00Z'), 'v pátek v 9:30');
  assert.equal(kdyKratce('2026-12-13T11:00:00Z'), 'ne 13. 12. 12:00');
});

console.log(`\n${prosly} kontrol prošlo.`);

// Náhrada SecureStore je v paměti; kontrola, že test nic nenechal za sebou.
assert.equal(await (Trezor as unknown as { getItemAsync(k: string): Promise<string | null> })
  .getItemAsync('op_klic_lodi'), null);

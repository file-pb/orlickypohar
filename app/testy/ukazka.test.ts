/**
 * Ukázkový režim: nesmí sáhnout ven a musí ukázat něco živého.
 *
 * <b>Proč na to je test.</b> Celý ten režim stojí na jediném slibu —
 * *„nechci mu to pouštět na serveru po telefonu"*. Slib, u kterého není
 * vidět, čím se pozná, že je porušený, je komentář. Test proto jede přes
 * čtení i zápis a nakonec se podívá, že v appce nezůstalo místo, které
 * sahá na síť mimo jediný šev.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DO_STARTU_MIN,
  kamVUkazce,
  posunStartUkazky,
  ukazkaBezi,
  ukazkaOdpovez,
  vypniUkazku,
  zapniUkazku,
} from '../src/lib/ukazka.ts';
import { moznostiVymeny, vstupVymeny } from '../src/lib/stavba/vymena.ts';
import { denVPraze } from '../src/lib/konec-dne.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void | Promise<void>) {
  try {
    const v = f();
    if (v instanceof Promise) throw new Error('test musí být synchronní');
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

async function odpoved(cesta: string, init?: { method?: string; body?: string }) {
  const o = await ukazkaOdpovez(cesta, init);
  return { stav: o.status, telo: (await o.json()) as any };
}

// --- přepínač ----------------------------------------------------------

zkus('vypnutá ukázka neběží', () => {
  vypniUkazku();
  assert.equal(ukazkaBezi(), false);
});

zkus('zapnutá běží a vypnutá zase ne', () => {
  zapniUkazku();
  assert.equal(ukazkaBezi(), true);
  vypniUkazku();
  assert.equal(ukazkaBezi(), false);
});

// --- čtení -------------------------------------------------------------

const testyAsync: [string, () => Promise<void>][] = [
  ['ročníky se čtou ze snímku', async () => {
    zapniUkazku();
    const { stav, telo } = await odpoved('/serie');
    assert.equal(stav, 200);
    assert.ok(Array.isArray(telo) && telo.length > 0, 'žádný ročník');
  }],

  ['v ukázce je někdo, kdo velí', async () => {
    zapniUkazku();
    const { telo } = await odpoved('/ja');
    const veli = (telo.opravneni ?? []).filter((o: any) => o.zavod);
    assert.ok(veli.length > 0, 'nikdo nikde nevelí — ukázka by neukázala start');
  }],

  ['neznámá cesta vrací 404, ne vymyšlenou odpověď', async () => {
    zapniUkazku();
    assert.equal((await odpoved('/takova-cesta-neni')).stav, 404);
  }],

  ['klíč k lodi se v ukázce tváří jako nevydaný', async () => {
    zapniUkazku();
    assert.equal((await odpoved('/klice/sledovani', { method: 'POST', body: '{}' })).stav, 401);
    assert.equal((await odpoved('/zarizeni', { method: 'POST', body: '{}' })).stav, 401);
  }],

  ['vypnutá ukázka neodpovídá', async () => {
    vypniUkazku();
    assert.equal((await odpoved('/serie')).stav, 503);
  }],

  // --- zápis mění snímek v paměti -------------------------------------

  ['ohlášení rozjížďky přibude a dostane další číslo', async () => {
    zapniUkazku();
    const cesta = '/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky';
    const pred = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky.length;
    const { telo } = await odpoved(cesta, { method: 'POST', body: '{}' });
    const po = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky;
    assert.equal(po.length, pred + 1);
    assert.equal(po[po.length - 1].cislo, telo.cislo);
  }],

  ['spuštěná procedura nastaví čas startu podle délky procedury', async () => {
    zapniUkazku();
    const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
    const cislo = z.rozjizdky[0].cislo;
    const zapsanoV = '2027-05-15T09:00:00.000Z';
    await odpoved(
      `/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky/${cislo}/procedura`,
      { method: 'POST', body: JSON.stringify({ druh: 'Spustit', zapsanoV }) },
    );
    const po = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
    const r = po.rozjizdky.find((x: any) => x.cislo === cislo);
    const cekany = Date.parse(zapsanoV) + (z.delkaProceduryMin ?? 5) * 60_000;
    assert.equal(Date.parse(r.startV), cekany);
  }],

  // <b>Odvolání čas nezahazuje, počítá ho</b> — a tenhle test tvrdil
  // opak, protože zapisoval, co ukázka dělala, ne co dělá server.
  // ZPJ 29.2: vyzývací znamení padne minutu po spuštění prvního
  // opakovače a od něj uplyne celá procedura; `Procedura.NovyStart`
  // v API to tak počítá. Zahodit čas umí jedině odklad (ZPJ 27.3).
  // <b>Odvolání čas nedává, dává ho svěšení opakovače</b> (ZPJ 29.2,
  // oprava z 8. 11. 2026). Ukázka to musí zrcadlit, jinak by se v ní
  // okno „visí opakovač" nikdy neukázalo.
  ['odvolání vyvěsí opakovač a čas startu zahodí', async () => {
    zapniUkazku();
    const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
    const cislo = z.rozjizdky[0].cislo;
    const zapsanoV = '2027-05-15T09:00:00.000Z';
    await odpoved(`/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky/${cislo}/procedura`,
      { method: 'POST', body: JSON.stringify({ druh: 'Odvolat', zapsanoV }) });
    const r = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo
      .rozjizdky.find((x: any) => x.cislo === cislo);
    assert.equal(r.startV, null);
    assert.equal(Date.parse(r.opakovacOd), Date.parse(zapsanoV));
  }],

  ['svěšený opakovač dá nový čas: minuta a pak celá procedura', async () => {
    zapniUkazku();
    const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
    const cislo = z.rozjizdky[0].cislo;
    const cesta = `/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky/${cislo}/procedura`;
    await odpoved(cesta, { method: 'POST', body: JSON.stringify({ druh: 'Odvolat' }) });

    const zapsanoV = '2027-05-15T09:00:00.000Z';
    await odpoved(cesta,
      { method: 'POST', body: JSON.stringify({ druh: 'OpakovacDolu', zapsanoV }) });
    const r = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo
      .rozjizdky.find((x: any) => x.cislo === cislo);
    const cekany = Date.parse(zapsanoV) + 60_000 + (z.delkaProceduryMin ?? 5) * 60_000;
    assert.equal(Date.parse(r.startV), cekany);
    assert.equal(r.opakovacOd, null);
  }],

  ['odklad čas startu zahodí (ZPJ 27.3)', async () => {
    zapniUkazku();
    const cislo = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky[0].cislo;
    await odpoved(`/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky/${cislo}/procedura`,
      { method: 'POST', body: JSON.stringify({ druh: 'Odlozit' }) });
    const r = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo
      .rozjizdky.find((x: any) => x.cislo === cislo);
    assert.equal(r.startV, null);
  }],

  ['nová ukázka začíná znovu, ne tam, kde skončila ta minulá', async () => {
    zapniUkazku();
    const cesta = '/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky';
    const pred = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky.length;
    await odpoved(cesta, { method: 'POST', body: '{}' });
    zapniUkazku();
    const po = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky.length;
    assert.equal(po, pred);
  }],

  ['cílová obrazovka dostane zápis složený z detailu', async () => {
    zapniUkazku();
    const cislo = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky[0].cislo;
    const { stav, telo } = await odpoved(
      `/sprava/serie/2026-nanecisto/vysledky/izolepa/rozjizdky/${cislo}`,
    );
    assert.equal(stav, 200);
    assert.ok(telo.lode.length > 0, 'zápis bez lodí');
    assert.ok(telo.lode.every((l: any) => typeof l.prihlaskaId === 'number'));
  }],
];

// --- ukázka začíná uprostřed odpočtu ----------------------------------

testyAsync.push(['po zapnutí čeká rozjížďka, která startuje za deset minut', async () => {
  zapniUkazku();
  const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
  const cerstva = z.rozjizdky[z.rozjizdky.length - 1];
  const doStartu = (Date.parse(cerstva.startV) - Date.now()) / 60_000;
  assert.ok(
    Math.abs(doStartu - DO_STARTU_MIN) < 0.2,
    `do startu vyšlo ${doStartu.toFixed(2)} min místo ${DO_STARTU_MIN}`,
  );
  assert.equal(cerstva.stav, 'Planovana');
}]);

testyAsync.push(['regata je v kalendáři vidět jako dnešní, ne jako odjetá', async () => {
  // Posunout rozjížďku nestačí: ve snímku jsou všechny regaty odjeté,
  // takže by u téhle v kalendáři stál štítek „odjeto" a datum ze září —
  // a nikdo by dovnitř nešel hledat odpočet.
  zapniUkazku();
  // Pražský den, jako ukázka sama. Den v UTC se od něj liší každou noc
  // mezi půlnocí a jednou (v létě dvěma) — 5. 12. 2026 tím spadlo CI.
  const dnes = denVPraze(Date.now());
  const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
  assert.equal(z.stav, 'Vypsany');
  assert.equal(z.datum, dnes);

  const vKalendari = (await odpoved('/serie/2026-nanecisto')).telo
    .zavody.find((x: any) => x.slug === 'izolepa');
  assert.equal(vKalendari.stav, 'Vypsany', 'kalendář ročníku si drží vlastní kopii');
  assert.equal(vKalendari.datum, dnes);
}]);

testyAsync.push(['ostatní regaty zůstávají odjeté', async () => {
  // Kdyby se posunuly všechny, zmizela by z ukázky historie — a ta je
  // půlka toho, co má ukázat.
  zapniUkazku();
  const zavody = (await odpoved('/serie/2026-nanecisto')).telo.zavody;
  const odjete = zavody.filter((x: any) => x.stav === 'Odjety');
  assert.ok(odjete.length >= 5, `odjetých zbylo jen ${odjete.length}`);
}]);

testyAsync.push(['procedura v tu chvíli ještě neběží — dá se spustit celá', async () => {
  // Deset minut do startu a procedura dlouhá pět: panel tedy nabízí
  // „Spustit startovní proceduru". Kdyby byl náskok kratší než procedura,
  // otevřela by se ukázka uprostřed odpočtu a o půlku věci by přišla.
  zapniUkazku();
  const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
  assert.ok(
    DO_STARTU_MIN > (z.delkaProceduryMin ?? 5),
    `náskok ${DO_STARTU_MIN} min není delší než procedura ${z.delkaProceduryMin} min`,
  );
}]);

testyAsync.push(['odjeté rozjížďky v ukázce zůstávají — jsou to ty různé stavy', async () => {
  // Kdyby se nachystaná rozjížďka napsala přes existující, zmizela by
  // z ukázky dokončená s výsledky a zůstala by jen ta jedna.
  zapniUkazku();
  const z = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo;
  assert.ok(z.rozjizdky.length > 1, 'v ukázce zbyla jediná rozjížďka');
  assert.ok(
    z.rozjizdky.some((r: any) => r.stav !== 'Planovana'),
    'žádná odjetá rozjížďka — ukázka ukáže jen prázdný začátek',
  );
}]);

testyAsync.push(['druhé zapnutí nachystá start znovu, ne další navíc', async () => {
  zapniUkazku();
  const prvni = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky.length;
  zapniUkazku();
  const druha = (await odpoved('/serie/2026-nanecisto/zavody/izolepa')).telo.rozjizdky.length;
  assert.equal(druha, prvni);
}]);

// --- a hlavně: nejde to ven doopravdy? --------------------------------

testyAsync.push(['v ukázce se `fetch` nezavolá ani jednou', async () => {
  // Statická kontrola níž hlídá, <b>kde</b> `fetch` v kódu je. Tahle
  // hlídá to podstatnější: že se za běhu nezavolá. Jsou to dvě různé
  // věci — nové volání přes `sit()` by prošlo obojí jen tehdy, když
  // ukázku respektuje.
  const puvodni = globalThis.fetch;
  let volani = 0;
  globalThis.fetch = (() => {
    volani += 1;
    return Promise.reject(new Error('v ukázce se nesmí volat fetch'));
  }) as typeof fetch;

  try {
    zapniUkazku();
    const api = await import('../src/lib/api.ts');
    const sit = await import('../src/lib/sit.ts');

    await api.nactiSerie();
    await api.nactiZavod('2026-nanecisto', 'izolepa');
    await api.nacti('/takova-cesta-neni');
    await sit.overSpojeni();
    await api.provedProceduru('2026-nanecisto', 'izolepa', 1, 'Odvolat').catch(() => {});

    assert.equal(volani, 0, `ukázka sáhla na síť ${volani}×`);
  } finally {
    globalThis.fetch = puvodni;
    vypniUkazku();
  }
}]);

testyAsync.push(['mimo ukázku se `fetch` naopak zavolá', async () => {
  // Bez tohohle by test výš prošel i tehdy, kdyby se ta volání nedělala
  // vůbec — měřil by ticho, ne odpojení.
  const puvodni = globalThis.fetch;
  let volani = 0;
  globalThis.fetch = (() => {
    volani += 1;
    return Promise.reject(new Error('v testu se nikam nechodí'));
  }) as typeof fetch;

  try {
    vypniUkazku();
    const api = await import('../src/lib/api.ts');
    await api.nactiSerie().catch(() => {});
    assert.ok(volani > 0, 'mimo ukázku se nevolalo nic — test výš nic nedokazuje');
  } finally {
    globalThis.fetch = puvodni;
  }
}]);

// --- a nakonec: nesahá appka na síť mimo šev? --------------------------

function soubory(korenr: string): string[] {
  return readdirSync(korenr).flatMap((j) => {
    const c = join(korenr, j);
    if (statSync(c).isDirectory()) return soubory(c);
    return c.endsWith('.ts') || c.endsWith('.tsx') ? [c] : [];
  });
}

zkus('fetch je jen v `lib/sit.ts` a v přihlašování', () => {
  // Ukázka slibuje, že se na server nejde vůbec. Ten slib drží jediný šev;
  // nový `fetch` jinde by ho tiše prorazil, a nepoznalo by se to, dokud by
  // někomu na vodě neodešla data z ukázky.
  const povolene = ['src/lib/sit.ts', 'src/lib/identita.ts'];
  // Cesta od souboru s testem, ne od adresáře, ze kterého se spustil.
  const koren = fileURLToPath(new URL('../src', import.meta.url));
  const hrisnici = soubory(koren)
    .filter((c) => /\bfetch\s*\(/.test(readFileSync(c, 'utf8')))
    .map((c) => c.replace(/\\/g, '/'))
    .filter((c) => !povolene.some((p) => c.endsWith(p)));
  assert.deepEqual(hrisnici, [], `fetch mimo šev: ${hrisnici.join(', ')}`);
});

testyAsync.push(['zrušení rozjížďky v ukázce doopravdy zruší', async () => {
  // <b>Proč to má test.</b> Ukázka obsluhovala `/procedura`, `/start`,
  // `/konec` a `/vysledky`, ale ne `/stav` — a `default` vracel prázdné
  // „OK". Rozhodčí tedy v ukázce vybral důvod zrušení a nestalo se nic
  // (Filip, 8. 11. 2026: *„vyberu důvod a potom se vlastně jakoby nic
  // nestane"*). Z obrazovky se to pozná špatně, protože appka hlásí
  // úspěch; pozná se to jedině tím, že rozjížďka zůstane plánovaná.
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde, 'ukázka nemá závod, na kterém by se dalo velet');
  const cesta = `/serie/${kde.serie}/zavody/${kde.zavod}`;

  const pred = (await odpoved(cesta)).telo;
  const cislo = pred.rozjizdky.find((r: any) => r.stav !== 'Zrusena')?.cislo;
  assert.ok(cislo, 'ukázka nemá rozjížďku, kterou by šlo zrušit');

  await odpoved(`/sprava${cesta.replace('/zavody/', '/vysledky/')}/rozjizdky/${cislo}/stav`, {
    method: 'POST',
    body: JSON.stringify({ stav: 'Eliminovano', duvod: 'Nedostatek větru' }),
  });

  const po = (await odpoved(cesta)).telo;
  assert.equal(
    po.rozjizdky.find((r: any) => r.cislo === cislo).stav,
    'Zrusena',
    'rozjížďka po zrušení není zrušená',
  );
  vypniUkazku();
}]);

testyAsync.push(['posun startu vezme s sebou i pohled posádky', async () => {
  // <b>Proč to má test.</b> `/lod/dnes` se skládá při zapnutí ukázky
  // a nemá v sobě `rozjizdky`, takže smyčka v `posunStartUkazky` ho
  // mine. Dokud přeskok uměl jen rozhodčí, nevadilo to; od 7. 11. 2026
  // ho má i posádka a bez posunu by obrazovky tvrdily každá něco jiného
  // o témž startu. Z obrazovky se to pozná špatně: oba časy vypadají
  // věrohodně, jen se liší.
  zapniUkazku();
  const pred = (await odpoved('/lod/dnes')).telo;
  assert.ok(pred.startV, 'ukázka nemá posádce co ukázat');
  // <b>Opsat, ne podržet.</b> Ukázka vrací tělo odkazem do svého stavu,
  // takže po posunu by `pred` ukazoval tutéž, už posunutou hodnotu —
  // a test by porovnával čas sám se sebou a prošel vždycky. Na tohle se
  // přišlo tím, že spadl: hlásil nulový posun i nad funkčním kódem.
  const predStart = String(pred.startV);

  const oS = 120;
  posunStartUkazky(oS);
  const po = (await odpoved('/lod/dnes')).telo;
  assert.equal(
    Date.parse(predStart) - Date.parse(po.startV),
    oS * 1000,
    'start posádky se neposunul o tolik, o kolik se posunul rozhodčímu',
  );
  // T−20 je odvozená hodnota, ne druhý údaj — musí se vézt s ním.
  assert.ok(po.nahravatOd, 'ukázka ztratila čas, odkdy se nahrává');
  assert.equal(
    Date.parse(po.startV) - Date.parse(po.nahravatOd),
    20 * 60_000,
    'odstup T−20 se posunem rozjel',
  );
  vypniUkazku();
}]);

zkus('ukázka vede na závod, kde je přihlášený jako organizátor', () => {
  // <b>Proč to má test.</b> Přepínač v kebabu posílá člověka na tuhle
  // cestu, a dokud vedla domů, bylo za ní jen logo. Kdyby se snímek
  // pořídil znovu nad závodem bez oprávnění, `kamVUkazce` vrátí `null`
  // a odkaz tiše spadne zpátky na posádku — tenhle test to zachytí dřív.
  vypniUkazku();
  assert.equal(kamVUkazce(), null, 'bez běžící ukázky nemá kam vést');

  zapniUkazku();
  const kam = kamVUkazce();
  assert.ok(kam, 'ukázka běží, ale nevede na žádný závod');
  assert.equal(typeof kam.serie, 'string');
  assert.equal(typeof kam.zavod, 'string');
  assert.ok(kam.serie.length > 0 && kam.zavod.length > 0);
  vypniUkazku();
});

testyAsync.push(['Jedeme do přístavu v ukázce ukončí den a vrátit ho jde', async () => {
  // <b>Proč to má test.</b> Neznámá cesta vrací v ukázce 200 {} a nic
  // nezmění — appka by hlásila úspěch a karta by se po odeslání vrátila
  // do „Pojede se další?“. Tatáž past jako dřív u zrušení.
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde, 'ukázka nemá závod');
  const cesta = `/serie/${kde.serie}/zavody/${kde.zavod}`;
  const sprava = `/sprava${cesta.replace('/zavody/', '/vysledky/')}`;

  const pred = (await odpoved(cesta)).telo;
  const cekajici = pred.rozjizdky.find((r: any) => r.stav === 'Planovana')?.cislo;
  assert.ok(cekajici, 'ukázka nemá rozjížďku, která čeká');

  const konec = await odpoved(`${sprava}/konec-dne`, {
    method: 'POST',
    body: JSON.stringify({ duvod: 'NedostatekVetru', regataKonci: false }),
  });
  assert.equal(konec.stav, 200);
  // Ukázka je jednodenní: konec dne v ní končí regatu.
  assert.equal(konec.telo.konec.regataKonci, true);
  assert.deepEqual(konec.telo.vyrazene, [cekajici]);

  const po = (await odpoved(cesta)).telo;
  assert.equal(po.konecDne?.duvod, 'NedostatekVetru');
  assert.equal(po.rozjizdky.find((r: any) => r.cislo === cekajici).stav, 'Zrusena');
  assert.equal((await odpoved('/lod/dnes')).telo.konecDne?.regataKonci, true, 'posádka konec dne nevidí');

  const vraceni = await odpoved(`${sprava}/konec-dne`, { method: 'DELETE' });
  assert.equal(vraceni.telo.vraceno, true);
  const zpet = (await odpoved(cesta)).telo;
  assert.equal(zpet.konecDne ?? null, null);
  assert.equal(zpet.rozjizdky.find((r: any) => r.cislo === cekajici).stav, 'Planovana');
  assert.equal((await odpoved('/lod/dnes')).telo.konecDne ?? null, null);
  vypniUkazku();
}]);

testyAsync.push(['Jedeme do přístavu v ukázce nepřejede běžící proceduru', async () => {
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde);
  const cesta = `/serie/${kde.serie}/zavody/${kde.zavod}`;
  const sprava = `/sprava${cesta.replace('/zavody/', '/vysledky/')}`;
  const cislo = (await odpoved(cesta)).telo.rozjizdky.find((r: any) => r.stav === 'Planovana')?.cislo;
  assert.ok(cislo);

  await odpoved(`${sprava}/rozjizdky/${cislo}/procedura`, {
    method: 'POST',
    body: JSON.stringify({ druh: 'Spustit', zapsanoV: new Date().toISOString() }),
  });
  const konec = await odpoved(`${sprava}/konec-dne`, { method: 'POST', body: JSON.stringify({}) });

  assert.equal(konec.stav, 400);
  assert.match(konec.telo.error, /procedura/);
  assert.equal((await odpoved(cesta)).telo.konecDne ?? null, null, 'konec dne se zapsal napůl');
  vypniUkazku();
}]);

testyAsync.push(['stavitel v ukázce: smazaný prvek zmizí a nový jde postavit na jeho místo', async () => {
  // Filip, video 10. 12. 2026: „Odebrat z trati", „Ano, smaž" — a brána
  // pořád stála. Ukázka smazání zahodila a odpověděla 200 {}.
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde);
  const trat = `/sprava/serie/${kde.serie}/zastavky/${kde.zavod}/trat`;
  const pred = [...((await odpoved(`${trat}/prvky`)).telo as any[])];
  const brana = pred.find((p) => p.typ === 'Brana') ?? pred[2];

  assert.equal((await odpoved(`${trat}/prvky/${brana.id}`, { method: 'DELETE' })).stav, 204);
  const po = (await odpoved(`${trat}/prvky`)).telo as any[];
  assert.equal(po.length, pred.length - 1);
  assert.ok(!po.some((p) => p.id === brana.id), 'brána po smazání pořád stojí');

  const postav = {
    method: 'POST',
    body: JSON.stringify({
      klic: '0b7d7c3e-0000-4000-8000-000000000001',
      typ: 'OtocnaBoje',
      strana: 'PoLeve',
      body: [{ nazev: 'nová bója', sirka: 49.51, delka: 14.17 }],
    }),
  };
  const novy = await odpoved(`${trat}/prvky/postav`, postav);
  assert.equal(novy.stav, 201);
  assert.equal((await odpoved(`${trat}/prvky/postav`, postav)).stav, 200, 'týž klíč postavil podruhé');
  const konec = (await odpoved(`${trat}/prvky`)).telo as any[];
  assert.equal(konec.length, pred.length);
  assert.equal(konec.at(-1).a.nazev, 'nová bója');

  // Přerovnání: nový prvek na místo smazané brány.
  const upr = await odpoved(`${trat}/prvky/${novy.telo.id}`, {
    method: 'PUT',
    body: JSON.stringify({ typ: 'OtocnaBoje', poradi: brana.poradi, bojeAId: novy.telo.a.id, strana: 'PoLeve' }),
  });
  assert.equal(upr.stav, 200);
  const serazene = (await odpoved(`${trat}/prvky`)).telo as any[];
  assert.equal(serazene.find((p) => p.poradi === brana.poradi)?.id, novy.telo.id);
  vypniUkazku();
}]);

testyAsync.push(['stavitel v ukázce: výměna brány za otočnou nechá pořadí a otevřený konec', async () => {
  // Filip, 11. 12. 2026: „Vyměnit za…" místo smazat → postavit → přerovnat.
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde);
  const trat = `/sprava/serie/${kde.serie}/zastavky/${kde.zavod}/trat`;
  const pred = [...((await odpoved(`${trat}/prvky`)).telo as any[])];
  const brana = pred.find((p) => p.typ === 'Brana');
  assert.ok(brana?.b, 'ukázka má mít bránu se dvěma konci');

  const vstup = vstupVymeny(brana, moznostiVymeny(brana).find((d) => d.volba.typ === 'OtocnaBoje')!, brana.b.id);
  const upr = await odpoved(`${trat}/prvky/${brana.id}`, { method: 'PUT', body: JSON.stringify(vstup) });
  assert.equal(upr.stav, 200);
  const po = ((await odpoved(`${trat}/prvky`)).telo as any[]).find((p) => p.id === brana.id);
  assert.equal(po.typ, 'OtocnaBoje');
  assert.equal(po.poradi, brana.poradi, 'výměna posunula prvek');
  assert.equal(po.a.id, brana.b.id, 'nezůstal konec, na který se člověk díval');
  assert.equal(po.b, null);
  if (vstup.nazevA) assert.equal(po.a.nazev, vstup.nazevA, 'značka se nepřejmenovala');
  assert.equal(((await odpoved(`${trat}/prvky`)).telo as any[]).length, pred.length);
  vypniUkazku();
}]);

testyAsync.push(['přesun bóje se v ukázce uloží, u přijaté trati ho odmítne', async () => {
  zapniUkazku();
  const regata = '/sprava/serie/2026-nanecisto/zastavky/izolepa';
  const pred = (await odpoved(`${regata}/trat/prvky`)).telo as any[];
  const id = pred.find((p) => !p.b).a.id;
  const kolikrat = (l: any[], b: number) => l.flatMap((p) => [p.a, p.b]).filter((k) => k?.id === b).length;
  const presun = { method: 'POST', body: JSON.stringify({ nahrazujeId: id, sirka: 49.5, delka: 14.2, zdroj: 'Mapa', nazev: 'x' }) };
  assert.equal((await odpoved(`${regata}/boje`, presun)).stav, 200);
  const po = (await odpoved(`${regata}/trat/prvky`)).telo as any[];
  const nova = (await odpoved(`${regata}/boje/${id}/klony`)).telo.novaId;
  assert.equal(kolikrat(po, id), 0, 'stará bóje v trati zůstala');
  // Bóje se dvěma průjezdy se posune v obou.
  assert.equal(kolikrat(po, nova), kolikrat(pred, id));
  assert.equal(po.find((p) => p.a.id === nova).a.sirka, 49.5);

  await odpoved(`${regata}/trat/prijeti`, { method: 'POST', body: '{}' });
  const zas = { method: 'POST', body: JSON.stringify({ nahrazujeId: nova, sirka: 49.6, delka: 14.2 }) };
  assert.equal((await odpoved(`${regata}/boje`, zas)).stav, 400);
  vypniUkazku();
}]);

testyAsync.push(['vyhlášený pokyn vidí rozhodčí i posádka a odvolat jde', async () => {
  zapniUkazku();
  const ukony = '/sprava/serie/2026-nanecisto/zastavky/izolepa/rozjizdky/4/ukony';
  const pred = (await odpoved('/lod/dnes')).telo.pokyny.length;
  await odpoved(ukony, {
    method: 'POST',
    body: JSON.stringify({ druh: 'Pokyn', prvek: null, poznamka: 'Vesty', vlajkaY: true, rozsah: 'Den' }),
  });
  const [u] = (await odpoved(ukony)).telo as any[];
  assert.equal(u.poznamka, 'Vesty');
  assert.equal(u.vlajka, 'Y');
  const posadka = (await odpoved('/lod/dnes')).telo.pokyny;
  assert.equal(posadka.length, pred + 1);
  assert.equal(posadka.at(-1).veta, 'Vesty');
  assert.equal(posadka.at(-1).naCelyDen, true);

  await odpoved(`${ukony}/${u.id}`, { method: 'DELETE' });
  assert.equal(((await odpoved(ukony)).telo as any[]).length, 0);
  await odpoved(ukony, { method: 'POST', body: JSON.stringify({ druh: 'Pokyn', prvek: null, vlajkaY: true }) });
  const [y] = (await odpoved(ukony)).telo as any[];
  assert.match(y.poznamka, /vesty/, 'samotná vlajka Y je bez věty');
  await odpoved(`${ukony}/${y.id}`, { method: 'DELETE' });
  assert.equal((await odpoved('/lod/dnes')).telo.pokyny.length, pred);
  vypniUkazku();
}]);

void (async () => {
  for (const [nazev, f] of testyAsync) {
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

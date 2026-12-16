/**
 * Fronta úkonů startu (`fronta-startu.ts`).
 *
 * Měří se to, co u stolu nikdo nezkusí a na vodě se to nedá zopakovat:
 * že <b>odpočet běží dřív, než o něm server ví</b>, že se podržený úkon
 * počítá od stisku a ne od doručení, a od ST5 (14. 12. 2026) hlavně to,
 * že <b>druhý úkon bez signálu nepřepíše první</b>, odklad s časem jde
 * jedním tělem a vypršelé přihlášení se nehlásí jako „bez signálu".
 *
 * Tatáž pravidla hlídá na druhé straně `ProceduraTests` v API — kdyby se
 * rozešla, odpočet v telefonu a čas v databázi by si přestaly odpovídat.
 */
import assert from 'node:assert/strict';

import { OdmitnutoServerem } from '../src/lib/api.ts';
import {
  cekajiciUkony,
  procNeodeslano,
  sCekajicimi,
  startZUkonu,
  vyprazdniFrontu,
  zahodRozjizdku,
  zaradUkon,
  zkraceniSFrontou,
  type UkonStartuVeFronte,
} from '../src/lib/fronta-startu.ts';
import { cekajici, hotovo } from '../src/lib/outbox.ts';
import { NEJDELSI_JIZDA_S, stavStartu, type RozjizdkaProOdpocet } from '../src/lib/start.ts';

let prosly = 0;
const testy: [string, () => void | Promise<void>][] = [];
const zkus = (nazev: string, f: () => void | Promise<void>) => testy.push([nazev, f]);

/** Prázdná fronta před každým testem — databáze je jedna na proces. */
function vyprazdni() {
  for (const u of cekajici()) hotovo(u.id);
}

/** 15. 5. 2027, 11:55:00 UTC — pět minut před startem ve 12:00. */
const STISK = Date.parse('2027-05-15T11:55:00Z');
const DELKA_S = 5 * 60;
const SERIE = '2027';
const ZAVOD = 'jarni-vitr';

const ukon = (
  druh: UkonStartuVeFronte['druh'],
  kdy = STISK,
  dalsi: Partial<UkonStartuVeFronte> = {},
): UkonStartuVeFronte => ({ serie: SERIE, zavod: ZAVOD, cislo: 2, druh, kdy, ...dalsi });

/** Odmítnutí v tom tvaru, jaký vyhazuje klient API. */
const odmitnuti = (stav: number, duvod: string) => new OdmitnutoServerem(stav, duvod, '/x');

/* ---------- převzetí velení (ST3) ---------- */

zkus('převzetí jde před úkony, které po něm zástupce klepl, a odpočtem nehne', async () => {
  const rozjizdky = [{ cislo: 2, stav: 'Planovana', startV: null }] as RozjizdkaProOdpocet[];
  const prevzeti = ukon('Prevzeti', STISK, { cislo: 0 });
  assert.deepEqual(sCekajicimi(rozjizdky, [prevzeti], DELKA_S), rozjizdky);

  zaradUkon(prevzeti);
  zaradUkon(ukon('Odlozit', STISK + 5000));
  const odeslane: string[] = [];
  // Velitel se mezitím ozval: odmítnuté převzetí úkon rozjížďky nezahodí,
  // o tom rozhodne server sám.
  const v = await vyprazdniFrontu(SERIE, ZAVOD, async (u) => {
    odeslane.push(u.druh);
    if (u.druh === 'Prevzeti') throw odmitnuti(400, 'Velí Miloš: jeho telefon se ozývá.');
  }, STISK + 10_000);
  assert.deepEqual(odeslane, ['Prevzeti', 'Odlozit']);
  assert.deepEqual(v.odmitnuto, ['Velí Miloš: jeho telefon se ozývá.']);
});

/* ---------- pravidla času ---------- */

zkus('spuštění dá start o celou proceduru dál', () => {
  assert.equal(startZUkonu('Spustit', STISK, DELKA_S), '2027-05-15T12:00:00.000Z');
  // Délka je vlastnost regaty, ne konstanta (ZPJ 26 má u pětky hvězdičku).
  assert.equal(startZUkonu('Spustit', STISK, 10 * 60), '2027-05-15T12:05:00.000Z');
});

zkus('odložení bez času nechává čas volný, s časem dá ten čas', () => {
  // ZPJ 27.3: nový čas se nedopočítává, volí ho startér.
  assert.equal(startZUkonu('Odlozit', STISK, DELKA_S), null);
  assert.equal(
    startZUkonu('Odlozit', STISK, DELKA_S, '2027-05-15T12:30:00.000Z'),
    '2027-05-15T12:30:00.000Z',
  );
});

zkus('odvolání samo žádný čas nedává', () => {
  // ZPJ 29.2 měří minutu od **svěšení** opakovače.
  assert.equal(startZUkonu('Odvolat', STISK, DELKA_S), null);
  // Ani když by k němu omylem přišel čas: ten patří jen odkladu.
  assert.equal(startZUkonu('Odvolat', STISK, DELKA_S, '2027-05-15T12:30:00.000Z'), null);
});

zkus('svěšený opakovač přidá minutu z pravidla 29.2', () => {
  assert.equal(startZUkonu('OpakovacDolu', STISK, DELKA_S), '2027-05-15T12:01:00.000Z');
  assert.equal(startZUkonu('OpakovacDolu', STISK, 10 * 60), '2027-05-15T12:06:00.000Z');
});

/* ---------- co ukazuje odpočet ---------- */

zkus('odpočet běží dřív, než o něm server ví', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [{ cislo: 2, startV: null, stav: 'Planovana' }];
  const stav = stavStartu(sCekajicimi(zeServeru, [ukon('Spustit')], DELKA_S), STISK + 60_000, DELKA_S);
  assert.deepEqual(stav, {
    druh: 'procedura',
    cislo: 2,
    startV: '2027-05-15T12:00:00.000Z',
    doStartuS: 4 * 60,
  });
});

zkus('odvolaná rozjížďka přestane jet hned, ne až to potvrdí server', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [
    { cislo: 2, startV: '2027-05-15T11:40:00Z', stav: 'Probiha' },
  ];
  const po = (vterin: number) =>
    stavStartu(sCekajicimi(zeServeru, [ukon('Odvolat')], DELKA_S), STISK + vterin * 1000, DELKA_S);
  assert.equal(po(30)?.druh, 'opakovac');
  assert.equal(po(600)?.druh, 'opakovac');
  const s = po(42);
  assert.equal(s?.druh === 'opakovac' ? s.visiS : null, 42);
});

zkus('odvolání a svěšení bez signálu: obojí se drží a odpočet jede od svěšení', () => {
  // Dřív jeden soubor: svěšení odvolání přepsalo a server ho doháněl.
  const zeServeru: RozjizdkaProOdpocet[] = [
    { cislo: 2, startV: '2027-05-15T11:40:00Z', stav: 'Probiha' },
  ];
  const fronta = [ukon('Odvolat'), ukon('OpakovacDolu', STISK + 120_000)];
  const po = (vterin: number) =>
    stavStartu(sCekajicimi(zeServeru, fronta, DELKA_S), STISK + vterin * 1000, DELKA_S);
  // Půl minuty po svěšení se čeká na vyzývací znamení (ZPJ 29.2).
  assert.equal(po(150)?.druh, 'ceka');
  assert.equal(po(210)?.druh, 'procedura');
});

zkus('odklad s časem ukáže nový čas hned, bez serveru', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [
    { cislo: 2, startV: '2027-05-15T12:00:00Z', stav: 'Planovana' },
  ];
  const s = sCekajicimi(
    zeServeru,
    [ukon('Odlozit', STISK, { startV: '2027-05-15T12:30:00.000Z' })],
    DELKA_S,
  );
  assert.equal(s[0].startV, '2027-05-15T12:30:00.000Z');
});

zkus('čas z rozpravy se dosadí, ohlášení startu ne', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [{ cislo: 2, startV: null, stav: 'Planovana' }];
  const s = sCekajicimi(zeServeru, [ukon('Cas', STISK, { startV: '2027-05-15T13:00:00.000Z' })], DELKA_S);
  assert.equal(s[0].startV, '2027-05-15T13:00:00.000Z');
  assert.equal(s[0].stav, 'Planovana');

  // Ohlášení drží panel sám (`odstartovano`); dosadit ho jako „jede" by
  // změnilo, co obrazovka ukazuje.
  const r = sCekajicimi(zeServeru, [ukon('Ohlaseni', STISK, { startV: '2027-05-15T12:00:00.000Z' })], DELKA_S);
  assert.deepEqual(r, zeServeru);
});

zkus('ostatní rozjížďky zůstanou, jak je poslal server', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [
    { cislo: 1, startV: '2027-05-15T10:00:00Z', stav: 'Dokoncena' },
    { cislo: 2, startV: null, stav: 'Planovana' },
  ];
  const s = sCekajicimi(zeServeru, [ukon('Spustit')], DELKA_S);
  assert.deepEqual(s[0], zeServeru[0]);
  assert.equal(s[1].startV, '2027-05-15T12:00:00.000Z');
});

zkus('bez čekajících úkonů se nic nedosazuje', () => {
  const zeServeru: RozjizdkaProOdpocet[] = [{ cislo: 2, startV: null, stav: 'Planovana' }];
  assert.equal(sCekajicimi(zeServeru, [], DELKA_S), zeServeru);
});

/* ---------- fronta ---------- */

zkus('druhý úkon bez signálu první nepřepíše', () => {
  vyprazdni();
  zaradUkon(ukon('Odvolat'));
  zaradUkon(ukon('OpakovacDolu', STISK + 60_000));
  assert.deepEqual(
    cekajiciUkony(SERIE, ZAVOD, STISK + 90_000).map((u) => u.druh),
    ['Odvolat', 'OpakovacDolu'],
  );
});

zkus('úkon z jiné regaty se nečte', () => {
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  assert.equal(cekajiciUkony(SERIE, 'podzimni-vitr', STISK).length, 0);
  assert.equal(cekajiciUkony('2026', ZAVOD, STISK).length, 0);
});

zkus('příliš starý úkon se z fronty zahodí', () => {
  // Server bere čas z telefonu jen v okně kolem svého; starší úkon by
  // zapsal vlastním časem a z podrženého startu by byl start při doručení.
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  assert.equal(cekajiciUkony(SERIE, ZAVOD, STISK + 3600_000).length, 1);
  assert.equal(cekajiciUkony(SERIE, ZAVOD, STISK + NEJDELSI_JIZDA_S * 1000 + 1000).length, 0);
  assert.equal(cekajici().length, 0);
});

zkus('totéž ohlášení startu dvakrát je jedno', () => {
  vyprazdni();
  const startV = '2027-05-15T12:00:00.000Z';
  zaradUkon(ukon('Ohlaseni', STISK + 300_000, { startV }));
  zaradUkon(ukon('Ohlaseni', STISK + 305_000, { startV }));
  assert.equal(cekajiciUkony(SERIE, ZAVOD, STISK + 310_000).length, 1);
});

zkus('fronta odchází v pořadí klepnutí a odklad nese nový čas v témže těle', async () => {
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  zaradUkon(ukon('Odlozit', STISK + 60_000, { startV: '2027-05-15T12:30:00.000Z' }));
  const poslano: UkonStartuVeFronte[] = [];
  const v = await vyprazdniFrontu(SERIE, ZAVOD, async (u) => void poslano.push(u), STISK + 90_000);
  assert.equal(v.odeslano, 2);
  assert.equal(v.stoji, null);
  assert.deepEqual(poslano.map((u) => u.druh), ['Spustit', 'Odlozit']);
  assert.equal(poslano[1].startV, '2027-05-15T12:30:00.000Z');
  assert.equal(cekajici().length, 0);
});

zkus('bez signálu se zastaví a nic za sebou nepustí', async () => {
  vyprazdni();
  zaradUkon(ukon('Odvolat'));
  zaradUkon(ukon('OpakovacDolu', STISK + 60_000));
  const poslano: string[] = [];
  const v = await vyprazdniFrontu(
    SERIE,
    ZAVOD,
    async (u) => {
      poslano.push(u.druh);
      throw new TypeError('Network request failed');
    },
    STISK + 90_000,
  );
  assert.equal(v.stoji, 'sit');
  // Svěšení před odvoláním by server odmítl — proto se nezkouší.
  assert.deepEqual(poslano, ['Odvolat']);
  assert.equal(cekajiciUkony(SERIE, ZAVOD, STISK + 90_000).length, 2);
});

zkus('vypršelé přihlášení se hlásí jako přihlášení, ne jako signál', async () => {
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  // `posliZaSebe` vrací u 401 `null` a klient z toho dělá `neprihlasen`.
  const v = await vyprazdniFrontu(
    SERIE,
    ZAVOD,
    async () => {
      throw new Error('neprihlasen');
    },
    STISK + 10_000,
  );
  assert.equal(v.stoji, 'prihlaseni');
  // Úkon se neztratí: po přihlášení odejde.
  assert.equal(cekajiciUkony(SERIE, ZAVOD, STISK + 10_000).length, 1);
  assert.equal(cekajici()[0].potiz, 'Přihlášení vypršelo — přihlas se znovu.');

  assert.equal(procNeodeslano(odmitnuti(401, 'x')), 'prihlaseni');
});

zkus('co je věta pravidla a co okolnost', () => {
  assert.equal(procNeodeslano(odmitnuti(400, 'x')), 'odmitnuto');
  assert.equal(procNeodeslano(odmitnuti(403, 'x')), 'odmitnuto');
  assert.equal(procNeodeslano(odmitnuti(409, 'x')), 'odmitnuto');
  // Při nasazení vrací proxy 404 nebo 5xx — to se zkusí znovu.
  assert.equal(procNeodeslano(odmitnuti(404, 'x')), 'sit');
  assert.equal(procNeodeslano(odmitnuti(502, 'x')), 'sit');
  assert.equal(procNeodeslano(new TypeError('Network request failed')), 'sit');
});

zkus('odmítnutý úkon vezme s sebou úkony téže rozjížďky, jiné jdou dál', async () => {
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  zaradUkon(ukon('Ohlaseni', STISK + 300_000, { startV: '2027-05-15T12:00:00.000Z' }));
  zaradUkon(ukon('Spustit', STISK + 400_000, { cislo: 3 }));
  const poslano: string[] = [];
  const v = await vyprazdniFrontu(
    SERIE,
    ZAVOD,
    async (u) => {
      poslano.push(`${u.cislo}${u.druh}`);
      if (u.cislo === 2) throw odmitnuti(400, 'Startovní procedura už běží.');
    },
    STISK + 500_000,
  );
  // Ohlášení po odmítnutém spuštění by rozjelo rozjížďku časem, který
  // server nedal — neposílá se.
  assert.deepEqual(poslano, ['2Spustit', '3Spustit']);
  assert.deepEqual(v.odmitnuto, ['Startovní procedura už běží.']);
  assert.equal(v.odeslano, 1);
  assert.equal(cekajici().length, 0);
});

zkus('zrušená rozjížďka zahodí, co u ní čeká', () => {
  vyprazdni();
  zaradUkon(ukon('Spustit'));
  zaradUkon(ukon('Spustit', STISK + 1000, { cislo: 3 }));
  zahodRozjizdku(SERIE, ZAVOD, 2);
  assert.deepEqual(cekajiciUkony(SERIE, ZAVOD, STISK + 2000).map((u) => u.cislo), [3]);
});

/* ---------- zkrácení dráhy (ST6) ---------- */

zkus('zkrácení bez signálu přesune cíl hned a hlásí, že čeká', () => {
  const fronta = [ukon('Zkratit', STISK, { trat: 7, prvek: 41 })];
  assert.deepEqual(zkraceniSFrontou(null, 7, fronta), { prvek: 41, ceka: true });
  // Cizí trať se nepočítá.
  assert.deepEqual(zkraceniSFrontou(null, 8, fronta), { prvek: null, ceka: false });
  // Zrušení za ním vyhrává — poslední klepnutí platí.
  const zpet = [...fronta, ukon('ZrusitZkraceni', STISK + 1000, { trat: 7 })];
  assert.deepEqual(zkraceniSFrontou(null, 7, zpet), { prvek: null, ceka: true });
  // Bez fronty platí server.
  assert.deepEqual(zkraceniSFrontou(41, 7, []), { prvek: 41, ceka: false });
});

zkus('zkrácení nesahá na odpočet', () => {
  const r: RozjizdkaProOdpocet = {
    cislo: 2, stav: 'Probiha', startV: '2027-05-15T11:00:00Z', opakovacOd: null,
  } as RozjizdkaProOdpocet;
  const [po] = sCekajicimi([r], [ukon('Zkratit', STISK, { trat: 7, prvek: 41 })], DELKA_S);
  assert.equal(po.stav, 'Probiha');
  assert.equal(po.startV, '2027-05-15T11:00:00Z');
});

zkus('zkrácení jde frontou s časem klepnutí, za úkony před ním', async () => {
  vyprazdni();
  zaradUkon(ukon('Zkratit', STISK, { trat: 7, prvek: 41 }));
  zaradUkon(ukon('ZrusitZkraceni', STISK + 1000, { trat: 7 }));
  const poslano: UkonStartuVeFronte[] = [];
  const v = await vyprazdniFrontu(SERIE, ZAVOD, async (u) => void poslano.push(u), STISK + 2000);
  assert.equal(v.odeslano, 2);
  assert.deepEqual(poslano.map((u) => [u.druh, u.kdy, u.prvek]), [
    ['Zkratit', STISK, 41],
    ['ZrusitZkraceni', STISK + 1000, undefined],
  ]);
});

zkus('dvě obrazovky naráz nepošlou tentýž úkon dvakrát', async () => {
  vyprazdni();
  zaradUkon(ukon('Zkratit', STISK, { trat: 7, prvek: 41 }));
  const poslano: string[] = [];
  let pust = () => {};
  const brana = new Promise<void>((r) => (pust = r));
  const pomaly = async (u: UkonStartuVeFronte) => {
    await brana;
    poslano.push(u.druh);
  };
  const prvni = vyprazdniFrontu(SERIE, ZAVOD, pomaly, STISK + 1000);
  const druhy = await vyprazdniFrontu(SERIE, ZAVOD, pomaly, STISK + 1000);
  pust();
  await prvni;
  assert.equal(druhy.odeslano, 0);
  assert.deepEqual(poslano, ['Zkratit']);
});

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

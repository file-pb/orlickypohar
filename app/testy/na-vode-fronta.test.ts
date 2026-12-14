/**
 * Vzít zpět a odčinění z pruhu (`na-vode-fronta.ts`, Z5) proti ukázce —
 * od klepnutí přes frontu po záznam. Hlídá hlavně to, kvůli čemu Z5 je:
 * vzetí zpět je záznam (úkon v seznamu zůstane s časem), a omyl (vzat
 * zpět) se nesmí slít s nápravou (odčiněno).
 */
import assert from 'node:assert/strict';

import { nactiNavrhyStartu, nactiPredcasneStarty, nactiTresty, ulozTrest, zapisPredcasnyStart } from '../src/lib/api.ts';
import {
  cekajiciNaVode,
  klicUkonu,
  navrhyDoPanelu,
  posliNaVode,
  predcasneDoPruhu,
  trestyDoPruhu,
  zaradNaVode,
} from '../src/lib/na-vode-fronta.ts';
import { cekajici, zahod } from '../src/lib/outbox.ts';
import { kamVUkazce, ukazkaJakoPomocnik, ukazkaOdpovez, vypniUkazku, zapniUkazku } from '../src/lib/ukazka.ts';

let prosly = 0;
const testy: [string, () => Promise<void>][] = [];

async function ukazka() {
  zapniUkazku();
  const kde = kamVUkazce();
  assert.ok(kde, 'ukázka nemá závod');
  const detail = await (await ukazkaOdpovez(`/serie/${kde.serie}/zavody/${kde.zavod}`)).json() as {
    rozjizdky: { cislo: number; stav: string }[];
  };
  const cislo = detail.rozjizdky.find((r) => r.stav === 'Planovana' || r.stav === 'Probiha')?.cislo;
  assert.ok(cislo, 'ukázka nemá rozjížďku');
  const zapis = await (await ukazkaOdpovez(`/sprava/serie/${kde.serie}/vysledky/${kde.zavod}/rozjizdky/${cislo}`)).json() as {
    lode: { prihlaskaId: number }[];
  };
  return { ...kde, cislo, lode: zapis.lode.map((l) => l.prihlaskaId) };
}

const vyprazdni = () => {
  for (const u of cekajici('na-vode')) zahod(u.id);
};

testy.push(['omyl a odčinění zůstanou v záznamu jako dvě různé věci', async () => {
  const k = await ukazka();
  const [luna, far] = k.lode;
  assert.ok(luna && far, 'v ukázce chybí dvě lodě');

  await zapisPredcasnyStart(k.serie, k.zavod, k.cislo, luna);
  const ocsFar = await zapisPredcasnyStart(k.serie, k.zavod, k.cislo, far);

  // Luna se vrátila, FAR STAR dostala OCS omylem — obojí bez signálu.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'odcineni', prihlaska: luna });
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'ocsZpet', ukon: ocsFar.id });
  assert.equal(cekajiciNaVode(k.serie, k.zavod, k.cislo).length, 2);

  // Pruh je ukáže hned, s tím, že čekají.
  const predtim = await nactiPredcasneStarty(k.serie, k.zavod, k.cislo);
  const pruh = predcasneDoPruhu(predtim ?? [], cekajiciNaVode(k.serie, k.zavod, k.cislo));
  assert.deepEqual(pruh.map((p) => [p.prihlaskaId, p.stav, p.ceka]), [[luna, 'odcinila', true]]);

  const v = await posliNaVode();
  assert.equal(v.co, 'odeslano');
  assert.equal(cekajiciNaVode(k.serie, k.zavod).length, 0);

  const zaznam = (await nactiPredcasneStarty(k.serie, k.zavod, k.cislo)) ?? [];
  const lunin = zaznam.filter((u) => u.prihlaskaId === luna);
  assert.deepEqual(lunin.map((u) => [u.druh, u.vzatoZpetV]), [['Ocs', null], ['Odcineni', null]]);
  const farStar = zaznam.filter((u) => u.prihlaskaId === far);
  assert.equal(farStar.length, 1);
  assert.equal(farStar[0].druh, 'Ocs');
  assert.ok(farStar[0].vzatoZpetV, 'vzetí zpět nemá čas');
  vypniUkazku();
}]);

// <b>Přes čáru</b> (ST9): v pruhu jako výstraha, vrácení nad ní je
// „vrátila se", a zápis z procedury, která se odložila, neplatí.
testy.push(['přes čáru: výstraha, vrátila se a stará procedura neplatí', async () => {
  const u = (id: number, prihlaskaId: number, druh: 'Ocs' | 'Odcineni' | 'PresCaru', kdyV: string) => ({
    id, prihlaskaId, lod: `L${prihlaskaId}`, druh, kdyV, vzatoZpetV: null, klic: null,
  });
  const od = Date.parse('2027-05-15T11:58:00Z');
  const pruh = predcasneDoPruhu(
    [
      u(1, 10, 'PresCaru', '2027-05-15T11:59:00Z'),
      u(2, 20, 'PresCaru', '2027-05-15T11:59:10Z'),
      u(3, 20, 'Odcineni', '2027-05-15T11:59:40Z'),
      // Z procedury, která se odložila: neplatí.
      u(4, 30, 'PresCaru', '2027-05-15T11:40:00Z'),
    ],
    [],
    od,
  );
  assert.deepEqual(pruh.map((p) => [p.prihlaskaId, p.stav]), [[10, 'presCaru'], [20, 'vratilaSe']]);

  // Přes čáru, které čeká ve frontě, se ukáže hned.
  const ceka = predcasneDoPruhu([], [{
    id: 1, co: 'presCaru', klic: 'k1', prihlaska: 40, lod: 'L40',
    serie: 's', zavod: 'z', cislo: 1, kdy: '2027-05-15T11:59:30Z',
  }], od);
  assert.deepEqual(ceka.map((p) => [p.prihlaskaId, p.stav, p.ceka]), [[40, 'presCaru', true]]);
}]);

testy.push(['vzatý zpět trest zmizí z pruhu, v seznamu zůstane s časem', async () => {
  const k = await ukazka();
  await ulozTrest(k.serie, k.zavod, k.cislo, k.lode[0], 'Otacka720');
  const tresty = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  const novy = tresty.at(-1);
  assert.ok(novy);

  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trestZpet', trest: novy.id });
  // Dvojí klepnutí nic nepřidá.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trestZpet', trest: novy.id });
  assert.equal(cekajiciNaVode(k.serie, k.zavod, k.cislo).length, 1);
  assert.ok(!trestyDoPruhu(tresty, cekajiciNaVode(k.serie, k.zavod, k.cislo))?.some((t) => t.id === novy.id),
    'čekající vzetí zpět nechalo trest v pruhu');

  assert.equal((await posliNaVode()).co, 'odeslano');
  const po = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  const ten = po.find((t) => t.id === novy.id);
  assert.ok(ten, 'vzatý zpět trest ze seznamu zmizel — vzetí zpět je záznam, ne smazání');
  assert.ok(ten.vzatoZpetV);
  assert.ok(!trestyDoPruhu(po, [])?.some((t) => t.id === novy.id));
  vypniUkazku();
}]);

testy.push(['vykonání jedním klepnutím jde vrátit a trest se vrátí do pruhu', async () => {
  const k = await ukazka();
  vyprazdni();
  await ulozTrest(k.serie, k.zavod, k.cislo, k.lode[0], 'Otacka360');
  const tresty = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  const novy = tresty.at(-1);
  assert.ok(novy);
  const vPruhu = (ceka: ReturnType<typeof cekajiciNaVode>, z = tresty) =>
    Boolean(trestyDoPruhu(z, ceka)?.some((t) => t.id === novy.id && t.vykonanoV === null));

  // Klepnutí: vykonáno, bez signálu — pruh ho schová hned.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'vykonano', trest: novy.id }, 1000);
  assert.ok(!vPruhu(cekajiciNaVode(k.serie, k.zavod, k.cislo)), 'čekající vykonání nechalo trest v pruhu');
  // Vrátit: platí poslední klepnutí, trest je zpátky.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'vykonanoZpet', trest: novy.id }, 2000);
  assert.equal(cekajiciNaVode(k.serie, k.zavod, k.cislo).length, 2);
  assert.ok(vPruhu(cekajiciNaVode(k.serie, k.zavod, k.cislo)), 'po Vrátit trest v pruhu chybí');

  // Odejde v pořadí klepnutí; trest zase platí.
  assert.equal((await posliNaVode()).co, 'odeslano');
  const po = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  assert.ok(vPruhu([], po), 'po odeslání Vrátit trest v pruhu chybí');

  // Loď ho pak opravdu odkrouží — znovu klepnutí, znovu pryč.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'vykonano', trest: novy.id }, 3000);
  assert.equal((await posliNaVode()).co, 'odeslano');
  const nakonec = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  assert.ok(!vPruhu([], nakonec), 'odkroužený trest zůstal v pruhu');
  vypniUkazku();
}]);

testy.push(['odmítnuté odčinění se z fronty vyhodí a vrátí větu', async () => {
  const k = await ukazka();
  vyprazdni();
  // Loď bez OCS: server (i ukázka) odčinění odmítne.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'odcineni', prihlaska: k.lode[2] ?? k.lode[0] });
  const v = await posliNaVode();
  assert.equal(v.co, 'odmitnuto');
  if (v.co === 'odmitnuto') assert.match(v.proc, /OCS nemá/);
  assert.equal(cekajici('na-vode').length, 0);
  vypniUkazku();
}]);

testy.push(['trest bez signálu je v pruhu hned a jde vzít zpět dřív, než odejde', async () => {
  const k = await ukazka();
  vyprazdni();
  const predtim = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  const klic = klicUkonu();

  // Klepnutí na lodi, signál není: trest čeká ve frontě a pruh ho ukáže.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trest', klic, prihlaska: k.lode[0], lod: 'LUNA', druh: 'Otacka720' }, 1000);
  const pruh = trestyDoPruhu(predtim, cekajiciNaVode(k.serie, k.zavod, k.cislo)) ?? [];
  const cekajici = pruh.find((x) => x.id === klic);
  assert.ok(cekajici, 'čekající trest v pruhu chybí');
  assert.equal(cekajici.ceka, true);

  // Omyl: Vzít zpět ještě bez signálu, odkazem na klíč.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trestZpet', trest: klic }, 2000);
  assert.ok(!trestyDoPruhu(predtim, cekajiciNaVode(k.serie, k.zavod, k.cislo))?.some((x) => x.id === klic),
    'čekající vzetí zpět nechalo trest v pruhu');

  // Signál: odejde trest, pak jeho vzetí zpět — a v záznamu je obojí.
  assert.equal((await posliNaVode()).co, 'odeslano');
  const po = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  const ten = po.find((x) => x.klic === klic);
  assert.ok(ten, 'trest z fronty na serveru chybí');
  assert.equal(ten.ulozenoV, new Date(1000).toISOString(), 'trest nemá čas klepnutí');
  assert.equal(ten.vzatoZpetV, new Date(2000).toISOString(), 'vzetí zpět nemá čas klepnutí');
  assert.equal(po.length, predtim.length + 1);
  vypniUkazku();
}]);

testy.push(['opakované odeslání trestu ho nezdvojí', async () => {
  const k = await ukazka();
  vyprazdni();
  const klic = klicUkonu();
  const predtim = ((await nactiTresty(k.serie, k.zavod, k.cislo)) ?? []).length;
  // Odpověď zapadla: telefon pošle týž trest znovu.
  await ulozTrest(k.serie, k.zavod, k.cislo, k.lode[1] ?? k.lode[0], 'Otacka360', new Date(5000).toISOString(), klic);
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trest', klic, prihlaska: k.lode[1] ?? k.lode[0], lod: 'X', druh: 'Otacka360' }, 5000);
  // Server ho už má: pruh ho podruhé neukáže.
  const naServeru = (await nactiTresty(k.serie, k.zavod, k.cislo)) ?? [];
  assert.equal(trestyDoPruhu(naServeru, cekajiciNaVode(k.serie, k.zavod, k.cislo))?.filter((x) => x.klic === klic).length, 1);
  assert.equal((await posliNaVode()).co, 'odeslano');
  assert.equal(((await nactiTresty(k.serie, k.zavod, k.cislo)) ?? []).length, predtim + 1);
  vypniUkazku();
}]);

testy.push(['OCS bez signálu jde odčinit, odejde v pořadí klepnutí', async () => {
  const k = await ukazka();
  vyprazdni();
  const luna = k.lode[0];
  const klic = klicUkonu();
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'ocs', klic, prihlaska: luna, lod: 'LUNA' }, 1000);
  const predtim = (await nactiPredcasneStarty(k.serie, k.zavod, k.cislo)) ?? [];
  const pruh = predcasneDoPruhu(predtim, cekajiciNaVode(k.serie, k.zavod, k.cislo));
  const radek = pruh.find((p) => p.prihlaskaId === luna);
  assert.deepEqual(radek && [radek.ukon, radek.stav, radek.ceka], [klic, 'ocs', true]);

  // Loď se vrátila za čáru, pořád bez signálu.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'odcineni', prihlaska: luna }, 2000);
  assert.equal(predcasneDoPruhu(predtim, cekajiciNaVode(k.serie, k.zavod, k.cislo))
    .find((p) => p.prihlaskaId === luna)?.stav, 'odcinila');

  assert.equal((await posliNaVode()).co, 'odeslano');
  const zaznam = ((await nactiPredcasneStarty(k.serie, k.zavod, k.cislo)) ?? []).filter((u) => u.prihlaskaId === luna);
  assert.deepEqual(zaznam.slice(-2).map((u) => u.druh), ['Ocs', 'Odcineni']);
  vypniUkazku();
}]);

testy.push(['úkon u trestu, jehož založení server odmítl, z fronty zmizí', async () => {
  const k = await ukazka();
  vyprazdni();
  const klic = klicUkonu();
  // Vzetí zpět se odkazuje na klíč, který server nikdy nedostal.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'trestZpet', trest: klic });
  assert.equal((await posliNaVode()).co, 'odeslano');
  assert.equal(cekajici('na-vode').length, 0);
  vypniUkazku();
}]);

// <b>Pomocník navrhuje, velitel vybírá</b> (ST10). Dřív server pomocníkovi
// přes čáru odmítl 403 a fronta úkon zahodila; teď jde jako návrh.
testy.push(['pomocník: odmítnuté přes čáru jde jako návrh, velitel vezme nebo nechá', async () => {
  const k = await ukazka();
  vyprazdni();
  const [joy, , luna] = k.lode;
  assert.ok(joy && luna, 'v ukázce chybí lodě');
  ukazkaJakoPomocnik(true);

  const presCaru = klicUkonu();
  const dotek = klicUkonu();
  // Starší appka zařadila pomocníkovi přímo „přes čáru"; server odpoví 403.
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'presCaru', klic: presCaru, prihlaska: joy, lod: 'JOY' }, 1000);
  zaradNaVode(k.serie, k.zavod, k.cislo,
    { co: 'navrh', klic: dotek, prihlaska: luna, lod: 'LUNA', druh: 'Dotek', prvek: 'startovní bóje' }, 2000);

  // Moje zápisy ukážou návrh hned, i bez signálu.
  const hned = navrhyDoPanelu([], cekajiciNaVode(k.serie, k.zavod, k.cislo), 'Honza');
  assert.deepEqual(hned.map((n) => [n.klic, n.muj, n.stav, n.odesila]), [[dotek, true, 'Ceka', true]]);

  assert.equal((await posliNaVode()).co, 'odeslano');
  let navrhy = (await nactiNavrhyStartu(k.serie, k.zavod, k.cislo)) ?? [];
  assert.deepEqual(navrhy.map((n) => [n.klic, n.co, n.stav]), [[presCaru, 'PresCaru', 'Ceka'], [dotek, 'Dotek', 'Ceka']]);
  assert.equal(navrhy[1].prvek, 'startovní bóje');
  const predcasne = (await nactiPredcasneStarty(k.serie, k.zavod, k.cislo)) ?? [];
  assert.ok(!predcasne.some((u) => u.klic === presCaru), 'pomocníkovi vzniklo přes čáru');

  // Velitel: beru pomocníka u přes čáru, beru svůj u doteku.
  ukazkaJakoPomocnik(false);
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'beruPomocnika', navrh: presCaru }, 3000);
  zaradNaVode(k.serie, k.zavod, k.cislo, { co: 'beruSvuj', navrh: dotek }, 4000);
  const panel = navrhyDoPanelu(navrhy, cekajiciNaVode(k.serie, k.zavod, k.cislo), 'Miloš');
  assert.deepEqual(panel.map((n) => [n.stav, n.odesila]), [['Prevzato', true], ['Nevzato', true]]);

  assert.equal((await posliNaVode()).co, 'odeslano');
  navrhy = (await nactiNavrhyStartu(k.serie, k.zavod, k.cislo)) ?? [];
  assert.deepEqual(navrhy.map((n) => n.stav), ['Prevzato', 'Nevzato']);
  const ukon = ((await nactiPredcasneStarty(k.serie, k.zavod, k.cislo)) ?? []).find((u) => u.klic === presCaru);
  assert.ok(ukon, 'převzetí nezapsalo úkon velitele');
  assert.equal(ukon.kdyV, new Date(1000).toISOString(), 'převzetí nemá čas pomocníkova klepnutí');
  vypniUkazku();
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

/**
 * Vzít zpět a odčinění z pruhu (`na-vode-fronta.ts`, Z5) proti ukázce —
 * od klepnutí přes frontu po záznam. Hlídá hlavně to, kvůli čemu Z5 je:
 * vzetí zpět je záznam (úkon v seznamu zůstane s časem), a omyl (vzat
 * zpět) se nesmí slít s nápravou (odčiněno).
 */
import assert from 'node:assert/strict';

import { nactiPredcasneStarty, nactiTresty, ulozTrest, zapisPredcasnyStart } from '../src/lib/api.ts';
import {
  cekajiciNaVode,
  posliNaVode,
  predcasneDoPruhu,
  trestyDoPruhu,
  zaradNaVode,
} from '../src/lib/na-vode-fronta.ts';
import { cekajici, zahod } from '../src/lib/outbox.ts';
import { kamVUkazce, ukazkaOdpovez, vypniUkazku, zapniUkazku } from '../src/lib/ukazka.ts';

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

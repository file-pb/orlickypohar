/**
 * Důvod odmítnutí trasy → stav a věta (krok 2a posádky na regatu,
 * `docs/konzilium/posadka-na-regatu/ZAVER.md` bod 9.1).
 *
 * Čisté funkce z `tracker/duvod.ts`. Jak se podle nich chová fronta, měří
 * `nahravani.test.ts`.
 */
import assert from 'node:assert/strict';

import {
  denTelefonu, jeTrvala, otiskKlice, potizZOdmitnuti, stojiFronta, vetaPotize, vetaSporu,
  VYPNUTE_ZKUS_ZNOVU_MS, type Potiz,
} from '../src/lib/tracker/duvod.ts';
import { stavOdesilani } from '../src/lib/tracker/stav.ts';
import type { Zaznam } from '../src/lib/tracker/zaznam.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

console.log('Důvod odmítnutí');

zkus('každý důvod ze serveru má vlastní stav', () => {
  assert.equal(potizZOdmitnuti(401, 'klic-neplatny'), 'klic-neplatny');
  assert.equal(potizZOdmitnuti(401, 'vysilani-vypnute'), 'vysilani-vypnute');
  assert.equal(potizZOdmitnuti(409, 'lod-dnes-nejede'), 'lod-dnes-nejede');
  assert.equal(potizZOdmitnuti(409, 'mimo-okno'), 'mimo-okno');
});

zkus('starší server bez důvodu a neznámý důvod: jako dřív', () => {
  assert.equal(potizZOdmitnuti(401, undefined), 'bez-klice');
  assert.equal(potizZOdmitnuti(401, 'neco-noveho'), 'bez-klice');
  assert.equal(potizZOdmitnuti(409, undefined), 'mimo-okno');
  assert.equal(potizZOdmitnuti(409, 'neco-noveho'), 'mimo-okno');
  // Důvod u cizího statusu je rozpor, nespoléhá se na něj.
  assert.equal(potizZOdmitnuti(409, 'klic-neplatny'), 'mimo-okno');
  assert.equal(potizZOdmitnuti(401, 'lod-dnes-nejede'), 'bez-klice');
  assert.equal(potizZOdmitnuti(404, 'trasa-neznama'), null);
  assert.equal(potizZOdmitnuti(500, undefined), null);
});

zkus('trvalé jsou jen klíč, vypnuté vysílání a loď, která nejede', () => {
  const vse: Potiz[] = ['sit', 'bez-klice', 'mimo-okno', 'klic-neplatny', 'vysilani-vypnute', 'lod-dnes-nejede'];
  assert.deepEqual(vse.filter(jeTrvala), ['klic-neplatny', 'vysilani-vypnute', 'lod-dnes-nejede']);
});

zkus('věty: jméno lodi za slovem „loď", tři různé, bez zakázaných slov', () => {
  assert.equal(vetaPotize('klic-neplatny', 'LUNA'), 'Klíč k lodi LUNA už neplatí. Řekni si o nový QR pro telefon.');
  assert.equal(vetaPotize('vysilani-vypnute', 'LUNA'),
    'Vysílání polohy za loď LUNA je vypnuté. Poloha se uloží v telefonu.');
  assert.equal(vetaPotize('lod-dnes-nejede', 'LUNA'),
    'Loď LUNA dnes podle přihlášek nejede. Poloha se uloží v telefonu.');
  assert.equal(vetaPotize('sit', 'LUNA'), null);
  assert.equal(vetaPotize(null, 'LUNA'), null);

  const vety = (['sit', 'bez-klice', 'mimo-okno', 'klic-neplatny', 'vysilani-vypnute', 'lod-dnes-nejede'] as Potiz[])
    .map((p) => vetaPotize(p, 'LUNA')).filter((v): v is string => v !== null);
  assert.equal(new Set(vety).size, vety.length, 'každá věta jiná');
  for (const v of vety) {
    assert.doesNotMatch(v, /podepsa|ověř|zaregistr|do ročníku|Požadavek|host|\bkód\b/i, v);
  }
});

zkus('řádek odesílání má pro každý trvalý důvod vlastní text', () => {
  const z = { stav: 'bezi', lod: 'LUNA' } as Zaznam;
  const radek = (potiz: Potiz) =>
    stavOdesilani(z, { ceka: 3, posledniPokus: 0, potiz, hotovo: false }).hodnota;
  assert.equal(radek('klic-neplatny'), 'klíč k lodi už neplatí · 3 bodů čeká');
  assert.equal(radek('vysilani-vypnute'), 'vysílání polohy vypnuté · 3 bodů čeká');
  assert.equal(radek('lod-dnes-nejede'), 'loď LUNA dnes nejede · 3 bodů čeká');
  assert.equal(stavOdesilani(z, { ceka: 3, posledniPokus: 0, potiz: 'vysilani-vypnute', hotovo: false }).svetlo,
    'pozastaveno');
});

zkus('fronta stojí, dokud se nezmění to, na čem důvod stojí', () => {
  const ted = Date.parse('2027-06-26T10:00:00');
  const dnes = denTelefonu(ted);
  const k = otiskKlice('tajemstvi');
  const z = (potiz: Potiz) => ({ potiz, klic: k, den: dnes, posledniPokus: ted });

  // Dočasné nestojí nikdy.
  assert.equal(stojiFronta(z('mimo-okno'), k, dnes, ted), false);
  assert.equal(stojiFronta(z('bez-klice'), k, dnes, ted), false);

  // Klíč, který neplatí: ani zítra, jen s novým klíčem.
  assert.equal(stojiFronta(z('klic-neplatny'), k, '2027-06-30', ted), true);
  assert.equal(stojiFronta(z('klic-neplatny'), otiskKlice('nove'), dnes, ted), false);

  // Loď nejede: zítra nebo s novým klíčem.
  assert.equal(stojiFronta(z('lod-dnes-nejede'), k, dnes, ted + 3_600_000), true);
  assert.equal(stojiFronta(z('lod-dnes-nejede'), k, '2027-06-27', ted), false);

  // Vypnuté vysílání: i po čtvrt hodině (zapnout mohl kapitán).
  assert.equal(stojiFronta(z('vysilani-vypnute'), k, dnes, ted + VYPNUTE_ZKUS_ZNOVU_MS - 1), true);
  assert.equal(stojiFronta(z('vysilani-vypnute'), k, dnes, ted + VYPNUTE_ZKUS_ZNOVU_MS), false);
});

zkus('otisk klíče nevrací tajemství a rozliší nový klíč', () => {
  assert.equal(otiskKlice(null), '');
  assert.match(otiskKlice('tajemstvi'), /^[0-9a-f]{8}$/);
  assert.notEqual(otiskKlice('tajemstvi'), otiskKlice('tajemstvj'));
});

zkus('spor dvou telefonů má vlastní větu a neobviňuje', () => {
  assert.match(vetaSporu('LUNA', 2224), /^Za loď LUNA teď posílá polohu i jiný telefon, asi 2 km odsud\./);
  assert.match(vetaSporu('LUNA', 330), /asi 350 m odsud/);
  assert.match(vetaSporu('LUNA', null), /jiný telefon, jinde\./);
  assert.doesNotMatch(vetaSporu('LUNA', 2224), /chyb|špatn|podvod/i);
});

console.log(`\n${prosly} kontrol prošlo`);

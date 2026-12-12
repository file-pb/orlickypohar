/**
 * <b>Řádek „O co se jede" pod spodním pásem rozjížděk.</b> Tři věty,
 * a u každé jde o to, aby neřekla víc, než ví: sázka se bere z
 * `doSerie`, těsnost z bodů dnešní zastávky a vedení z poháru po
 * kategoriích.
 */
import assert from 'node:assert/strict';
import { vetaOdstupu, vetaPoharu, vetaSazky } from '../lib/o-co-se-jede.ts';

let prosly = 0;
function ok(co: string, f: () => void) {
  try {
    f();
    prosly++;
    console.log('  ok  ', co);
  } catch (e) {
    console.log('  CHYBA', co, (e as Error).message);
    process.exitCode = 1;
  }
}

type R = Parameters<typeof vetaSazky>[0];
const r = (cislo: number, stav: R[number]['stav'], doSerie: boolean) =>
  ({ cislo, stav, stavVysledku: null, startV: null, doSerie, poradi: [] }) as R[number];

ok('běžící rozjížďka mimo pohár se přizná', () => {
  assert.equal(
    vetaSazky([r(1, 'Dokoncena', true), r(2, 'Probiha', false)]),
    'Tahle rozjížďka do poháru nejde',
  );
});

ok('jediná bodovaná rozjížďka to řekne slovem „jediná"', () => {
  assert.equal(
    vetaSazky([r(1, 'Dokoncena', false), r(2, 'Probiha', true), r(3, 'Planovana', false)]),
    'Tahle rozjížďka jediná jde do poháru',
  );
});

ok('mezi rozjížďkami mluví o té příští, ne o odjeté', () => {
  assert.equal(
    vetaSazky([r(1, 'Dokoncena', true), r(2, 'Planovana', true)]),
    'Tahle rozjížďka jde do poháru',
  );
});

ok('bez rozjížďky k jízdě věta není', () => {
  assert.equal(vetaSazky([r(1, 'Dokoncena', true)]), null);
});

ok('zrušená rozjížďka se do počtu bodovaných nepočítá', () => {
  assert.equal(
    vetaSazky([r(1, 'Probiha', true), r(2, 'Zrusena', true)]),
    'Tahle rozjížďka jediná jde do poháru',
  );
});

type T = Parameters<typeof vetaOdstupu>[0];
const t = (kategorie: string, body: number[]): T[number] => ({
  kategorie,
  dalsich: 0,
  lode: body.map((b, i) => ({ lod: `${kategorie}${i}`, body: b, misto: i + 1 })),
});

ok('stejný odstup ve všech třídách se řekne jednou větou', () => {
  assert.equal(
    vetaOdstupu([t('Race', [3, 4]), t('Nad7m', [5, 6]), t('Pod7m', [1, 2])]),
    'Ve všech 3 třídách dělí prvního od druhého 1 bod',
  );
});

ok('u dvou tříd je to „v obou"', () => {
  assert.equal(
    vetaOdstupu([t('Race', [3, 5]), t('Nad7m', [5, 7])]),
    'V obou třídách dělí prvního od druhého 2 body',
  );
});

ok('jinak se jmenuje ta nejtěsnější', () => {
  assert.equal(
    vetaOdstupu([t('Race', [3, 9]), t('Nad7m', [5, 6])]),
    'V Nad7m dělí prvního od druhého 1 bod',
  );
});

ok('shoda na bodech není „0 bodů"', () => {
  assert.equal(
    vetaOdstupu([t('Race', [11, 11]), t('Nad7m', [5, 9])]),
    'V Race mají první dva stejně bodů',
  );
});

ok('celkové pořadí se do věty nepočítá — boduje se po třídách', () => {
  assert.equal(
    vetaOdstupu([t('Race', [3, 9]), t('Celkem', [1, 2])]),
    'V Race dělí prvního od druhého 6 bodů',
  );
});

ok('třída o jedné lodi větu nezkazí', () => {
  assert.equal(vetaOdstupu([t('Race', [3])]), null);
});

type P = NonNullable<Parameters<typeof vetaPoharu>[0]>;
const k = (kategorie: string, lode: [string, number][]): P[number] =>
  ({
    kategorie,
    lode: lode.map(([lod, poradiPoSkrtu]) => ({ lod, poradiPoSkrtu })),
  }) as P[number];

ok('vedoucí po třídách se spojí „a"', () => {
  assert.equal(
    vetaPoharu([
      k('Race', [['SEA MOUSE III', 1], ['SOCKA', 2]]),
      k('Nad7m', [['MAMBA', 1]]),
      k('Pod7m', [['LUNA', 1]]),
    ]),
    'V poháru vedou SEA MOUSE III, MAMBA a LUNA',
  );
});

ok('vedoucí se bere podle pořadí, ne podle pořadí v poli', () => {
  assert.equal(
    vetaPoharu([k('Race', [['SOCKA', 4], ['SEA MOUSE III', 1]])]),
    'V poháru vede SEA MOUSE III',
  );
});

ok('celkové pořadí se vynechá i tady', () => {
  assert.equal(
    vetaPoharu([k('Celkem', [['JOY', 1]]), k('Race', [['SOCKA', 1]])]),
    'V poháru vede SOCKA',
  );
});

ok('bez pořadí série se nic netvrdí', () => {
  assert.equal(vetaPoharu(null), null);
  assert.equal(vetaPoharu([]), null);
});

console.log(`\n${prosly} prošlo`);

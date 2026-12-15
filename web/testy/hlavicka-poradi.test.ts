/** Popisek tabulky pořadí a vysvětlení shody bodů (VY9). */
import assert from 'node:assert/strict';

import { lodeSeShodou, poKolika, vetyShody, vydano } from '../lib/hlavicka-poradi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

type Uzn = NonNullable<Parameters<typeof vydano>[0][number]['uznani']>;
const uznana = (uznanoV: string, uznal: string | null = 'Miloš Zvonař') =>
  ({ uznani: { uznano: true, uznanoV, uznal, opravuje: [], zeSnimku: true } as unknown as Uzn });
const vOprave = (platiUznaneZ: string) =>
  ({ uznani: { uznano: false, platiUznaneZ, uznal: 'Miloš Zvonař', opravuje: [2], zeSnimku: true } as unknown as Uzn });

type L = Parameters<typeof vetyShody>[0][number];
const lod = (jmeno: string, bodyPoSkrtu: number, shoda?: L['shoda']) =>
  ({ lod: jmeno, bodyPoSkrtu, shoda }) as L;
const ZASTAVKY = [{ slug: 'izolepa', nazev: 'Izolepa Cup' }];

zkus('po kolika regatách', () => {
  assert.equal(poKolika(7, 8), 'Po 7 z 8 regat.');
  assert.equal(poKolika(1), 'Po 1 regatě.');
  assert.equal(poKolika(3, null), 'Po 3 regatách.');
});

zkus('vydáno podle posledního uznání, ne podle pořadí regat', () => {
  assert.equal(
    vydano([uznana('2026-09-19T18:00:00Z'), uznana('2026-06-14T14:00:00Z', 'Někdo Jiný')]),
    'Vydáno 19. 9. 2026, rozhodčí Miloš Zvonař',
  );
  // Datum je pražské: 22:30 UTC už je druhý den.
  assert.equal(vydano([uznana('2026-06-14T22:30:00Z', null)]), 'Vydáno 15. 6. 2026');
  assert.equal(vydano([]), null);
});

zkus('s regatou v opravě nestojí „vydáno" ani jméno', () => {
  const v = vydano([uznana('2026-06-14T14:00:00Z'), vOprave('2026-07-05T14:00:00Z')])!;
  assert.equal(v, 'Průběžný stav k 5. 7. 2026');
});

zkus('shoda: co rozhodlo a hvězdička u obou lodí', () => {
  const lode = [
    lod('SOCKA', 10),
    lod('ČERVENÉ CAFE', 11, { pred: 'Zephyr', duvod: 'PocetMist', misto: 1, pocet: 2, proti: 0, zastavka: null }),
    lod('Zephyr', 11),
  ];
  assert.deepEqual(vetyShody(lode, ZASTAVKY), ['Shoda 11 bodů: ČERVENÉ CAFE před Zephyr, víc 1. míst (2 : 0).']);
  assert.deepEqual([...lodeSeShodou(lode)], ['ČERVENÉ CAFE', 'Zephyr']);
});

zkus('rozhodla regata, a pak abeceda najednou', () => {
  const lode = [
    lod('A', 3, { pred: 'B', duvod: 'PosledniRegata', misto: 2, pocet: null, proti: 3, zastavka: 'izolepa' }),
    lod('B', 3, { pred: 'C', duvod: 'Abeceda', misto: null, pocet: null, proti: null, zastavka: null }),
    lod('C', 3, { pred: 'D', duvod: 'Abeceda', misto: null, pocet: null, proti: null, zastavka: null }),
    lod('D', 3),
  ];
  assert.deepEqual(vetyShody(lode, ZASTAVKY), [
    'Shoda 3 body: A před B, rozhodla Izolepa Cup (2. a 3. místo); B, C a D podle abecedy, pravidla je nerozliší.',
  ]);
});

zkus('starší API bez důvodu: žádná věta ani hvězdička', () => {
  const lode = [lod('A', 3), lod('B', 3)];
  assert.deepEqual(vetyShody(lode, ZASTAVKY), []);
  assert.equal(lodeSeShodou(lode).size, 0);
});

console.log(`\n${prosly} prošlo`);

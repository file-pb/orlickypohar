/**
 * Stáří poloh na tabuli od hodin serveru — i když odpovědi chodí z cache.
 *
 * Simuluje se televize, jejíž hodiny jdou o 90 s pozadu, dávky po 20 s
 * a mikrocache, která odpověď drží 10 s a při výpadku původu vydává
 * poslední dobrou dál. Poslední poloha lodi je z okamžiku, kdy umlkly
 * všechny telefony; signál od ní musí růst s hodinami.
 */
import assert from 'node:assert/strict';

import { posunHodin } from '../lib/hodiny-serveru.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const TV_POZADU = 90_000;
const DAVKA = 20_000;

/**
 * Projede `kroku` dávek. `tedVOdpovedi(skutecny)` říká, jaký čas serveru
 * odpověď nese; `null` je spadlá síť televize (odpověď nepřijde).
 * Vrací signál (v sekundách) od polohy z času 0 po každé vteřině.
 */
function simuluj(kroku: number, tedVOdpovedi: (skutecny: number) => number | null) {
  let posun: number | null = null;
  const signal: number[] = [];
  for (let t = 0; t <= kroku * DAVKA; t += 1000) {
    if (t % DAVKA === 0) {
      const tedServeru = tedVOdpovedi(t);
      if (tedServeru !== null) posun = posunHodin(posun, tedServeru, t - TV_POZADU);
    }
    if (posun !== null) signal.push(Math.round((t - TV_POZADU + posun) / 1000));
  }
  return signal;
}

const roste = (s: number[]) => s.every((x, i) => i === 0 || x === s[i - 1] + 1);

zkus('čerstvé odpovědi: signál roste o vteřinu za vteřinu a hodiny televize nevadí', () => {
  const s = simuluj(10, (t) => t);
  assert.ok(roste(s));
  assert.equal(s[0], 0);
});

zkus('odpověď z cache až 10 s stará: signál neposkočí zpátky', () => {
  // Střídavě čerstvá a stará — tak, jak ji mikrocache rozdává.
  const s = simuluj(10, (t) => t - ((t / DAVKA) % 2 ? 9_000 : 0));
  assert.ok(roste(s), s.join(','));
});

zkus('výpadek API: cache deset minut vydává starou odpověď, signál dál roste', () => {
  const VYPADEK = 60_000;
  const s = simuluj(40, (t) => Math.min(t, VYPADEK));
  assert.ok(roste(s), s.join(','));
  assert.equal(s.at(-1), 800);
});

zkus('výpadek sítě televize: odpověď nepřijde, signál dál roste', () => {
  const s = simuluj(20, (t) => (t > 40_000 ? null : t));
  assert.ok(roste(s));
  assert.equal(s.at(-1), 400);
});

zkus('první odpověď ze staré cache se později opraví nahoru', () => {
  let p = posunHodin(null, 50_000, 100_000); // cache stará 10 s
  p = posunHodin(p, 80_000, 120_000);       // čerstvá
  assert.equal(p, -40_000);
});

zkus('stará odpověď (předchozí chování) by signál vracela — kontrola, že test chybu pozná', () => {
  let posun = 0;
  const signal: number[] = [];
  for (let t = 0; t <= 200_000; t += 1000) {
    if (t % DAVKA === 0) posun = Math.min(t, 60_000) - (t - TV_POZADU);
    signal.push(Math.round((t - TV_POZADU + posun) / 1000));
  }
  assert.ok(!roste(signal));
});

console.log(`\n  ${prosly} v pořádku`);

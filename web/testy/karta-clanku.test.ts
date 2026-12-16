/** Karta článku (NA14): každý stav, oddíly, úkony na stránce článku a datum vydání. */
import assert from 'node:assert/strict';

import { VENKU_NEJVIC, dlazdiceVydani, obrazClanku, oddilyClanku, ukonyClanku, type StavClanku } from '../lib/karta-clanku.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

zkus('každý stav má svou dlaždici, zastávku a úkon', () => {
  const r = (s: StavClanku) => {
    const o = obrazClanku(s);
    return [o.dlazdice, o.ted, o.slovo, o.hotovo, o.tlacitko?.text ?? null, o.tlacitko?.na ?? null, o.tah?.popis ?? null];
  };
  assert.deepEqual(r('Draft'), ['plan', 'rozepsano', 'koncept', 0, 'Publikovat', 'Publikovano', null]);
  assert.deepEqual(r('Publikovano'), ['odjeta', null, null, 2, null, null, 'vidí ho veřejnost']);
  assert.deepEqual(r('Skryty'), ['zrus', 'venku', 'stažené', 1, 'Vrátit ven', 'Publikovano', null]);
  assert.deepEqual(r('Smazano'), ['zrus', null, null, 0, 'Vrátit jako koncept', 'Draft', null]);
});
zkus('oddíly: venku nejvýš deset, zbytek mezi staršími, pořadí drží', () => {
  const c = [
    ...Array.from({ length: 13 }, (_, i) => ({ slug: `p${i}`, stav: 'Publikovano' as const })),
    { slug: 'k', stav: 'Draft' as const }, { slug: 's', stav: 'Skryty' as const }, { slug: 'x', stav: 'Smazano' as const },
  ];
  const o = oddilyClanku(c);
  assert.deepEqual([o.venku.length, o.starsi.map((x) => x.slug)], [VENKU_NEJVIC, ['p10', 'p11', 'p12']]);
  assert.deepEqual([o.rozepsane.length, o.stazene.length, o.smazane.length], [1, 1, 1]);
});
zkus('žádný přechod, který server pustí, nechybí', () => {
  const vse: StavClanku[] = ['Draft', 'Publikovano', 'Skryty', 'Smazano'];
  for (const ze of vse)
    assert.deepEqual(
      ukonyClanku(ze).map((u) => u.na).sort(),
      vse.filter((na) => na !== ze && !(ze === 'Smazano' && na === 'Publikovano')).sort(),
      ze,
    );
});
zkus('druhé klepnutí: smazání vždycky a všechno, co bere článek veřejnosti', () => {
  for (const ze of ['Draft', 'Publikovano', 'Skryty'] as const)
    for (const u of ukonyClanku(ze))
      assert.equal(Boolean(u.veta), u.na === 'Smazano' || ze === 'Publikovano', `${ze} → ${u.na}`);
});
zkus('datum vydání je pražský den', () => {
  assert.deepEqual(dlazdiceVydani('2026-12-11T23:30:00Z'), { mesic: 'prosinec', den: '12', rok: '2026' });
  assert.deepEqual(dlazdiceVydani('2026-07-01T10:00:00+02:00'), { mesic: 'červenec', den: '1', rok: '2026' });
});

console.log(`\n${prosly} prošlo`);

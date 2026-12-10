/**
 * Cíl: které lodě jsou nahoře (srovnání cíle, body 5 a 6, 10. 12. 2026).
 *
 * Pořadí poháru napříč třídami, lodě mimo pohár na konec abecedně,
 * a předřazení z trackeru vždycky jen o jednu loď na krok.
 * Tatáž pravidla měří web (`web/testy/cil-poradi.test.ts`).
 */
import assert from 'node:assert/strict';

import { krokPredrazeni, poradiPoharu, sPredrazenim, seradPodlePoharu } from '../src/lib/cil-poradi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev); throw e; }
}

const poradi = {
  kategorie: [
    { lode: [{ lod: 'Ája', poradiPoSkrtu: 1 }, { lod: 'Bára', poradiPoSkrtu: 2 }, { lod: 'Cecílie', poradiPoSkrtu: 3 }] },
    { lode: [{ lod: 'Xena', poradiPoSkrtu: 1 }, { lod: 'Yveta', poradiPoSkrtu: 2 }] },
  ],
};

zkus('napříč třídami: první ze všech tříd, pak druzí', () => {
  const m = poradiPoharu(poradi);
  assert.deepEqual([...m.keys()], ['Ája', 'Xena', 'Bára', 'Yveta', 'Cecílie']);
});

zkus('host a nováček na konec abecedně', () => {
  const lode = ['Čolek', 'Bára', 'Host', 'Ája', 'Zubr'].map((lod) => ({ lod }));
  const s = seradPodlePoharu(lode, poradiPoharu(poradi)).map((l) => l.lod);
  assert.deepEqual(s, ['Ája', 'Bára', 'Čolek', 'Host', 'Zubr']);
});

zkus('bez pořadí poháru zůstane pořadí, jak přišlo', () => {
  const lode = ['Zubr', 'Ája'].map((lod) => ({ lod }));
  assert.deepEqual(seradPodlePoharu(lode, poradiPoharu(null)), lode);
});

zkus('předřazení jde po jedné lodi', () => {
  let ted: number[] = [];
  const cil = [5, 3];
  const kroky: number[][] = [];
  for (let i = 0; i < 5; i++) {
    const dalsi = krokPredrazeni(ted, cil);
    if (dalsi === ted) break;
    ted = dalsi;
    kroky.push(ted);
  }
  assert.deepEqual(kroky, [[5], [5, 3]]);
});

zkus('loď, která se přestala blížit, odejde sama; přeskupení je jeden posun', () => {
  assert.deepEqual(krokPredrazeni([5, 3, 7], [5, 7]), [5, 7]);
  assert.deepEqual(krokPredrazeni([5, 3], [3, 5]), [3, 5]);
  const hotovo = [3, 5];
  assert.equal(krokPredrazeni(hotovo, [3, 5]), hotovo);
});

zkus('předřazené jdou na začátek mřížky, zbytek stojí', () => {
  const lode = [1, 2, 3, 4].map((prihlaskaId) => ({ prihlaskaId }));
  assert.deepEqual(sPredrazenim(lode, [3, 9]).map((l) => l.prihlaskaId), [3, 1, 2, 4]);
});

console.log(`cil-poradi: ${prosly} prošlo`);

/**
 * Dlaždice lodi na úvodu (ZA7-12 až 14): která regata, co se čeká, kolik
 * lidí jede, kdo ji nemá mít, a že nezdrží závodníka v den regaty.
 */
import assert from 'node:assert/strict';

import { cilUpozorneni } from '../src/lib/cil-upozorneni.ts';
import { dlazdiceLodi, kolikJede, lodeANejblizsi, type NejblizsiRegata } from '../src/lib/dlazdice-lodi.ts';
import type { MojePrihlaska } from '../src/lib/radek-kalendare.ts';
import { dlazdice, kamRovnou, type RegataVKalendari } from '../src/lib/rozcestnik.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try {
    f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

const TED = Date.parse('2027-05-01T10:00:00+02:00');
const regata = (slug: string, datum: string, stav = 'Vypsany'): RegataVKalendari => ({
  serie: '2027', slug, nazev: slug.toUpperCase(), datum, datumKonce: null, stav,
});
const REGATY = [regata('jaro', '2027-05-15'), regata('leto', '2027-07-10', 'Planovany')];
const p = (zavod: string, stav: MojePrihlaska['stav'] = null, jine: Partial<MojePrihlaska> = {}): MojePrihlaska => ({
  zavod, lodId: 1, lod: 'JOY', stav, ...jine,
});
const cesta = (s: string, z: string, l?: number) => `prihlaska/${s}/${z}/${l}`;
const sloz = (
  moje: MojePrihlaska[],
  jine: { nejblizsi?: NejblizsiRegata; dnesLod?: string; posadky?: object; regaty?: RegataVKalendari[] } = {},
) =>
  dlazdiceLodi({
    lode: lodeANejblizsi(moje, jine.regaty ?? REGATY, TED),
    nejblizsi: jine.nejblizsi ?? null,
    dnesLod: jine.dnesLod ?? null,
    posadky: (jine.posadky ?? {}) as never,
    cestaPrihlasky: cesta,
  });
const klic = (jine: object = {}) =>
  ({ serie: '2027', zavod: 'jaro', nazev: 'JARO', datum: '2027-05-15', datumKonce: null, stavRegaty: 'Vypsany',
    lod: 'JOY', stavLodi: 'Jede', ...jine }) as NejblizsiRegata;

zkus('nepřihlášená loď na vypsané regatě: čeká se na kapitána', () => {
  const [d] = sloz([p('leto'), p('jaro')]);
  assert.equal(d.nazev, 'JOY · JARO 15. 5.');
  assert.equal(d.ceka, true);
  assert.equal(d.cil, 'prihlaska/2027/jaro/1');
});
zkus('věty stavu jsou z řádku kalendáře, vede tam, kde se něco dělá', () => {
  const d = (stav: MojePrihlaska['stav'], jine = {}) => sloz([p('jaro', stav, jine)])[0];
  assert.equal(d('Ceka').kontext, 'Přihláška čeká na rozhodčího');
  assert.equal(d('Ceka').ztlumena, true);
  assert.equal(d('Vraceno', { duvod: 'doplň znak' }).kontext, 'Vráceno: „doplň znak“');
  assert.equal(d('Vraceno').ceka, true);
  assert.equal(d('Vraceno', { procNejde: 'Rozprava už proběhla' }).ceka, undefined);
  assert.equal(d('Schvaleno').kontext, 'Schváleno, je na listině');
  assert.equal(d('Schvaleno').cil, '/serie/2027/zavody/jaro');
});
zkus('kolik lidí jede, jen u podané přihlášky', () => {
  const posadky = { '1/jaro': { jede: 2, lidi: 4 } };
  assert.equal(sloz([p('jaro', 'Schvaleno')], { posadky })[0].kontext, 'Schváleno, je na listině · jedou 2 ze 4');
  assert.ok(!sloz([p('jaro')], { posadky })[0].kontext.includes('jedou'));
  assert.equal(kolikJede(1, 1), 'jede 1 z 1');
  assert.equal(kolikJede(5, 6), 'jede 5 ze 6');
});
zkus('plánovaná regata: ztlumená, věta a regata', () => {
  const [d] = sloz([p('leto')]);
  assert.equal(d.ztlumena, true);
  assert.ok(d.kontext.startsWith('Přihlášky se otevřou'));
  assert.equal(d.cil, '/serie/2027/zavody/leto');
});
zkus('dnešní regata, na kterou loď nejede, se přeskočí; zrušená a odjetá taky', () => {
  const regaty = [regata('dnes', '2027-05-01'), regata('zrusena', '2027-05-02', 'Zruseny'), ...REGATY];
  assert.ok(sloz([p('dnes'), p('zrusena'), p('jaro')], { regaty })[0].nazev.includes('JARO'));
  assert.ok(sloz([p('dnes', 'Schvaleno'), p('jaro')], { regaty })[0].nazev.includes('DNES'));
});
zkus('loď, která dnes jede, má Jedu závod, ne druhou dlaždici (ZA7-13)', () => {
  assert.deepEqual(sloz([p('jaro', 'Schvaleno')], { dnesLod: 'JOY', nejblizsi: klic() }), []);
});
zkus('dvě lodě dvě dlaždice, tři jedna Moje lodě (ZA7-i)', () => {
  const lod = (i: number, stav: MojePrihlaska['stav']) => p('jaro', stav, { lodId: i, lod: `L${i}` });
  assert.equal(sloz([lod(1, null), lod(2, 'Ceka')]).length, 2);
  const tri = sloz([lod(1, null), lod(2, 'Ceka'), lod(3, 'Vraceno')]);
  assert.deepEqual(tri.map((x) => [x.nazev, x.kontext, x.cil]), [['Moje lodě', '3 lodě · u 2 se čeká na tebe', '/lode']]);
});
zkus('posádka bez účtu vidí, jestli se jede, ne úkon (ZA7-14)', () => {
  const [d] = sloz([], { nejblizsi: klic({ stavLodi: 'Neprihlasena' }) });
  assert.equal(d.kontext, 'Loď na regatu zatím přihlášená není');
  assert.equal(d.ztlumena, true);
  assert.equal(d.cil, '/serie/2027/zavody/jaro');
  assert.equal(sloz([p('jaro', 'Ceka')], { nejblizsi: klic() }).length, 1, 'kapitánovi s klíčem jen jedna');
});
zkus('na úvodu: čekající má rámeček i sama, ztlumená nikdy', () => {
  const uvod = (moje: MojePrihlaska[], dnes: { lod: string; cisloPlachty: null } | null = null) =>
    dlazdice({ ja: null, dnes, lode: sloz(moje), ted: TED });
  assert.equal(uvod([p('jaro')])[0].hlavni, true);
  assert.equal(uvod([p('jaro', 'Ceka')])[0].hlavni, false);
  // Druhá loď s nevyřízenou přihláškou nezdrží závodníka v den regaty.
  const d = uvod([p('jaro')], { lod: 'Vlnka', cisloPlachty: null });
  assert.equal(d[0].klic, 'zavod');
  assert.equal(kamRovnou(d), '/zavodnik');
  assert.equal(kamRovnou(uvod([p('jaro')])), null);
});
zkus('upozornění: řádek regaty jen u rozhodnutí o přihlášce', () => {
  assert.deepEqual(cilUpozorneni({ cesta: '/x', serie: '2027', zavod: 'jaro', lod: '3' }), { serie: '2027', regata: 'jaro' });
  assert.equal(cilUpozorneni({ serie: '2027', lod: '3' }), null);
  assert.equal(cilUpozorneni({ cesta: '/serie/2027' }), null);
  assert.equal(cilUpozorneni(null), null);
});

console.log(`  ${prosly} prošlo`);

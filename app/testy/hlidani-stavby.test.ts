/**
 * TR4: fronta stavby se odešle i bez dalšího klepnutí stavitele — při
 * návratu appky do popředí a každých 10 s, dokud něco čeká.
 */
import assert from 'node:assert/strict';

import { hlidejFrontu, POKUS_MS, type Hodiny, type ZdrojStavuAppky } from '../src/lib/stavba/hlidani.ts';

function podvrzeneAppState() {
  const posluchaci = new Set<(s: string) => void>();
  const zdroj: ZdrojStavuAppky = {
    addEventListener: (_typ, fn) => {
      posluchaci.add(fn);
      return { remove: () => posluchaci.delete(fn) };
    },
  };
  return { zdroj, prepni: (s: string) => posluchaci.forEach((fn) => fn(s)), pocet: () => posluchaci.size };
}

function podvrzeneHodiny() {
  const bezi = new Map<number, { fn: () => void; ms: number }>();
  let dalsi = 1;
  const hodiny: Hodiny = {
    setInterval: (fn, ms) => {
      bezi.set(dalsi, { fn, ms });
      return dalsi++;
    },
    clearInterval: (id) => bezi.delete(id as number),
  };
  return { hodiny, tikni: () => bezi.forEach((b) => b.fn()), bezi };
}

let ok = 0;
function test(nazev: string, fn: () => void) {
  fn();
  ok++;
  console.log(`  ok   ${nazev}`);
}

test('návrat do popředí zkusí poslat i bez klepnutí', () => {
  const a = podvrzeneAppState();
  const h = podvrzeneHodiny();
  let pokusu = 0;
  hlidejFrontu(() => pokusu++, false, a.zdroj, h.hodiny);
  a.prepni('background');
  assert.equal(pokusu, 0);
  a.prepni('active');
  assert.equal(pokusu, 1);
});

test('dokud něco čeká, zkouší se každých 10 s', () => {
  const a = podvrzeneAppState();
  const h = podvrzeneHodiny();
  let pokusu = 0;
  hlidejFrontu(() => pokusu++, true, a.zdroj, h.hodiny);
  assert.equal(h.bezi.size, 1);
  assert.equal([...h.bezi.values()][0].ms, POKUS_MS);
  assert.equal(POKUS_MS, 10_000);
  h.tikni();
  h.tikni();
  assert.equal(pokusu, 2);
});

test('když nic nečeká, pravidelně se nezkouší', () => {
  const a = podvrzeneAppState();
  const h = podvrzeneHodiny();
  hlidejFrontu(() => undefined, false, a.zdroj, h.hodiny);
  assert.equal(h.bezi.size, 0);
});

test('úklid odpojí posluchače i hodiny', () => {
  const a = podvrzeneAppState();
  const h = podvrzeneHodiny();
  let pokusu = 0;
  const uklid = hlidejFrontu(() => pokusu++, true, a.zdroj, h.hodiny);
  uklid();
  assert.equal(a.pocet(), 0);
  assert.equal(h.bezi.size, 0);
  a.prepni('active');
  assert.equal(pokusu, 0);
});

console.log(`  ${ok} zkoušek prošlo`);

/**
 * Prezence u stolu jako průvodce lodí — co je hotové, co je na řadě a kdy
 * je loď na místě (DR2 14. 12. 2026, dřív „odbavená“; rozhodnutí Filipa 12. 12. 2026, maketa
 * `docs/makety/prezence-pruvodce.html`).
 */
import assert from 'node:assert/strict';

import {
  bezTelefonu, dluzi, hotove, odbavena, osaLodi, pasPrezence, preskoceneZAdresy, skupina, zbyva,
  type VstupLodi,
} from '../lib/prezence-lodi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const lod = (extra: Partial<VstupLodi> = {}): VstupLodi => ({
  stav: 'Prihlasena', zaplaceno: false, souhlasV: null, bezKapitana: true,
  docasnyKapitan: false, pujcovni: false, telefonu: 0, poloha: undefined, ...extra,
});
const naRade = (l: VstupLodi, p: Parameters<typeof osaLodi>[1] = []) =>
  osaLodi(l, p).find((k) => k.stav === 'na-rade')?.krok;
const stavKroku = (l: VstupLodi, krok: string, p: Parameters<typeof osaLodi>[1] = []) =>
  osaLodi(l, p).find((k) => k.krok === krok)!.stav;

zkus('DR2-1 online přihláška z účtu: souhlas a kapitán hotové samy, zbývá zapsat, příjezd, startovné', () => {
  const l = lod({ stav: 'Pozadavek', souhlasV: '2026-12-05T18:20:00Z', bezKapitana: false });
  assert.deepEqual(zbyva(l), ['zapis', 'prijezd', 'startovne']);
  assert.equal(stavKroku(l, 'souhlas'), 'ok');
  assert.equal(stavKroku(l, 'kapitan'), 'ok');
  assert.equal(naRade(l), 'zapis');
  assert.equal(skupina(l), 'ty');
});

zkus('zapsaná loď, která nepřijela: na řadě příjezd, skupina nepřijely', () => {
  const l = lod();
  assert.equal(naRade(l), 'prijezd');
  assert.equal(skupina(l), 'ceka');
});

zkus('na místě: kroky jdou za sebou — startovné, souhlas, kapitán, telefon', () => {
  let l = lod({ stav: 'Potvrzena' });
  assert.equal(naRade(l), 'startovne');
  l = { ...l, zaplaceno: true };
  assert.equal(naRade(l), 'souhlas');
  l = { ...l, souhlasV: '2026-12-12T09:00:00Z' };
  assert.equal(naRade(l), 'kapitan');
  l = { ...l, docasnyKapitan: true };
  // DR2-3: telefon nebrzdí. Loď je na místě, krok telefonu jen nabízí QR.
  assert.equal(naRade(l), 'telefony');
  assert.equal(stavKroku(l, 'odbavena'), 'ok');
  assert.equal(skupina(l), 'ok');
  assert.equal(bezTelefonu(l), true);
  l = { ...l, telefonu: 1, poloha: 'Cerstva' };
  assert.equal(naRade(l), undefined);
  assert.equal(bezTelefonu(l), false);
  assert.deepEqual(dluzi(l), []);
});

zkus('startovné „Později“: přeskočené oranžově, na řadě další krok', () => {
  const l = lod({ stav: 'Potvrzena' });
  assert.equal(naRade(l, ['startovne']), 'souhlas');
  assert.equal(stavKroku(l, 'startovne', ['startovne']), 'chybi');
  // Bez odložení zůstává na řadě — vrátíš se k němu.
  assert.equal(stavKroku(l, 'startovne'), 'na-rade');
});

zkus('přeskočený doklad loď na místo pustí, s oranžovou značkou', () => {
  const l = lod({ stav: 'Potvrzena', bezKapitana: false, telefonu: 2, poloha: 'Cerstva' });
  assert.equal(odbavena(l), true);
  assert.equal(skupina(l), 'ok');
  assert.deepEqual(dluzi(l), ['startovne', 'souhlas']);
  assert.equal(stavKroku(l, 'odbavena'), 'chybi');
  assert.equal(hotove(l).odbavena, false);
});

zkus('bez kapitána na místě není; bez telefonu ano (DR2-3)', () => {
  const doklady = { stav: 'Potvrzena' as const, zaplaceno: true, souhlasV: 'x' };
  assert.equal(odbavena(lod({ ...doklady, telefonu: 1, poloha: 'Cerstva' })), false);
  assert.equal(odbavena(lod({ ...doklady, bezKapitana: false })), true);
  assert.equal(hotove(lod({ ...doklady, bezKapitana: false })).odbavena, true);
  // Spárovaný telefon, ale poloha stárne: telefon má (DR15-4), jen nevysílá.
  assert.equal(bezTelefonu(lod({ ...doklady, bezKapitana: false, telefonu: 1, poloha: 'Starne' })), false);
  // Telefony nepřečtené: nevíme, takže netvrdíme „bez telefonu“.
  assert.equal(bezTelefonu(lod({ ...doklady, bezKapitana: false, telefonu: null })), false);
  // Loď mimo závod se do „bez telefonu“ nepočítá.
  assert.equal(bezTelefonu(lod({ stav: 'Zrusena' })), false);
});

zkus('půjčovní loď: kapitán hotový jen s dočasným, trvalý se nepočítá', () => {
  const l = lod({ stav: 'Potvrzena', pujcovni: true, bezKapitana: false, zaplaceno: true, souhlasV: 'x' });
  assert.equal(naRade(l), 'kapitan');
  assert.equal(naRade({ ...l, docasnyKapitan: true }), 'telefony');
});

zkus('dočasný kapitán u soukromé lodi bez účtu krok kapitána splní', () => {
  assert.equal(hotove(lod({ docasnyKapitan: true })).kapitan, true);
});

zkus('mimo závod nemá krok na řadě', () => {
  assert.equal(naRade(lod({ stav: 'Zrusena' })), undefined);
  assert.equal(skupina(lod({ stav: 'Nedostavila' })), 'mimo');
});

zkus('pás prezence počítá jen lodě, které regatu jedou', () => {
  const p = pasPrezence([
    lod({ stav: 'Pozadavek' }), lod(), lod({ stav: 'Potvrzena' }),
    lod({ stav: 'Potvrzena', bezKapitana: false, telefonu: 1 }),
    lod({ stav: 'Potvrzena', bezKapitana: false }),
    lod({ stav: 'KDoplneni' }), lod({ stav: 'Zrusena' }),
  ]);
  // Bez telefonu: nepřijela, dorazila bez kapitána a na místě (DR15-6: celá regata).
  assert.deepEqual(p, { ty: 1, ceka: 1, chybi: 1, ok: 2, celkem: 5, bezTelefonu: 3 });
});

zkus('adresa odloží jen doklady', () => {
  assert.deepEqual(preskoceneZAdresy('startovne,kapitan,souhlas,blbost'), ['startovne', 'souhlas']);
  assert.deepEqual(preskoceneZAdresy(undefined), []);
});

zkus('DR14: startovné, které ten, kdo se dívá, nesmí, není na řadě', () => {
  const l = lod({ stav: 'Potvrzena', zaplaceno: false });
  const o = osaLodi(l, [], ['startovne']);
  assert.equal(o.find((k) => k.krok === 'startovne')!.stav, 'zbyva');
  assert.notEqual(o.find((k) => k.stav === 'na-rade')?.krok, 'startovne');
});

console.log(`  ${prosly} prošlo`);

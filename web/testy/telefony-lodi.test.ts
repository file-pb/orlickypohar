/**
 * Má loď telefon? Jeden vstup, tři obrazovky, stejné číslo (DR15-7).
 * Bez téhle zkoušky se definice rozejdou s první úpravou kterékoliv z nich.
 */
import assert from 'node:assert/strict';

import { denRegaty } from '../lib/den-regaty.ts';
import { stavPole } from '../lib/lode-na-vode.ts';
import { pasPrezence } from '../lib/prezence-lodi.ts';
import { sledujici, stavTelefonu, telefonyNaRegate, telefonyZKlicu } from '../lib/telefony-lodi.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly++;
  console.log(`  ok   ${nazev}`);
}

const TED = Date.parse('2026-12-12T11:42:00Z');
const klic = (id: number, sleduje = true, odebran = false) => ({ id, jmeno: null, sleduje, odebran });

/** Každá loď jiný případ; poslední dvě na regatě nejsou. */
const LODE = [
  { lodId: 1, lod: 'JOY', stav: 'Potvrzena', klice: [klic(1)], poloha: true },
  { lodId: 2, lod: 'LUNA', stav: 'Prihlasena', klice: [klic(2), klic(3, false)], poloha: false },
  { lodId: 3, lod: 'SENDY', stav: 'Potvrzena', klice: [klic(4, false)], poloha: true },
  { lodId: 4, lod: 'PEZI', stav: 'Prihlasena', klice: [], poloha: false },
  { lodId: 8, lod: 'VARIANTA', stav: 'Prihlasena', klice: [], poloha: false },
  // Telefon odebrali, až když loď poslala polohu.
  { lodId: 5, lod: 'MAMBA', stav: 'Potvrzena', klice: [klic(5, true, true)], poloha: true },
  { lodId: 6, lod: 'ZEPHYR', stav: 'Zrusena', klice: [klic(6)], poloha: false },
  { lodId: 7, lod: 'SOCKA', stav: 'Pozadavek', klice: [], poloha: false },
] as const;
const NA_REGATE = LODE.filter((l) => l.stav === 'Prihlasena' || l.stav === 'Potvrzena');
/** Výpis klíčů vydává server jen pro lodě na regatě. */
const KLICE = NA_REGATE.map((l) => ({ lodId: l.lodId, klice: l.klice }));

const den = () => telefonyZKlicu(LODE, KLICE);

zkus('má jen spárovaný, neodebraný a zapnutý telefon', () => {
  assert.deepEqual(NA_REGATE.map((l) => stavTelefonu(l.klice)), ['ma', 'ma', 'odepnuty', 'nema', 'nema', 'nema']);
});

zkus('Den: jmenovatel jsou lodě na regatě, odepnutý je mezi „bez“ s poznámkou', () => {
  assert.deepEqual(den(), { sTelefonem: 2, lodi: 6, bez: ['SENDY (odepnutý)', 'PEZI', 'VARIANTA', 'MAMBA'] });
  const krok = denRegaty({ ted: TED, stavZavodu: 'Vypsano', jeDenRegaty: true, telefony: den() } as unknown as Parameters<typeof denRegaty>[0])
    .kroky.find((k) => k.id === 'telefony')!;
  assert.equal(krok.veta, '2 z 6 má telefon · bez: SENDY (odepnutý), PEZI, VARIANTA…');
});

zkus('Přihlášky: pás i počet „bez telefonu“ dávají totéž co Den', () => {
  const podle = new Map<number, (typeof KLICE)[number]['klice']>(KLICE.map((k) => [k.lodId, k.klice]));
  const pas = telefonyNaRegate(LODE, (id) => stavTelefonu(podle.get(id) ?? []));
  assert.deepEqual(pas, den());
  const prezence = pasPrezence(
    LODE.map((l) => ({
      stav: l.stav,
      telefonu: sledujici(podle.get(l.lodId) ?? []).length,
      // Nikdo zrovna nevysílá: na počtu telefonů to nic nemění.
      poloha: 'Nedostupna' as const,
    })),
  );
  assert.equal(prezence.bezTelefonu, den().lodi - den().sTelefonem);
});

zkus('Lodě na vodě: bez telefonu a odepnuté dají dohromady totéž co Den', () => {
  const pole = stavPole({
    ted: TED,
    oknoBezi: true,
    stare: false,
    lode: NA_REGATE.map((l) => ({
      lodId: l.lodId, lod: l.lod, cisloPlachty: null, kategorie: null,
      sirka: l.poloha ? 49.6 : null, delka: l.poloha ? 14.2 : null,
      casGps: l.poloha ? new Date(TED - 10_000).toISOString() : null,
      stav: l.poloha ? 'Cerstva' as const : 'Nedostupna' as const,
    })),
    klice: new Map(KLICE.map((k) => [k.lodId, k.klice])),
  });
  const s = (slovo: string) => pole.lode.filter((l) => l.slovo === slovo).map((l) => l.lod);
  assert.deepEqual(s('bez telefonu'), ['MAMBA', 'PEZI', 'VARIANTA']);
  assert.deepEqual(s('telefon odepnutý'), ['SENDY']);
  assert.equal(pole.lode.length - s('bez telefonu').length - s('telefon odepnutý').length, den().sTelefonem);
});

console.log(`\n${prosly} prošlo`);

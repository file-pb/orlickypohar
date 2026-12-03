/**
 * Konec závodního dne (Jedeme do přístavu) — kdy platí a jak zní.
 *
 * Hlídá dvě věci: že „pro dnešek" o pražské půlnoci zhasne i bez nového
 * načtení (tabule visí celý den, stránka může viset v mikrocache), a že
 * pruh, tabule i appka mluví týmiž slovy.
 */
import assert from 'node:assert/strict';

import { NAZVY_DUVODU, platnyKonecDne, vetaKonceDne } from '../lib/konec-dne.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

type K = Parameters<typeof vetaKonceDne>[0];
// Konec v 16:42 pražského letního času; „pro dnešek" platí do půlnoci,
// tedy do 22:00 UTC.
const konec = (extra: Partial<K> = {}): K => ({
  v: '2027-05-15T14:42:00Z',
  duvod: null,
  regataKonci: false,
  platiDo: '2027-05-15T22:00:00Z',
  vratitDo: '2027-05-15T14:57:00Z',
  ...extra,
});

console.log('Platnost');

zkus('bez konce dne není co ukazovat', () => {
  assert.equal(platnyKonecDne(null, Date.parse('2027-05-15T15:00:00Z')), null);
  assert.equal(platnyKonecDne(undefined, Date.parse('2027-05-15T15:00:00Z')), null);
});

zkus('pro dnešek platí až do pražské půlnoci', () => {
  const k = konec();
  assert.equal(platnyKonecDne(k, Date.parse('2027-05-15T21:59:59Z')), k);
});

zkus('o půlnoci zhasne, přestože ho server vydal', () => {
  // Stránka z mikrocache, nebo tabule, která běží od rána.
  assert.equal(platnyKonecDne(konec(), Date.parse('2027-05-15T22:00:00Z')), null);
  assert.equal(platnyKonecDne(konec(), Date.parse('2027-05-16T08:00:00Z')), null);
});

zkus('konec regaty půlnocí nevyprší', () => {
  const k = konec({ regataKonci: true, platiDo: null });
  assert.equal(platnyKonecDne(k, Date.parse('2027-05-20T08:00:00Z')), k);
});

zkus('nečitelné platiDo konec neruší', () => {
  // Server ho vydal jako platný a klient nemá čím doložit opak.
  const k = konec({ platiDo: 'zítra' });
  assert.equal(platnyKonecDne(k, Date.parse('2027-05-16T08:00:00Z')), k);
});

console.log('\nZnění');

zkus('pro dnešek bez důvodu', () => {
  assert.equal(vetaKonceDne(konec()), 'Pro dnešek konec — jedeme do přístavu od 16:42');
});

zkus('důvod jde za tečku', () => {
  assert.equal(
    vetaKonceDne(konec({ duvod: 'NedostatekVetru' })),
    'Pro dnešek konec — jedeme do přístavu od 16:42 · Nedostatek větru',
  );
});

zkus('konec regaty', () => {
  assert.equal(
    vetaKonceDne(konec({ regataKonci: true, platiDo: null, duvod: 'Pocasi' })),
    'Regata skončila — jedeme do přístavu od 16:42 · Počasí',
  );
});

zkus('hodina je pražská a bez úvodní nuly', () => {
  // Kdyby se brala zóna běhu, na serveru v UTC by vyšlo o dvě hodiny míň.
  assert.match(vetaKonceDne(konec({ v: '2027-05-15T07:05:00Z' })), / od 9:05$/);
  // V zimě je posun jen hodina.
  assert.match(vetaKonceDne(konec({ v: '2027-01-15T15:30:00Z' })), / od 16:30$/);
});

zkus('názvy důvodů jsou ty dohodnuté s appkou', () => {
  // Změna tady je změna ve všech klientech — ne úprava jedné obrazovky.
  assert.deepEqual(NAZVY_DUVODU, {
    ProgramOdjety: 'Program je odjetý',
    NedostatekVetru: 'Nedostatek větru',
    Pocasi: 'Počasí',
    Bezpecnost: 'Bezpečnost',
    PosledniStart: 'Poslední možný start',
  });
});

zkus('neznámý důvod z novějšího API se vynechá, nevypíše', () => {
  const k = konec({ duvod: 'Mlha' as unknown as K['duvod'] });
  assert.equal(vetaKonceDne(k), 'Pro dnešek konec — jedeme do přístavu od 16:42');
});

zkus('nečitelný čas konce se vynechá a věta zůstane', () => {
  assert.equal(vetaKonceDne(konec({ v: 'nevím' })), 'Pro dnešek konec — jedeme do přístavu');
});

console.log(`\n${prosly} kontrol prošlo.`);

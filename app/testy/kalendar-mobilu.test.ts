/**
 * Regata v kalendáři telefonu (ZA7-3, ZA7-6): kdy ikonka je, kdy svítí
 * fajfka a kdy hlásí přesunutý termín, a jak vypadá celodenní událost na
 * obou platformách. Zápis do kalendáře sám se tu neměří — je nativní.
 */
import assert from 'node:assert/strict';

import {
  adresaKalendare,
  stavIkonky,
  udalostRegaty,
  vetaUzZapsano,
  vetaZapsano,
  type RegataProKalendar,
} from '../src/lib/kalendar-udalost.ts';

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

const r = (stav = 'Vypsany', datum = '2027-05-15', datumKonce: string | null = null): RegataProKalendar => ({
  slug: 'jarni-vitr',
  nazev: 'Jarní vítr',
  datum,
  datumKonce,
  stav,
  poradatel: 'YC Orlík',
});
const DNES = '2027-05-01';

zkus('budoucí regata bez zápisu nabídne přidat', () => {
  assert.equal(stavIkonky({}, '2027', r(), DNES), 'pridat');
  assert.equal(stavIkonky({}, '2027', r('Planovany'), DNES), 'pridat');
});

zkus('odjetá, zrušená a dnešní ikonku nemají', () => {
  assert.equal(stavIkonky({}, '2027', r('Zruseny'), DNES), null);
  assert.equal(stavIkonky({}, '2027', r('Odjety', '2027-04-01'), DNES), null);
  assert.equal(stavIkonky({}, '2027', r('Vypsany', DNES), DNES), null);
});

zkus('zapsaná se stejným termínem má fajfku, přesunutá hlásí změnu', () => {
  const pamet = { '2027/jarni-vitr': { id: 'x', datum: '2027-05-15', datumKonce: null } };
  assert.equal(stavIkonky(pamet, '2027', r(), DNES), 'pridano');
  assert.equal(stavIkonky(pamet, '2027', r('Vypsany', '2027-05-22'), DNES), 'zmena');
  assert.equal(stavIkonky(pamet, '2027', r('Vypsany', '2027-05-15', '2027-05-16'), DNES), 'zmena');
  // Paměť je podle ročníku: stejný slug v jiném ročníku zapsaný není.
  assert.equal(stavIkonky(pamet, '2028', r(), DNES), 'pridat');
});

zkus('Android: celodenní od půlnoci UTC, konec výlučně den po', () => {
  const u = udalostRegaty('2027', r('Vypsany', '2027-07-09', '2027-07-10'), 'https://w', 'android');
  assert.equal(u.startDate.toISOString(), '2027-07-09T00:00:00.000Z');
  assert.equal(u.endDate.toISOString(), '2027-07-11T00:00:00.000Z');
  assert.equal(u.timeZone, 'UTC');
  assert.equal(u.allDay, true);
});

zkus('iOS: místní den, konec v rámci posledního dne', () => {
  const u = udalostRegaty('2027', r(), 'https://w', 'ios');
  assert.equal(u.startDate.getDate(), 15);
  assert.equal(u.endDate.getDate(), 15);
  assert.equal(u.timeZone, undefined);
});

zkus('název, místo a odkaz na regatu', () => {
  const u = udalostRegaty('2027', r(), 'https://orlickypohar.klihovka.cz', 'ios');
  assert.equal(u.title, 'Orlický pohár · Jarní vítr');
  assert.equal(u.location, 'YC Orlík');
  assert.equal(u.url, 'https://orlickypohar.klihovka.cz/serie/2027/zavody/jarni-vitr');
  assert.ok(u.notes.includes(u.url));
});

zkus('po zápisu řekne kdy a kam, u přesunuté i o staré události', () => {
  const v = vetaZapsano('15. května 2027', 'výchozího kalendáře', false);
  assert.equal(v, 'Zapsáno na 15. května 2027 do výchozího kalendáře.');
  assert.match(vetaZapsano('22. května 2027', 'výchozího kalendáře', true), /původním termínem/);
});

zkus('při dalším klepnutí netvrdí, že v kalendáři je', () => {
  const v = vetaUzZapsano('15. května 2027');
  assert.doesNotMatch(v, /už je v kalendáři/);
  assert.match(v, /nevidí/);
  assert.match(v, /dvakrát/);
});

zkus('kalendář se otevře na dni regaty', () => {
  const ios = Number(adresaKalendare('2027-05-15', 'ios').replace('calshow:', ''));
  const android = Number(adresaKalendare('2027-05-15', 'android').split('/').pop());
  for (const den of [new Date(Date.UTC(2001, 0, 1) + ios * 1000), new Date(android)])
    assert.equal(`${den.getFullYear()}-${den.getMonth() + 1}-${den.getDate()}`, '2027-5-15');
});

console.log(`  ${prosly} prošlo`);

/**
 * Jedeme do přístavu: co appka o konci dne počítá sama. Pravidla drží
 * server (`KonecDne.cs`, testy v `KonecDneTests`); tady je platnost bez
 * signálu, pražský den a věty, které se čtou na lodi.
 */
import assert from 'node:assert/strict';

import {
  DUVODY_KONCE_DNE,
  NAZVY_DUVODU,
  denVPraze,
  dusledkyKonce,
  hlaseniKonce,
  jeDenRegaty,
  jePosledniDen,
  lzeVratit,
  nadpisKonce,
  platiKonec,
  podtitulKonce,
  pulnocPoVPraze,
} from '../src/lib/konec-dne.ts';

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

// Sobota 15. 5. 2027, 14:00 UTC = 16:00 v Praze (letní čas).
const ODPOLEDNE = Date.UTC(2027, 4, 15, 14, 0, 0);
const konec = {
  v: new Date(ODPOLEDNE).toISOString(),
  duvod: 'NedostatekVetru' as const,
  regataKonci: false,
  platiDo: new Date(Date.UTC(2027, 4, 15, 22, 0, 0)).toISOString(),
  vratitDo: new Date(ODPOLEDNE + 15 * 60_000).toISOString(),
};

zkus('konec pro dnešek platí do pražské půlnoci', () => {
  assert.equal(platiKonec(konec, ODPOLEDNE + 60_000), true);
  assert.equal(platiKonec(konec, Date.UTC(2027, 4, 15, 21, 59, 59)), true);
  assert.equal(platiKonec(konec, Date.UTC(2027, 4, 15, 22, 0, 0)), false);
});

zkus('konec regaty půlnocí nevyprší', () => {
  assert.equal(platiKonec({ ...konec, regataKonci: true, platiDo: null }, ODPOLEDNE + 86_400_000 * 3), true);
});

zkus('žádný konec neplatí', () => {
  assert.equal(platiKonec(null, ODPOLEDNE), false);
  assert.equal(platiKonec(undefined, ODPOLEDNE), false);
});

zkus('vrátit jde jen do lhůty od serveru', () => {
  assert.equal(lzeVratit(konec, ODPOLEDNE + 15 * 60_000), true);
  assert.equal(lzeVratit(konec, ODPOLEDNE + 15 * 60_000 + 1), false);
});

zkus('pražský den se láme o půlnoci v Praze, ne v UTC', () => {
  // 22:30 UTC v pátek je v Praze sobota 0:30.
  assert.equal(denVPraze(Date.UTC(2027, 4, 14, 22, 30)), '2027-05-15');
  assert.equal(denVPraze(Date.UTC(2027, 4, 14, 21, 30)), '2027-05-14');
  // V zimě je posun hodina.
  assert.equal(denVPraze(Date.UTC(2027, 11, 10, 23, 30)), '2027-12-11');
});

zkus('pražská půlnoc po okamžiku, v létě i v zimě', () => {
  assert.equal(pulnocPoVPraze(ODPOLEDNE), Date.UTC(2027, 4, 15, 22, 0, 0));
  assert.equal(pulnocPoVPraze(Date.UTC(2027, 11, 11, 13, 0)), Date.UTC(2027, 11, 11, 23, 0, 0));
});

zkus('tlačítko jen v den regaty, i vícedenní', () => {
  assert.equal(jeDenRegaty('2027-05-15', null, ODPOLEDNE), true);
  assert.equal(jeDenRegaty('2027-05-16', null, ODPOLEDNE), false);
  assert.equal(jeDenRegaty('2027-05-14', '2027-05-15', ODPOLEDNE), true);
  assert.equal(jeDenRegaty('2027-05-14', '2027-05-14', ODPOLEDNE), false);
});

zkus('poslední den pozná i vícedenní regata', () => {
  assert.equal(jePosledniDen('2027-05-15', null, ODPOLEDNE), true);
  assert.equal(jePosledniDen('2027-05-15', '2027-05-16', ODPOLEDNE), false);
  assert.equal(jePosledniDen('2027-05-14', '2027-05-15', ODPOLEDNE), true);
});

zkus('důvody ve stejných buňkách jako plachta zrušení', () => {
  // Nedostatek větru vlevo nahoře, Počasí vpravo nahoře, Bezpečnost
  // vpravo ve druhé řadě — jako u zrušení.
  assert.deepEqual(DUVODY_KONCE_DNE.slice(0, 4), ['NedostatekVetru', 'Pocasi', 'ProgramOdjety', 'Bezpecnost']);
  assert.equal(NAZVY_DUVODU.NedostatekVetru, 'Nedostatek větru');
  assert.equal(NAZVY_DUVODU.PosledniStart, 'Poslední možný start');
});

zkus('věty karty a plachty', () => {
  assert.equal(nadpisKonce(false), 'Pro dnešek konec');
  assert.equal(nadpisKonce(true), 'Regata skončila');
  assert.equal(podtitulKonce(konec.v, 'NedostatekVetru'), 'od 16:00 · Nedostatek větru');
  assert.equal(podtitulKonce(konec.v, null), 'od 16:00');
  assert.match(dusledkyKonce(false, 4), /^Rozjížďka 4 se odloží na další závodní den/);
  assert.match(dusledkyKonce(true, 4), /^Rozjížďka 4 se už nepojede\. Regata tím končí/);
  assert.match(dusledkyKonce(false, null), /^Dnes se už nezávodí/);
  assert.equal(hlaseniKonce(false), 'Pro dnešek konec. Jedeme do přístavu.');
});

console.log(`  ${prosly} prošlo`);

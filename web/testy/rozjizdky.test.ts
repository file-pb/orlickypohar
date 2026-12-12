/**
 * Panýlky rozjížděk na tabuli — kdy co řeknou.
 *
 * Jde hlavně o startovní proceduru: ta se musí ukázat **jen** v těch pár
 * minutách před startem a jinde po ní nesmí zbýt ani stopa. V mocku se to
 * nedá zahlédnout, protože tam žádná rozjížďka nečeká na start.
 */
import assert from 'node:assert/strict';

import { casomira, popis, procedura, rozdelStav, stavDne } from '../lib/rozjizdky-tabule.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const TED = Date.parse('2027-05-15T10:00:00Z');
const ted0 = TED;
const za = (vterin: number) => new Date(TED + vterin * 1000).toISOString();
type R = Parameters<typeof popis>[0];
const r = (stav: string, startV: string | null): R =>
  ({ cislo: 1, stav, stavVysledku: null, startV, doSerie: true, poradi: [] }) as unknown as R;

console.log('Panýlky rozjížděk');

zkus('rozjížďka, na které se nic neděje, řekne jen číslo', () => {
  assert.equal(popis(r('Planovana', za(3600)), TED), null);
  assert.equal(popis(r('Dokoncena', za(-3600)), TED), null);
});

zkus('probíhající ukáže čas od startu', () => {
  assert.equal(popis(r('Probiha', za(-(14 * 60 + 22))), TED), 'jede se 14:22');
});

zkus('zrušená to řekne', () => {
  assert.equal(popis(r('Zrusena', null), TED), 'zrušena');
});

zkus('startovní procedura běží pět minut před startem', () => {
  const s = { rozjizdky: [r('Planovana', za(4 * 60 + 12))] };
  assert.equal(procedura(s, TED), 4 * 60 + 12);
});

zkus('dřív než pět minut před startem procedura neběží', () => {
  // Odpočet od rána by na tabuli visel celý den a nic neříkal.
  const s = { rozjizdky: [r('Planovana', za(20 * 60))] };
  assert.equal(procedura(s, TED), null);
});

zkus('po startu procedura zmizí', () => {
  const s = { rozjizdky: [r('Probiha', za(-30))] };
  assert.equal(procedura(s, TED), null);
});

zkus('bez času startu se nic nepředstírá', () => {
  // Nedosazuje se pravděpodobná hodnota: bez `startV` se neví nic.
  const s = { rozjizdky: [r('Planovana', null)] };
  assert.equal(procedura(s, TED), null);
});

zkus('z několika rozjížděk se chytí ta, která se zrovna startuje', () => {
  const s = { rozjizdky: [
    r('Dokoncena', za(-7200)),
    r('Planovana', za(60)),
    r('Planovana', za(7200)),
  ] };
  assert.equal(procedura(s, TED), 60);
});

console.log('\nČasomíra dne');

zkus('daleko od startu řekne hodinu, ne odpočet', () => {
  // Start v 12:30 pražského času, procedura tedy ve 12:25.
  const s = { rozjizdky: [r('Planovana', '2027-05-15T12:30:00+02:00')] };
  const ted = Date.parse('2027-05-15T11:40:00+02:00');
  assert.deepEqual(casomira(s, ted), { druh: 'ceka', text: 'procedura ve 12:25' });
});

zkus('v posledních pěti minutách přepne na odpočet', () => {
  const s = { rozjizdky: [r('Planovana', '2027-05-15T12:30:00+02:00')] };
  const ted = Date.parse('2027-05-15T12:27:00+02:00');
  assert.deepEqual(casomira(s, ted), { druh: 'procedura', text: 'startovní procedura 3:00' });
});

zkus('hodina je pražská, ne prohlížečova', () => {
  // Kdyby se brala zóna běhu, tenhle test by na stroji v UTC spadl —
  // a tabule by v hospodě ukazovala čas o dvě hodiny vedle.
  const s = { rozjizdky: [r('Planovana', '2027-05-15T12:30:00Z')] };
  const ted = Date.parse('2027-05-15T10:00:00Z');
  assert.equal(casomira(s, ted)?.text, 'procedura ve 14:25');
});

zkus('po startu už není co odpočítávat', () => {
  const s = { rozjizdky: [r('Probiha', za(-600))] };
  assert.equal(casomira(s, ted0), null);
});

zkus('bez času startu se nedosazuje nic', () => {
  assert.equal(casomira({ rozjizdky: [r('Planovana', null)] }, ted0), null);
});

zkus('ze dvou plánovaných se bere ta bližší', () => {
  const s = { rozjizdky: [
    r('Planovana', '2027-05-15T16:00:00+02:00'),
    r('Planovana', '2027-05-15T12:30:00+02:00'),
  ] };
  const ted = Date.parse('2027-05-15T11:00:00+02:00');
  assert.equal(casomira(s, ted)?.text, 'procedura ve 12:25');
});

// ---------------------------------------------------------------------------
// Věta o tom, kde je závodní den.
// ---------------------------------------------------------------------------

type Den = Parameters<typeof stavDne>[0];
const den = (
  rozjizdky: { stav: string; startV: string | null }[],
  extra: Partial<Den> = {},
): Den =>
  ({
    rozjizdky: rozjizdky.map((r, i) => ({ cislo: i + 1, ...r })),
    stav: 'Vypsany',
    vysledkySkryte: false,
    oknoDo: null,
    konecDne: null,
    ...extra,
  }) as unknown as Den;

console.log('\nVěta o závodním dni');

zkus('před rozpravou se čeká na rozpravu', () => {
  assert.equal(stavDne(den([{ stav: 'Planovana', startV: null }]), TED), 'Čeká se na rozpravu');
});

zkus('po rozpravě už se na ni nečeká', () => {
  const po = den([{ stav: 'Planovana', startV: null }], { oknoDo: za(10 * 3600) });
  assert.equal(stavDne(po, TED), 'Po rozpravě — čeká se na start');
});

zkus('po tvrdém konci okna se netvrdí nic navíc', () => {
  const pozde = den([{ stav: 'Planovana', startV: null }], { oknoDo: za(-60) });
  assert.equal(stavDne(pozde, TED), 'Čeká se na rozpravu');
});

zkus('běžící rozjížďka přebije všechno', () => {
  const jede = den(
    [{ stav: 'Probiha', startV: za(-300) }, { stav: 'Planovana', startV: za(120) }],
    { oknoDo: za(3600) },
  );
  assert.match(stavDne(jede, TED), /^Rozjížďka běží/);
});

zkus('blížící se start má přednost před počtem odjetých', () => {
  const pred = den(
    [{ stav: 'Dokoncena', startV: za(-3600) }, { stav: 'Planovana', startV: za(120) }],
    { oknoDo: za(3600) },
  );
  assert.equal(stavDne(pred, TED), 'startovní procedura 2:00');
});

zkus('jinak se řekne, kolik se odjelo', () => {
  const po = den(
    [{ stav: 'Dokoncena', startV: za(-7200) }, { stav: 'Dokoncena', startV: za(-3600) }],
    { oknoDo: za(3600) },
  );
  assert.equal(stavDne(po, TED), 'Odjeto 2 rozjížďky');
});

zkus('skrytý ročník: odjetá regata se netváří jako regata před startem', () => {
  // Ročník se skrytými výsledky nevydá rozjížďky vůbec.
  const skryto = den([], { stav: 'Odjety', vysledkySkryte: true, oknoDo: za(-3600) });
  assert.equal(stavDne(skryto, TED), 'Odjeto — výsledky ročník zatím nezveřejnil.');
});

// Jedeme do přístavu v 11:50 pražského času (TED je 12:00), pro dnešek,
// tedy do pražské půlnoci — 22:00 UTC.
type Konec = NonNullable<Den['konecDne']>;
const PRO_DNESEK: Konec = {
  v: za(-600),
  duvod: 'NedostatekVetru',
  regataKonci: false,
  platiDo: '2027-05-15T22:00:00Z',
  vratitDo: za(300),
};

zkus('konec dne má přednost před počtem odjetých', () => {
  const s = den(
    [{ stav: 'Dokoncena', startV: za(-7200) }, { stav: 'Planovana', startV: null }],
    { oknoDo: za(3600), konecDne: PRO_DNESEK },
  );
  assert.equal(stavDne(s, TED), 'Pro dnešek konec — jedeme do přístavu od 11:50 · Nedostatek větru');
});

zkus('odložená rozjížďka po konci dne netvrdí, že se čeká na start', () => {
  // Odložená zůstává plánovaná bez času; po rozpravě by z ní bylo
  // „Po rozpravě — čeká se na start".
  const s = den([{ stav: 'Planovana', startV: null }], { oknoDo: za(3600), konecDne: PRO_DNESEK });
  assert.match(stavDne(s, TED), /^Pro dnešek konec — jedeme do přístavu/);
});

zkus('běžící rozjížďka i časomíra jdou před konec dne', () => {
  const jede = den([{ stav: 'Probiha', startV: za(-300) }], { konecDne: PRO_DNESEK });
  assert.match(stavDne(jede, TED), /^Rozjížďka běží/);
  const startuje = den([{ stav: 'Planovana', startV: za(120) }], { konecDne: PRO_DNESEK });
  assert.equal(stavDne(startuje, TED), 'startovní procedura 2:00');
});

zkus('o půlnoci pro dnešek zhasne i na tabuli, která běží od rána', () => {
  const s = den([{ stav: 'Dokoncena', startV: za(-7200) }], { konecDne: PRO_DNESEK });
  assert.equal(stavDne(s, Date.parse('2027-05-15T22:00:00Z')), 'Odjeto 1 rozjížďka');
});

zkus('konec regaty půlnocí nezhasne', () => {
  const s = den(
    [{ stav: 'Dokoncena', startV: za(-7200) }],
    { konecDne: { ...PRO_DNESEK, regataKonci: true, platiDo: null, duvod: null } },
  );
  assert.equal(stavDne(s, Date.parse('2027-05-16T08:00:00Z')), 'Regata skončila — jedeme do přístavu od 11:50');
});

// --- rozdelStav: předpona a údaj na kartě spodního pásu ---

zkus('"jede se 12:30" se dělí na předponu a čas', () => {
  assert.deepEqual(rozdelStav('jede se 12:30'), { predpona: 'jede se ', hodnota: '12:30' });
});

zkus('„Startuje za 3:45" taky', () => {
  assert.deepEqual(rozdelStav('Startuje za 3:45'), { predpona: 'Startuje za ', hodnota: '3:45' });
});

zkus('stav bez údaje se nedělí', () => {
  assert.deepEqual(rozdelStav('Odjeto'), { predpona: '', hodnota: 'Odjeto' });
  assert.deepEqual(rozdelStav('zrušena'), { predpona: '', hodnota: 'zrušena' });
});

zkus('číslo bez dvojtečky údaj není', () => {
  assert.deepEqual(rozdelStav('za 3 minuty'), { predpona: '', hodnota: 'za 3 minuty' });
});

console.log(`\n${prosly} kontrol prošlo.`);

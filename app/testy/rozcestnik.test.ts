/**
 * Co appka nabídne tomu, kdo ji zapnul — a komu rozcestník vůbec neukáže.
 *
 * Měří se pravidlo, ne vykreslení: že sledování je podlaha a je tam
 * i u nepřihlášeného, že velení přebíjí loď, že se rozcestí přeskočí tomu,
 * kdo má nad podlahou jedinou věc, a že se zvýrazní nejvýš jedna dlaždice.
 */
import assert from 'node:assert/strict';

import type { Ja } from '../src/lib/api.ts';
import { dlazdice, kamRovnou, type RegataVKalendari, type Stav } from '../src/lib/rozcestnik.ts';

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

const ja = (
  opravneni: { role: string; serie: string; zavod?: string | null }[] = [],
  kdePomaha: { serie: string; zavod: string }[] = [],
  web: string[] = [],
): Ja =>
  ({
    id: '00000000-0000-0000-0000-000000000001',
    zobrazovane: 'Miloš Zvonař',
    email: null,
    opravneni: opravneni.map((o) => ({ ...o, zavod: o.zavod ?? null })),
    kdePomaha,
    web,
  }) as unknown as Ja;

const DNES: Stav['dnes'] = { lod: 'Far Star III', cisloPlachty: 'CZE 142' };

const klice = (s: Stav) => dlazdice(s).map((d) => d.klic);

zkus('nepřihlášený nemá žádnou dlaždici, jen kalendář (ZA7-1)', () => {
  assert.deepEqual(klice({ ja: null, dnes: null }), []);
  assert.equal(kamRovnou(dlazdice({ ja: null, dnes: null })), null);
});

zkus('dlaždice Sledování zmizela — kalendář je úvod sám (ZA7-9)', () => {
  const vsichni: Stav[] = [
    { ja: null, dnes: null },
    { ja: ja(), dnes: DNES },
    { ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: null },
  ];
  for (const s of vsichni) assert.ok(!(klice(s) as string[]).includes('sledovani'), JSON.stringify(klice(s)));
});

zkus('velení přebíjí loď', () => {
  // Rozhodčí s vlastní plachetnicí přišel k vodě velet. Kdyby byl nahoře
  // závod, hledal by start pod ním.
  const k = klice({ ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: DNES });
  assert.deepEqual(k, ['velim', 'stavim', 'zavod']);
});

zkus('závodníkovi se rozcestník nekreslí', () => {
  // Filip, 26. 11. 2026: „v okamžiku, kdy to bude jenom závodník, tak
  // vlastně ani nepotřebuje zobrazovat ten rozcestník."
  const d = dlazdice({ ja: ja(), dnes: DNES });
  assert.deepEqual(d.map((x) => x.klic), ['zavod']);
  assert.equal(kamRovnou(d), '/zavodnik');
});

zkus('rozhodčí rozcestník dostane — jedna role, víc vstupů', () => {
  const d = dlazdice({ ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: null });
  assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim']);
  assert.equal(kamRovnou(d), null);
});

zkus('bez kalendáře se úvod nepřeskakuje ani pomocníkovi', () => {
  // Bez kalendáře se neví, jestli je dnes den regaty (ZA7-10).
  const kdo = ja([], [{ serie: '2027', zavod: 'radava' }]);
  const d = dlazdice({ ja: kdo, dnes: null });
  assert.deepEqual(d.map((x) => x.klic), ['stavim']);
  assert.equal(kamRovnou(d), null);
});

zkus('pomocník, který dnes i závodí, rozcestník dostane', () => {
  const kdo = ja([], [{ serie: '2027', zavod: 'radava' }]);
  assert.equal(kamRovnou(dlazdice({ ja: kdo, dnes: DNES })), null);
});

zkus('cíle stavby mají tytéž tři případy jako dřív nabídka', () => {
  const kam = (s: Stav) => dlazdice(s).find((d) => d.klic === 'stavim')?.cil;
  assert.equal(
    kam({ ja: ja([{ role: 'Organizator', serie: '2027', zavod: 'radava' }]), dnes: null }),
    '/serie/2027/zavody/radava/stavba',
  );
  // Rozhodčí ročníku může stavět kdekoliv v něm — vybrat za něj první
  // regatu by znamenalo pípat do cizí.
  assert.equal(
    kam({ ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: null }),
    '/serie/2027/stavba',
  );
  // Správce celého webu nemá ročník, tak ať si vybere.
  assert.equal(kam({ ja: ja([], [], ['Spravce']), dnes: null }), '/rocniky');
});

zkus('velení bez zastávky vede na ročník, ne do cizí regaty', () => {
  const d = dlazdice({ ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: null });
  assert.equal(d.find((x) => x.klic === 'velim')?.cil, '/serie/2027');
});

zkus('zvýrazněná je nejvýš jedna, a nikdy ztlumená', () => {
  const pripady: Stav[] = [
    { ja: null, dnes: null },
    { ja: ja(), dnes: DNES },
    { ja: ja([{ role: 'Rozhodci', serie: '2027' }]), dnes: DNES },
    { ja: ja([{ role: 'Organizator', serie: '2027', zavod: 'radava' }]), dnes: null },
  ];
  for (const s of pripady) {
    const d = dlazdice(s);
    const hlavni = d.filter((x) => x.hlavni);
    assert.ok(hlavni.length <= 1, `zvýrazněných ${hlavni.length}`);
    assert.ok(!hlavni.some((x) => x.ztlumena), 'zvýrazněná ztlumená');
  }
});

zkus('nad jedinou dlaždicí se nezvýrazňuje nic', () => {
  // Zvýraznění je rozlišení. Nad jednou položkou nerozlišuje nic.
  assert.ok(!dlazdice({ ja: ja(), dnes: DNES }).some((d) => d.hlavni));
});

zkus('jméno lodi a číslo plachty jdou na dlaždici závodu', () => {
  const d = dlazdice({ ja: ja(), dnes: DNES }).find((x) => x.klic === 'zavod');
  assert.equal(d?.kontext, 'Far Star III · CZE 142');
  // Loď bez čísla plachty nesmí skončit s visícím oddělovačem.
  const bez = dlazdice({ ja: ja(), dnes: { lod: 'Mimoň', cisloPlachty: null } }).find(
    (x) => x.klic === 'zavod',
  );
  assert.equal(bez?.kontext, 'Mimoň');
});

zkus('správce ročníku velí a rozcestník dostane', () => {
  // <b>Skutečný případ z produkce, 26. 11. 2026.</b> Filip má na ročníku
  // 2026-nanecisto roli Spravce a nic jiného; server mu podle
  // `Prava.Pokryva` dovolí rozhodčího i organizátora. Rozcestník mu ale
  // *Velím regatě* nenabídl, zbyla jediná dlaždice nad podlahou a pravidlo
  // jediné možnosti ho odvezlo do stavby. Vypadalo to, že appka
  // přihlášeného nepozná.
  const kdo = ja([{ role: 'Spravce', serie: '2026-nanecisto' }], [], ['Spravce']);
  const d = dlazdice({ ja: kdo, dnes: null });
  assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim']);
  assert.equal(kamRovnou(d), null);
  assert.equal(d[0].cil, '/serie/2026-nanecisto');
});

zkus('správce celého webu bez ročníku si vybere sám', () => {
  // Role na celý web chodí v `JaDto.Web`, ne jako oprávnění s prázdnou
  // sérií — kdo se dívá jen do `opravneni`, toho správce mine.
  const d = dlazdice({ ja: ja([], [], ['Spravce']), dnes: null });
  assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim']);
  assert.equal(d.find((x) => x.klic === 'velim')?.cil, '/rocniky');
});

zkus('editor webu nevelí a nestaví', () => {
  // Editor píše o závodech, nezasahuje do nich.
  const d = dlazdice({ ja: ja([{ role: 'Editor', serie: '2027' }], [], ['Editor']), dnes: null });
  assert.deepEqual(d.map((x) => x.klic), []);
});

// ---------- okno řízení a stavby (konzilium 9. 12. 2026, ZAVER.md A-3, A-4)

/** Poledne pražského času v daný den. */
const den = (iso: string) => Date.parse(`${iso}T10:00:00Z`);
const RADAVA: RegataVKalendari = {
  serie: '2027',
  slug: 'radava',
  nazev: 'Radavská regata',
  datum: '2027-06-12',
  datumKonce: '2027-06-13',
  stav: 'Vypsany',
};
const ZAHAJENI: RegataVKalendari = {
  serie: '2027',
  slug: 'zahajeni',
  nazev: 'Zahájení sezóny',
  datum: '2027-05-01',
  datumKonce: null,
  stav: 'Odjety',
};
const KAL = [ZAHAJENI, RADAVA];
const poradatel = ja([{ role: 'Organizator', serie: '2027', zavod: 'radava' }]);
const rozhodci = ja([{ role: 'Rozhodci', serie: '2027' }]);

zkus('pořadatel v lednu vidí své role ztlumené a zůstane na úvodu (ZA7-11)', () => {
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: KAL, ted: den('2027-01-15') });
  assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim']);
  assert.ok(d.every((x) => x.ztlumena && !x.hlavni));
  assert.equal(d[0].kontext, 'nejbližší Radavská regata, 12. června');
  assert.equal(d[0].cil, '/serie/2027/zavody/radava');
  assert.equal(kamRovnou(d), null);
});

zkus('den před regatou se staví, řízení je ztlumené, úvod se nepřeskočí', () => {
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: KAL, ted: den('2027-06-11') });
  assert.deepEqual(d.map((x) => x.klic), ['stavim', 'velim']);
  assert.ok(!d[0].ztlumena && d[1].ztlumena);
  assert.equal(d[0].cil, '/serie/2027/zavody/radava/stavba');
  // Den předem není den regaty (ZA7-10).
  assert.equal(kamRovnou(d), null);
});

zkus('stavba den předem s lodí, která dnes nejede: úvod, ne stavitel', () => {
  // Plná dlaždice stavby den předem úvod nepřeskočí (ZA7-10); v lednu ji
  // to dřív poslalo do stavitele jen díky oknu.
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: KAL, ted: den('2027-06-11') });
  assert.equal(d.filter((x) => !x.ztlumena).length, 1);
  assert.equal(kamRovnou(d), null);
});

zkus('ve dnech regaty se řídí i staví — rozcestník', () => {
  for (const iso of ['2027-06-12', '2027-06-13']) {
    const d = dlazdice({ ja: poradatel, dnes: null, kalendar: KAL, ted: den(iso) });
    assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim'], iso);
    assert.equal(d[0].cil, '/serie/2027/zavody/radava?rizeni=1');
    assert.equal(d[0].kontext, 'Radavská regata');
    assert.equal(kamRovnou(d), null);
  }
});

zkus('den po regatě už nic', () => {
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: KAL, ted: den('2027-06-14') });
  assert.deepEqual(d.map((x) => x.klic), []);
});

zkus('pořadatel jiné zastávky v den cizí regaty neřídí', () => {
  const kdo = ja([{ role: 'Organizator', serie: '2027', zavod: 'zahajeni' }]);
  const d = dlazdice({ ja: kdo, dnes: null, kalendar: KAL, ted: den('2027-06-12') });
  assert.deepEqual(d.map((x) => x.klic), []);
});

zkus('rozhodčí ročníku řídí kteroukoli dnešní zastávku', () => {
  // Zástup za nemocného kolegu: server ho pustí (SmiUVody), appka taky.
  const d = dlazdice({ ja: rozhodci, dnes: null, kalendar: KAL, ted: den('2027-06-12') });
  assert.equal(d[0].klic, 'velim');
  assert.equal(d[0].cil, '/serie/2027/zavody/radava?rizeni=1');
});

zkus('zrušená regata okno nedává', () => {
  const zrusena = { ...RADAVA, stav: 'Zruseny' };
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: [zrusena], ted: den('2027-06-12') });
  assert.deepEqual(d.map((x) => x.klic), []);
});

zkus('závodník v den regaty s kalendářem dál jde rovnou na svou loď', () => {
  const d = dlazdice({ ja: ja(), dnes: DNES, kalendar: [], ted: den('2027-06-12') });
  assert.equal(kamRovnou(d), '/zavodnik');
});

zkus('bez kalendáře se dlaždice velitele ukážou jako dřív', () => {
  const d = dlazdice({ ja: poradatel, dnes: null, kalendar: null, ted: den('2027-01-15') });
  assert.deepEqual(d.map((x) => x.klic), ['velim', 'stavim']);
  assert.equal(d[0].cil, '/serie/2027/zavody/radava?rizeni=1');
});

console.log(`  ${prosly} prošlo`);

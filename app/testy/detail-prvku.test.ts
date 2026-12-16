/**
 * Co detail prvku nabídne.
 *
 * Měří se tři rozhodnutí konzilia naráz: že chybějící akce **chybí**
 * a nezešedivuje se, že pomocník smí přesouvat, ale ne sebrat, a že
 * u značky se dvěma průjezdy má odstranění každý průjezd svoje
 * (Filip, 15. 12. 2026; konzilium ho tam původně nechtělo).
 */
import assert from 'node:assert/strict';

import { akceDetailu, bojeKSebrani, popisOdstraneni, type StavDetailu } from '../src/lib/detail-prvku.ts';
import { odstranPrvek } from '../src/lib/stavba/ukony.ts';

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

const zaklad: StavDetailu = {
  naServeru: true,
  zamceno: false,
  opakuje: false,
  jePomocnik: false,
};

zkus('zamčená trať nenabídne nic, když ji ten, kdo se dívá, odemknout nesmí', () => {
  assert.deepEqual(akceDetailu({ ...zaklad, zamceno: true }), []);
  assert.deepEqual(
    akceDetailu({ ...zaklad, zamceno: true, smiOdemknout: true, jePomocnik: true }),
    [],
  );
});

zkus('u přijaté trati nabídne detail jen odemčení (TR3a)', () => {
  assert.deepEqual(akceDetailu({ ...zaklad, zamceno: true, smiOdemknout: true }), ['odemknout']);
  // Odemčení u rozestavěné trati nedává smysl.
  assert.ok(!akceDetailu({ ...zaklad, smiOdemknout: true }).includes('odemknout'));
});

zkus('Sebrat z vody v detailu není (TR3c)', () => {
  assert.ok(!(akceDetailu(zaklad) as string[]).includes('sebrat'));
});

zkus('přesun je první, protože měří a je to hlavní práce dne', () => {
  assert.equal(akceDetailu(zaklad)[0], 'presunout');
});

zkus('prvek, který nedošel na server, nemá přesun ani fotku', () => {
  const a = akceDetailu({ ...zaklad, naServeru: false });
  assert.ok(!a.includes('presunout'));
  assert.ok(!a.includes('vyfotit'));
  assert.ok(!a.includes('vybrat-z-galerie'));
  // Co jde bez serverových čísel, zůstává.
  assert.ok(a.includes('barva-a-tvar'));
});

zkus('galerie stojí nad foťákem kvůli chybějícímu EXIF', () => {
  const a = akceDetailu(zaklad);
  assert.ok(a.indexOf('vybrat-z-galerie') < a.indexOf('vyfotit'));
});

zkus('pomocník smí přesunout, ale ne odstranit', () => {
  const a = akceDetailu({ ...zaklad, jePomocnik: true });
  assert.ok(a.includes('presunout'));
  assert.ok(!a.includes('odstranit'));
});

zkus('detail pořadí nemění — výš a níž jsou v seznamu trati', () => {
  const a = akceDetailu(zaklad) as string[];
  assert.ok(!a.includes('vys') && !a.includes('niz'));
});

zkus('u značky se dvěma průjezdy jde odstranit, ale ne vyměnit', () => {
  const dvakrat = akceDetailu({ ...zaklad, opakuje: true });
  assert.ok(dvakrat.includes('odstranit'));
  assert.ok(!dvakrat.includes('vymenit'));
  assert.ok(!akceDetailu({ ...zaklad, opakuje: true, jePomocnik: true }).includes('odstranit'));
  // Přesun zůstává: míří na bóji, a ta je jedna.
  assert.ok(dvakrat.includes('presunout'));
  // A jinak je odstranění poslední.
  const a = akceDetailu(zaklad);
  assert.equal(a[a.length - 1], 'odstranit');
});

zkus('start a cíl na vlastních bójích jdou odstranit (TR3d)', () => {
  assert.ok(akceDetailu({ ...zaklad, opakuje: false }).includes('odstranit'));
});

zkus('tlačítko odstranění říká, který průjezd to je', () => {
  const boje = { typ: 'OtocnaBoje', poradi: 2, jmeno: 'bóje 1' };
  assert.equal(popisOdstraneni(boje, 1), 'Odstranit z trati');
  assert.equal(popisOdstraneni(boje, 2), 'Odstranit 2. bóje 1');
  assert.equal(popisOdstraneni({ ...boje, poradi: 4 }, 2), 'Odstranit 4. bóje 1');
  // Start a cíl na společné čáře.
  assert.equal(popisOdstraneni({ typ: 'Start', poradi: 1, jmeno: 'start' }, 2), 'Odstranit start');
  assert.equal(popisOdstraneni({ typ: 'Cil', poradi: 5, jmeno: 'cíl' }, 2), 'Odstranit cíl');
});

const k = (id: number) => ({ id });
zkus('odstraněný průjezd nechá bóji stát, dokud po ní vede jiný', () => {
  const prvky = [
    { id: 2, a: k(12), b: null },
    { id: 4, a: k(12), b: null },
  ];
  assert.deepEqual(bojeKSebrani(prvky, 2), []);
  // Druhý průjezd je poslední, když první už odchází.
  assert.deepEqual(bojeKSebrani(prvky.filter((p) => p.id !== 2), 4), [12]);
});
zkus('odstranění sebere jen bóje, které nezůstaly v jiném prvku', () => {
  const prvky = [
    { id: 1, a: k(10), b: k(11) }, // start
    { id: 2, a: k(12), b: null }, // návětrná
    { id: 3, a: k(10), b: k(13) }, // cíl sdílí levý konec startu
  ];
  assert.deepEqual(bojeKSebrani(prvky, 1), [11]);
  assert.deepEqual(bojeKSebrani(prvky, 2), [12]);
  assert.deepEqual(bojeKSebrani(prvky, 9), []);
  // Brána na jedné bóji ji nesebere dvakrát.
  assert.deepEqual(bojeKSebrani([{ id: 4, a: k(20), b: k(20) }], 4), [20]);
});

async function zkusA(nazev: string, f: () => Promise<void>) {
  try {
    await f();
    prosly += 1;
    console.log('  ok   ' + nazev);
  } catch (e) {
    console.log('  CHYBA ' + nazev + ': ' + (e as Error).message);
    process.exitCode = 1;
  }
}

await zkusA('odstranění nejdřív smaže prvek, pak sebere bóje', async () => {
  const deje: string[] = [];
  await odstranPrvek(
    { serie: 's', zavod: 'z', prvek: 2, boje: [12, 13] },
    async (_s, _z, p) => void deje.push(`smaz ${p}`),
    async (_s, _z, b) => void deje.push(`seber ${b}`),
  );
  assert.deepEqual(deje, ['smaz 2', 'seber 12', 'seber 13']);
});

await zkusA('prvek smazaný minulým pokusem (404) nebrání sebrání', async () => {
  const deje: string[] = [];
  await odstranPrvek(
    { serie: 's', zavod: 'z', prvek: 2, boje: [12] },
    async () => {
      throw Object.assign(new Error('pryč'), { stav: 404 });
    },
    async (_s, _z, b) => void deje.push(`seber ${b}`),
  );
  assert.deepEqual(deje, ['seber 12']);
});

await zkusA('odmítnuté smazání bóji nesebere', async () => {
  const deje: string[] = [];
  await assert.rejects(
    odstranPrvek(
      { serie: 's', zavod: 'z', prvek: 2, boje: [12] },
      async () => {
        throw Object.assign(new Error('zamčeno'), { stav: 400 });
      },
      async (_s, _z, b) => void deje.push(`seber ${b}`),
    ),
  );
  assert.deepEqual(deje, []);
});

console.log(`\n  ${prosly} v pořádku`);

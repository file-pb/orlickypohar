/**
 * Co stojí v pravém sloupci řádky trati.
 *
 * Měří se pravidlo, ne vykreslení: že hotová řádka **mlčí**, že zámek
 * přebíjí všechno ostatní, a že stavy jdou v pořadí, které plyne z toho,
 * co každý z nich dovoluje — ne ze závažnosti.
 */
import assert from 'node:assert/strict';

import {
  jeZMapy,
  bokKonceLinie,
  konceZleva,
  dvoukonec,
  popisekBoku,
  predpisPrvku,
  predpisRadky,
  stavRadky,
  najdiOtevrenou,
  znackyZTrati,
  type KonecProRadku,
  type VstupRadky,
  radkySeznamu,
  radkyPrvku,
  nadpisRadky,
} from '../src/lib/radka-trati.ts';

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

const nic: VstupRadky = {
  zamceno: false,
  veFronte: false,
  chybiDruhyKonec: false,
  zPlanu: false,
  bezFotky: false,
};

zkus('hotová řádka mlčí, protože je nejčastější', () => {
  assert.equal(stavRadky(nic), null);
});

zkus('u zamčené trati řádka mlčí, i když chybí fotka a jde o plán', () => {
  // Zámek je jednou nahoře v bloku Přijetí, ne u každé značky.
  assert.equal(stavRadky({ ...nic, zamceno: true, bezFotky: true, zPlanu: true }), null);
});

zkus('fronta je dřív než chybějící konec', () => {
  assert.equal(stavRadky({ ...nic, veFronte: true, chybiDruhyKonec: true }), 'čeká');
});

zkus('chybějící konec je dřív než plán', () => {
  assert.equal(stavRadky({ ...nic, chybiDruhyKonec: true, zPlanu: true }), 'chybí druhý konec');
});

zkus('bod jen z mapy řádka řekne (TR1-3, 14. 12. 2026)', () => {
  assert.equal(stavRadky({ ...nic, zPlanu: true, bezFotky: true }), 'z mapy');
  assert.ok(jeZMapy([{ zdroj: 'Telefon' }, { zdroj: 'Mapa' }]));
  assert.ok(!jeZMapy([{ zdroj: 'Telefon' }, { zdroj: 'Qr' }]));
});

zkus('chybějící fotku řádka neříká — místo ní je náhled, když fotka je', () => {
  assert.equal(stavRadky({ ...nic, bezFotky: true }), null);
});

const boje = (id: number, nazev: string): KonecProRadku => ({
  id,
  nazev,
  sirka: 49.516,
  delka: 14.165,
  zdroj: 'Telefon',
  fotek: 2,
});

const A = boje(1, 'Otočná 1');
const B = boje(2, 'Brána levá');
const C = boje(3, 'Brána pravá');

zkus('dvě kola na jednu bóji dají jednu značku, ne dva řádky', () => {
  const z = znackyZTrati([
    { poradi: 1, typ: 'OtocnaBoje', strana: 'PoLeve', a: A },
    { poradi: 2, typ: 'Brana', a: B, b: C },
    { poradi: 3, typ: 'OtocnaBoje', strana: 'PoLeve', a: A },
  ]);
  assert.equal(z.length, 3);
  assert.equal(z[0].boje.id, 1);
  assert.equal(z[0].prujezdu, 2);
  // Pořadí je pořadí prvního výskytu, ne pořadí prvků.
  assert.deepEqual(z.map((x) => x.boje.id), [1, 2, 3]);
});

zkus('oba konce brány jsou dvě značky, každá jednou', () => {
  const z = znackyZTrati([{ poradi: 1, typ: 'Brana', a: B, b: C }]);
  assert.equal(z.length, 2);
  assert.ok(z.every((x) => x.prujezdu === 1));
});

zkus('otevřená značka se najde i po přesunu, kdy má bóje nové id', () => {
  const trat = (a: typeof A, b: typeof B) => [
    { id: 11, poradi: 1, typ: 'OtocnaBoje', strana: 'PoLeve', a },
    { id: 12, poradi: 2, typ: 'Brana', a: C, b },
    { id: 13, poradi: 3, typ: 'OtocnaBoje', strana: 'PoPrave', a },
  ];
  const pred = znackyZTrati(trat(A, B));
  const po = trat({ ...boje(9, 'Otočná 1'), sirka: 49.6 }, boje(8, 'Brána levá'));
  const nova = najdiOtevrenou(po, pred.find((z) => z.boje.id === 1)!);
  assert.equal(nova?.boje.id, 9);
  assert.equal(nova?.boje.sirka, 49.6);
  assert.equal(nova?.prujezdu, 2);
  // Druhý konec brány nesmí spadnout na ten první.
  assert.equal(najdiOtevrenou(po, pred.find((z) => z.boje.id === 2)!)?.boje.id, 8);
  // Nepřesunutá zůstává, zmizelá značka není žádná jiná.
  assert.equal(najdiOtevrenou(po, pred.find((z) => z.boje.id === 3)!)?.boje.id, 3);
  assert.equal(najdiOtevrenou([], pred[0]), null);
});

zkus('chybějící druhý konec se pozná jen u dvoukoncového typu', () => {
  const chybi = znackyZTrati([{ poradi: 1, typ: 'Brana', a: B }]);
  assert.equal(chybi[0].chybiDruhyKonec, true);
  const neni = znackyZTrati([{ poradi: 1, typ: 'OtocnaBoje', strana: 'PoLeve', a: A }]);
  assert.equal(neni[0].chybiDruhyKonec, false);
});

zkus('dvoukonec je opsaný ze serveru jako pravidlo negativní', () => {
  assert.equal(dvoukonec('OtocnaBoje'), false);
  assert.equal(dvoukonec('PrujezdniBoje'), false);
  assert.equal(dvoukonec('Brana'), true);
  assert.equal(dvoukonec('Start'), true);
  // Typ, který ještě neexistuje, je dvoukoncový — tak to má server.
  assert.equal(dvoukonec('NecoNoveho'), true);
});

zkus('sloveso řekne, jestli se obeplouvá, nebo jen míjí', () => {
  // Do 26. 11. 2026 tu stálo „ponechat" u otočné a „nechat" u průjezdní —
  // rozdíl jediného písmene mezi točením a projetím.
  assert.equal(predpisPrvku('OtocnaBoje', 'PoLeve'), 'obeplout po levoboku');
  assert.equal(predpisPrvku('PrujezdniBoje', 'PoLeve'), 'minout po levoboku');
  assert.notEqual(
    predpisPrvku('OtocnaBoje', 'PoLeve').split(' ')[0],
    predpisPrvku('PrujezdniBoje', 'PoLeve').split(' ')[0],
  );
});

zkus('bok ano, směr otáčení ne', () => {
  // Nálezy J7 a J8: ponechat znak po levoboku znamená točit doprava,
  // a to směrnice neříká. Předpis proto o směru mlčet musí.
  for (const bok of ['PoLeve', 'PoPrave']) {
    const p = predpisPrvku('OtocnaBoje', bok);
    assert.ok(!/doprava|doleva|vlevo|vpravo/.test(p), p);
  }
  assert.equal(predpisPrvku('OtocnaZona'), 'otočit se za linií');
});

zkus('bez zapsané strany se bok nevymýšlí', () => {
  assert.equal(predpisPrvku('OtocnaBoje'), 'obeplout');
  assert.equal(predpisPrvku('PrujezdniBoje'), 'minout');
});

zkus('jeden průjezd je holý předpis', () => {
  assert.equal(predpisRadky(['obeplout po levoboku']), 'obeplout po levoboku');
  assert.equal(predpisRadky([]), null);
});

zkus('shodné průjezdy řeknou, že se jede dvakrát', () => {
  // `2×` u jména skončilo 26. 11. 2026, ale mlčet o opakování nejde:
  // na řádce je značka jedna a jinak to z ní nepoznáš.
  assert.equal(
    predpisRadky(['obeplout po levoboku', 'obeplout po levoboku']),
    'obeplout po levoboku, podruhé stejně',
  );
});

zkus('tři a víc shodných průjezdů se nevyjmenovává', () => {
  assert.equal(
    predpisRadky(['obeplout po levoboku', 'obeplout po levoboku', 'obeplout po levoboku']),
    'obeplout po levoboku, a tak pokaždé',
  );
});

zkus('maraton nemá číslo, krouží pořád', () => {
  assert.equal(
    predpisRadky(['obeplout po levoboku', 'obeplout po levoboku'], true),
    'obeplout po levoboku, a tak pokaždé',
  );
});

zkus('po obrátce opačnou stranou řekne řádka jen ten rozdíl', () => {
  assert.equal(
    predpisRadky(['obeplout po levoboku', 'obeplout po pravoboku']),
    'obeplout po levoboku, podruhé po pravoboku',
  );
});

zkus('třetí průjezd dostane vlastní řadovou číslovku', () => {
  assert.equal(
    predpisRadky(['obeplout po levoboku', 'obeplout po pravoboku', 'obeplout po levoboku']),
    'obeplout po levoboku, podruhé po pravoboku, potřetí po levoboku',
  );
});

zkus('bez společného začátku se nic neořezává', () => {
  assert.equal(predpisRadky(['start', 'cíl']), 'start, podruhé cíl');
});

zkus('ořezává se po celých slovech, ne uprostřed', () => {
  // „pravoboku" a „pravobok" mají společný kus písmen, ne slovo.
  assert.equal(
    predpisRadky(['minout po levoboku', 'projet bránou']),
    'minout po levoboku, podruhé projet bránou',
  );
});

// Start na Orlíku, čára východ–západ, plavidlo na východě, bóje na západě.
const konec = (id: number, sirka: number, delka: number): KonecProRadku =>
  ({ id, nazev: `k${id}`, sirka, delka, zdroj: 'Telefon', fotek: 0 });
const plavidlo = konec(1, 49.52, 14.172);
const bojeStartu = konec(2, 49.52, 14.168);

zkus('start na sever: plavidlo na východě je pravobok, bóje levobok', () => {
  const p = { id: 1, poradi: 1, typ: 'Start', a: plavidlo, b: bojeStartu, smer: 'S' as const };
  assert.equal(bokKonceLinie(p, 1), 'pravobok');
  assert.equal(bokKonceLinie(p, 2), 'levobok');
});

zkus('obrácený směr průjezdu obrátí i boky', () => {
  const p = { id: 1, poradi: 1, typ: 'Start', a: plavidlo, b: bojeStartu, smer: 'J' as const };
  assert.equal(bokKonceLinie(p, 1), 'levobok');
});

zkus('bez směru, bez druhého konce nebo u bóje trati bok neříká nic', () => {
  assert.equal(bokKonceLinie({ id: 1, poradi: 1, typ: 'Start', a: plavidlo, b: bojeStartu }, 1), null);
  assert.equal(bokKonceLinie({ id: 1, poradi: 1, typ: 'Start', a: plavidlo, smer: 'S' }, 1), null);
  assert.equal(bokKonceLinie({ id: 1, poradi: 1, typ: 'OtocnaBoje', a: plavidlo, smer: 'S' }, 1), null);
});

zkus('konce startu jdou zleva: levobok první, i když se pípal druhý', () => {
  const p = { id: 1, poradi: 1, typ: 'Start', a: plavidlo, b: bojeStartu, smer: 'S' as const };
  assert.deepEqual(konceZleva(p).map((k) => k.id), [2, 1]);
  assert.deepEqual(radkyPrvku([p])[0].konce.map((k) => k.id), [2, 1]);
  const opacne = { ...p, smer: 'J' as const };
  assert.deepEqual(konceZleva(opacne).map((k) => k.id), [1, 2]);
});

zkus('bez směru zůstává pořadí uložení', () => {
  const p = { id: 1, poradi: 1, typ: 'Brana', a: plavidlo, b: bojeStartu };
  assert.deepEqual(konceZleva(p).map((k) => k.id), [1, 2]);
});

zkus('popisek do detailu říká bok i čáru', () => {
  const [z] = znackyZTrati([
    { id: 1, poradi: 1, typ: 'Cil', a: plavidlo, b: bojeStartu, smer: 'S' as const },
  ]);
  assert.equal(popisekBoku(z), 'pravobok cíle');
});

zkus('start a cíl na týchž bójích opačným směrem: řeknou se oba boky', () => {
  const z = znackyZTrati([
    { id: 1, poradi: 1, typ: 'Start', a: plavidlo, b: bojeStartu, smer: 'S' as const },
    { id: 2, poradi: 2, typ: 'Cil', a: plavidlo, b: bojeStartu, smer: 'J' as const },
  ]).find((x) => x.boje.id === 1)!;
  assert.equal(popisekBoku(z), 'pravobok startu · levobok cíle');
});

zkus('brána je v seznamu jeden řádek (Filip, 4. 12. 2026)', () => {
  const k = (id: number, nazev: string) => ({ id, nazev, sirka: 49.5, delka: 14.1, zdroj: 'Telefon', fotek: 0 });
  const radky = radkySeznamu(znackyZTrati([
    { id: 1, poradi: 1, typ: 'OtocnaBoje', strana: 'PoLeve', a: k(1, 'návětrná') },
    { id: 2, poradi: 2, typ: 'Brana', a: k(2, 'brána levá'), b: k(3, 'brána pravá') },
  ]));
  assert.deepEqual(radky.map((r) => r.druh), ['znacka', 'brana']);
  const br = radky[1] as Extract<(typeof radky)[number], { druh: 'brana' }>;
  assert.equal(br.a.boje.nazev, 'brána levá');
  assert.equal(br.b.boje.nazev, 'brána pravá');
});

zkus('konec brány, který je i v jiném prvku, zůstane na svém řádku', () => {
  const k = (id: number, nazev: string) => ({ id, nazev, sirka: 49.5, delka: 14.1, zdroj: 'Telefon', fotek: 0 });
  const radky = radkySeznamu(znackyZTrati([
    { id: 1, poradi: 1, typ: 'Brana', a: k(2, 'brána levá'), b: k(3, 'brána pravá') },
    { id: 2, poradi: 2, typ: 'Cil', a: k(3, 'brána pravá'), b: k(4, 'cíl') },
  ]));
  assert.ok(radky.every((r) => r.druh === 'znacka'));
});

zkus('řádka na průjezd v pořadí jízdy: opakovaná bóje i cíl na startu mají vlastní řádek', () => {
  const k = (id: number, nazev: string) => ({ id, nazev, sirka: 49.5, delka: 14.1, zdroj: 'Telefon', fotek: 0 });
  const r = radkyPrvku([
    { id: 1, poradi: 1, typ: 'Start', a: k(1, 'start u plavidla'), b: k(2, 'start u bóje') },
    { id: 2, poradi: 2, typ: 'OtocnaBoje', strana: 'PoLeve', a: k(3, 'bóje 1') },
    { id: 3, poradi: 3, typ: 'Brana', a: k(4, 'levá'), b: k(5, 'pravá') },
    { id: 4, poradi: 4, typ: 'OtocnaBoje', strana: 'PoPrave', a: k(3, 'bóje 1') },
    { id: 5, poradi: 5, typ: 'Cil', a: k(2, 'start u bóje'), b: k(1, 'start u plavidla') },
  ]);
  assert.deepEqual(r.map(nadpisRadky), ['1. start', '2. bóje 1', '3. brána', '4. bóje 1', '5. cíl']);
});

console.log(`\n  ${prosly} v pořádku`);

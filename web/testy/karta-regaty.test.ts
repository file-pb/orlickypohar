/**
 * Karta regaty v Kalendáři (NA13): každý řádek tabulky stavů ze zadání,
 * úkon jen z `na-tahu`, dlaždice s datem a pás termínů.
 */
import assert from 'node:assert/strict';

import { dlazdiceData, obrazRegaty, pasTerminu, type VstupKartyRegaty } from '../lib/karta-regaty.ts';
import { ukolyNaTahu, ukolyRocniku, type Ukol } from '../lib/na-tahu.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

const DNES = '2027-06-26';
const v = (extra: Partial<VstupKartyRegaty>): VstupKartyRegaty => ({
  stav: 'Planovany', datum: '2027-07-24', mozneStavy: [], ukoly: [], maOkno: true, jsemRozhodci: false, dnes: DNES, ...extra,
});
const ukol = (krok: Ukol['krok'], sloveso: string, pocet = 1): Ukol => ({
  sloveso, nazev: sloveso, popis: 'popis', kam: `/k/${krok}`, role: 'Organizator', zavod: 'a', krok, veci: [], pocet,
});

zkus('plánovaná: potvrdit jen ten, koho server pustí', () => {
  const smi = obrazRegaty(v({ mozneStavy: ['Potvrzeny', 'Zruseny'] }));
  assert.deepEqual([smi.ted, smi.slovo, smi.barva, smi.dlazdice, smi.tlacitko?.druh], ['termin', 'nepotvrzený', 'voda', 'plan', 'potvrdit']);
  const ne = obrazRegaty(v({ mozneStavy: ['Zruseny'] }));
  assert.deepEqual([ne.barva, ne.tlacitko, ne.tah.kdo], ['klid', null, 'klid']);
});
zkus('potvrzená: vypíše pořadatel, rozhodčí čeká', () => {
  const por = obrazRegaty(v({ stav: 'Potvrzeny', mozneStavy: ['Vypsany'] }));
  assert.deepEqual([por.ted, por.hotovo, por.dlazdice, por.tlacitko?.druh], ['vypsani', 1, 'platny', 'vypsani']);
  const roz = obrazRegaty(v({ stav: 'Potvrzeny', mozneStavy: ['Planovany', 'Zruseny'], jsemRozhodci: true }));
  assert.deepEqual([roz.tlacitko, roz.tah.nadpis], [null, 'Čeká na vypsání']);
});
zkus('vypsaná: první úkon v tlačítku, ostatní vedle', () => {
  const o = obrazRegaty(v({ stav: 'Vypsany', ukoly: [ukol('prihlasky', 'vyřídit 3 přihlášky', 3), ukol('vysledky', 'opravit')] }));
  assert.deepEqual([o.ted, o.slovo, o.tlacitko], ['prihlasky', '3 čekají', { druh: 'ukol', text: 'Vyřídit 3 přihlášky', kam: '/k/prihlasky' }]);
  assert.deepEqual(o.dalsi.map((u) => u.sloveso), ['opravit']);
  const nic = obrazRegaty(v({ stav: 'Vypsany' }));
  assert.deepEqual([nic.tlacitko, nic.slovo, nic.barva], [null, null, 'klid']);
  assert.equal(obrazRegaty(v({ stav: 'Vypsany', ukoly: [ukol('prihlasky', 'x', 5)] })).slovo, '5 čeká');
});
zkus('v den regaty: otevřít regatu, úkony zůstanou vidět', () => {
  const o = obrazRegaty(v({ stav: 'Vypsany', datum: DNES, pocetRozjizdek: 3, ukoly: [ukol('rozjizdky', 'zapsat dojezdy')] }));
  assert.deepEqual([o.dlazdice, o.ted, o.barva, o.slovo, o.tlacitko?.druh, o.dalsi.length], ['jede', 'zavod', 'jede', '3 rozjížďky', 'okno', 1]);
  assert.equal(obrazRegaty(v({ stav: 'Vypsany', datum: DNES, maOkno: false })).tlacitko, null);
  assert.equal(obrazRegaty(v({ stav: 'Vypsany', datum: '2027-06-25', datumKonce: DNES })).tah.nadpis, 'Dnes se jede');
  assert.equal(obrazRegaty(v({ stav: 'Vypsany', datum: '2027-06-25' })).tah.nadpis, 'Den není ukončený');
});
zkus('odjetá neuznaná: úkon z na-tahu, jinak na koho se čeká', () => {
  const o = obrazRegaty(v({ stav: 'Odjety', pocetRozjizdek: 2, ukoly: [ukol('uznani', 'uznat výsledky')] }));
  assert.deepEqual([o.ted, o.hotovo, o.tlacitko?.text, o.tah.kdo], ['uznani', 4, 'Uznat výsledky', 'ty']);
  assert.equal(obrazRegaty(v({ stav: 'Odjety', ukoly: [ukol('vysledky', 'opravit vrácenou rozjížďku')] })).barva, 'oprava');
  assert.equal(obrazRegaty(v({ stav: 'Odjety', kRevizi: 1 })).tah.nadpis, 'Čeká na opravu');
  assert.equal(obrazRegaty(v({ stav: 'Odjety', pocetRozjizdek: 2 })).tah.popis, 'uzná ji rozhodčí');
  assert.equal(obrazRegaty(v({ stav: 'Odjety', pocetRozjizdek: 0 })).tah.nadpis, 'Bez rozjížděk');
});
zkus('uznaná je celá zelená, zrušená nemá tlačítko', () => {
  const u = obrazRegaty(v({ stav: 'Odjety', vysledkyUznanoV: '2027-06-20T10:00:00Z' }));
  assert.deepEqual([u.hotovo, u.ted, u.tah.nadpis, u.tlacitko], [5, null, 'Uznané', null]);
  const z = obrazRegaty(v({ stav: 'Zruseny', mozneStavy: ['Planovany'] }));
  assert.deepEqual([z.zrusena, z.dlazdice, z.tlacitko, z.tah.nadpis], [true, 'zrus', null, 'Nekonala se']);
});
zkus('dlaždice: jeden den, víkend i přelom měsíce', () => {
  assert.deepEqual(dlazdiceData('2027-06-26'), { mesic: 'červen', den: '26', tyden: 'sobota', rozsah: false });
  assert.deepEqual(dlazdiceData('2027-07-09', '2027-07-10'), { mesic: 'červenec', den: '9.–10.', tyden: 'pá–so', rozsah: true });
  assert.equal(dlazdiceData('2027-07-31', '2027-08-01').den, '31.–1.');
});
zkus('pás termínů: bez zrušených, zmizí bez čekajících na mě', () => {
  const r = [
    { stav: 'Potvrzeny', mozneStavy: [] }, { stav: 'Odjety', mozneStavy: [] }, { stav: 'Zruseny', mozneStavy: [] },
    { stav: 'Planovany', mozneStavy: ['Potvrzeny'] },
  ] as Parameters<typeof pasTerminu>[0];
  assert.deepEqual(pasTerminu(r), { potvrzeno: 2, celkem: 3, ceka: 1 });
  assert.equal(pasTerminu(r.slice(0, 3)), null);
  assert.equal(pasTerminu([{ stav: 'Planovany', mozneStavy: [] }]), null);
});
zkus('termíny zůstaly v červeném čísle, v kartě ročníku nejsou', () => {
  const u = ukolyNaTahu({
    udelena: [{ role: 'Rozhodci', serie: 's', zavod: null }], serie: 's', zastavky: [], cekaji: new Map(), uznane: null,
    zverejnitRocnik: true, kPotvrzeni: [{ slug: 'a', text: 'A' }], lodeDoPoharu: [], lodeKPrevzeti: [], dnes: DNES,
  });
  assert.equal(u.length, 2);
  assert.deepEqual(ukolyRocniku(u).map((x) => x.nazev), ['Zveřejnit ročník']);
});

console.log(`\n${prosly} prošlo`);

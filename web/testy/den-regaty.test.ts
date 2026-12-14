/**
 * Den regaty jako jízdní řád — který krok je na řadě a co je hotové.
 *
 * Hlídá pořadí dne (maketa `docs/makety/den-regaty.html`), že neznámo
 * nikdy není ✓, a že příprava po rozpravě den nezastaví.
 */
import assert from 'node:assert/strict';

import { zeZ, denRegaty, kamKroku, protestuKRozhodnuti, type VstupDne } from '../lib/den-regaty.ts';
import { kamTrackeru } from '../lib/kam-trackeru.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const rano = (extra: Partial<VstupDne> = {}): VstupDne => ({
  ted: Date.parse('2026-12-12T08:15:00Z'),
  stavZavodu: 'Vypsany',
  chybiVeVypsani: [],
  lode: [
    { lod: 'PEZI', stav: 'Potvrzena', zaplaceno: true },
    { lod: 'Andante', stav: 'Prihlasena', zaplaceno: true },
  ],
  smerniceVisi: 1,
  telefony: { sTelefonem: 1, lodi: 2, bez: ['Andante'] },
  videni: { zamceno: false, zamcenoV: null, popis: 'posádky jen sebe' },
  okna: [],
  trate: [],
  rozjizdky: [{ cislo: 1, stav: 'Planovana', stavVysledku: 'Navrzeno', startV: null }],
  konecDne: null,
  lhuta: null,
  uznani: { uznano: false, uznanoV: null, jdeUznat: false },
  ...extra,
});

const krok = (d: ReturnType<typeof denRegaty>, id: string) => d.kroky.find((k) => k.id === id)!;

zkus('je jich čtrnáct a jdou v pořadí dne', () => {
  const d = denRegaty(rano());
  assert.deepEqual(d.kroky.map((k) => k.id), [
    'vypsani', 'prihlasky', 'smernice', 'prezence', 'telefony', 'videni', 'rozprava',
    'trat', 'rozjizdky', 'pristav', 'vysledky', 'lhuta', 'uznani', 'vyhlaseni',
  ]);
  assert.deepEqual(d.kroky.map((k) => k.cislo), [...Array(14)].map((_, i) => i + 1));
});

zkus('ráno je na řadě prezence a jmenuje, na koho se čeká', () => {
  const d = denRegaty(rano());
  assert.equal(d.naRade, 'prezence');
  assert.match(krok(d, 'prezence').veta, /1 z 2 na místě · čeká se na Andante/);
  assert.equal(krok(d, 'telefony').stav, 'pozor', 'telefony nezastaví den');
});

zkus('po prezenci je na řadě rozprava', () => {
  const d = denRegaty(rano({ lode: [{ lod: 'PEZI', stav: 'Potvrzena', zaplaceno: true }] }));
  assert.equal(d.naRade, 'rozprava');
});

zkus('neznámo není hotovo', () => {
  const d = denRegaty(rano({ lode: undefined, okna: undefined, uznani: undefined }));
  for (const id of ['prihlasky', 'prezence', 'rozprava', 'uznani'])
    assert.equal(krok(d, id).stav, 'nezname', id);
  assert.equal(d.hotovo, false);
});

zkus('po rozpravě nedohnaná prezence upozorní, ale den nezastaví', () => {
  const d = denRegaty(rano({
    okna: [{ den: 1, otevrenoV: '2026-12-12T08:38:00Z', zavrenoV: null, bezi: true }],
    videni: { zamceno: true, zamcenoV: '2026-12-12T08:38:00Z', popis: 'posádky jen sebe' },
  }));
  assert.equal(krok(d, 'prezence').stav, 'pozor');
  assert.equal(krok(d, 'rozprava').stav, 'hotovo');
  assert.equal(krok(d, 'rozprava').kdy, '9:38', 'čas je v čase Orlíku');
  assert.equal(d.naRade, null, 'na vodě nemá web tah');
  assert.match(d.ted, /appka/i);
});

const navrat = (extra: Partial<VstupDne> = {}) => rano({
  lode: [{ lod: 'PEZI', stav: 'Potvrzena', zaplaceno: true }],
  okna: [{ den: 1, otevrenoV: '2026-12-12T08:38:00Z', zavrenoV: null, bezi: true }],
  videni: { zamceno: true, zamcenoV: '2026-12-12T08:38:00Z', popis: 'posádky jen sebe' },
  trate: [{ stav: 'Prijato', prijatoV: '2026-12-12T09:05:00Z' }],
  rozjizdky: [
    { cislo: 1, stav: 'Dokoncena', stavVysledku: 'Schvaleno', startV: null },
    { cislo: 2, stav: 'Dokoncena', stavVysledku: 'Navrzeno', startV: null },
  ],
  konecDne: { v: '2026-12-12T14:12:00Z', regataKonci: true },
  lhuta: { do: '2026-12-12T16:12:00Z', uplynula: false },
  ...extra,
});

zkus('po návratu čekají nezamčené rozjížďky', () => {
  const d = denRegaty(navrat());
  assert.equal(d.naRade, 'vysledky');
  assert.match(d.ted, /1 rozjížďka čeká/);
  assert.equal(krok(d, 'lhuta').stav, 'bezi');
  assert.equal(krok(d, 'pristav').kdy, '15:12');
});

zkus('všechno zamčené a lhůta běží: nikdo nic nedělá', () => {
  const d = denRegaty(navrat({
    rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'Schvaleno', startV: null }],
  }));
  assert.equal(d.naRade, null);
  assert.match(d.ted, /protestní lhůta, do 17:12/);
});

zkus('po lhůtě je na řadě uznání, po uznání je den hotový', () => {
  const zamcene = [{ cislo: 1, stav: 'Dokoncena' as const, stavVysledku: 'Schvaleno' as const, startV: null }];
  const pred = denRegaty(navrat({
    rozjizdky: zamcene,
    lhuta: { do: '2026-12-12T16:12:00Z', uplynula: true },
    uznani: { uznano: false, uznanoV: null, jdeUznat: true },
  }));
  assert.equal(pred.naRade, 'uznani');

  const po = denRegaty(navrat({
    rozjizdky: zamcene,
    lhuta: { do: '2026-12-12T16:12:00Z', uplynula: true },
    uznani: { uznano: true, uznanoV: '2026-12-12T16:24:00Z', jdeUznat: false },
  }));
  assert.equal(po.hotovo, true);
  assert.equal(po.ted, 'Den je hotový. Nic na tebe nečeká.');
});

zkus('rozjížďka jede bez rozpravy: příprava ani rozprava den nezastaví', () => {
  const d = denRegaty(rano({
    chybiVeVypsani: ['Dráha', 'Časy', 'Lhůta', 'Odvolání'],
    rozjizdky: [{ cislo: 3, stav: 'Probiha', stavVysledku: 'Navrzeno', startV: null }],
  }));
  assert.equal(krok(d, 'vypsani').stav, 'pozor');
  assert.match(krok(d, 'vypsani').veta, /a 2 další$/);
  assert.equal(krok(d, 'prezence').stav, 'pozor');
  assert.equal(krok(d, 'rozprava').stav, 'pozor');
  assert.equal(d.naRade, null);
  assert.equal(d.ted, 'Na vodě: jede 3. rozjížďka. Řídí appka.');
});

zkus('v den regaty přihláška z webu nezablokuje prezenci', () => {
  const lode = [...rano().lode!, { lod: 'JOY', stav: 'Pozadavek' as const, zaplaceno: false }];
  assert.equal(denRegaty(rano({ lode })).naRade, 'prihlasky', 'předem se vyřizuje');
  const d = denRegaty(rano({ lode, jeDenRegaty: true }));
  assert.equal(krok(d, 'prihlasky').stav, 'pozor');
  assert.equal(d.naRade, 'prezence');
});

// Obráceně proti dřívějšku (DR13, 14. 12. 2026): nezamčenou rozjížďku
// zamkne uznání samo, takže když ho server pouští, Den na zámek nečeká.
zkus('uznání nečeká na zámek, když ho server pouští — zamkne ho samo', () => {
  const d = denRegaty(navrat({ uznani: { uznano: false, uznanoV: null, jdeUznat: true } }));
  assert.equal(krok(d, 'uznani').stav, 'ceka');
  assert.equal(d.naRade, 'uznani');
});

zkus('vícedenní: první den se neuznává, Hotovo rozsvítí lhůta dne', () => {
  const zamcene = [{ cislo: 1, stav: 'Dokoncena' as const, stavVysledku: 'Schvaleno' as const, startV: null }];
  const bezi = denRegaty(navrat({ rozjizdky: zamcene, vicedenni: { den: 1, z: 2 } }));
  assert.equal(bezi.denZ, '1. den ze 2');
  assert.equal(bezi.hotovo, false);
  assert.equal(krok(bezi, 'uznani').veta, 'po 2. dni');

  const po = denRegaty(navrat({
    rozjizdky: zamcene,
    vicedenni: { den: 1, z: 2 },
    lhuta: { do: '2026-12-12T16:12:00Z', uplynula: true },
    uznani: { uznano: false, uznanoV: null, jdeUznat: true },
  }));
  assert.equal(po.hotovo, true);
  assert.equal(po.naRade, null);
  assert.match(po.ted, /^1\. den je hotový.*uznání po 2\. dni/);
});

zkus('vícedenní: poslední den se uznává jako jednodenní', () => {
  const d = denRegaty(navrat({
    rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'Schvaleno', startV: null }],
    vicedenni: { den: 2, z: 2 },
    lhuta: { do: '2026-12-12T16:12:00Z', uplynula: true },
    uznani: { uznano: false, uznanoV: null, jdeUznat: true },
  }));
  assert.equal(d.naRade, 'uznani');
  assert.equal(d.denZ, '2. den ze 2');
});

zkus('vypnuté protesty: krok lhůty není a uznání na ni nečeká', () => {
  const d = denRegaty(navrat({
    rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'Schvaleno', startV: null }],
    protestyVypnute: true,
    protestu: 2,
    lhuta: null,
    uznani: { uznano: false, uznanoV: null, jdeUznat: true },
  }));
  assert.equal(d.kroky.length, 13);
  assert.equal(d.kroky.some((k) => k.id === 'lhuta'), false);
  assert.equal(krok(d, 'uznani').cislo, 12);
  assert.equal(d.naRade, 'uznani');
  assert.doesNotMatch(d.ted, /lhůt/);
});

zkus('předložka čísla: ze 2, z 5, ze 7', () => {
  assert.deepEqual([2, 3, 5, 7, 12].map(zeZ), ['ze', 'ze', 'z', 'ze', 'z']);
});

// DR12: po uznání odjeté regaty bez přijaté trati je Den hotový a brána
// (s „Vzít uznání zpět") se nesbalí.
const odjetaUznana = (extra: Partial<VstupDne> = {}) => rano({
  stavZavodu: 'Odjety',
  lode: [{ lod: 'PEZI', stav: 'Potvrzena', zaplaceno: true }],
  telefony: { sTelefonem: 1, lodi: 1, bez: [] },
  okna: [{ den: 1, otevrenoV: '2026-12-12T08:30:00Z', zavrenoV: '2026-12-12T14:00:00Z', bezi: false }],
  trate: [],
  rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'Schvaleno', startV: '2026-12-12T09:00:00Z' }],
  lhuta: { do: '2026-12-12T12:00:00Z', uplynula: true },
  uznani: { uznano: true, uznanoV: '2026-12-12T12:10:00Z', jdeUznat: false },
  ...extra,
} as Partial<VstupDne>);

zkus('DR12: odjetá regata bez přijaté trati po uznání je hotová', () => {
  const d = denRegaty(odjetaUznana());
  assert.equal(krok(d, 'trat').stav, 'pozor');
  assert.equal(d.hotovo, true, d.kroky.filter((k) => k.stav !== 'hotovo' && k.stav !== 'pozor').map((k) => k.id).join());
  assert.doesNotMatch(d.ted, /čeká na vodu/);
});

zkus('DR13: nezamčená rozjížďka po přístavu nedrží uznání, když ho server pouští', () => {
  const d = denRegaty(odjetaUznana({
    rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'Navrzeno', startV: '2026-12-12T09:00:00Z' }],
    uznani: { uznano: false, uznanoV: null, jdeUznat: true },
  } as Partial<VstupDne>));
  assert.equal(krok(d, 'vysledky').stav, 'hotovo');
  assert.match(krok(d, 'vysledky').veta, /zamkne uznání/);
  assert.equal(d.naRade, 'uznani');
});

zkus('DR13: bez souhlasu serveru čeká zápis na rozhodčího jako dřív', () => {
  const d = denRegaty(odjetaUznana({
    rozjizdky: [{ cislo: 1, stav: 'Dokoncena', stavVysledku: 'KRevizi', startV: '2026-12-12T09:00:00Z' }],
    uznani: { uznano: false, uznanoV: null, jdeUznat: false },
  } as Partial<VstupDne>));
  assert.equal(d.naRade, 'vysledky');
});

// DR15 (průchod za běhu 14. 12. 2026): text a odkazy srovnané s pravdou.
zkus('DR15: po rozpravě krok 2 neposílá k prezenci, rozhoduje rozhodčí', () => {
  const lode = [...navrat().lode!, { lod: 'JOY', stav: 'Pozadavek' as const, zaplaceno: false }];
  const d = denRegaty(navrat({ lode, jeDenRegaty: true }));
  assert.equal(krok(d, 'prihlasky').stav, 'pozor');
  assert.doesNotMatch(krok(d, 'prihlasky').veta, /prezenc/);
  assert.match(krok(d, 'prihlasky').veta, /1 čeká na vyřízení · po rozpravě rozhodne rozhodčí/);
  // Před rozpravou v den regaty zůstává prezence.
  const rano_ = denRegaty(rano({ lode: [...rano().lode!, lode[1]], jeDenRegaty: true }));
  assert.match(krok(rano_, 'prihlasky').veta, /vyřídíš při prezenci/);
});

zkus('DR15: krok 12 vede tam, kde se protest zapisuje — k bráně v Dni', () => {
  const d = denRegaty(navrat());
  const cil = { serie: '2026', zavod: 'izolepa', maBranu: true, dojeto: true };
  assert.equal(kamKroku(krok(d, 'lhuta'), d, cil), '#uznani');
  assert.equal(kamKroku(krok(d, 'uznani'), d, cil), '#uznani');
  // Bez brány (nedá se číst) vede lhůta i uznání do Výsledků.
  const bez = { ...cil, maBranu: false };
  assert.equal(kamKroku(krok(d, 'lhuta'), d, bez), '/sprava/2026/vysledky/izolepa');
  assert.equal(kamKroku(krok(d, 'vysledky'), d, cil), '/sprava/2026/vysledky/izolepa');
});

zkus('DR15: rozhodnutý protest už v kroku lhůty nevisí', () => {
  const p = (stazenoV: string | null, rozhodnuto: boolean) => ({ stazenoV, rozhodnuto });
  assert.equal(protestuKRozhodnuti([{ podani: [p(null, true)] }]), 0);
  assert.equal(protestuKRozhodnuti([{ podani: [p(null, false), p('2026-12-12T12:00:00Z', false)] }, { podani: null }]), 1);
  assert.equal(protestuKRozhodnuti(undefined), undefined);
  const d = denRegaty(navrat({ protestu: protestuKRozhodnuti([{ podani: [p(null, true)] }]) }));
  assert.doesNotMatch(krok(d, 'lhuta').veta, /protest/);
});

zkus('DR15: po uložení Kdo uvidí polohy se tracker vrátí ke svému oddílu', () => {
  assert.equal(
    kamTrackeru('2026', 'izolepa', { stav: 'nastaveno' }, new FormData(), '#kdo-uvidi'),
    '/sprava/2026/tracker/izolepa?stav=nastaveno#kdo-uvidi',
  );
  const zDne = new FormData();
  zDne.set('zpet', 'den');
  assert.equal(kamTrackeru('2026', 'izolepa', { stav: 'otevreno' }, zDne, '#kdo-uvidi'), '/sprava/2026/zavod/izolepa?stav=otevreno');
});

console.log(`\n${prosly} prošlo`);

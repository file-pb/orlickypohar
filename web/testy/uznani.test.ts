/**
 * Stavový pruh uznání (konzilium nad uznáním výsledků, 4. 12. 2026,
 * ZAVER bod 7): dva veřejné stavy, oprava jako řádek a tatáž slova na
 * webu, tabuli i v pořadí poháru.
 */
import assert from 'node:assert/strict';

import { kdyUznano, pruhUznani, radekOpravy, rozjizdkyVetou } from '../lib/uznani-pruh.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

type U = NonNullable<Parameters<typeof pruhUznani>[0]>;
// So 14. 6. 2025 16:41 a ne 15. 6. 10:14 pražského letního času.
const uznana: U = {
  uznano: true, uznanoV: '2025-06-14T14:41:00Z', uznal: 'Miloš', vzatoZpetV: null,
  duvodVzetiZpet: null, opravuje: [], platiUznaneZ: '2025-06-14T14:41:00Z', zeSnimku: true,
};
const vOprave: U = {
  ...uznana, uznano: false, uznanoV: null, uznal: null,
  vzatoZpetV: '2025-06-15T08:14:00Z', duvodVzetiZpet: 'Pozdní protest.', opravuje: [2],
};

zkus('bez uznání jsou výsledky předběžné', () => {
  const p = pruhUznani(null);
  assert.equal(p.druh, 'predbezne');
  assert.equal(p.titulek, 'Předběžné výsledky');
  assert.equal(p.radek, 'Po protestech se ještě mohou změnit.');
  assert.equal(p.oprava, null);
});

zkus('regata bez protestů o nich v pruhu nemluví (12. 12. 2026)', () => {
  assert.equal(pruhUznani(null, 'verejne', null, false).radek, 'Do uznání se ještě mohou změnit.');
  assert.equal(pruhUznani(null, 'sprava', null, false).radek, 'Do uznání se ještě mohou změnit.');
  // Uznané a opravované pruhy o protestech nemluví ani se zapnutými.
  assert.equal(pruhUznani(uznana, 'verejne', null, false).radek, pruhUznani(uznana).radek);
});

zkus('věta rozhodčího je v pruhu předběžných i v opravě, u uznaných ne (Z4)', () => {
  const veta = 'Uznání čekám do neděle, kontroluji papírový zápis.';
  assert.equal(pruhUznani(null, 'verejne', veta).poznamka, veta);
  assert.equal(pruhUznani(vOprave, 'verejne', veta).poznamka, veta);
  // S uznáním zmizí, i kdyby ji klient ještě měl.
  assert.equal(pruhUznani(uznana, 'verejne', veta).poznamka, null);
  // Prázdná a chybějící věta řádek nedělá.
  assert.equal(pruhUznani(null, 'verejne', '   ').poznamka, null);
  assert.equal(pruhUznani(null).poznamka, null);
});

zkus('uznané říkají kdo a kdy, v pražském čase', () => {
  const p = pruhUznani(uznana);
  assert.equal(p.druh, 'uznane');
  assert.equal(p.titulek, 'Uznané výsledky');
  assert.equal(p.radek, 'Uznal Miloš, so 14. 6. v 16:41');
  assert.equal(kdyUznano('2025-06-14T14:41:00Z'), 'so 14. 6. v 16:41');
});

zkus('v opravě: veřejně uznaný pruh s řádkem, ve správě předběžný', () => {
  const radek = 'Uznání vzato zpět ne 15. 6. · opravuje se 2. rozjížďka · v poháru zatím platí uznané ze so 14. 6.';
  assert.equal(radekOpravy(vOprave), radek);
  const verejne = pruhUznani(vOprave);
  assert.equal(verejne.druh, 'uznane');
  assert.equal(verejne.oprava, radek);
  const sprava = pruhUznani(vOprave, 'sprava');
  assert.equal(sprava.druh, 'predbezne');
  assert.equal(sprava.oprava, radek);
});

zkus('víc opravovaných rozjížděk a předložka „z" před ne', () => {
  assert.equal(rozjizdkyVetou([3, 1, 2]), '1., 2. a 3. rozjížďka');
  const r = radekOpravy({ ...vOprave, opravuje: [1, 3], platiUznaneZ: '2025-06-15T14:00:00Z' });
  assert.match(r!, /opravují se 1\. a 3\. rozjížďka/);
  assert.match(r!, /platí uznané z ne 15\. 6\./);
});

zkus('uznaná ani nikdy neuznaná řádek o opravě nemají', () => {
  assert.equal(radekOpravy(uznana), null);
  assert.equal(radekOpravy(null), null);
});

console.log(`\n${prosly} prošlo`);

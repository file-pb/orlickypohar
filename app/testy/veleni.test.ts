/**
 * Velení podle pořadí telefonů (`veleni.ts`, ST3). Tatáž pravidla hlídá
 * `PoradiVeleniTests` v API: telefon bez signálu rozhoduje sám a nesmí
 * dojít k jinému závěru než server.
 */
import assert from 'node:assert/strict';

import {
  dobaTicha,
  kdoVeli,
  nabidkaPrevzeti,
  poradiZeServeru,
  veliTentoTelefon,
  type ClenPoradi,
} from '../src/lib/veleni.ts';

const T = Date.parse('2027-05-15T11:40:00Z');
const clen = (
  uzivatelId: string,
  vrstva: ClenPoradi['vrstva'],
  znameniS: number,
  prevzetiS: number | null = null,
): ClenPoradi => ({
  uzivatelId, jmeno: uzivatelId, vrstva, odV: 0,
  posledniZnameni: T + znameniS * 1000,
  prevzetiV: prevzetiS === null ? null : T + prevzetiS * 1000,
});
const ja = (uzivatelId: string, prevzetiS: number | null = null) => ({
  uzivatelId, prevzetiV: prevzetiS === null ? null : T + prevzetiS * 1000,
});

let prosly = 0;
const zkus = (nazev: string, f: () => void) => {
  f();
  prosly += 1;
  console.log(`  ok   ${nazev}`);
};

zkus('velitel bez signálu velí dál, zástupce sám od sebe ne', () => {
  const p = [clen('milos', 'Rozhodci', -300), clen('jana', 'Poradatel', 0)];
  assert.equal(veliTentoTelefon(p, ja('milos'), T), true);
  assert.equal(veliTentoTelefon(p, ja('jana'), T), false);
  assert.equal(kdoVeli(p, ja('jana'), T)?.uzivatelId, 'milos');
});

zkus('klepnutí platí hned, i bez signálu, a návrat velitele ho zruší', () => {
  const p = [clen('milos', 'Rozhodci', -70), clen('jana', 'Poradatel', 0)];
  assert.equal(veliTentoTelefon(p, ja('jana', 0), T + 1), true);
  assert.equal(kdoVeli(p, ja('jana', 0), T + 1)?.uzivatelId, 'jana');

  const zpatky = [clen('milos', 'Rozhodci', 30), clen('jana', 'Poradatel', 30, 0)];
  assert.equal(veliTentoTelefon(zpatky, ja('jana', 0), T + 31_000), false);
  assert.equal(kdoVeli(zpatky, ja('jana', 0), T + 31_000)?.uzivatelId, 'milos');
});

zkus('nabídka přijde po minutě ticha všech nad ním, ne dřív', () => {
  const p = [clen('milos', 'Rozhodci', 0), clen('jana', 'Poradatel', 30), clen('honza', 'Pomocnik', 60)];
  assert.equal(nabidkaPrevzeti(p, ja('jana'), T + 59_000), null);
  assert.deepEqual(nabidkaPrevzeti(p, ja('jana'), T + 70_000), { jmeno: 'milos', ticho: 70_000 });
  // Nad pomocníkem stojí dva a Jana se ozvala před čtyřiceti vteřinami.
  assert.equal(nabidkaPrevzeti(p, ja('honza'), T + 70_000), null);
  assert.equal(nabidkaPrevzeti(p, ja('milos'), T + 900_000), null);
});

zkus('pomocník u regaty sám velí až po klepnutí', () => {
  const p = [clen('honza', 'Pomocnik', 0)];
  assert.equal(veliTentoTelefon(p, ja('honza'), T), false);
  assert.equal(kdoVeli(p, ja('honza'), T), null);
  assert.deepEqual(nabidkaPrevzeti(p, ja('honza'), T), { jmeno: null, ticho: 0 });
  assert.equal(veliTentoTelefon(p, ja('honza', 0), T), true);
});

zkus('časy ze serveru se převedou na hodiny telefonu', () => {
  // Telefon jde o hodinu napřed; velitel se ozval před deseti vteřinami.
  const prijato = T + 3_600_000;
  const [m] = poradiZeServeru(
    {
      uzivatelId: 'milos', jmeno: 'Miloš', odV: null, jsemTo: false, historie: [],
      ted: new Date(T).toISOString(),
      poradi: [{
        uzivatelId: 'milos', jmeno: 'Miloš', vrstva: 'Rozhodci', odV: new Date(0).toISOString(),
        posledniZnameniV: new Date(T - 10_000).toISOString(), prevzetiV: null, jsemTo: false,
      }],
    },
    prijato,
  );
  assert.equal(prijato - m.posledniZnameni, 10_000);
});

zkus('doba ticha', () => {
  assert.equal(dobaTicha(70_000), '1:10');
  assert.equal(dobaTicha(12 * 60_000), '12 min');
});

console.log(`${prosly} prošlo`);

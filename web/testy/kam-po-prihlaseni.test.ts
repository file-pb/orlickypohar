/**
 * Kam po přihlášení (Filip, 8. 12. 2026): správa, nebo Moje lodě podle role;
 * konkrétní cíl z `?kam=` má přednost a cizí adresa neprojde.
 */
import assert from 'node:assert/strict';

import { kamPoPrihlaseni, navratPoPrihlaseni, PO_PRIHLASENI } from '../lib/kam-po-prihlaseni.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

zkus('rozhodčí, pořadatel, správce a editor jdou do správy', () => {
  for (const r of ['Rozhodci', 'Organizator', 'Spravce', 'Editor'])
    assert.equal(kamPoPrihlaseni([r]), '/sprava');
});
zkus('kapitán bez role a čtenář jdou na Moje lodě', () => {
  assert.equal(kamPoPrihlaseni([]), '/moje-lode');
  assert.equal(kamPoPrihlaseni(['Ctenar']), '/moje-lode');
});
zkus('čtenář s rolí rozhodčího jde do správy', () => {
  assert.equal(kamPoPrihlaseni(['Ctenar', 'Rozhodci']), '/sprava');
});
zkus('bez cíle a z úvodu rozhoduje role', () => {
  assert.equal(navratPoPrihlaseni(null), PO_PRIHLASENI);
  assert.equal(navratPoPrihlaseni(''), PO_PRIHLASENI);
  assert.equal(navratPoPrihlaseni('/'), PO_PRIHLASENI);
});
zkus('konkrétní stránka má přednost', () => {
  assert.equal(navratPoPrihlaseni('/serie/2027/zavody/zahajeni'), '/serie/2027/zavody/zahajeni');
});
zkus('cizí adresa neprojde', () => {
  assert.equal(navratPoPrihlaseni('//zlo.example'), PO_PRIHLASENI);
  assert.equal(navratPoPrihlaseni('https://zlo.example'), PO_PRIHLASENI);
});

console.log(`\n${prosly} prošlo`);

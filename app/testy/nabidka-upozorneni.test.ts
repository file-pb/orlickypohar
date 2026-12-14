/** Upozornění po spárování (ZA5-1, ZA5-2): kdy se zeptat a co ukáže Účet. */
import assert from 'node:assert/strict';

import { maSeNabidnout, radekVypnutych } from '../src/lib/nabidka-upozorneni.ts';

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

const nerozhodnuto = { granted: false, canAskAgain: true };
const odmitnuto = { granted: false, canAskAgain: false };
const povoleno = { granted: true, canAskAgain: true };

zkus('ptá se jednou, jen když povolení chybí', () => {
  assert.equal(maSeNabidnout(nerozhodnuto, false), true);
  assert.equal(maSeNabidnout(nerozhodnuto, true), false);
  assert.equal(maSeNabidnout(povoleno, false), false);
  assert.equal(maSeNabidnout(odmitnuto, false), false);
});

zkus('Účet: povoleno ani nenabídnuto řádek nemá', () => {
  assert.equal(radekVypnutych(povoleno, true), null);
  assert.equal(radekVypnutych(nerozhodnuto, false), null);
  assert.equal(radekVypnutych(odmitnuto, false), null);
});

zkus('Účet: odmítnutá věta se dá zeptat znovu, odmítnutý systém vede do nastavení', () => {
  assert.equal(radekVypnutych(nerozhodnuto, true), 'zeptat');
  assert.equal(radekVypnutych(odmitnuto, true), 'nastaveni');
});

console.log(`  ${prosly} prošlo`);

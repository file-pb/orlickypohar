/**
 * NA5: tab správy ročníku se nabízí jen tomu, koho server na jeho data pustí.
 * Pravda leží v `data/prava-tabu.json`; tenhle test hlídá, že `polozkyRocniku`
 * nabídne přesně ty taby, a `PravaTabuTests` na API, že je server pustí
 * a ostatní odmítne. Rozejdou-li se, spadne jedna strana.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { polozkyRocniku, type Udelena } from '../lib/co-smim.ts';

type Identita = { role: Udelena['role'] | null; rozsah: string | null; smi: string[] };
const soubor = JSON.parse(
  readFileSync(new URL('../../data/prava-tabu.json', import.meta.url), 'utf8'),
) as { taby: Record<string, { web: string }>; identity: Record<string, Identita> };

const SERIE = 'rocnik';

function udelena(i: Identita): Udelena[] {
  if (!i.role) return [];
  switch (i.rozsah) {
    case 'web': return [{ role: i.role, serie: null, zavod: null }];
    case 'rocnik': return [{ role: i.role, serie: SERIE, zavod: null }];
    case 'regata': return [{ role: i.role, serie: SERIE, zavod: 'regata' }];
    case 'jiny-rocnik': return [{ role: i.role, serie: 'jiny', zavod: null }];
    default: throw new Error(`neznámý rozsah ${i.rozsah}`);
  }
}

/** Tab podle adresy; neznámou adresu test nepustí, aby nový tab nešel mimo soubor. */
function tab(kam: string): string {
  const cesta = kam.replace(`/sprava/${SERIE}`, '');
  const nalez = Object.entries(soubor.taby).find(([, t]) => t.web === cesta);
  assert.ok(nalez, `tab ${kam} chybí v data/prava-tabu.json`);
  return nalez[0];
}

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  f();
  prosly += 1;
  console.log('  ok   ' + nazev);
}

for (const [jmeno, i] of Object.entries(soubor.identity)) {
  zkus(`${jmeno} vidí jen taby, na které ho server pustí`, () => {
    const nabidnute = polozkyRocniku(udelena(i), SERIE).map((p) => tab(p.kam));
    assert.deepEqual([...new Set(nabidnute)].sort(), [...i.smi].sort());
  });
}

console.log(`\n${prosly} prošlo`);

/**
 * Žádná komponenta nevzniká uvnitř jiné.
 *
 * Taková je při každém vykreslení nový typ, React ji odpojí a připojí
 * znovu a rozdělaný stisk se ztratí. Na kartě přijetí trati to dělala
 * každá nová poloha (proklik 15. 12. 2026). Hlídá se celá appka: start
 * a cíl se překreslují ještě častěji.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Nese ho Metro, takže v appce je vždycky; TypeScript 7 zdrojáky číst neumí.
import { parse } from '@babel/parser';

type Uzel = { type: string; [klic: string]: unknown };

const deti = (n: Uzel): Uzel[] =>
  Object.values(n)
    .flat()
    .filter((d): d is Uzel => typeof (d as Uzel | null)?.type === 'string');
const jeFunkce = (n?: Uzel | null) => !!n && /Function(Declaration|Expression)$/.test(n.type);
const maJsx = (n: Uzel): boolean => /^JSX(Element|Fragment)$/.test(n.type) || deti(n).some(maJsx);

/** Komponenty vyrobené uvnitř funkce: název od velkého písmene a JSX v těle. */
function vnorene(zdroj: string): string[] {
  const nalezene: string[] = [];
  const projdi = (n: Uzel, uvnitr: boolean) => {
    const telo = n.type === 'VariableDeclarator' ? (n.init as Uzel | null) : jeFunkce(n) ? n : null;
    const jmeno = (n.id as { name?: string } | null | undefined)?.name ?? '';
    // Funkce přímo, nebo zabalená (memo, useCallback).
    const funkce = telo && (jeFunkce(telo) || (telo.type === 'CallExpression' && deti(telo).some(jeFunkce)));
    if (uvnitr && funkce && /^\p{Lu}/u.test(jmeno) && maJsx(telo)) nalezene.push(jmeno);
    for (const d of deti(n)) projdi(d, uvnitr || jeFunkce(n));
  };
  const strom = parse(zdroj, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  projdi(strom.program as unknown as Uzel, false);
  return nalezene;
}

// Nejdřív zkouška sama: musí vadu najít a zdravý kód nechat být.
assert.deepEqual(vnorene('function A() { const B = () => <T />; return <B />; }'), ['B']);
assert.deepEqual(vnorene('function A() { function B() { return <T />; } return <B />; }'), ['B']);
assert.deepEqual(vnorene('function B() { return <T />; } function A() { const b = <T />; return <B />; }'), []);

const src = join(import.meta.dirname, '../src');
const soubory = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
assert.ok(soubory.length > 20, 'zkouška nenašla zdrojáky appky');
const vady = soubory.flatMap((f) => vnorene(readFileSync(join(src, f), 'utf8')).map((k) => `${f}: ${k}`));
assert.deepEqual(vady, [], 'komponenta vyrobená uvnitř jiné ztrácí klepnutí — vytáhni ji ven');

console.log(`  ok   ${soubory.length} souborů bez vnořené komponenty`);

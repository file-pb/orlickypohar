/**
 * <b>Procedura za jízdy jen v appce, web ji jen ukazuje</b> (Z1, Filip
 * 6. 12. 2026, `docs/konzilium/rozhodci-2/ZADANI-ZJEDNODUSENI.md`).
 *
 * Start s webovými hodinami se už jednou pokazil výpadkem spojení a web
 * nesmí být druhý zdroj času. Startovní proceduru, převzetí velení, vlajky
 * C a M i zkrácení proto web neovládá vůbec — ani tlačítkem, ani serverovou
 * akcí, která je zvenku volatelná i bez tlačítka.
 *
 * Hlídá se cesta k API, ne tlačítko: každý z těch úkonů má na serveru
 * vlastní adresu, a dokud ji web nikde nesestaví, nemá čím ho udělat.
 * Zápis dojezdů (`/cil`, `/konec`) a čtení úkonů (`GET …/ukony`) zůstávají.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const KOREN = new URL('../..', import.meta.url).pathname;
const KDE = ['web/app', 'web/lib'];
const GENEROVANE = new Set(['web/lib/schema.d.ts']);

/**
 * Adresy úkonů za jízdy na serveru → co dělají. Hledají se jako kus
 * řetězce (za lomítkem uvozovka, backtick, lomítko nebo otazník), takže
 * slovo v textu stránky je nechá být.
 */
const ZAKAZANE: [RegExp, string][] = [
  [/\/velitel[`"'/?]/, 'převzetí velení'],
  [/\/procedura[`"'/?]/, 'startovní procedura'],
  [/\/start[`"'?]/, 'zápis startu'],
  [/\/zkraceni[`"'/?]/, 'zkrácení'],
];

function soubory(adresar: string): string[] {
  return readdirSync(adresar).flatMap((jmeno) => {
    const cesta = join(adresar, jmeno);
    if (jmeno === 'node_modules' || jmeno.startsWith('.')) return [];
    if (statSync(cesta).isDirectory()) return soubory(cesta);
    return /\.(tsx?|mjs)$/.test(jmeno) ? [cesta] : [];
  });
}

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('vzory chytí adresu v řetězci, ne slovo v textu', () => {
  const chyti = (r: string) => ZAKAZANE.some(([z]) => z.test(r));
  assert.equal(chyti('kam(serie, `/${zavod}/velitel`)'), true);
  assert.equal(chyti('`/rozjizdky/${cislo}/procedura`'), true);
  assert.equal(chyti('`/rozjizdky/${cislo}/start`'), true);
  assert.equal(chyti('`${cesta}/${trat}/zkraceni`'), true);
  assert.equal(chyti('Start, procedura a velení se ovládají v appce'), false);
  assert.equal(chyti('`/rozjizdky/${cislo}/konec`'), false);
});

zkus('web nesestaví adresu procedury, velení, startu ani zkrácení', () => {
  const nalezy: string[] = [];
  for (const kde of KDE)
    for (const soubor of soubory(join(KOREN, kde))) {
      const rel = relative(KOREN, soubor);
      if (GENEROVANE.has(rel)) continue;
      readFileSync(soubor, 'utf8').split('\n').forEach((r, n) => {
        for (const [z, co] of ZAKAZANE)
          if (z.test(r)) nalezy.push(`${rel}:${n + 1} (${co}): ${r.trim().slice(0, 100)}`);
      });
    }
  assert.deepEqual(nalezy, []);
});

zkus('vlajky C a M web jen čte: v lib/ukony.ts není jiná metoda než GET', () => {
  const zdroj = readFileSync(join(KOREN, 'web/lib/ukony.ts'), 'utf8');
  assert.equal(/method\s*:/.test(zdroj), false, 'lib/ukony.ts posílá něco jiného než GET');
});

console.log(`\n${prosly} prošlo`);

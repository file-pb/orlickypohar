/**
 * Podlaha písma na tabuli.
 *
 * <b>Tabule se čte ze čtyř metrů, ne z metru.</b> Konzilium *Režie
 * tabule* našlo 27 deklarací `font-size` z 61 pod `1 × --tv`; nejmenší
 * měla 0,65 × --tv, tedy 12,48 px, a jméno lodi v pásu tříd vyšlo na
 * 17,28 px — na 55" ze čtyř až šesti metrů pod hranicí rozlišitelnosti.
 * Pás tříd je přitom to, podle čeho se boduje.
 *
 * Pravidlo: <b>co nese slovo nebo číslo, má nejmíň `1 × --tv`</b>; menší
 * smějí být jen tvary bez textu. Tahle kontrola to drží do budoucna —
 * bez ní se podlaha prolomí první drobností, která se „musí vejít".
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

/** Deklarace `font-size` v pravidlech, která platí uvnitř `.tabule`. */
function pisma() {
  const ven: { selektor: string; nasobek: number; zapis: string }[] = [];
  for (const m of css.matchAll(/(\.tabule[^{;}]*)\{([^}]*)\}/g)) {
    for (const f of m[2].matchAll(/font-size:\s*([^;]+);?/g)) {
      const n = f[1].match(/([0-9.]+)\s*\*\s*var\(--tv\)/);
      if (n) ven.push({ selektor: m[1].trim(), nasobek: Number(n[1]), zapis: f[1].trim() });
    }
  }
  return ven;
}

console.log('Písmo tabule');

zkus('kontrola vidí deklarace, které má hlídat', () => {
  // Bez tohohle by prázdný výsledek vypadal jako čistá tabule.
  assert.ok(pisma().length > 40, `našlo se jen ${pisma().length} deklarací`);
});

zkus('nic v .tabule nejde pod 1 × --tv', () => {
  const pod = pisma().filter((p) => p.nasobek < 1);
  assert.deepEqual(
    pod.map((p) => `${p.selektor} → ${p.zapis}`),
    [],
    'tohle by se ze čtyř metrů nepřečetlo',
  );
});

zkus('podlaha se počítá z --tv, ne z px ani vw', () => {
  // `vw` je na ultrawide jiné číslo než na 16:9 a px se neškáluje vůbec.
  const mimo = [...css.matchAll(/(\.tabule[^{;}]*)\{([^}]*)\}/g)].flatMap((m) =>
    [...m[2].matchAll(/font-size:\s*([0-9.]+)(px|vw|vh)/g)].map((f) => `${m[1].trim()} → ${f[0]}`),
  );
  assert.deepEqual(mimo, []);
});

console.log(`\n${prosly} prošly.`);

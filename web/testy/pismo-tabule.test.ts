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
import { existsSync, readFileSync } from 'node:fs';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

const syrove = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
/** Bez komentářů: ty o `vw` a o starých velikostech schválně mluví. */
const css = syrove.replace(/\/\*[\s\S]*?\*\//g, '');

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

zkus('na tabuli se nepočítá z `vw` — jediná výjimka je `--tv` sama', () => {
  // Na 3440 × 820 vyjde jeden `vw` na 34 px, zatímco `--tv` je
  // `min(1vw, 1.78vh)`. Kolečka semaforu měla šířku ve `vw` a výšku
  // v `--tv`, takže z nich na ultrawide byly elipsy 72 × 31 px.
  const mimo: string[] = [];
  for (const m of css.matchAll(/(\.tabule[^{;}]*)\{([^}]*)\}/g)) {
    for (const d of m[2].matchAll(/([a-z-]+):\s*([^;]*\d(?:\.\d+)?vw[^;]*);/g)) {
      if (d[1] === '--tv') continue;
      mimo.push(`${m[1].trim()} → ${d[0].trim()}`);
    }
  }
  assert.deepEqual(mimo, []);
});

zkus('písmo, o které si tabule říká, na disku opravdu leží', () => {
  // Chybějící soubor nic neshodí: prohlížeč tiše spadne na `system-ui`
  // a tabule vypadá skoro stejně — jenom zase na každém boxu jinak,
  // tedy přesně to, kvůli čemu se písmo dováží. Tahle kontrola se dívá
  // na disk, ne na CSS: `url()`, které CSS píše, je vstup, ne výsledek.
  const adresy = [...syrove.matchAll(/url\("(\/pismo\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(adresy.length >= 3, `v CSS se našly jen ${adresy.length} adresy písma`);
  const chybi = adresy.filter(
    (a) => !existsSync(new URL('../public' + a, import.meta.url)),
  );
  assert.deepEqual(chybi, [], 'tabule by spadla na systémové písmo a nikdo by si nevšiml');
});

zkus('tabule má oba řezy, 400 i 700', () => {
  // Jen jeden řez znamená, že prohlížeč druhý dopočítá sám (syntetický
  // tuk), a to je zase písmo, které vypadá na každém boxu jinak.
  const rezy = [...syrove.matchAll(/@font-face\s*\{([^}]*)\}/g)]
    .filter((m) => /font-family:\s*"Tabule"/.test(m[1]))
    .map((m) => m[1].match(/font-weight:\s*(\d+)/)?.[1]);
  assert.deepEqual(rezy.sort(), ['400', '700']);
  assert.match(css, /\.tabule\s*\{[^}]*font-family:\s*"Tabule"/);
});

console.log(`\n${prosly} prošly.`);

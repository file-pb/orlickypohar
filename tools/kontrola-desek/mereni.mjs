// Vejde se, co je na desce, do desky? Vykreslí desky Playwrightem v 1920×1080
// a hlásí tři věci: co vyleze ze své karty, které dvě karty se překrývají
// a co přetéká desku. Volitelně uloží PNG.
//
//   node tools/kontrola-desek/mereni.mjs <adresář s vyvezenými *.dc.html> [--snimky <adresář>]
//
// Playwright není závislost tohohle repozitáře; bere se z tools/dotyk-webu
// (`npm --prefix tools/dotyk-webu ci`). Verze musí sedět s nainstalovaným
// chromiem, jinak si chce stáhnout vlastní: 1.64.0 ↔ chromium-1248.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const kde = [new URL('./', import.meta.url).pathname, path.resolve('tools/dotyk-webu') + '/'];
let chromium;
for (const d of kde) {
  try { ({ chromium } = createRequire(d + 'noop.js')('playwright')); break } catch { /* zkus další */ }
}
if (!chromium) {
  console.error('Playwright nenalezen. Spusť: npm --prefix tools/dotyk-webu ci');
  process.exit(2);
}

const [adresar, ...zbytek] = process.argv.slice(2);
if (!adresar) { console.error('Chybí adresář s deskami.'); process.exit(2); }
const iSnimky = zbytek.indexOf('--snimky');
const snimky = iSnimky >= 0 ? zbytek[iSnimky + 1] : null;
if (snimky) fs.mkdirSync(snimky, { recursive: true });

const desky = fs.readdirSync(adresar).filter(f => f.endsWith('.dc.html')).sort();
if (!desky.length) { console.error(`V ${adresar} není žádná *.dc.html.`); process.exit(2); }

const prohlizec = await chromium.launch();
const stranka = await prohlizec.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
let nalezu = 0;

for (const soubor of desky) {
  await stranka.goto(pathToFileURL(path.join(adresar, soubor)).href, { waitUntil: 'networkidle' });
  await stranka.waitForTimeout(400);
  const n = await stranka.evaluate(() => {
    const popis = e => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    const karty = [...document.querySelectorAll('div')].filter(d => {
      const s = d.getAttribute('style') || '';
      return /border-radius/.test(s) && /border:/.test(s);
    });
    const zKarty = [];
    for (const k of karty) {
      const rk = k.getBoundingClientRect();
      for (const d of k.querySelectorAll('*')) {
        const r = d.getBoundingClientRect();
        if (r.height === 0) continue;
        if (r.bottom > rk.bottom + 1.5 || r.right > rk.right + 1.5)
          zKarty.push(`${popis(d)} vyčuhuje z karty „${popis(k)}" o ${Math.round(Math.max(r.bottom - rk.bottom, r.right - rk.right))} px`);
      }
    }
    const kolize = [];
    for (let i = 0; i < karty.length; i++) for (let j = i + 1; j < karty.length; j++) {
      const a = karty[i], c = karty[j];
      if (a.contains(c) || c.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
      const px = Math.min(ra.right, rc.right) - Math.max(ra.left, rc.left);
      const py = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top);
      if (px > 2 && py > 2) kolize.push(`karty „${popis(a)}" a „${popis(c)}" se překrývají ${Math.round(px)}×${Math.round(py)} px`);
    }
    const mimo = [...document.querySelectorAll('div')]
      .filter(d => { const r = d.getBoundingClientRect(); return r.height > 0 && r.bottom > 1081; })
      .map(d => `${popis(d)} přetéká desku dolů na ${Math.round(d.getBoundingClientRect().bottom)} px`);
    const jen = a => a.filter((v, i, p) => p.indexOf(v) === i);
    return jen([...zKarty, ...kolize, ...mimo]);
  });
  const jmeno = soubor.replace(/\.dc\.html$/, '');
  if (snimky) await stranka.screenshot({ path: path.join(snimky, jmeno + '.png') });
  nalezu += n.length;
  console.log(n.length ? `${jmeno}:\n  ${n.join('\n  ')}` : `${jmeno}: v pořádku`);
}

await prohlizec.close();
if (nalezu) { console.error(`\nNálezů: ${nalezu}`); process.exit(1); }

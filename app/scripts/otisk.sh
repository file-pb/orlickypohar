#!/usr/bin/env bash
# Hlídá nativní otisk appky: dnešní strom proti zapsanému `app/otisk.json`.
#
# <b>Proč.</b> Aktualizace po síti nese jen JavaScript a doručí se jedině do
# appky se **stejným nativním otiskem** (`runtimeVersion: fingerprint`
# v `app.json`). Posunutý otisk znamená, že telefony s dnešním balíčkem
# přestanou dostávat novinky, dokud si nenainstalují nový — a nic přitom
# neselže. Tenhle skript z posunu dělá vědomé rozhodnutí: otisk se smí
# posunout jen spolu s přepsaným `otisk.json` v témže commitu, takže je
# nativní vydání vidět v diffu, ne až na telefonu.
#
# <b>Co otisk posouvá</b>, určuje `fingerprint.config.js`: od balíčku 19
# skripty v `package.json`, `eas.json` ani `.gitignore` ne.
#
# <b>Rozjetá instalace není posun.</b> Otisk se počítá z `node_modules`.
# Kdo si stáhne commit s novým `package-lock.json` a nespustí `npm ci`,
# dostal by tu hlášku o posunu, který v repozitáři není. Proto se nejdřív
# porovná instalace s lockfilem a teprve pak otisk.
#
# Použití (z app/):
#   scripts/otisk.sh           porovná, při rozdílu vypíše změněné zdroje
#   scripts/otisk.sh --zapis   vědomě přepíše otisk.json dnešním stavem
#
# Návratový kód: 0 sedí (nebo zapsáno), 1 otisk se posunul,
# 2 otisk nejde spočítat (rozjetá instalace, chybí nástroj, špatný argument).
set -euo pipefail

APP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP"

zapis=0
case "${1:-}" in
  "") ;;
  --zapis) zapis=1 ;;
  *)
    echo "Použití: scripts/otisk.sh [--zapis]" >&2
    exit 2
    ;;
esac

# Instalace proti lockfilu. Skutečné verze se čtou z `package.json` každého
# balíčku v `node_modules`, ne z deklarací: rozjetá instalace má právě ty
# jiné. Volitelné balíčky smí chybět — npm instaluje jen ty pro dnešní
# systém (`@esbuild/linux-x64` na Macu nebude). Balíčky navíc se poznají ze
# skrytého lockfilu `node_modules/.package-lock.json`, který npm 7+ zapisuje
# při každé instalaci (https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json#hidden-lockfiles).
if ! node - <<'JS'
const fs = require('fs');
const path = require('path');

const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
let skryty;
try {
  skryty = JSON.parse(fs.readFileSync('node_modules/.package-lock.json', 'utf8'));
} catch {
  console.error('node_modules chybí nebo v něm není záznam instalace.');
  process.exit(1);
}

const chyby = [];
for (const [cesta, balik] of Object.entries(lock.packages || {})) {
  if (cesta === '' || balik.link) continue;
  let verze = null;
  try {
    verze = JSON.parse(fs.readFileSync(path.join(cesta, 'package.json'), 'utf8')).version;
  } catch {
    if (!balik.optional) chyby.push(`chybí ${cesta}`);
    continue;
  }
  if (verze !== balik.version) chyby.push(`${cesta}: nainstalováno ${verze}, lockfile chce ${balik.version}`);
}
for (const cesta of Object.keys(skryty.packages || {})) {
  if (!(cesta in (lock.packages || {}))) chyby.push(`navíc ${cesta}`);
}

if (chyby.length) {
  console.error(`node_modules neodpovídá package-lock.json (${chyby.length}×), například:`);
  for (const c of chyby.slice(0, 5)) console.error(`  ${c}`);
  process.exit(1);
}
JS
then
  echo "" >&2
  echo "Tohle není posun otisku, ale rozjetá instalace. Spusť v app/:" >&2
  echo "  npm ci" >&2
  echo "a pak tenhle skript znovu." >&2
  exit 2
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# `expo-updates` z `node_modules`, ne přes `npx -y`: otisk musí počítat tatáž
# verze, která ho počítá při buildu i při `eas update`. Chybový výstup se
# do souboru neslévá — varování na stderr by rozbilo JSON (poučení
# v `stav-play.sh`).
for platforma in android ios; do
  if ! npx --no-install expo-updates fingerprint:generate --platform "$platforma" >"$tmp/$platforma.json"; then
    echo "Otisk pro $platforma se nepodařilo spočítat. Chybí \`npm ci\` v app/?" >&2
    exit 2
  fi
done

# Porovnání po zdrojích přes mapu, ne `diffFingerprints` z `@expo/fingerprint`:
# ten prochází dva seřazené seznamy a pořadí v nich dělá `localeCompare`,
# tedy podle jazyka stroje. Soubor zapsaný na jednom stroji by se na jiném
# mohl rozejít jen pořadím. Verdikt stojí na celkovém `hash`; zdroje jsou
# jen vysvětlení, co se změnilo.
node - "$APP/otisk.json" "$tmp/android.json" "$tmp/ios.json" "$zapis" <<'JS'
const fs = require('fs');
const [cil, androidCesta, iosCesta, zapis] = process.argv.slice(2);
const PLATFORMY = ['android', 'ios'];

const ted = {};
for (const [p, cesta] of [['android', androidCesta], ['ios', iosCesta]]) {
  const otisk = JSON.parse(fs.readFileSync(cesta, 'utf8'));
  if (typeof otisk.hash !== 'string' || !Array.isArray(otisk.sources)) {
    console.error(`expo-updates vrátil pro ${p} něco jiného než { hash, sources }.`);
    process.exit(2);
  }
  ted[p] = otisk;
}

const klic = (z) => `${z.type}:${z.type === 'contents' ? z.id : z.filePath}`;
const serad = (a, b) => (klic(a) < klic(b) ? -1 : klic(a) > klic(b) ? 1 : 0);

// Do souboru jde jen to, co je potřeba k porovnání a k vysvětlení. Obsah
// zdrojů typu `contents` ne: je velký a stačí jeho hash.
function zuzit(z) {
  const v = { type: z.type };
  if (z.type === 'contents') v.id = z.id;
  else v.filePath = z.filePath;
  if (z.overrideHashKey) v.overrideHashKey = z.overrideHashKey;
  if (z.reasons) v.reasons = z.reasons;
  v.hash = z.hash;
  return v;
}

// Jeden zdroj na řádek: diff otisk.json v pull requestu pak ukáže, který
// zdroj se pohnul.
function serializuj() {
  const r = ['{'];
  PLATFORMY.forEach((p, i) => {
    const zdroje = ted[p].sources.map(zuzit).sort(serad);
    r.push(`  ${JSON.stringify(p)}: {`);
    r.push(`    "hash": ${JSON.stringify(ted[p].hash)},`);
    r.push('    "sources": [');
    zdroje.forEach((z, j) => r.push(`      ${JSON.stringify(z)}${j < zdroje.length - 1 ? ',' : ''}`));
    r.push('    ]');
    r.push(`  }${i < PLATFORMY.length - 1 ? ',' : ''}`);
  });
  r.push('}');
  return r.join('\n') + '\n';
}

const NAPOVEDA = {
  expoConfig: 'app.json po vyhodnocení konfigurace',
  'packageJson:scripts': 'skripty v package.json',
  'package:react-native': 'balíček react-native',
};
function popis(z) {
  const jmeno = z.type === 'contents' ? z.id : z.filePath;
  let napoveda = NAPOVEDA[jmeno] || '';
  if (!napoveda && /^(expo|rncore)AutolinkingConfig:/.test(jmeno)) napoveda = 'seznam nativních modulů';
  const proc = (z.reasons || []).join(', ');
  return `${z.type} ${jmeno}${proc ? ` (${proc})` : ''}${napoveda ? ` — ${napoveda}` : ''}`;
}

function zmeny(stary, novy) {
  const a = new Map((stary.sources || []).map((z) => [klic(z), z]));
  const b = new Map(novy.sources.map((z) => [klic(z), z]));
  const vysledek = [];
  for (const [k, z] of b) {
    if (!a.has(k)) vysledek.push(['přibyl', z]);
    else if (a.get(k).hash !== z.hash) vysledek.push(['změnil se', z]);
  }
  for (const [k, z] of a) if (!b.has(k)) vysledek.push(['zmizel', z]);
  return vysledek.sort((x, y) => serad(x[1], y[1]));
}

let zapsano = null;
try {
  zapsano = JSON.parse(fs.readFileSync(cil, 'utf8'));
} catch {
  zapsano = null;
}

let posun = false;
for (const p of PLATFORMY) {
  const stary = zapsano && zapsano[p];
  if (!stary || typeof stary.hash !== 'string') {
    console.log(`${p}: v otisk.json chybí, dnešní ${ted[p].hash}`);
    posun = true;
    continue;
  }
  if (stary.hash === ted[p].hash) {
    console.log(`${p}: sedí (${ted[p].hash})`);
    continue;
  }
  posun = true;
  console.log(`${p}: ${stary.hash} → ${ted[p].hash}`);
  const seznam = zmeny(stary, ted[p]);
  if (!seznam.length) {
    console.log('  zdroje se neliší, jen celkový otisk — nejspíš jiná verze @expo/fingerprint');
  }
  for (const [co, z] of seznam) console.log(`  ${co}: ${popis(z)}`);
}

if (zapis === '1') {
  fs.writeFileSync(cil, serializuj());
  console.log(posun ? 'Zapsáno do otisk.json. Commitni ho spolu se změnou, která otisk posunula.' : 'otisk.json už sedí; přepsán beze změny otisku.');
  process.exit(0);
}

if (posun) {
  console.log('');
  console.log('Nativní otisk se posunul. Telefony s dnešním balíčkem tuhle verzi po síti');
  console.log('nedostanou; potřebují nový balíček z obchodu (staví ho úloha balicek-do-play).');
  console.log('');
  console.log('Je-li posun vědomý, zapiš ho v témže commitu:');
  console.log('  cd app && scripts/otisk.sh --zapis');
  console.log('Není-li (třeba nečekaný Dependabot), vrať tu změnu.');
  process.exit(1);
}
JS

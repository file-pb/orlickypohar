#!/usr/bin/env bash
# Zkouška rozhodnutí app/scripts/publikovat.sh na syntetické historii.
# Pouští ji CI (úloha appka); ručně: bash app/scripts/zkouska-rozhodnuti.sh.
# Do repozitáře přišla 4. 12. 2026, když úklid /tmp smazal její lokální kopii.
#
# Dočasný klon worktree (sdílené objekty), nad jeho HEAD řada commitů, z nichž
# každý mění jednu cestu pod app/. Rozhoduje KOPIE publikovat.sh z worktree,
# i rozpracovaná — sabotáž ve worktree se tak do zkoušky propíše.
#
#   A ── B ── (větve z B, každá jedna změna)
#   A, B mění app/src (B je „naposledy publikované z CI", A jeho předek)
#
# Čtvrté kolo: typy (*.d.ts), závislosti podle obsahu, importy mimo vstupy
# bundlu a návrat na vestavěný bundle podle historie (i přes merge větve).
set -u
REPO=${REPO:-$(git -C "$(dirname "$0")" rev-parse --show-toplevel)}
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
R="$T/r"

git clone -q --shared --no-checkout "$REPO" "$R" || { echo "klon selhal"; exit 9; }
zaklad=$(git -C "$REPO" rev-parse HEAD)
git -C "$R" checkout -q --detach "$zaklad" || exit 9
cp "${PUBLIKOVAT:-$REPO/app/scripts/publikovat.sh}" "$R/app/scripts/publikovat.sh"

cas=1800000000 # 2027-01-15, po všech skutečných commitech
commitni() { # zprava → POSLEDNI (čas commitu = $cas)
  GIT_AUTHOR_DATE="@$cas +0000" GIT_COMMITTER_DATE="@$cas +0000" \
    git -C "$R" -c user.name=zkouska -c user.email=zkouska@example.invalid -c commit.gpgsign=false \
    commit -q -m "$1" || exit 9
  POSLEDNI=$(git -C "$R" rev-parse HEAD)
}
# SHA nového commitu jde do POSLEDNI, ne na výstup: v `$(…)` by se posun
# času `cas` ztratil a všechny commity by měly tentýž čas.
zmen() { # zprava cesta…  → POSLEDNI = nový commit nad aktuálním HEAD klonu
  local zprava="$1" c
  shift
  cas=$((cas + 3600))
  for c in "$@"; do
    mkdir -p "$(dirname "$R/$c")"
    printf 'zkouska %s %s\n' "$zprava" "$cas" >>"$R/$c"
    git -C "$R" add -f -- "$c" || exit 9
  done
  commitni "$zprava"
}
napis() { # zprava cesta obsah → POSLEDNI (soubor dostane přesně ten obsah)
  cas=$((cas + 3600))
  mkdir -p "$(dirname "$R/$2")"
  printf '%s\n' "$3" >"$R/$2"
  git -C "$R" add -f -- "$2" || exit 9
  commitni "$1"
}
uprav_json() { # zprava cesta kód → POSLEDNI (kód v Pythonu mění slovník d)
  cas=$((cas + 3600))
  python3 -I - "$R/$2" "$3" <<'PY' || exit 9
import json
import sys

cesta, kod = sys.argv[1:3]
with open(cesta, encoding="utf-8") as f:
    d = json.load(f)
exec(kod, {"d": d})
with open(cesta, "w", encoding="utf-8") as f:
    json.dump(d, f, indent=2, ensure_ascii=False)
    f.write("\n")
PY
  git -C "$R" add -f -- "$2" || exit 9
  commitni "$1"
}
na() { git -C "$R" checkout -q --detach "$1" || exit 9; }
iso() { python3 -I -c 'import datetime,sys; print(datetime.datetime.fromtimestamp(int(sys.argv[1]), datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"))' "$1"; }

zmen "src A" app/src/zkouska-a.ts; A=$POSLEDNI
zmen "src B" app/src/zkouska-b.ts; B=$POSLEDNI
PO_B=$(iso $((cas + 1800))) # návrat na vestavěný mezi B a vším, co přijde po něm

vetev() { # cesta… → POSLEDNI = commit z B se změnou těch cest
  na "$B"
  zmen "vetev $*" "$@"
}
vetev_napis() { # cesta obsah → POSLEDNI = commit z B, soubor s tím obsahem
  na "$B"
  napis "vetev $1" "$1" "$2"
}
vetev_json() { # cesta kód → POSLEDNI = commit z B s upraveným JSONem
  na "$B"
  uprav_json "vetev json $1" "$1" "$2"
}

selhani=0
ok() { echo "OK    $1"; }
chyba() { echo "CHYBA $1"; selhani=$((selhani + 1)); }

# popis ocekavany_verdikt ocekavany_kod commit stav [zapsano] [ocek_rucne] [text_v_duvodu]
zkus() {
  local vystup kod verdikt rucne duvod
  if [[ $# -ge 6 && "$6" != "-" ]]; then
    vystup=$(cd "$R/app" && scripts/publikovat.sh rozhodni "$4" "$5" "$6" 2>&1); kod=$?
  else
    vystup=$(cd "$R/app" && scripts/publikovat.sh rozhodni "$4" "$5" 2>&1); kod=$?
  fi
  verdikt=$(sed -n 's/^PUBLIKOVAT=//p' <<<"$vystup")
  rucne=$(sed -n 's/^RUCNI_NAVRAT=//p' <<<"$vystup")
  duvod=$(sed -n 's/^DUVOD=//p' <<<"$vystup")
  if [[ "$verdikt" == "$2" && "$kod" == "$3" ]] \
    && [[ -z "${7:-}" || "$7" == "-" || "$rucne" == "$7" ]] \
    && [[ -z "${8:-}" || "$8" == "-" || "$duvod" == *"$8"* ]]; then
    ok "$1 → $verdikt ($duvod)"
  else
    chyba "$1: čekáno $2/exit $3/ruční ${7:-?}/'${8:-}', dostal '$verdikt'/exit $kod/ruční '$rucne': $vystup"
  fi
}

echo "== vstupy bundlu: změna od publikovaného commitu (kanál vydává B) → publikuje"
# package.json a lockfile mají vlastní oddíl níž: posuzují se podle obsahu
# a připsaný řádek by z nich udělal neplatný JSON.
for cesta in app/src/nova.ts app/assets/zvuky/novy.wav app/modules/nerusit/index.ts \
  app/app.json app/eas.json app/tsconfig.json \
  app/fingerprint.config.js app/babel.config.js app/metro.config.js app/app.config.js \
  app/app.config.ts app/.env app/.env.production; do
  vetev "$cesta"
  zkus "vstup $cesta" ano 0 "$POSLEDNI" "commit:$B" - ne "Vstupy bundlu se od publikovaného commitu"
done

echo "== mimo bundl: změna jen tady nepublikuje"
for cesta in app/scripts/novy.sh app/testy/novy.test.ts app/listing/cs-CZ/popis.txt \
  app/README.md app/AGENTS.md app/CLAUDE.md app/NOVINKY.md app/.claude/settings.json \
  app/otisk.json app/google-services.json app/vydane-apk.json app/eslint.config.js app/.gitignore; do
  vetev "$cesta"
  zkus "mimo $cesta" ne 0 "$POSLEDNI" "commit:$B" - ne "se vstupy bundlu nezměnily"
done

vetev app/scripts/novy.sh; SKRIPTY=$POSLEDNI
vetev app/scripts/novy.sh app/listing/cs-CZ/popis.txt app/testy/novy.test.ts app/README.md app/otisk.json app/vydane-apk.json; MIMO=$POSLEDNI
vetev app/src/oprava.ts; SRC=$POSLEDNI
vetev app/scripts/novy.sh app/src/oprava.ts; SRC_A_MIMO=$POSLEDNI
vetev app/novy.txt; NEZARAZENA=$POSLEDNI
vetev app/novy.txt app/src/oprava.ts; NEZ_A_SRC=$POSLEDNI
vetev app/lib/pomocnik.ts; LIB=$POSLEDNI

echo "== nezařazená cesta pod app/ rozhodnutí zastaví (fail-closed)"
zkus "nový soubor v kořeni app/" nevim 1 "$NEZARAZENA" "commit:$B" - - "app/novy.txt"
zkus "nová složka app/lib" nevim 1 "$LIB" "commit:$B" - - "app/lib/pomocnik.ts"
zkus "nezařazená i se změnou src" nevim 1 "$NEZ_A_SRC" "commit:$B" - - "není zařazené"
zkus "mimo bundl i se změnou src publikuje" ano 0 "$SRC_A_MIMO" "commit:$B"
zkus "víc mimo bundl naráz nepublikuje" ne 0 "$MIMO" "commit:$B"

echo "== typy (*.d.ts v src) nejsou vstup bundlu"
vetev app/src/lib/schema.d.ts; TYPY=$POSLEDNI
zkus "jen schema.d.ts nepublikuje" ne 0 "$TYPY" "commit:$B" - ne "nezměnily"
vetev app/src/koren.d.ts
zkus "d.ts přímo v src nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev app/src/typy/hluboko/novy.d.ts
zkus "d.ts hluboko v src nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev app/src/lib/schema.d.ts app/src/lib/api.ts
zkus "schema.d.ts spolu s kódem publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev app/modules/nerusit/index.d.ts
zkus "d.ts v modules je vstup (výjimka platí jen pro src)" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
zkus "ruční návrat, po něm jen schema.d.ts nepublikuje" ne 0 "$TYPY" "commit:$A" "zapsano:$B" ano "čeká se na opravu"
zkus "návrat na vestavěný, po něm jen schema.d.ts nepublikuje" ne 0 "$TYPY" "navrat:$PO_B" "zapsano:$B" ano "čeká se na opravu"

echo "== závislosti podle obsahu: do bundlu jde jen to, co appka bere za běhu"
vetev_json app/package.json 'd.setdefault("devDependencies", {})["zkouska-nastroj"] = "1.0.0"'; DEV=$POSLEDNI
zkus "package.json: jen devDependencies nepublikuje" ne 0 "$DEV" "commit:$B" - ne "nezměnily"
vetev_json app/package.json 'd.setdefault("scripts", {})["zkouska"] = "echo zkouska"'
zkus "package.json: jen scripts nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package.json 'd.setdefault("dependencies", {})["zkouska-knihovna"] = "1.0.0"'; ZAV=$POSLEDNI
zkus "package.json: dependencies publikuje" ano 0 "$ZAV" "commit:$B" - ne "změnily"
vetev_json app/package.json 'd["zkouska"] = {"cokoliv": True}'
zkus "package.json: jiné pole publikuje (radši navíc)" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_json app/package-lock.json 'k = next(k for k, v in d["packages"].items() if k and v.get("dev") is True); d["packages"][k]["version"] = "0.0.0-zkouska"'
zkus "lockfile: jen položka dev nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package-lock.json 'd["packages"]["node_modules/react"]["version"] = "0.0.0-zkouska"'
zkus "lockfile: kořenová běhová závislost (react) publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_json app/package-lock.json 'p = d["packages"]; k = next(k for k in sorted(p["node_modules/react-native"].get("dependencies", {})) if "node_modules/" + k in p and k not in p[""].get("dependencies", {})); p["node_modules/" + k]["version"] = "0.0.0-zkouska"'
zkus "lockfile: tranzitivní běhová závislost publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_json app/package-lock.json 'd["packages"]["node_modules/typescript"]["version"] = "0.0.0-zkouska"'
zkus "lockfile: typescript (devOptional, volitelný peer) nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package-lock.json 'k = next(k for k in d["packages"] if k.startswith("node_modules/@typescript/typescript-")); d["packages"][k]["version"] = "0.0.0-zkouska"'
zkus "lockfile: binárka typescriptu (optional) nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package-lock.json 'd["packages"]["node_modules/@types/react"]["version"] = "0.0.0-zkouska"'
zkus "lockfile: @types/react nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package-lock.json 'd["packages"]["node_modules/zkouska-volitelna"] = {"version": "1.0.0", "devOptional": True}'
zkus "lockfile: nedosažitelná devOptional nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
# Peer: volitelný se nesleduje, povinný ano (npm ho instaluje a kód ho bere).
na "$B"
uprav_json "volitelný peer" app/package-lock.json 'p = d["packages"]; p["node_modules/react"]["peerDependencies"] = {"zkouska-peer": "*"}; p["node_modules/react"]["peerDependenciesMeta"] = {"zkouska-peer": {"optional": True}}; p["node_modules/zkouska-peer"] = {"version": "1.0.0"}'; PEER_V0=$POSLEDNI
uprav_json "volitelný peer posun" app/package-lock.json 'd["packages"]["node_modules/zkouska-peer"]["version"] = "1.0.1"'
zkus "lockfile: posun volitelného peeru nepublikuje" ne 0 "$POSLEDNI" "commit:$PEER_V0" - ne "nezměnily"
na "$B"
uprav_json "povinný peer" app/package-lock.json 'p = d["packages"]; p["node_modules/react"]["peerDependencies"] = {"zkouska-peer": "*"}; p["node_modules/zkouska-peer"] = {"version": "1.0.0"}'; PEER_P0=$POSLEDNI
uprav_json "povinný peer posun" app/package-lock.json 'd["packages"]["node_modules/zkouska-peer"]["version"] = "1.0.1"'
zkus "lockfile: posun povinného peeru publikuje" ano 0 "$POSLEDNI" "commit:$PEER_P0" - ne "změnily"
# Typy se vynechávají, i když je táhne běhový balíček.
na "$B"
uprav_json "typy v běhovém balíčku" app/package-lock.json 'p = d["packages"]; p["node_modules/react"]["dependencies"] = dict(p["node_modules/react"].get("dependencies", {}), **{"@types/zkouska": "1.0.0"}); p["node_modules/@types/zkouska"] = {"version": "1.0.0"}'; TYPY0=$POSLEDNI
uprav_json "typy posun" app/package-lock.json 'd["packages"]["node_modules/@types/zkouska"]["version"] = "1.0.1"'
zkus "lockfile: typy tažené běhovým balíčkem nepublikují" ne 0 "$POSLEDNI" "commit:$TYPY0" - ne "nezměnily"
# Volitelná závislost běhového balíčku je běhová (npm ji instaluje).
na "$B"
uprav_json "volitelná závislost" app/package-lock.json 'p = d["packages"]; p["node_modules/react"]["optionalDependencies"] = {"zkouska-volitelna-zavislost": "1.0.0"}; p["node_modules/zkouska-volitelna-zavislost"] = {"version": "1.0.0", "optional": True}'; OPT0=$POSLEDNI
uprav_json "volitelná závislost posun" app/package-lock.json 'd["packages"]["node_modules/zkouska-volitelna-zavislost"]["version"] = "1.0.1"'
zkus "lockfile: posun volitelné závislosti běhového balíčku publikuje" ano 0 "$POSLEDNI" "commit:$OPT0" - ne "změnily"
# Vnořená kopie: běhový balíček bere svou vlastní, ne vyzdviženou dev verzi.
na "$B"
uprav_json "vnořená závislost" app/package-lock.json 'p = d["packages"]; p["node_modules/react"]["dependencies"] = dict(p["node_modules/react"].get("dependencies", {}), **{"zkouska-vnorena": "1.0.0"}); p["node_modules/react/node_modules/zkouska-vnorena"] = {"version": "1.0.0"}; p["node_modules/zkouska-vnorena"] = {"version": "9.0.0", "dev": True}'; VNOR0=$POSLEDNI
uprav_json "vnořená závislost posun" app/package-lock.json 'd["packages"]["node_modules/react/node_modules/zkouska-vnorena"]["version"] = "1.0.1"'
zkus "lockfile: posun vnořené běhové kopie publikuje" ano 0 "$POSLEDNI" "commit:$VNOR0" - ne "změnily"
uprav_json "vyzdvižená dev kopie posun" app/package-lock.json 'd["packages"]["node_modules/zkouska-vnorena"]["version"] = "9.0.1"'
zkus "lockfile: posun vyzdvižené dev kopie nepublikuje" ne 0 "$POSLEDNI" "commit:$(git -C "$R" rev-parse HEAD~1)" - ne "nezměnily"
# S vlastním babel.config.js tvarují bundl i nástroje z devDependencies.
na "$B"
zmen "babel" app/babel.config.js; BABEL=$POSLEDNI
uprav_json "dev nástroj s babelem" app/package-lock.json 'k = next(k for k, v in d["packages"].items() if k and v.get("dev") is True); d["packages"][k]["version"] = "0.0.0-zkouska"'
zkus "s babel.config.js i dev položka publikuje" ano 0 "$POSLEDNI" "commit:$BABEL" - ne "změnily"
vetev_json app/package-lock.json 'd["packages"][""].setdefault("devDependencies", {})["zkouska-nastroj"] = "1.0.0"'
zkus "lockfile: kořen, jen devDependencies nepublikuje" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_json app/package-lock.json 'd["packages"][""].setdefault("dependencies", {})["zkouska-knihovna"] = "1.0.0"'
zkus "lockfile: kořen, dependencies publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev app/package.json
zkus "package.json, který není JSON, zastaví" nevim 1 "$POSLEDNI" "commit:$B" - - "nepodařilo zkontrolovat"
ROZBITY=$POSLEDNI
git -C "$R" show "$B:app/package.json" >"$R/app/package.json"
git -C "$R" add -- app/package.json
cas=$((cas + 3600)); commitni "package.json zase v pořádku"
zkus "neplatný package.json v publikovaném commitu zastaví" nevim 1 "$POSLEDNI" "commit:$ROZBITY" - - "nedá přečíst"
vetev_json app/package.json 'd.setdefault("scripts", {})["postinstall"] = "node scripts/oprav.js"'
zkus "instalační háček v package.json zastaví" nevim 1 "$POSLEDNI" "commit:$B" - - "instalační háček postinstall"
vetev_json app/package-lock.json 'd.pop("packages")'
zkus "lockfile bez packages (verze 1) zastaví" nevim 1 "$POSLEDNI" "commit:$B" - - "nepodařilo zkontrolovat"
na "$B"
uprav_json "dev nástroj" app/package.json 'd.setdefault("devDependencies", {})["zkouska-nastroj"] = "2.0.0"'
zmen "a k tomu src" app/src/spolu.ts
zkus "devDependencies spolu se src publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
zkus "ruční návrat, po něm jen devDependencies nepublikuje" ne 0 "$DEV" "commit:$A" "zapsano:$B" ano "čeká se na opravu"
zkus "ruční návrat, po něm dependencies publikuje" ano 0 "$ZAV" "commit:$A" "zapsano:$B" ano "oprava vpřed"

echo "== importy mimo vstupy bundlu rozhodnutí zastaví"
vetev_napis app/src/zkouska-import.ts "import apk from '../vydane-apk.json';"
zkus "import vydane-apk.json" nevim 1 "$POSLEDNI" "commit:$B" - - "app/src/zkouska-import.ts → app/vydane-apk.json"
vetev_napis app/src/lib/zkouska-require.ts "const x = require('../../scripts/neco.js');"
zkus "require ze scripts" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/scripts/neco.js"
vetev_napis app/src/zkouska-alias.ts "import otisk from '@/../otisk.json';"
zkus "alias @/ ven ze src" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/otisk.json"
vetev_napis app/src/zkouska-export.ts "export { a } from '../../packages/api-client/x';"
zkus "export from mimo app/" nevim 1 "$POSLEDNI" "commit:$B" - - "→ packages/api-client/x"
vetev_napis app/src/zkouska-dyn.ts "const m = await import('../testy/pomoc');"
zkus "dynamický import z testy" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/testy/pomoc"
vetev_napis app/src/zkouska-vice.tsx "$(printf "import {\n  a,\n  b,\n} from '../vydane-apk.json';")"
zkus "víceřádkový import" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/vydane-apk.json"
vetev_napis app/modules/nerusit/index.ts "import x from '../../scripts/modul';"
zkus "import v modules" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/scripts/modul"
vetev_napis app/src/zkouska-sedm.ts "$(for i in 1 2 3 4 5 6 7; do echo "import a$i from '../scripts/s$i';"; done)"
zkus "sedm nálezů: vypíše pět a počet" nevim 1 "$POSLEDNI" "commit:$B" - - "a dalších 2"
vetev_napis app/src/zkouska-povolene.tsx "$(printf '%s\n' "import p from '../package.json';" \
  "import z from '@/assets/zvuky/a.wav';" "import React from 'react';" "import { y } from './lib/y';" \
  "import a from '@/lib/api';" "const app = require('../app.json');")"
zkus "povolené importy publikují" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_napis app/src/typy/zkouska.d.ts "import type { X } from '../../scripts/typy';"
zkus "import v d.ts se nehlídá a d.ts není vstup" ne 0 "$POSLEDNI" "commit:$B" - ne "nezměnily"
vetev_napis app/src/zkouska-zod.ts "import { z } from 'zod';"
zkus "holý import dev balíčku (zod) zastaví" nevim 1 "$POSLEDNI" "commit:$B" - - "balíček zod (není běhová závislost)"
vetev_napis app/src/zkouska-rn.ts "import { View } from 'react-native/Libraries/Components/View/View';"
zkus "import podcesty běhového balíčku publikuje" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_napis app/src/zkouska-komentar.ts "$(printf '%s\n' "// import apk from '../vydane-apk.json';" "/* require('../scripts/x') */" "export const a = 1;")"
zkus "zakomentovaný import nezastaví" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
vetev_napis app/src/zkouska-typy.ts "$(printf '%s\n' "import type { X } from '../../scripts/typy';" "export type { Y } from '../scripts/y';" "export const a = 1;")"
zkus "import type mimo vstupy nezastaví" ano 0 "$POSLEDNI" "commit:$B" - ne "změnily"
# shellcheck disable=SC2016 # zpětné apostrofy patří do zkoušeného kódu, ne do shellu
vetev_napis app/src/zkouska-sablona.ts 'const x = require(`../vydane-apk.json`);'
zkus "require se šablonou zastaví" nevim 1 "$POSLEDNI" "commit:$B" - - "→ app/vydane-apk.json"
vetev_napis app/src/přihláška-zkouška.ts "import apk from '../vydane-apk.json';"
zkus "soubor s diakritikou se nepřeskočí" nevim 1 "$POSLEDNI" "commit:$B" - - "app/src/přihláška-zkouška.ts → app/vydane-apk.json"
vetev_napis app/src/zkouska-import.ts "import apk from '../vydane-apk.json';"; ZLY=$POSLEDNI
zkus "zlý import zastaví i commit, který už v kanálu je" nevim 1 "$ZLY" "commit:$ZLY" - - "Hranice vstupů bundlu neplatí"

echo "== ruční návrat (kanál vydává A, CI naposledy publikovalo B)"
zkus "jen app/scripts po návratu nepublikuje" ne 0 "$SKRIPTY" "commit:$A" "zapsano:$B" ano "čeká se na opravu ve vstupech bundlu"
zkus "scripts, listing, testy, md, otisk.json po návratu nepublikuje" ne 0 "$MIMO" "commit:$A" "zapsano:$B" ano "čeká se na opravu"
zkus "app/src po návratu publikuje (oprava vpřed)" ano 0 "$SRC" "commit:$A" "zapsano:$B" ano "oprava vpřed"
zkus "nezařazená cesta po návratu zastaví" nevim 1 "$NEZARAZENA" "commit:$A" "zapsano:$B" ano "app/novy.txt"
zkus "smazaná publikace (nic), po ní jen scripts" ne 0 "$SKRIPTY" nic "zapsano:$B" ano "čeká se na opravu"
zkus "smazaná publikace (nic), po ní src" ano 0 "$SRC" nic "zapsano:$B" ano "oprava vpřed"

echo "== ruční zásah na něco, co není B ani jeho potomek (API zná B)"
na "$zaklad"
zmen "cizí větev" app/src/cizi.ts; CIZI=$POSLEDNI
zkus "kanál vrácený na publikaci z cizí větve, po B jen scripts" ne 0 "$SKRIPTY" "commit:$CIZI" "zapsano:$B" ano "čeká se na opravu"
zkus "kanál vrácený na publikaci z cizí větve, po B src" ano 0 "$SRC" "commit:$CIZI" "zapsano:$B" ano "oprava vpřed"
zkus "cron nad B, kanál vrácený na cizí větev" ne 0 "$B" "commit:$CIZI" "zapsano:$B" ano "čeká se na opravu"
zkus "kanál vydává commit mimo repozitář, API zná B" ne 0 "$SKRIPTY" "commit:0123456789abcdef0123456789abcdef01234567" "zapsano:$B" ano "v historii mainu není"
zkus "commit mimo repozitář bez záznamu přebije špice" ano 0 "$SKRIPTY" "commit:0123456789abcdef0123456789abcdef01234567" - ne "přebije"
zkus "aktualizace bez commitu, API zná B" ne 0 "$SKRIPTY" bez-commitu "zapsano:$B" ano "bez commitu"
zkus "aktualizace bez commitu bez záznamu přebije špice" ano 0 "$SKRIPTY" bez-commitu - ne "přebije"
zkus "kanál vydává potomka B (ztracený zápis): běžné pravidlo" ne 0 "$SKRIPTY" "commit:$SKRIPTY" "zapsano:$B" ne "už v kanálu"
zkus "kanál vydává potomka B, src se změnil" ano 0 "$SRC_A_MIMO" "commit:$SKRIPTY" "zapsano:$B" ne "změnily"

echo "== návrat na vestavěný bundle podle historie (API zná B)"
BUDOUCNOST=$(iso $((cas + 864000))) # po všech syntetických commitech
DAVNO="2026-01-01T00:00:00.000Z"    # před A i B
zkus "návrat, po něm jen scripts nepublikuje" ne 0 "$SKRIPTY" "navrat:$PO_B" "zapsano:$B" ano "čeká se na opravu"
zkus "návrat, po něm src publikuje" ano 0 "$SRC" "navrat:$PO_B" "zapsano:$B" ano "oprava vpřed"
zkus "oprava s datem před návratem publikuje (historie, ne datum)" ano 0 "$SRC" "navrat:$BUDOUCNOST" "zapsano:$B" ano "oprava vpřed"
zkus "návrat dávno před B, po B jen scripts nepublikuje" ne 0 "$SKRIPTY" "navrat:$DAVNO" "zapsano:$B" ano "čeká se na opravu"

echo "== návrat na vestavěný bundle bez záznamu v API ($PO_B): naslepo se nerozhoduje"
zkus "bez záznamu, po návratu jen scripts" nevim 1 "$SKRIPTY" "navrat:$PO_B" - ano "API nezná žádnou publikaci"
zkus "bez záznamu, po návratu src" nevim 1 "$SRC" "navrat:$PO_B" - ano "Naslepo se nerozhoduje"
zkus "bez záznamu, návrat po všem (B)" nevim 1 "$B" "navrat:$PO_B" - ano "API nezná žádnou publikaci"
zkus "bez záznamu, návrat před celou historií" nevim 1 "$B" "navrat:2000-01-01T00:00:00.000Z" - ano "API nezná žádnou publikaci"

echo "== merge větve s opravou datovanou před návratem"
na "$B"
zmen "main: skript" app/scripts/m1.sh; M1=$POSLEDNI
na "$B"
zmen "oprava ve větvi" app/src/oprava-vetev.ts; OPRAVA=$POSLEDNI
NAVRAT_MEZI=$(iso $((cas + 1800))) # po M1 i po opravě, před merge
na "$M1"
cas=$((cas + 3600))
GIT_AUTHOR_DATE="@$cas +0000" GIT_COMMITTER_DATE="@$cas +0000" \
  git -C "$R" -c user.name=zkouska -c user.email=zkouska@example.invalid -c commit.gpgsign=false \
  merge -q --no-ff --no-edit -m "merge opravy" "$OPRAVA" || exit 9
MERGE=$(git -C "$R" rev-parse HEAD)
zkus "merge opravy, záznam B, publikuje" ano 0 "$MERGE" "navrat:$NAVRAT_MEZI" "zapsano:$B" ano "oprava vpřed"
zkus "jen main bez opravy, záznam B, nepublikuje" ne 0 "$M1" "navrat:$NAVRAT_MEZI" "zapsano:$B" ano "čeká se na opravu"
zkus "merge opravy bez záznamu se nerozhoduje" nevim 1 "$MERGE" "navrat:$NAVRAT_MEZI" - ano "API nezná žádnou publikaci"

echo
echo "Selhání: $selhani"
exit "$selhani"

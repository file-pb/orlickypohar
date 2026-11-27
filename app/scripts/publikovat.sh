#!/usr/bin/env bash
# Rozhodne, jestli publikovat aktualizaci appky po síti — a do kterých
# kanálů a platforem.
#
# <b>Rozhoduje stav, ne diff.</b> První podoba porovnávala `before..sha`
# jednoho pushe. Commit, který změnil app/, ale jeho běh se zrušil (na mainu
# čeká jen jeden běh a novější ten čekající zruší), pak nevyšel nikdy: další
# push sáhl jinam a jeho diff byl prázdný. Tady se proto ptá, co telefon
# v kanálu doopravdy dostane (`manifest.sh`), a z jakého commitu to je
# (`eas update:view`). Publikuje se, když se app/ od toho commitu změnila,
# nebo když pro dnešní otisk v kanálu nic neleží. Ať se běhy ruší, jak
# chtějí, první, který doběhne, rozdíl uvidí.
#
# <b>Nikdy do minulosti.</b> Commit, který je předkem už publikovaného, se
# nepublikuje (`git merge-base --is-ancestor`): pozdě doběhlý starší běh by
# jinak telefonům vrátil starší JavaScript.
#
# <b>Ruční návrat se nepřebíjí naslepo.</b> Po `eas update:roll-back-to-embedded`
# vrací kanál telefony na vestavěný bundle — to dělá člověk, když je venku
# vadná verze. Takový zápis nemá commit, takže se publikuje jen tehdy, když
# po návratu přišla do app/ nová změna (oprava). Commit docs by jinak vadnou
# verzi poslal zpátky.
#
# Otisk se bere z `otisk.json`, ne z `node_modules`: shodu hlídá úloha
# `otisk`, na které úloha `aktualizace-appky` visí, a rozhodnutí tak
# nepotřebuje `npm ci`. Že `eas update` publikoval pro týž otisk, ověřuje
# až krok publikace.
#
# Použití (z app/; potřebuje celou historii gitu):
#   scripts/publikovat.sh <commit>
#       zjistí stav všech kanálů × platforem a rozhodne. Řádky klíč=hodnota
#       pro $GITHUB_OUTPUT, rozpis pro lidi na stderr. Potřebuje EXPO_TOKEN.
#   scripts/publikovat.sh rozhodni <commit> <stav>
#       jen rozhodnutí bez sítě, na zkoušku s podvrženým stavem:
#       nic | commit:<sha> | bez-commitu | navrat:<čas ISO 8601>
#
# Návratový kód 0, když je rozhodnuto (ano i ne); 1, když se rozhodnout
# nedá — pak se nepublikuje nic (fail-closed).
#
# `ROZBOR=adresář` uloží nezpracované odpovědi `eas update:view` — na
# zjištění, jak se které pole jmenuje, bez hádání. `EAS_CLI=cesta` nahradí
# eas-cli jiným programem (zkouška s podvrženými odpověďmi).
set -euo pipefail

# Připnutá verze, ne `@latest`: krok drží EXPO_TOKEN a skript se opírá
# o tvar `--json`. Pole ověřena 27. 11. 2026 ve zdroji eas-cli 27.11.0:
# `update:view --json` tiskne `getUpdateWithFileUrlsJsonInfosForUpdates`
# (build/commands/update/view.js), tedy seznam aktualizací skupiny s poli
# `id`, `platform`, `runtimeVersion`, `gitCommitHash`, `isRollBackToEmbedded`
# (build/update/utils.js:130). Jako argument bere ID skupiny i ID jedné
# aktualizace. `--non-interactive` tenhle příkaz nezná (jen `--json`,
# EasJsonOnlyFlag), a proto tu není.
EAS_VERZE="27.11.0"
KANALY=(preview production)
PLATFORMY=(android ios)

APP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KOREN="$(git -C "$APP" rev-parse --show-toplevel)"

vypis() { # ano|ne|nevim duvod
  echo "PUBLIKOVAT=$1"
  echo "DUVOD=$2"
}

# Všechny dotazy na git jdou z kořene repozitáře: cesta `app/` je
# pathspec, a ten se čte relativně k pracovnímu adresáři. Spuštěno z app/
# by `-- app/` znamenalo app/app/ — prázdný diff a věčné „nezměnilo se".
rozhodni() { # commit stav
  local commit stav publikovany cas epocha kod

  if ! commit=$(git -C "$KOREN" rev-parse --verify --quiet "${1}^{commit}"); then
    vypis nevim "Commit $1 v historii není."
    return 1
  fi
  stav="$2"

  case "$stav" in
    nic)
      vypis ano "Pro dnešní otisk v kanálu nic neleží."
      ;;

    commit:*)
      publikovany="${stav#commit:}"
      if [[ ! "$publikovany" =~ ^[0-9a-f]{40}$ ]]; then
        vypis nevim "Publikovaný commit '$publikovany' nemá tvar SHA."
        return 1
      fi
      if [[ "$publikovany" == "$commit" ]]; then
        vypis ne "Tenhle commit už v kanálu je."
        return 0
      fi
      # Commit, který v historii není, vznikl mimo main (ruční publikace
      # z neodeslaného commitu). Pravdou je main, takže ho přebije.
      if ! git -C "$KOREN" cat-file -e "${publikovany}^{commit}" 2>/dev/null; then
        vypis ano "Publikovaný commit ${publikovany:0:8} v historii mainu není (ruční publikace?), přebije ho špice mainu."
        return 0
      fi
      if git -C "$KOREN" merge-base --is-ancestor "$commit" "$publikovany"; then
        vypis ne "V kanálu je novější commit ${publikovany:0:8}; tenhle by appku vrátil do minulosti."
        return 0
      else
        kod=$?
        if [[ "$kod" -ne 1 ]]; then
          vypis nevim "git merge-base selhal (kód $kod)."
          return 1
        fi
      fi
      if git -C "$KOREN" diff --quiet "$publikovany" "$commit" -- app/; then
        vypis ne "Od publikovaného commitu ${publikovany:0:8} se app/ nezměnila."
      else
        kod=$?
        if [[ "$kod" -ne 1 ]]; then
          vypis nevim "git diff selhal (kód $kod)."
          return 1
        fi
        vypis ano "app/ se od publikovaného commitu ${publikovany:0:8} změnila."
      fi
      ;;

    bez-commitu)
      vypis ano "Aktualizace v kanálu nemá zapsaný commit, přebije ji špice mainu."
      ;;

    navrat:*)
      cas="${stav#navrat:}"
      # Epocha, ne ISO řetězec: `git log --since` čte ISO s milisekundami
      # špatně (ověřeno 27. 11. 2026, git 2.x na macOS: s
      # `--since=2026-11-26T23:49:41.743Z` vrátil commit z 23:42:03Z).
      if ! epocha=$(python3 -I - "$cas" <<'PY'
import re
import sys
from datetime import datetime, timezone

s = sys.argv[1].strip().replace("Z", "+00:00")
m = re.match(r"^(.*T\d\d:\d\d:\d\d)(\.\d+)?(.*)$", s)
if not m:
    sys.exit("čas není ISO 8601")
zlomek = ("." + (m.group(2)[1:] + "000000")[:6]) if m.group(2) else ""
d = datetime.fromisoformat(m.group(1) + zlomek + m.group(3))
if d.tzinfo is None:
    d = d.replace(tzinfo=timezone.utc)
print(int(d.timestamp()))
PY
      ); then
        vypis nevim "Čas návratu na vestavěný bundle '$cas' se nedá přečíst."
        return 1
      fi
      if [[ -n "$(git -C "$KOREN" log -1 --format=%H --since="@$epocha" "$commit" -- app/)" ]]; then
        vypis ano "Po návratu na vestavěný bundle ($cas) se app/ změnila."
      else
        vypis ne "Kanál vrací telefony na vestavěný bundle ($cas) a app/ se od té doby nezměnila; ruční návrat se nepřebíjí."
      fi
      ;;

    *)
      vypis nevim "Neznámý stav '$stav'."
      return 1
      ;;
  esac
}

if [[ "${1:-}" == "rozhodni" ]]; then
  if [[ $# -ne 3 ]]; then
    echo "Použití: scripts/publikovat.sh rozhodni <commit> <stav>" >&2
    exit 1
  fi
  rozhodni "$2" "$3"
  exit $?
fi

if [[ $# -ne 1 ]]; then
  echo "Použití: scripts/publikovat.sh <commit> | rozhodni <commit> <stav>" >&2
  exit 1
fi

eas() {
  if [[ -n "${EAS_CLI:-}" ]]; then
    "$EAS_CLI" "$@"
  else
    npx -y "eas-cli@${EAS_VERZE}" "$@"
  fi
}

hodnota() { # klíč text
  sed -n "s/^$1=//p" <<<"$2" | head -n 1
}

if ! commit=$(git -C "$KOREN" rev-parse --verify --quiet "${1}^{commit}"); then
  echo "publikovat=nevim"
  echo "Commit $1 v historii není." >&2
  exit 1
fi
if [[ -z "${EXPO_TOKEN:-}" && -z "${EAS_CLI:-}" ]]; then
  echo "publikovat=nevim"
  echo "Chybí EXPO_TOKEN; bez něj se nedá zjistit, z jakého commitu je aktualizace v kanálu." >&2
  exit 1
fi

# Bez asociativních polí a bez rozvinutí prázdného pole: skript má jít
# pustit i v bashi 3.2, který je na Macu výchozí.
for p in "${PLATFORMY[@]}"; do
  if ! hodnota_otisku=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))[sys.argv[2]]["hash"])' "$APP/otisk.json" "$p"); then
    echo "publikovat=nevim"
    echo "V app/otisk.json chybí otisk pro $p (scripts/otisk.sh --zapis)." >&2
    exit 1
  fi
  printf -v "otisk_$p" '%s' "$hodnota_otisku"
  echo "otisk_$p=$hodnota_otisku"
done

kombinace=""
nevim=0
for k in "${KANALY[@]}"; do
  for p in "${PLATFORMY[@]}"; do
    klic="${k}_${p}"
    promenna="otisk_$p"
    otisk_p="${!promenna}"
    stav=""
    aktualni="-"

    if ! m=$("$APP/scripts/manifest.sh" "$k" "$p" "$otisk_p"); then
      stav="nevim"
    else
      case "$(hodnota STAV "$m")" in
        aktualizace)
          aktualni=$(hodnota AKTUALIZACE "$m")
          skupina=$(hodnota SKUPINA "$m")
          dotaz="$skupina"
          [[ "$dotaz" == "-" || -z "$dotaz" ]] && dotaz="$aktualni"
          # Chybový výstup se do JSONu neslévá (poučení ze `stav-play.sh`).
          if ! json=$(eas update:view "$dotaz" --json); then
            echo "$k/$p: dotaz na EAS selhal; příčina je výš v logu." >&2
            stav="nevim"
          else
            if [[ -n "${ROZBOR:-}" ]]; then
              mkdir -p "$ROZBOR"
              printf '%s' "$json" >"$ROZBOR/update-view-$klic.json"
            fi
            # Řádky před JSONem se přeskočí: eas-cli tiskne `Log.warn` na
            # stdout (build/log.js:47, `consoleLog`), a co zazní dřív, než
            # příkaz zapne `--json`, skončí před ním. Pole se hlídají dál.
            if ! stav=$(printf '%s' "$json" | python3 -I -c '
import json, sys
uid, platforma, otisk = sys.argv[1:4]
text = sys.stdin.read()
radky = text.splitlines()
data = None
for i in range(len(radky)):
    if i and not radky[i].lstrip().startswith("["):
        continue
    try:
        data = json.loads("\n".join(radky[i:]))
        break
    except ValueError:
        continue
if data is None:
    sys.exit("odpověď update:view není JSON")
if not isinstance(data, list):
    sys.exit("odpověď update:view není seznam")
nalez = [u for u in data if str(u.get("id", "")).lower() == uid]
if len(nalez) != 1:
    sys.exit(f"ve skupině není aktualizace {uid}")
u = nalez[0]
jeji_platforma = u.get("platform")
jeji_otisk = u.get("runtimeVersion")
if jeji_platforma != platforma:
    sys.exit(f"aktualizace {uid} je pro {jeji_platforma!r}, ne {platforma}")
if jeji_otisk != otisk:
    sys.exit(f"aktualizace {uid} je pro otisk {jeji_otisk!r}")
c = u.get("gitCommitHash")
print(f"commit:{c}" if c else "bez-commitu")
' "$aktualni" "$p" "$otisk_p" 2>&1); then
              echo "$k/$p: odpověď EAS má jiný tvar, než na jaký se skript spoléhá: $stav" >&2
              stav="nevim"
            fi
          fi
          ;;
        nic | bez-kanalu)
          stav="nic"
          ;;
        navrat)
          stav="navrat:$(hodnota NAVRAT "$m")"
          ;;
        *)
          stav="nevim"
          ;;
      esac
    fi

    if [[ "$stav" == "nevim" ]]; then
      rozhodnuti=$(vypis nevim "Stav kanálu se nepodařilo zjistit; příčina je výš v logu.")
      nevim=1
    elif ! rozhodnuti=$(rozhodni "$commit" "$stav"); then
      nevim=1
    fi
    verdikt=$(hodnota PUBLIKOVAT "$rozhodnuti")
    duvod=$(hodnota DUVOD "$rozhodnuti")

    echo "stav_$klic=$stav"
    echo "aktualni_$klic=$aktualni"
    echo "publikovat_$klic=$verdikt"
    echo "duvod_$klic=$duvod"
    echo "$k/$p: $verdikt — $duvod" >&2
    if [[ "$verdikt" == "ano" ]]; then
      kombinace="${kombinace:+$kombinace }$k:$p"
    fi
  done
done

if [[ "$nevim" -ne 0 ]]; then
  echo "publikovat=nevim"
  echo "kombinace="
  exit 1
fi
echo "kombinace=$kombinace"
if [[ -n "$kombinace" ]]; then
  echo "publikovat=ano"
else
  echo "publikovat=ne"
fi

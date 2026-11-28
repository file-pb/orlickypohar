#!/usr/bin/env bash
# Rozhodne, jestli publikovat aktualizaci appky po síti — a do kterých
# kanálů a platforem.
#
# <b>Rozhoduje stav, ne diff.</b> První podoba porovnávala `before..sha`
# jednoho pushe. Commit, který změnil app/, ale jeho běh se zrušil (na mainu
# čeká jen jeden běh a novější ten čekající zruší), pak nevyšel nikdy: další
# push sáhl jinam a jeho diff byl prázdný. Tady se proto ptá, co telefon
# v kanálu doopravdy dostane (`manifest.sh`), a z jakého commitu to je
# (`eas update:view`). Publikuje se, když se od toho commitu změnily vstupy
# bundlu (`VSTUPY_BUNDLU` níž), nebo když pro dnešní otisk v kanálu nic
# neleží. Ať se běhy ruší, jak chtějí, první, který doběhne, rozdíl uvidí.
#
# <b>Nikdy do minulosti.</b> Commit, který je předkem už publikovaného, se
# nepublikuje (`git merge-base --is-ancestor`): pozdě doběhlý starší běh by
# jinak telefonům vrátil starší JavaScript.
#
# <b>Ruční návrat se nepřebíjí naslepo.</b> Po `eas update:roll-back-to-embedded`
# vrací kanál telefony na vestavěný bundle — to dělá člověk, když je venku
# vadná verze. Publikuje se pak jen oprava vpřed: změna vstupů bundlu od
# commitu, který sem CI naposledy publikovalo (API, viz níž). Commit docs
# nebo skriptu by jinak vadnou verzi poslal zpátky. Rozhoduje historie, ne
# datum: oprava napsaná před návratem a odeslaná po něm má datum commitu
# starší než návrat, a přesto je to oprava. Jen když API nezná nic, počítá
# se od špičky mainu v čase návratu.
#
# <b>Ani návrat na starší aktualizaci</b> (27. 11. 2026, po nezávislé
# kontrole). `eas update:rollback --group <vadná>`, `republish` i `delete`
# vrátí do kanálu předchozí skupinu i s jejím starým `gitCommitHash`
# (eas-cli 27.11.0, build/update/republish.js:111). Kanál pak vydává A,
# zatímco CI naposledy publikovalo B, potomka A — a pravidlo „vstupy bundlu
# se od vydávaného commitu změnily" by nejbližším pushem, klidně jen do
# docs, poslalo telefonům vadné B zpátky. Rozhoduje se proto i proti
# nejnovějšímu commitu, který CI do kanálu kdy publikovalo; zná ho API
# (`GET /appka/publikace`). Je-li potomkem vydávaného, jde o ruční návrat
# a publikuje se jen oprava vpřed — změna vstupů bundlu od toho commitu.
# Stejně, když pro otisk v kanálu nic neleží, přestože sem CI publikovalo
# (smazaná skupina). Bez záznamu v API se rozhoduje jako dřív.
#
# <b>Co `delete` udělá s přehledem flotily</b> (kontrola 27. 11. 2026).
# `republish` vyrobí novou aktualizaci — nové ID, starý commit — a dorovnání
# ji zapíše jako novou publikaci, takže ji přehled flotily (Flotila.cs) bere
# jako nejnovější a má pravdu. `delete` ale vrátí do kanálu starou skupinu
# i s jejím starým ID. To API už zná, zápis je idempotentní a čas publikace
# nepřepíše, a tak přehled dál bere jako nejnovější smazanou verzi a telefony
# na vrácené ukazuje jako pozadu. Návrat na vestavěný bundle se do API
# nezapisuje vůbec. Rozhodnutí o publikaci tím netrpí, stojí na commitech,
# ne na čase; přehled ano a spraví ho až údaj, co kanál vydával naposledy.
#
# <b>Nejnovější podle historie, ne podle času zápisu.</b> Dorovnání (níž)
# zapíše i aktualizaci vrácenou člověkem — nové ID, starý commit —, takže
# poslední zápis může nést starší commit. Platí proto ten zapsaný commit,
# který je v historii rozhodovaného commitu nejblíž špičce (`git rev-list
# --topo-order`). Zapsané mimo tuhle historii se nepočítají.
#
# <b>Dorovnání zápisu do API.</b> Výstup `dorovnat=` nese všechno, co kanály
# pro dnešní otisk vydávají a co prošlo kontrolou proti `eas update:view`
# (platforma, otisk, ID ve skupině). Úloha to každým během pošle do API
# znovu (`zapis-publikace.sh`, idempotentně), takže zápis, který po
# publikaci selhal, nezmizí: doplní ho další běh. Dřív zapisoval jen běh,
# který sám publikoval, a ten další už viděl „kanál vydává HEAD" a skončil
# zeleně nad publikací, o které API neví.
#
# Commit jde do dorovnání jen tehdy, když je v historii rozhodovaného —
# jeho předek, nebo on sám. Ruční publikace z cizí větve se zapíše bez
# commitu: po sloučení té větve by jinak vypadala jako to, co sem CI
# publikovalo, a pravidlo o ručním návratu by počítalo od ní.
#
# Otisk se bere z `otisk.json`, ne z `node_modules`: shodu hlídá úloha
# `otisk`, na které úloha `aktualizace-appky` visí, a rozhodnutí tak
# nepotřebuje `npm ci`. Že `eas update` publikoval pro týž otisk, ověřuje
# až krok publikace.
#
# Použití (z app/; potřebuje celou historii gitu):
#   scripts/publikovat.sh <commit>
#       zjistí stav všech kanálů × platforem a rozhodne. Řádky klíč=hodnota
#       pro $GITHUB_OUTPUT, rozpis pro lidi na stderr. Potřebuje EXPO_TOKEN,
#       APPKA_TOKEN a API_URL.
#   scripts/publikovat.sh rozhodni <commit> <stav> [zapsano:<sha>,…]
#       jen rozhodnutí bez sítě, na zkoušku s podvrženým stavem:
#       nic | commit:<sha> | bez-commitu | navrat:<čas ISO 8601>;
#       nepovinný třetí argument jsou plné commity, které API zná jako
#       publikované do téhož kanálu, platformy a otisku (`zapsano:` = žádný)
#
# Návratový kód 0, když je rozhodnuto (ano i ne); 1, když se rozhodnout
# nedá — pak se nepublikuje nic (fail-closed). Nečitelné API je taky „nedá
# se rozhodnout": bez záznamů by ochrana proti ručnímu návratu oslepla
# a výpadek API ji nesmí obejít (stejná zásada jako u `/verze`). Stejně
# změna pod app/, která není zařazená mezi vstupy bundlu ani mimo ně.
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

# <b>Vstupy bundlu — jediné, co o publikaci rozhoduje</b> (27. 11. 2026, po
# nezávislé kontrole). Dřív stačila jakákoliv změna pod app/: skript pro CI,
# text pro Obchod Play, zkouška, záznam otisku. Zbytečná publikace je pro
# telefon nová verze a nový banner; po ručním návratu je to horší —
# „oprava vpřed" by kvůli změně skriptu poslala telefonům vadnou verzi
# zpátky. Seznam platí pro všechna tři pravidla: změna od publikovaného
# commitu, oprava vpřed i změna po návratu na vestavěný bundle.
#
# Odvozeno exportem se source mapami (`npx expo export --platform android
# --source-maps`, 27. 11. 2026): z appky samotné Metro zabalí jen `src/`
# (96 souborů) a `assets/` (10, zvuky a ikony, na které kód odkazuje);
# zbytek bundlu je z `node_modules`, tedy podle `package.json`
# a `package-lock.json`. Do publikované aktualizace vstupuje i mimo Metro:
#   app.json               konfigurace; eas update ji vkládá do manifestu
#   eas.json               EXPO_PUBLIC_* z profilu preview — krok publikace
#                          je exportuje a Metro je zapéká do bundlu
#   tsconfig.json          aliasy `@/` a `@/assets/`, podle nich Metro hledá
#   fingerprint.config.js  otisk, pod kterým se publikuje
#   modules/               dnes jen nativní kód (ten posune otisk); JavaScript
#                          místního modulu by se zabalil
#   babel/metro.config.js, app.config.*, .env*   dnes nejsou; Expo je čte,
#                          kdyby přibyly
VSTUPY_BUNDLU=(
  app/src app/assets app/modules
  app/package.json app/package-lock.json
  app/app.json app/eas.json app/tsconfig.json app/fingerprint.config.js
  app/babel.config.js app/metro.config.js app/app.config.js app/app.config.ts 'app/.env*'
)

# <b>Mimo bundl, vědomě</b> — změna tady publikaci nespustí ani nepřebije
# ruční návrat:
#   scripts/ testy/ listing/  nástroje a CI, zkoušky, texty pro Obchod Play
#   *.md .claude/             dokumentace, nastavení agentů
#   otisk.json                záznam otisku; posun se pozná i bez něj — pro
#                             nový otisk v kanálu nic neleží (stav nic)
#   google-services.json      jen nativní build a zdroj otisku
#   vydane-apk.json           co vyšlo jako APK (kontroluje úloha appka)
#   eslint.config.js .gitignore
#
# <b>Co pod app/ není ani v jednom seznamu, rozhodnutí zastaví</b> (fail-closed,
# stejně jako nečitelný stav kanálu). Nový vstup bundlu, o kterém skript
# neví, by jinak publikaci tiše vynechal — a seznam by zastarával potichu.
# Cesta ven je zařadit novou cestu sem nebo do VSTUPY_BUNDLU.
MIMO_BUNDL=(
  app/scripts app/testy app/listing 'app/*.md' app/.claude
  app/otisk.json app/google-services.json app/vydane-apk.json
  app/eslint.config.js app/.gitignore
)
NEZARAZENE=(app/)
for cesta in "${VSTUPY_BUNDLU[@]}" "${MIMO_BUNDL[@]}"; do
  NEZARAZENE+=(":(exclude)$cesta")
done

# <b>Uvnitř vstupů, a přesto mimo bundl</b> — samostatné pole, ne položka ve
# VSTUPY_BUNDLU: z toho se skládá NEZARAZENE a vzniklo by
# `:(exclude):(exclude)…`, které git tiše bere jako doslovnou cestu.
#   src/**/*.d.ts   jen typy, Metro je nebalí (chybí v source mapách exportu
#                   a appka je bere přes `import type`). Dnes jediný
#                   app/src/lib/schema.d.ts, který packages/api-client/generuj.sh
#                   přepisuje při každé změně API. Bez výjimky by každá změna
#                   backendu publikovala appku a po ručním návratu poslala
#                   vadnou verzi zpátky. Z 82 commitů, které ho dosud
#                   měnily, byl u 66 jedinou změnou mezi vstupy (spočteno
#                   28. 11. 2026).
VYJIMKY_VSTUPU=(':(exclude,glob)app/src/**/*.d.ts')

# <b>Závislosti se posuzují podle obsahu, ne po souborech</b> (kontrola
# 27. 11. 2026). Dependabot pro /app chodí každý týden a obě jeho dosud
# sloučená PR zvedala jen nástroje (eslint 3b5653ac, eslint-config-expo
# 27b1f23e); po ručním návratu by takový merge spustil „opravu vpřed"
# a poslal vadnou verzi zpátky. Do bundlu jde jen to, co
# appka bere z node_modules za běhu: package.json bez `scripts`
# a `devDependencies`, v lockfilu položky bez `"dev": true`.
ZAVISLOSTI=(app/package.json app/package-lock.json)
VSTUPY_BEZ_ZAVISLOSTI=()
for cesta in "${VSTUPY_BUNDLU[@]}"; do
  case "$cesta" in
    app/package.json | app/package-lock.json) ;;
    *) VSTUPY_BEZ_ZAVISLOSTI+=("$cesta") ;;
  esac
done

vypis() { # ano|ne|nevim duvod
  echo "PUBLIKOVAT=$1"
  echo "DUVOD=$2"
}

popis_nezarazenych() { # seznam cest po řádcích
  local seznam pocet
  seznam=$(printf '%s\n' "$1" | head -n 3 | paste -sd ',' - | sed 's/,/, /g')
  pocet=$(printf '%s\n' "$1" | wc -l | tr -d ' ')
  [[ "$pocet" -gt 3 ]] && seznam="$seznam a další ($pocet celkem)"
  echo "Pod app/ se změnilo, co není zařazené mezi vstupy bundlu ani mimo ně: $seznam. Zařaď to v scripts/publikovat.sh (VSTUPY_BUNDLU, MIMO_BUNDL)."
}

# Liší se dvě verze v daných cestách? 0 ano, 1 ne, 2 git selhal.
rozdil_cest() { # od do pathspec…
  local od="$1" do_="$2" kod
  shift 2
  if git -C "$KOREN" diff --quiet "$od" "$do_" -- "$@"; then
    return 1
  else
    kod=$?
  fi
  [[ "$kod" -eq 1 ]] && return 0
  return 2
}

# Změnily se závislosti, které jdou do bundlu? 0 ano, 1 ne, 2 nedá se
# přečíst (rozhodnutí se pak zastaví — naslepo se nepublikuje ani nemlčí).
zmena_zavislosti() { # od do
  python3 -I - "$KOREN" "$1" "$2" <<'PY'
import json
import subprocess
import sys

koren, od, do = sys.argv[1:4]


def git(*argumenty):
    return subprocess.run(["git", "-C", koren, *argumenty], capture_output=True, text=True)


def nacti(rev, cesta):
    r = git("show", f"{rev}:{cesta}")
    # Soubor v té verzi není: rozdíl proti existujícímu se pozná sám. Že
    # commit existuje, je ověřené předem, takže chyba tu znamená jen tohle.
    return json.loads(r.stdout) if r.returncode == 0 else None


def bez(d, klice):
    return {k: v for k, v in d.items() if k not in klice}


def balicek(d):
    if d is None:
        return None
    if not isinstance(d, dict):
        raise ValueError("package.json není objekt")
    return bez(d, ("scripts", "devDependencies"))


def zamek(d):
    if d is None:
        return None
    polozky = d.get("packages") if isinstance(d, dict) else None
    if not isinstance(polozky, dict):
        raise ValueError("package-lock.json nemá packages (lockfileVersion 2+)")
    vysledek = {}
    for klic, v in polozky.items():
        if not isinstance(v, dict):
            raise ValueError(f"položka lockfilu {klic!r} není objekt")
        if klic == "":
            vysledek[klic] = bez(v, ("scripts", "devDependencies"))
        elif v.get("dev") is not True:
            vysledek[klic] = v
    return vysledek


# Každá chyba končí kódem 2. Nezachycená výjimka by skončila kódem 1,
# a ten tu znamená „nezměnilo se" — tichá cesta k nepublikování.
try:
    for rev in (od, do):
        if git("rev-parse", "--verify", "--quiet", f"{rev}^{{commit}}").returncode != 0:
            raise ValueError(f"commit {rev} v historii není")
    zmena = (balicek(nacti(od, "app/package.json")) != balicek(nacti(do, "app/package.json"))
             or zamek(nacti(od, "app/package-lock.json")) != zamek(nacti(do, "app/package-lock.json")))
except Exception as e:
    print(f"závislosti: {e}", file=sys.stderr)
    sys.exit(2)
sys.exit(0 if zmena else 1)
PY
}

# Změnily se vstupy bundlu mezi dvěma commity? 0 ano, 1 ne, 2 nedá se
# rozhodnout — důvod je pak v CHYBA_VSTUPU (git selhal, změnila se
# nezařazená cesta, nebo se nedají přečíst závislosti).
zmena_vstupu() { # od do
  local nezarazene kod
  CHYBA_VSTUPU=""
  if ! nezarazene=$(git -C "$KOREN" diff --name-only "$1" "$2" -- "${NEZARAZENE[@]}"); then
    CHYBA_VSTUPU="git diff selhal."
    return 2
  fi
  if [[ -n "$nezarazene" ]]; then
    CHYBA_VSTUPU=$(popis_nezarazenych "$nezarazene")
    return 2
  fi
  kod=0
  rozdil_cest "$1" "$2" "${VSTUPY_BEZ_ZAVISLOSTI[@]}" "${VYJIMKY_VSTUPU[@]}" || kod=$?
  case "$kod" in
    0) return 0 ;;
    1) ;;
    *)
      CHYBA_VSTUPU="git diff selhal."
      return 2
      ;;
  esac
  # Závislosti až teprve, když se jejich soubory vůbec změnily: čtení dvou
  # lockfilů je to nejdražší, co rozhodnutí dělá.
  kod=0
  rozdil_cest "$1" "$2" "${ZAVISLOSTI[@]}" || kod=$?
  case "$kod" in
    1) return 1 ;;
    0) ;;
    *)
      CHYBA_VSTUPU="git diff selhal."
      return 2
      ;;
  esac
  kod=0
  zmena_zavislosti "$1" "$2" || kod=$?
  case "$kod" in
    0 | 1) return "$kod" ;;
    *)
      CHYBA_VSTUPU="package.json nebo package-lock.json se nedá přečíst; naslepo se nerozhoduje."
      return 2
      ;;
  esac
}

# Importuje kód appky (src, modules) něco mimo VSTUPY_BUNDLU? Nálezy
# „soubor → cíl" na jednom řádku (nejvýš pět); 0 nic, 1 našlo se, 2 nedá
# se zjistit.
#
# <b>Druhá strana seznamu</b> (kontrola 27. 11. 2026). NEZARAZENE hlídá nové
# cesty, ale ne to, že cesta zařazená mimo bundl (třeba vydane-apk.json) se
# do bundlu dostane importem. Její změny by se pak nepublikovaly a rozhodnutí
# by tvrdilo „vstupy se nezměnily" — falešně záporné rozhodnutí je horší než
# zbytečná publikace. Hledají se relativní importy a aliasy `@/` a
# `@/assets/` (tsconfig.json); balíčky z node_modules hlídá lockfile.
importy_mimo_bundl() { # commit
  python3 -I - "$KOREN" "$1" "${VSTUPY_BUNDLU[@]}" <<'PY'
import fnmatch
import posixpath
import re
import subprocess
import sys

koren, commit, povolene = sys.argv[1], sys.argv[2], sys.argv[3:]
PRIPONY = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs")
VZOR = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"\n]+)['"]""")


def povoleno(cesta):
    for p in povolene:
        if any(z in p for z in "*?["):
            if fnmatch.fnmatchcase(cesta, p):
                return True
        elif cesta == p or cesta.startswith(p.rstrip("/") + "/"):
            return True
    return False


def cil(soubor, spec):
    if spec.startswith("@/assets/"):
        return posixpath.normpath("app/assets/" + spec[len("@/assets/"):])
    if spec.startswith("@/"):
        return posixpath.normpath("app/src/" + spec[2:])
    if spec.startswith("."):
        return posixpath.normpath(posixpath.join(posixpath.dirname(soubor), spec))
    return None


def nalezy():
    soubory = [f for f in subprocess.run(
        ["git", "-C", koren, "ls-tree", "-r", "--name-only", commit, "--", "app/src", "app/modules"],
        capture_output=True, text=True, check=True).stdout.splitlines()
        if f.endswith(PRIPONY) and not f.endswith(".d.ts")]
    davka = subprocess.Popen(["git", "-C", koren, "cat-file", "--batch"],
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    vysledek = set()
    try:
        for f in soubory:
            davka.stdin.write(f"{commit}:{f}\n".encode())
            davka.stdin.flush()
            hlavicka = davka.stdout.readline().split()
            if len(hlavicka) < 3 or hlavicka[1] != b"blob":
                raise RuntimeError(f"{f}: git cat-file nevrátil soubor")
            obsah = davka.stdout.read(int(hlavicka[2])).decode("utf-8", "replace")
            davka.stdout.read(1)
            for spec in VZOR.findall(obsah):
                c = cil(f, spec)
                if c is not None and not povoleno(c):
                    vysledek.add(f"{f} → {c}")
    finally:
        davka.stdin.close()
        davka.wait()
    return sorted(vysledek)


# Chyba je 2, ne výjimka: kód 1 tu znamená „našlo se".
try:
    seznam = nalezy()
except Exception as e:
    print(f"importy: {e}", file=sys.stderr)
    sys.exit(2)
if seznam:
    ukazka = "; ".join(seznam[:5])
    if len(seznam) > 5:
        ukazka += f" a dalších {len(seznam) - 5}"
    print(ukazka)
    sys.exit(1)
PY
}

# Kontrola importů jednou za běh: rozhodnutí pro čtyři kombinace běží
# v podprocesech (`$(rozhodni …)`) a proměnné z rodiče dědí.
IMPORTY_COMMIT=""
IMPORTY_KOD=""
IMPORTY_NALEZ=""
zkontroluj_importy() { # commit
  IMPORTY_COMMIT="$1"
  IMPORTY_KOD=0
  IMPORTY_NALEZ=$(importy_mimo_bundl "$1") || IMPORTY_KOD=$?
}

hlidej_importy() { # commit
  [[ "$IMPORTY_COMMIT" == "$1" ]] || zkontroluj_importy "$1"
  case "$IMPORTY_KOD" in
    0) return 0 ;;
    1) vypis nevim "Kód appky importuje mimo vstupy bundlu, takže by se změny těch souborů nepublikovaly: $IMPORTY_NALEZ. Zařaď cestu do VSTUPY_BUNDLU, nebo import zruš." ;;
    *) vypis nevim "Importy kódu appky se nepodařilo zkontrolovat; příčina je výš v logu." ;;
  esac
  return 1
}

# Nejnovější zapsaný commit v historii <commit>. Topologické pořadí vypíše
# commit dřív než kteréhokoliv jeho předka, takže první zapsaný v něm nemá
# mezi zapsanými potomka. Zapsané mimo historii (ruční publikace odjinud,
# přepsaná větev) v pořadí nejsou, a tak se nepočítají.
nejnovejsi_zapsany() { # commit sha,sha,…
  python3 -I - "$KOREN" "$1" "$2" <<'PY'
import subprocess
import sys

koren, commit, seznam = sys.argv[1:4]
poradi = subprocess.run(
    ["git", "-C", koren, "rev-list", "--topo-order", commit],
    capture_output=True, text=True, check=True,
).stdout.split()
index = {sha: i for i, sha in enumerate(poradi)}
zapsane = [c for c in seznam.split(",") if c in index]
if zapsane:
    print(min(zapsane, key=index.__getitem__))
PY
}

# Ruční zásah do kanálu: publikuje se jen oprava vpřed, tedy změna vstupů
# bundlu od nejnovějšího commitu, který sem CI publikovalo.
oprava_vpred() { # commit zapsany uvod
  local kod=0
  RUCNI_NAVRAT=ano
  zmena_vstupu "$2" "$1" || kod=$?
  case "$kod" in
    0) vypis ano "$3, ale vstupy bundlu se od ${2:0:8} změnily (oprava vpřed)." ;;
    1) vypis ne "$3; čeká se na opravu ve vstupech bundlu." ;;
    *)
      vypis nevim "$CHYBA_VSTUPU"
      return 1
      ;;
  esac
}

# Vedle PUBLIKOVAT a DUVOD vypíše ZAPSANY (nejnovější commit, který sem CI
# podle API publikovalo, nebo -) a RUCNI_NAVRAT=ano|ne.
rozhodni() { # commit stav [zapsano:<sha>,…]
  local kod=0
  ZAPSANY=""
  RUCNI_NAVRAT=ne
  rozhodni_stav "$@" || kod=$?
  echo "ZAPSANY=${ZAPSANY:--}"
  echo "RUCNI_NAVRAT=$RUCNI_NAVRAT"
  return "$kod"
}

# Všechny dotazy na git jdou z kořene repozitáře: cesta `app/` je
# pathspec, a ten se čte relativně k pracovnímu adresáři. Spuštěno z app/
# by `-- app/` znamenalo app/app/ — prázdný diff a věčné „nezměnilo se".
rozhodni_stav() { # commit stav [zapsano:<sha>,…]
  local commit stav publikovany cas epocha zaklad kod seznam

  if ! commit=$(git -C "$KOREN" rev-parse --verify --quiet "${1}^{commit}"); then
    vypis nevim "Commit $1 v historii není."
    return 1
  fi
  stav="$2"

  if [[ $# -ge 3 ]]; then
    seznam="${3#zapsano:}"
    if [[ "$3" != zapsano:* || ! "$seznam" =~ ^([0-9a-f]{40}(,[0-9a-f]{40})*)?$ ]]; then
      vypis nevim "Záznamy publikací '$3' nemají tvar zapsano:<sha>,…"
      return 1
    fi
    if [[ -n "$seznam" ]] && ! ZAPSANY=$(nejnovejsi_zapsany "$commit" "$seznam"); then
      vypis nevim "Zapsané commity se nepodařilo porovnat s historií."
      return 1
    fi
  fi

  # Neúplný seznam vstupů by rozhodnutí potichu oslepil; zastaví ho dřív,
  # než se na něj spolehne kterákoliv větev níž.
  hlidej_importy "$commit" || return 1

  case "$stav" in
    nic)
      # Po nativní změně je pro nový otisk prázdno i v API. Nic v kanálu
      # a záznam v API znamená, že publikaci odsud někdo odklidil.
      if [[ -n "$ZAPSANY" ]]; then
        oprava_vpred "$commit" "$ZAPSANY" \
          "Pro dnešní otisk v kanálu nic neleží, přestože sem CI publikovalo ${ZAPSANY:0:8} (smazaná publikace?)"
        return
      fi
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
      # Kanál vydává předka toho, co sem CI naposledy publikovalo: člověk
      # vrátil starší skupinu (rollback, republish, delete). Starší než
      # zapsaný, ne novější — novější znamená jen zápis, který se ztratil
      # a dorovnání ho doplní.
      if [[ -n "$ZAPSANY" && "$ZAPSANY" != "$publikovany" ]]; then
        if git -C "$KOREN" merge-base --is-ancestor "$publikovany" "$ZAPSANY"; then
          oprava_vpred "$commit" "$ZAPSANY" \
            "Kanál je ručně vrácený na ${publikovany:0:8} (naposledy CI publikovalo ${ZAPSANY:0:8})"
          return
        else
          kod=$?
          if [[ "$kod" -ne 1 ]]; then
            vypis nevim "git merge-base selhal (kód $kod)."
            return 1
          fi
        fi
      fi
      kod=0
      zmena_vstupu "$publikovany" "$commit" || kod=$?
      case "$kod" in
        0) vypis ano "Vstupy bundlu se od publikovaného commitu ${publikovany:0:8} změnily." ;;
        1) vypis ne "Od publikovaného commitu ${publikovany:0:8} se vstupy bundlu nezměnily." ;;
        *)
          vypis nevim "$CHYBA_VSTUPU"
          return 1
          ;;
      esac
      ;;

    bez-commitu)
      vypis ano "Aktualizace v kanálu nemá zapsaný commit, přebije ji špice mainu."
      ;;

    navrat:*)
      cas="${stav#navrat:}"
      RUCNI_NAVRAT=ano
      # Epocha, ne ISO řetězec: `git rev-list --before` čte ISO
      # s milisekundami špatně (ověřeno 27. 11. 2026, git 2.x na macOS:
      # `--since=2026-11-26T23:49:41.743Z` vrátil commit z 23:42:03Z).
      # Převádí se vždycky, i když se čas níž nepoužije: nečitelný čas
      # znamená, že se změnil tvar odpovědi serveru aktualizací.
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
      # <b>Podle historie, ne podle data</b> (kontrola 27. 11. 2026). Dřív
      # rozhodovalo, jestli se vstupy změnily commitem s datem po návratu.
      # Jenže datum commitu je chvíle vzniku, ne příchodu na main: oprava
      # napsaná před návratem a odeslaná po něm by nevyšla nikdy. Člověk
      # vrací telefony kvůli tomu, co sem CI naposledy publikovalo, takže
      # oprava vpřed se počítá od toho commitu — stejně jako po návratu na
      # starší aktualizaci.
      if [[ -n "$ZAPSANY" ]]; then
        oprava_vpred "$commit" "$ZAPSANY" \
          "Kanál vrací telefony na vestavěný bundle ($cas; naposledy CI publikovalo ${ZAPSANY:0:8})"
        return
      fi
      # Bez záznamu v API (publikace z doby před dorovnáním, ruční publikace
      # odjinud) zbývá odhad: špička mainu v čase návratu, po linii prvních
      # rodičů. Datum tu vybírá jen základ, od kterého se počítá; oprava
      # odeslaná rychle-vpřed s datem před návratem se tím nepozná a počká
      # na další změnu vstupů. Po prvním běhu s dorovnáním sem rozhodnutí
      # spadne jen výjimečně.
      if ! zaklad=$(git -C "$KOREN" rev-list --first-parent -1 --before="@$epocha" "$commit"); then
        vypis nevim "git rev-list selhal."
        return 1
      fi
      if [[ -z "$zaklad" ]]; then
        vypis ano "Kanál vrací telefony na vestavěný bundle ($cas), v API záznam chybí a celá historie mainu je mladší než návrat."
        return 0
      fi
      kod=0
      zmena_vstupu "$zaklad" "$commit" || kod=$?
      case "$kod" in
        0) vypis ano "Kanál vrací telefony na vestavěný bundle ($cas), v API záznam chybí a vstupy bundlu se od ${zaklad:0:8} (špička mainu v čase návratu) změnily." ;;
        1) vypis ne "Kanál vrací telefony na vestavěný bundle ($cas), v API záznam chybí a vstupy bundlu se od ${zaklad:0:8} (špička mainu v čase návratu) nezměnily; ruční návrat se nepřebíjí." ;;
        *)
          vypis nevim "$CHYBA_VSTUPU"
          return 1
          ;;
      esac
      ;;

    *)
      vypis nevim "Neznámý stav '$stav'."
      return 1
      ;;
  esac
}

if [[ "${1:-}" == "rozhodni" ]]; then
  if [[ $# -ne 3 && $# -ne 4 ]]; then
    echo "Použití: scripts/publikovat.sh rozhodni <commit> <stav> [zapsano:<sha>,…]" >&2
    exit 1
  fi
  shift
  rozhodni "$@"
  exit $?
fi

if [[ $# -ne 1 ]]; then
  echo "Použití: scripts/publikovat.sh <commit> | rozhodni <commit> <stav> [zapsano:<sha>,…]" >&2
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

# Commity, které API zná jako publikované do kanálu × platformy × otisku,
# ve tvaru třetího argumentu `rozhodni` (zapsano:<sha>,…). Jen plné hashe:
# CI jiné nezapisuje a krátký se v historii nedá najít jednoznačně.
zaznamy() { # kanal platforma otisk
  local telo kod pokus
  telo=$(mktemp)
  # Hodnoty do adresy bez kódování: kanál a platforma jsou z pevného
  # seznamu a otisk má podle API jen písmena, číslice, tečku, pomlčku
  # a podtržítko.
  #
  # <b>Opakuje se stejně jako zápis</b> (`zapis-publikace.sh`): výpadek
  # spojení (000) a chyba serveru (5xx) až třikrát s pauzou, 4xx ne — 401
  # ani 404 další pokus nespraví. S jediným pokusem zastavilo rozhodnutí
  # (fail-closed) i krátké zaškobrtnutí API, které by druhý pokus přešel.
  kod=000
  for pokus in 1 2 3; do
    kod=$(curl -sS --max-time 30 -o "$telo" -w '%{http_code}' \
      -H "X-Vydani-Token: $APPKA_TOKEN" \
      "$API_URL/appka/publikace?kanal=$1&platforma=$2&otisk=$3") || kod=000
    case "$kod" in
      000 | 5??)
        echo "$1/$2: dotaz po publikacích, pokus $pokus: HTTP $kod." >&2
        if [[ "$pokus" -lt 3 ]]; then
          sleep $((pokus * 10))
        fi
        ;;
      *) break ;;
    esac
  done
  if [[ "$kod" == "000" ]]; then
    rm -f "$telo"
    echo "$1/$2: API ($API_URL) na dotaz po publikacích neodpovědělo." >&2
    return 1
  fi
  if [[ "$kod" != "200" ]]; then
    # 404 = API tenhle dotaz ještě neumí (nasazení nedoběhlo); 401 a 503
    # jako u zápisu.
    echo "$1/$2: API na dotaz po publikacích vrátilo HTTP $kod: $(head -c 200 "$telo")" >&2
    rm -f "$telo"
    return 1
  fi
  if ! python3 -I - "$telo" <<'PY'
import json
import re
import sys

data = json.load(open(sys.argv[1]))
if not isinstance(data, list):
    sys.exit("odpověď na dotaz po publikacích není seznam")
commity = []
for z in data:
    if not isinstance(z, dict):
        sys.exit("záznam publikace není objekt")
    c = str(z.get("commit") or "").lower()
    if re.fullmatch(r"[0-9a-f]{40}", c) and c not in commity:
        commity.append(c)
print("zapsano:" + ",".join(commity))
PY
  then
    rm -f "$telo"
    echo "$1/$2: odpověď API na dotaz po publikacích má jiný tvar, než se čekalo." >&2
    return 1
  fi
  rm -f "$telo"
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
if [[ -z "${APPKA_TOKEN:-}" || -z "${API_URL:-}" ]]; then
  echo "publikovat=nevim"
  echo "Chybí APPKA_TOKEN nebo API_URL; bez nich se nedá zjistit, co CI do kanálů publikovalo." >&2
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

# Jednou za běh; rozhodnutí v podprocesech výsledek zdědí.
zkontroluj_importy "$commit"

kombinace=""
dorovnat=""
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

    # Co kanál vydává a prošlo kontrolou proti EAS, se zapíše do API znovu
    # — i když se o publikaci rozhodnout nepodaří: ztracený zápis se tak
    # doplní, ať se rozhodne cokoliv. Commit mimo historii rozhodovaného
    # (cizí větev, neznámý) jde jako `-`: záznam s ID aktualizace přehled
    # flotily potřebuje, cizí commit mezi „publikovanými z CI" ne.
    # `--is-ancestor` platí i pro commit sám (rovnost).
    case "$stav" in
      commit:*)
        vydany="${stav#commit:}"
        if [[ "$vydany" =~ ^[0-9a-f]{40}$ ]]; then
          git -C "$KOREN" merge-base --is-ancestor "$vydany" "$commit" 2>/dev/null || vydany="-"
          dorovnat="${dorovnat:+$dorovnat }$k:$p:$aktualni:$vydany"
        fi
        ;;
      bez-commitu)
        dorovnat="${dorovnat:+$dorovnat }$k:$p:$aktualni:-"
        ;;
    esac

    if [[ "$stav" == "nevim" ]]; then
      rozhodnuti=$(vypis nevim "Stav kanálu se nepodařilo zjistit; příčina je výš v logu.")
      nevim=1
    elif ! zapsano=$(zaznamy "$k" "$p" "$otisk_p"); then
      rozhodnuti=$(vypis nevim "Nedá se zjistit, co sem CI publikovalo; příčina je výš v logu.")
      nevim=1
    elif ! rozhodnuti=$(rozhodni "$commit" "$stav" "$zapsano"); then
      nevim=1
    fi
    verdikt=$(hodnota PUBLIKOVAT "$rozhodnuti")
    duvod=$(hodnota DUVOD "$rozhodnuti")
    zapsany=$(hodnota ZAPSANY "$rozhodnuti")
    rucne=$(hodnota RUCNI_NAVRAT "$rozhodnuti")

    echo "stav_$klic=$stav"
    echo "aktualni_$klic=$aktualni"
    echo "zapsany_$klic=${zapsany:--}"
    echo "rucni_navrat_$klic=${rucne:-ne}"
    echo "publikovat_$klic=$verdikt"
    echo "duvod_$klic=$duvod"
    echo "$k/$p: $verdikt — $duvod" >&2
    if [[ "$verdikt" == "ano" ]]; then
      kombinace="${kombinace:+$kombinace }$k:$p"
    fi
  done
done

echo "dorovnat=$dorovnat"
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

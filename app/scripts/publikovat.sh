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
# starší než návrat, a přesto je to oprava. Když API nezná nic, rozhodnutí
# se zastaví. Celé to stojí na tom, že API zná publikace z CI: zapisuje se
# hned po `eas update`, ještě před ověřením, a když zápis nebo `eas update`
# selže, další kombinace se nepublikují (build-deploy.yml, krok *Publikovat
# aktualizaci appky*). Známá mezera: selhaný zápis a ruční návrat dřív, než
# publikaci zapíše dorovnání — pak ochrana o ní neví. Úloha je v tu chvíli
# červená a souhrn to říká.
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
# publikaci selhal, doplní další běh — dokud kanál tu publikaci vydává.
# Položka je `kanál:platforma:ID:commit`, u návratu na vestavěný bundle
# `kanál:platforma:navrat:<čas direktivy>` (ten jde do `POST /appka/navrat`).
# Dřív zapisoval jen běh,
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
# eas-cli jiným programem a `MANIFEST=cesta` dotaz na server aktualizací
# (`manifest.sh`) — zkouška celého běhu s podvrženými odpověďmi,
# `zkouska-behu.sh`.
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
# zpátky. Seznam platí pro obě pravidla: změnu od publikovaného commitu
# i opravu vpřed od toho, co sem CI naposledy publikovalo.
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

# <b>Závislosti se posuzují podle toho, co appka za běhu může vzít</b>
# (kontroly 27. a 28. 11. 2026). Dependabot pro /app chodí každý týden
# a zvedá hlavně nástroje: eslint (3b5653ac), eslint-config-expo
# (27b1f23e); TypeScript se zvedá taky (502249c0). Po ručním návratu by
# takový merge spustil „opravu vpřed" a poslal vadnou verzi zpátky.
# Příznaky lockfilu na to nestačí: `typescript` má `devOptional` (je
# volitelný peer běhového `@expo/require-utils`), jeho binárky jen
# `optional` a `@types/react` žádný. Rozhoduje proto dosažitelnost
# z kořenových `dependencies` přes `dependencies`, `optionalDependencies`
# a povinné `peerDependencies` (`analyza` níž); typy (@types/*) se
# vynechávají i s tím, co táhnou. Z package.json se nepočítají
# `devDependencies` ani skripty kromě instalačních háčků.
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

# Python pro závislosti a hranice vstupů v jednom kuse: obojí stojí na tom,
# co je běhová závislost, a dvě kopie by se rozešly.
#   analyza zavislosti <od> <do>    0 změnily se, 1 nezměnily, 2 nedá se zjistit
#   analyza hranice <commit> <vstup>…
#                                    0 hranice drží, 1 neplatí (nálezy na
#                                    jednom řádku na stdout), 2 nedá se zjistit
# Každá chyba končí kódem 2. Nezachycená výjimka by v Pythonu skončila
# kódem 1, a ten tu znamená „nezměnilo se" nebo „našlo se" — tichá cesta
# k nepublikování, nebo k planému poplachu.
analyza() { # režim argumenty…
  python3 -I - "$KOREN" "$@" <<'PY'
import fnmatch
import json
import posixpath
import re
import subprocess
import sys

koren, rezim, argumenty = sys.argv[1], sys.argv[2], sys.argv[3:]

# Skripty, které `npm ci` spouští sám — tedy i před exportem bundlu.
INSTALACNI_HACKY = ("preinstall", "install", "postinstall", "prepare", "preprepare", "postprepare")
# S vlastním babel.config.js nebo metro.config.js tvarují bundl i nástroje
# z devDependencies; pak se lockfile porovnává celý.
NASTROJE_BUNDLU = ("app/babel.config.js", "app/metro.config.js")
PRIPONY = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs")
SPECIFIKATOR = re.compile(
    r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"`])([^'"`\n]+)\1""")
JEN_TYPY = re.compile(r"""\b(?:import|export)\s+type\b[^;]*?\bfrom\s*(['"`])[^'"`\n]+\1""", re.S)
KOMENTARE = re.compile(r"/\*.*?\*/|^[ \t]*//[^\n]*", re.S | re.M)


def git(*argumenty_gitu):
    return subprocess.run(["git", "-C", koren, *argumenty_gitu], capture_output=True, text=True)


def over_commit(rev):
    if git("rev-parse", "--verify", "--quiet", f"{rev}^{{commit}}").returncode != 0:
        raise ValueError(f"commit {rev} v historii není")


def nacti_json(rev, cesta):
    # Soubor v té verzi není → None: rozdíl proti existujícímu se pozná sám.
    # Že commit existuje, je ověřené předem, takže chyba tu znamená jen tohle.
    r = git("show", f"{rev}:{cesta}")
    return json.loads(r.stdout) if r.returncode == 0 else None


def existuje(rev, cesta):
    return git("cat-file", "-e", f"{rev}:{cesta}").returncode == 0


def bez(d, klice):
    return {k: v for k, v in d.items() if k not in klice}


def jmeno(cesta):
    return cesta.rsplit("node_modules/", 1)[-1]


def behove(zamek):
    """Položky lockfilu, které appka za běhu může vzít (bez kořene)."""
    polozky = zamek.get("packages") if isinstance(zamek, dict) else None
    if not isinstance(polozky, dict) or "" not in polozky:
        raise ValueError("package-lock.json nemá packages s kořenem (lockfileVersion 2+)")

    # Rozlišení jména jako Node: nejbližší node_modules směrem ke kořeni.
    def najdi(odkud, nazev):
        zaklad = odkud
        while True:
            kandidat = f"{zaklad}/node_modules/{nazev}" if zaklad else f"node_modules/{nazev}"
            if kandidat in polozky:
                return kandidat
            if not zaklad:
                return None
            i = zaklad.rfind("/node_modules/")
            zaklad = zaklad[:i] if i >= 0 else ""

    vysledek = {}
    fronta, videno = [""], {""}
    while fronta:
        cesta = fronta.pop()
        v = polozky[cesta]
        if not isinstance(v, dict):
            raise ValueError(f"položka lockfilu {cesta!r} není objekt")
        if cesta:
            vysledek[cesta] = v
        if v.get("link") is True:
            cil = v.get("resolved")
            if isinstance(cil, str) and cil in polozky and cil not in videno:
                videno.add(cil)
                fronta.append(cil)
            continue
        meta = v.get("peerDependenciesMeta") or {}
        nazvy = list(v.get("dependencies") or {}) + list(v.get("optionalDependencies") or {})
        nazvy += [n for n in (v.get("peerDependencies") or {}) if not (meta.get(n) or {}).get("optional")]
        for nazev in nazvy:
            cil = najdi(cesta, nazev)
            if cil is None or cil in videno or jmeno(cil).startswith("@types/"):
                continue
            videno.add(cil)
            fronta.append(cil)
    return vysledek


def otisk_zavislosti(rev, plne):
    balicek = nacti_json(rev, "app/package.json")
    zamek = nacti_json(rev, "app/package-lock.json")
    if balicek is not None and not isinstance(balicek, dict):
        raise ValueError("package.json není objekt")
    b = None
    if balicek is not None:
        b = bez(balicek, ("scripts",) if plne else ("scripts", "devDependencies"))
        hacky = {k: v for k, v in (balicek.get("scripts") or {}).items() if k in INSTALACNI_HACKY}
        if hacky:
            b["scripts"] = hacky
    z = None
    if zamek is not None:
        if plne:
            if not isinstance(zamek, dict):
                raise ValueError("package-lock.json není objekt")
            z = zamek
        else:
            z = behove(zamek)
            z[""] = bez(zamek["packages"][""], ("devDependencies",))
    return b, z


def povoleno(cesta, povolene):
    for p in povolene:
        if any(z in p for z in "*?["):
            if fnmatch.fnmatchcase(cesta, p):
                return True
        elif cesta == p or cesta.startswith(p.rstrip("/") + "/"):
            return True
    return False


def cil_importu(soubor, spec):
    if spec.startswith("@/assets/"):
        return posixpath.normpath("app/assets/" + spec[len("@/assets/"):])
    if spec.startswith("@/"):
        return posixpath.normpath("app/src/" + spec[2:])
    if spec.startswith("."):
        return posixpath.normpath(posixpath.join(posixpath.dirname(soubor), spec))
    return None


def balik(spec):
    casti = spec.split("/")
    return "/".join(casti[:2]) if spec.startswith("@") else casti[0]


def hranice(commit, povolene):
    over_commit(commit)
    nalezy = set()
    balicek = nacti_json(commit, "app/package.json")
    if not isinstance(balicek, dict):
        raise ValueError("app/package.json chybí nebo není objekt")
    for hacek in sorted(set(balicek.get("scripts") or {}) & set(INSTALACNI_HACKY)):
        nalezy.add(f"package.json: instalační háček {hacek} (co mění v bundlu, se odsud nepozná)")
    zamek = nacti_json(commit, "app/package-lock.json")
    if zamek is None:
        raise ValueError("app/package-lock.json chybí")
    dosazitelne = behove(zamek)
    # -z: bez něj git jména s diakritikou uzavře do uvozovek a soubor by
    # tiše vypadl (kontrola 28. 11. 2026).
    seznam = git("ls-tree", "-r", "-z", "--name-only", commit, "--", "app/src", "app/modules")
    if seznam.returncode != 0:
        raise RuntimeError("git ls-tree selhal")
    soubory = [f for f in seznam.stdout.split("\0") if f.endswith(PRIPONY) and not f.endswith(".d.ts")]
    davka = subprocess.Popen(["git", "-C", koren, "cat-file", "--batch"],
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        for f in soubory:
            davka.stdin.write(f"{commit}:{f}\n".encode())
            davka.stdin.flush()
            hlavicka = davka.stdout.readline().split()
            if len(hlavicka) < 3 or hlavicka[1] != b"blob":
                raise RuntimeError(f"{f}: git cat-file nevrátil soubor")
            obsah = davka.stdout.read(int(hlavicka[2])).decode("utf-8", "replace")
            davka.stdout.read(1)
            obsah = JEN_TYPY.sub(" ", KOMENTARE.sub(" ", obsah))
            for _, spec in SPECIFIKATOR.findall(obsah):
                c = cil_importu(f, spec)
                if c is not None:
                    if not povoleno(c, povolene):
                        nalezy.add(f"{f} → {c}")
                elif f"node_modules/{balik(spec)}" not in dosazitelne:
                    nalezy.add(f"{f} → balíček {balik(spec)} (není běhová závislost)")
    finally:
        davka.stdin.close()
        davka.wait()
    return sorted(nalezy)


try:
    if rezim == "zavislosti":
        od, do = argumenty
        for rev in (od, do):
            over_commit(rev)
        plne = any(existuje(rev, c) for rev in (od, do) for c in NASTROJE_BUNDLU)
        vysledek = 0 if otisk_zavislosti(od, plne) != otisk_zavislosti(do, plne) else 1
    elif rezim == "hranice":
        nalezy = hranice(argumenty[0], argumenty[1:])
        if nalezy:
            ukazka = "; ".join(nalezy[:5])
            if len(nalezy) > 5:
                ukazka += f" a dalších {len(nalezy) - 5}"
            print(ukazka)
        vysledek = 1 if nalezy else 0
    else:
        raise ValueError(f"neznámý režim {rezim!r}")
except Exception as e:
    print(f"{rezim}: {e}", file=sys.stderr)
    sys.exit(2)
sys.exit(vysledek)
PY
}

# Změnily se závislosti, které jdou do bundlu? 0 ano, 1 ne, 2 nedá se
# přečíst (rozhodnutí se pak zastaví — naslepo se nepublikuje ani nemlčí).
zmena_zavislosti() { # od do
  analyza zavislosti "$1" "$2"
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

# <b>Drží hranice vstupů bundlu?</b> Tři věci by rozhodnutí potichu
# oslepily (kontroly 27. a 28. 11. 2026):
#   - import ze src nebo modules na cestu mimo VSTUPY_BUNDLU: její změny by
#     se nepublikovaly (vydane-apk.json, scripts…);
#   - holý import balíčku, který není běhová závislost (třeba `zod`, který
#     je v lockfilu jen přes eslint): Metro ho zabalí, protože CI instaluje
#     i devDependencies, ale jeho posun by se počítal jako „nezměnilo se";
#   - instalační háček v package.json (`postinstall`…): `npm ci` ho spustí
#     před exportem a co změní, se odsud nepozná.
# Komentáře a `import type` se přeskakují, bundl nemění. Falešně záporné
# rozhodnutí je horší než zbytečná publikace, a tak se tu zastavuje.
# Počítá se jednou za běh: rozhodnutí pro čtyři kombinace běží
# v podprocesech (`$(rozhodni …)`) a proměnné z rodiče dědí.
HRANICE_COMMIT=""
HRANICE_KOD=""
HRANICE_NALEZ=""
zkontroluj_hranice() { # commit
  HRANICE_COMMIT="$1"
  HRANICE_KOD=0
  HRANICE_NALEZ=$(analyza hranice "$1" "${VSTUPY_BUNDLU[@]}") || HRANICE_KOD=$?
}

hlidej_hranice() { # commit
  [[ "$HRANICE_COMMIT" == "$1" ]] || zkontroluj_hranice "$1"
  case "$HRANICE_KOD" in
    0) return 0 ;;
    1) vypis nevim "Hranice vstupů bundlu neplatí, změna by mohla zůstat nepublikovaná: $HRANICE_NALEZ. Zařaď cestu do VSTUPY_BUNDLU, balíček mezi dependencies, nebo import či háček zruš." ;;
    *) vypis nevim "Hranice vstupů bundlu se nepodařilo zkontrolovat; příčina je výš v logu." ;;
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
  local commit stav publikovany cas kod seznam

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

  # Neplatná hranice vstupů by rozhodnutí potichu oslepila; zastaví ho dřív,
  # než se na něj spolehne kterákoliv větev níž.
  hlidej_hranice "$commit" || return 1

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
      # z neodeslaného commitu). Bez záznamu v API ho špice mainu přebije;
      # když ale CI sem už publikovalo, je to ruční zásah (níž).
      if ! git -C "$KOREN" cat-file -e "${publikovany}^{commit}" 2>/dev/null; then
        if [[ -n "$ZAPSANY" ]]; then
          oprava_vpred "$commit" "$ZAPSANY" \
            "Kanál vydává commit ${publikovany:0:8}, který v historii mainu není (ruční zásah; naposledy CI publikovalo ${ZAPSANY:0:8})"
          return
        fi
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
      # Kanál vydává něco jiného než to, co sem CI naposledy publikovalo,
      # nebo jeho potomka: člověk vrátil starší skupinu (rollback, republish,
      # delete), a to i na publikaci z cizí větve, kterou `rollback` vybere
      # sám (kontrola 28. 11. 2026). Jen potomek zapsaného znamená zápis,
      # který se ztratil a dorovnání ho doplní.
      if [[ -n "$ZAPSANY" && "$ZAPSANY" != "$publikovany" ]]; then
        kod=0
        git -C "$KOREN" merge-base --is-ancestor "$ZAPSANY" "$publikovany" || kod=$?
        if [[ "$kod" -gt 1 ]]; then
          vypis nevim "git merge-base selhal (kód $kod)."
          return 1
        fi
        if [[ "$kod" -eq 1 ]]; then
          oprava_vpred "$commit" "$ZAPSANY" \
            "Kanál je ručně vrácený na ${publikovany:0:8} (naposledy CI publikovalo ${ZAPSANY:0:8})"
          return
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
      if [[ -n "$ZAPSANY" ]]; then
        oprava_vpred "$commit" "$ZAPSANY" \
          "Kanál vydává aktualizaci bez commitu (ruční zásah; naposledy CI publikovalo ${ZAPSANY:0:8})"
        return
      fi
      vypis ano "Aktualizace v kanálu nemá zapsaný commit, přebije ji špice mainu."
      ;;

    navrat:*)
      cas="${stav#navrat:}"
      RUCNI_NAVRAT=ano
      # Tvar času se hlídá, i když slouží jen do zprávy: nečitelný čas
      # znamená, že se změnila odpověď serveru aktualizací (manifest.sh).
      if [[ ! "$cas" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2} ]]; then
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
      # <b>Bez záznamu v API se nerozhoduje</b> (kontrola 28. 11. 2026).
      # Dřív se tu odhadovala špička mainu v čase návratu podle data commitu
      # po linii prvních rodičů. Merge, kde první rodič je větev (na mainu
      # třeba 340c10c1), ale dá základ, který na mainu nikdy nebyl, a vadná
      # verze by šla zpátky. Záznam chybí jen výjimečně (API přišlo o data,
      # publikace odjinud), a tak rozhodne člověk.
      vypis nevim "Kanál vrací telefony na vestavěný bundle ($cas) a API nezná žádnou publikaci z CI pro tenhle kanál, platformu a otisk, od které by se oprava vpřed počítala. Naslepo se nerozhoduje: rozhodne člověk — doplň do API poslední publikaci z CI (POST /appka/publikace), nebo vrať kanál na aktualizaci, o které víš, že je dobrá."
      return 1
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
zkontroluj_hranice "$commit"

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

    if ! m=$("${MANIFEST:-$APP/scripts/manifest.sh}" "$k" "$p" "$otisk_p"); then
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
      navrat:*)
        # Návrat na vestavěný bundle nemá ID; jde jako `navrat:<čas>`
        # a zapíše se do `POST /appka/navrat` (5. 12. 2026). Bez něj přehled
        # flotily nevěděl, že kanál vydává vestavěný bundle. Nečitelný čas
        # se nezapisuje — rozhodnutí na něm skončí `nevim` tak jako tak.
        cas_navratu="${stav#navrat:}"
        if [[ "$cas_navratu" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+(Z|[+-][0-9]{2}:[0-9]{2})$ ]]; then
          dorovnat="${dorovnat:+$dorovnat }$k:$p:navrat:$cas_navratu"
        fi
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

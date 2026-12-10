#!/usr/bin/env bash
# Zkouška celého běhu app/scripts/publikovat.sh a kroku „Dorovnat zápis do
# API" z .github/workflows/build-deploy.yml, s podvrženým serverem
# aktualizací (MANIFEST), eas-cli (EAS_CLI) a API (místní HTTP server).
# Pouští ji CI (úloha appka); ručně: bash app/scripts/zkouska-behu.sh.
#
# Zkouška rozhodnutí (zkouska-rozhodnuti.sh) hlídá jen `rozhodni` nad
# podvrženým stavem. Tahle hlídá, co kolem: jak se stav kanálu přečte
# z odpovědí, co jde do `dorovnat` (i návrat na vestavěný bundle, který
# nemá ID) a že krok workflow pošle každou položku na správný endpoint.
# Vznikla 10. 12. 2026; předchozí podoba žila jen v /tmp a úklid ji smazal.
#
# Rozhoduje KOPIE skriptů z worktree a krok vytažený z workflow ve worktree
# — sabotáž kteréhokoliv z nich se do zkoušky propíše.
set -u
REPO=${REPO:-$(git -C "$(dirname "$0")" rev-parse --show-toplevel)}
T=$(mktemp -d)
R="$T/r"
SERVER_PID=""
trap '[[ -n "$SERVER_PID" ]] && kill "$SERVER_PID" 2>/dev/null; rm -rf "$T"' EXIT

git clone -q --shared --no-checkout "$REPO" "$R" || { echo "klon selhal"; exit 9; }
git -C "$R" checkout -q --detach "$(git -C "$REPO" rev-parse HEAD)" || exit 9
for s in publikovat.sh zapis-publikace.sh; do
  cp "$REPO/app/scripts/$s" "$R/app/scripts/$s"
done
cp "$REPO/.github/workflows/build-deploy.yml" "$T/workflow.yml"

cas=1800000000
zmen() { # zprava cesta → POSLEDNI
  cas=$((cas + 3600))
  mkdir -p "$(dirname "$R/$2")"
  printf 'zkouska %s %s\n' "$1" "$cas" >>"$R/$2"
  git -C "$R" add -f -- "$2" || exit 9
  GIT_AUTHOR_DATE="@$cas +0000" GIT_COMMITTER_DATE="@$cas +0000" \
    git -C "$R" -c user.name=zkouska -c user.email=zkouska@example.invalid -c commit.gpgsign=false \
    commit -q -m "$1" || exit 9
  POSLEDNI=$(git -C "$R" rev-parse HEAD)
}
zmen "src B" app/src/zkouska-b.ts; B=$POSLEDNI
git -C "$R" checkout -q --detach HEAD~1 || exit 9
zmen "cizi vetev" app/src/zkouska-cizi.ts; CIZI=$POSLEDNI
git -C "$R" checkout -q --detach "$B" || exit 9

OTISK_ANDROID=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["android"]["hash"])' "$R/app/otisk.json")
OTISK_IOS=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["ios"]["hash"])' "$R/app/otisk.json")
otisk() { if [[ "$1" == android ]]; then echo "$OTISK_ANDROID"; else echo "$OTISK_IOS"; fi; }

# --- podvržený server aktualizací a eas-cli -------------------------------
mkdir -p "$T/stav" "$T/eas" "$T/api"
cat >"$T/manifest" <<'SH'
#!/usr/bin/env bash
f="$STAV_DIR/$1-$2"
[[ -f "$f" ]] || { echo "STAV=nevim"; exit 1; }
cat "$f"
grep -q '^STAV=nevim' "$f" && exit 1
exit 0
SH
cat >"$T/eas-cli" <<'SH'
#!/usr/bin/env bash
[[ "$1" == update:view && -f "$EAS_DIR/$2.json" ]] || { echo "eas: neznámý dotaz $*" >&2; exit 1; }
echo "★ eas-cli varování na stdout před JSONem"
cat "$EAS_DIR/$2.json"
SH
chmod +x "$T/manifest" "$T/eas-cli"

# --- podvržené API: GET z api/<kanal>-<platforma>.json, POST se zapisuje ---
cat >"$T/api.py" <<'PY'
import http.server, json, os, sys, urllib.parse
adresar = sys.argv[1]
class H(http.server.BaseHTTPRequestHandler):
    def _odpoved(self, kod, telo):
        b = json.dumps(telo).encode()
        self.send_response(kod)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = dict(urllib.parse.parse_qsl(u.query))
        if self.headers.get("X-Vydani-Token") != "tajne" or u.path != "/appka/publikace":
            return self._odpoved(401, {})
        f = os.path.join(adresar, f"{q.get('kanal')}-{q.get('platforma')}.json")
        if os.path.exists(os.path.join(adresar, "get-404")):
            return self._odpoved(404, {})
        self._odpoved(200, json.load(open(f)) if os.path.exists(f) else [])
    def do_POST(self):
        telo = json.loads(self.rfile.read(int(self.headers["content-length"])))
        with open(os.path.join(adresar, "post.log"), "a") as f:
            f.write(json.dumps({"cesta": self.path, "telo": telo}) + "\n")
        if self.headers.get("X-Vydani-Token") != "tajne":
            return self._odpoved(401, {})
        if os.path.exists(os.path.join(adresar, "post-400")) and telo.get("kanal") == "production":
            return self._odpoved(400, {"error": "podvržená chyba"})
        self._odpoved(200, {"nove": "aktualizace" in telo})
    def log_message(self, *a):
        pass
s = http.server.HTTPServer(("127.0.0.1", 0), H)
open(os.path.join(adresar, "port"), "w").write(str(s.server_port))
s.serve_forever()
PY
python3 -I "$T/api.py" "$T/api" &
SERVER_PID=$!
for _ in $(seq 50); do [[ -s "$T/api/port" ]] && break; sleep 0.1; done
API_URL="http://127.0.0.1:$(cat "$T/api/port")"

selhani=0
ok() { echo "ok: $1"; }
chyba() { echo "CHYBA: $1"; selhani=$((selhani + 1)); }
over() { # popis podmínka…
  local popis="$1"; shift
  if "$@"; then ok "$popis"; else chyba "$popis"; fi
}

vycisti() { rm -f "$T"/stav/* "$T"/eas/* "$T"/api/*.json "$T"/api/post.log "$T"/api/get-404 "$T"/api/post-400; }
aktualizace() { # kanal platforma uuid commit|"" [platforma-v-eas] [otisk-v-eas]
  local uid="$3" c="$4" pe="${5:-$2}" oe="${6:-$(otisk "$2")}"
  printf 'STAV=aktualizace\nAKTUALIZACE=%s\nSKUPINA=-\n' "$uid" >"$T/stav/$1-$2"
  python3 -I -c 'import json,sys; u,p,o,c=sys.argv[1:5]; print(json.dumps([dict(id=u,platform=p,runtimeVersion=o,gitCommitHash=c or None)]))' \
    "$uid" "$pe" "$oe" "$c" >"$T/eas/$uid.json"
}
navrat() { printf 'STAV=navrat\nNAVRAT=%s\n' "$3" >"$T/stav/$1-$2"; }
nic() { printf 'STAV=nic\n' >"$T/stav/$1-$2"; }
zapsano() { python3 -I -c 'import json,sys; print(json.dumps([{"aktualizace":"0","commit":c,"publikovanoV":"2027-01-01T00:00:00Z"} for c in sys.argv[1:]]))' "${@:3}" >"$T/api/$1-$2.json"; }
vsude() { # funkce argumenty… pro všechny čtyři kombinace (uuid podle kombinace)
  local k p
  for k in preview production; do for p in android ios; do "$@" "$k" "$p"; done; done
}
uid() { printf '%08d-0000-4000-8000-%012d' "$(( $(printf '%d' "'${1:1:1}") ))" "${#1}${#2}$(( ${#1} * 7 ))"; }

behni() { # → VYSTUP (stdout), KOD
  VYSTUP=$(cd "$R/app" && STAV_DIR="$T/stav" EAS_DIR="$T/eas" MANIFEST="$T/manifest" EAS_CLI="$T/eas-cli" \
    APPKA_TOKEN=tajne API_URL="$API_URL" scripts/publikovat.sh "$B" 2>"$T/stderr")
  KOD=$?
}
klic() { sed -n "s/^$1=//p" <<<"$VYSTUP" | head -n 1; }
ma_polozku() { [[ " $(klic dorovnat) " == *" $1 "* ]]; }
nema_kombinaci() { [[ " $(klic dorovnat) " != *" $1:"* ]]; }

# Pevná UUID na kombinaci: preview/android …0001 atd.
U_PA=00000000-0000-4000-8000-000000000001
U_PI=00000000-0000-4000-8000-000000000002
U_RA=00000000-0000-4000-8000-000000000003
U_RI=00000000-0000-4000-8000-000000000004
aktualizace_vsude() { # commit
  aktualizace preview android "$U_PA" "$1"; aktualizace preview ios "$U_PI" "$1"
  aktualizace production android "$U_RA" "$1"; aktualizace production ios "$U_RI" "$1"
}
zapsano_vsude() { local k p; for k in preview production; do for p in android ios; do zapsano "$k" "$p" "$@"; done; done; }

echo "== 1. kanály vydávají publikované B, API ho zná"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"; behni
over "rozhodnutí proběhlo (kód 0)" test "$KOD" -eq 0
over "nic k publikaci" test "$(klic publikovat)" = ne
over "dorovnat nese všechny čtyři s commitem B" test "$(klic dorovnat)" = \
  "preview:android:$U_PA:$B preview:ios:$U_PI:$B production:android:$U_RA:$B production:ios:$U_RI:$B"
over "otisky jdou ven" test "$(klic otisk_android)" = "$OTISK_ANDROID"
DOROVNAT_1=$(klic dorovnat)

echo "== 2. preview/ios vrací na vestavěný bundle"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"
navrat preview ios 2027-01-20T10:11:12.345Z; behni
over "rozhodnutí proběhlo (kód 0)" test "$KOD" -eq 0
over "návrat jde do dorovnat i s časem" ma_polozku "preview:ios:navrat:2027-01-20T10:11:12.345Z"
over "ostatní kombinace se dorovnají jako dřív" ma_polozku "production:ios:$U_RI:$B"
over "návrat je ruční zásah" test "$(klic rucni_navrat_preview_ios)" = ano
over "stav kanálu je návrat" test "$(klic stav_preview_ios)" = "navrat:2027-01-20T10:11:12.345Z"
over "bez změny vstupů se nepublikuje ani po návratu" test "$(klic publikovat)" = ne
DOROVNAT_2=$(klic dorovnat)

echo "== 3. návrat s posunem místo Z"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"
navrat production android 2027-01-20T11:11:12+01:00; behni
over "čas s posunem projde do dorovnat" ma_polozku "production:android:navrat:2027-01-20T11:11:12+01:00"

echo "== 4. návrat s nečitelným časem"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"
navrat preview android vcera; behni
over "rozhodnutí se zastaví (kód 1)" test "$KOD" -eq 1
over "publikovat=nevim" test "$(klic publikovat)" = nevim
over "nečitelný návrat se nedorovnává" nema_kombinaci preview:android
over "zbytek se dorovná i tak" ma_polozku "preview:ios:$U_PI:$B"

echo "== 5. návrat bez záznamu v API"
vycisti; aktualizace_vsude "$B"; navrat preview ios 2027-01-20T10:11:12Z; behni
over "rozhodnutí se zastaví" test "$(klic publikovat)" = nevim
over "návrat se dorovná i bez záznamu (API se ho dozví)" ma_polozku "preview:ios:navrat:2027-01-20T10:11:12Z"

echo "== 6. aktualizace z cizí větve a bez commitu"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"
aktualizace preview android "$U_PA" "$CIZI"; aktualizace production ios "$U_RI" ""; behni
over "cizí commit jde do API jako -" ma_polozku "preview:android:$U_PA:-"
over "bez commitu jde jako -" ma_polozku "production:ios:$U_RI:-"

echo "== 7. EAS hlásí jinou platformu nebo jiný otisk"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"
aktualizace preview android "$U_PA" "$B" ios; aktualizace preview ios "$U_PI" "$B" ios jiny-otisk; behni
over "rozhodnutí se zastaví" test "$(klic publikovat)" = nevim
over "jiná platforma se nedorovná" nema_kombinaci preview:android
over "jiný otisk se nedorovná" nema_kombinaci preview:ios
over "z EAS se ověřilo, ne jen převzalo" grep -q "je pro 'ios', ne android" "$T/stderr"

echo "== 8. pro dnešní otisk nic neleží"
# Nový otisk: v kanálu ani v API nic — publikuje se.
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"; nic production android
rm "$T/api/production-android.json"; behni
over "publikuje se" test "$(klic publikovat)" = ano
over "v kombinaci je production:android" grep -q "^kombinace=.*production:android" <<<"$VYSTUP"
over "prázdný kanál se nedorovnává" nema_kombinaci production:android
# Prázdný kanál, kam CI publikovalo: smazaná publikace, jen oprava vpřed.
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"; nic production android; behni
over "smazaná publikace se bez změny vstupů nepřebíjí" test "$(klic publikovat_production_android)" = ne
over "je to ruční zásah" grep -q "smazaná publikace" <<<"$(klic duvod_production_android)"

echo "== 9. server aktualizací neodpoví, API vrátí 404"
vycisti; aktualizace_vsude "$B"; zapsano_vsude "$B"; rm "$T/stav/preview-ios"; behni
over "nečitelný kanál zastaví rozhodnutí" test "$(klic publikovat)" = nevim
vycisti; aktualizace_vsude "$B"; touch "$T/api/get-404"; behni
over "API bez dotazu zastaví rozhodnutí" test "$(klic publikovat)" = nevim
over "dorovnání se připraví i tak" ma_polozku "preview:ios:$U_PI:$B"

# --- krok workflow ---------------------------------------------------------
python3 -I - "$T/workflow.yml" "$T/krok.sh" <<'PY' || { echo "CHYBA: krok Dorovnat se z workflow nedá vytáhnout"; exit 1; }
import re, sys
radky = open(sys.argv[1], encoding="utf-8").read().splitlines()
i = next(i for i, r in enumerate(radky) if r.strip() == "- name: Dorovnat zápis do API")
odsazeni_kroku = len(radky[i]) - len(radky[i].lstrip())
j = next(j for j in range(i + 1, len(radky)) if radky[j].strip() == "run: |")
odsazeni = None
skript = []
for r in radky[j + 1:]:
    if r.strip() and (len(r) - len(r.lstrip())) <= odsazeni_kroku + 2:
        break
    if r.strip() and odsazeni is None:
        odsazeni = len(r) - len(r.lstrip())
    skript.append(r[odsazeni:] if r.strip() else "")
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(skript) + "\n")
PY

krok() { # DOROVNAT → KROK_KOD, výstupy v $T/gh-output
  : >"$T/gh-output"
  (cd "$R" && DOROVNAT="$1" OTISK_ANDROID="$OTISK_ANDROID" OTISK_IOS="$OTISK_IOS" APPKA_TOKEN=tajne \
    API_URL="$API_URL" GITHUB_OUTPUT="$T/gh-output" bash "$T/krok.sh" >"$T/krok.out" 2>&1)
  KROK_KOD=$?
}
poslano() { # cesta python-podmínka nad telo → existuje takový POST
  python3 -I - "$T/api/post.log" "$1" "$2" <<'PY'
import json, sys
log, cesta, podminka = sys.argv[1:4]
for r in open(log):
    z = json.loads(r)
    if z["cesta"] == cesta and eval(podminka, {"t": z["telo"]}):
        sys.exit(0)
sys.exit(1)
PY
}
pocet_postu() { [[ -f "$T/api/post.log" ]] && wc -l <"$T/api/post.log" | tr -d ' ' || echo 0; }

echo "== 10. krok dorovnání: čtyři publikace"
vycisti; krok "$DOROVNAT_1"
over "krok prošel" test "$KROK_KOD" -eq 0
over "čtyři zápisy" test "$(pocet_postu)" = 4
over "publikace s commitem a otiskem" poslano /appka/publikace \
  "t['kanal']=='production' and t['platforma']=='ios' and t['aktualizace']=='$U_RI' and t['commit']=='$B' and t['otisk']=='$OTISK_IOS'"
over "výstup dorovnano" grep -q "^dorovnano=preview:android:$U_PA preview:ios:$U_PI production:android:$U_RA production:ios:$U_RI$" "$T/gh-output"

echo "== 11. krok dorovnání: návrat na vestavěný bundle"
vycisti; krok "$DOROVNAT_2"
over "krok prošel" test "$KROK_KOD" -eq 0
over "návrat šel na /appka/navrat i s celým časem" poslano /appka/navrat \
  "t=={'kanal':'preview','platforma':'ios','otisk':'$OTISK_IOS','navratV':'2027-01-20T10:11:12.345Z'}"
over "návrat nešel jako publikace" bash -c "! grep -q '\"aktualizace\": \"navrat\"' '$T/api/post.log'"
over "ostatní tři jako publikace" test "$(grep -c '/appka/publikace' "$T/api/post.log")" = 3
over "návrat je v dorovnano, ne v doplneno" bash -c "grep -q '^dorovnano=.*preview:ios:navrat' '$T/gh-output' && ! grep -q '^doplneno=.*navrat' '$T/gh-output'"
over "návrat je v logu kroku" grep -q "návrat na vestavěný bundle (2027-01-20T10:11:12.345Z) zapsán" "$T/krok.out"

echo "== 12. krok dorovnání: API zápis odmítne"
vycisti; touch "$T/api/post-400"; krok "$DOROVNAT_1"
over "krok spadne" test "$KROK_KOD" -ne 0
over "ostatní kombinace se zapíší i tak" test "$(grep -c '"kanal": "preview"' "$T/api/post.log")" = 2
over "odmítnuté nejsou v dorovnano" bash -c "! grep -q '^dorovnano=.*production' '$T/gh-output'"

echo
echo "Selhání: $selhani"
[[ "$selhani" -eq 0 ]]

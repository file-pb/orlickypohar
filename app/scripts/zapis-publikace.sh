#!/usr/bin/env bash
# Zapíše do API jednu publikaci aktualizace appky (`POST /appka/publikace`).
#
# Volají ho dva kroky úlohy `aktualizace-appky`: publikace (hned po každém
# `eas update`, ještě před ověřením — co právě vyšlo) a dorovnání na začátku
# každého běhu (co kanál pro dnešní otisk vydává). Zápis je idempotentní
# podle platformy, kanálu, otisku a aktualizace, takže opakované odeslání
# jen potvrdí, co v API je, a čas prvního zápisu nechá.
#
# <b>Proč jeden skript pro oba kroky.</b> Dorovnání stojí na tom, že zapisuje
# přesně tak jako publikace — stejné tělo, stejné opakování. Dvě
# kopie by se rozešly a dorovnání by pak opravovalo jiný zápis, než jaký
# selhal.
#
# Použití: scripts/zapis-publikace.sh <kanal> <platforma> <otisk> <aktualizace> <commit|->
#   <aktualizace> je ID aktualizace PRO PLATFORMU (`id` položky s touto
#   platformou ve výstupu `eas update --json` nebo `manifest.sh`), ne ID
#   skupiny — telefon hlásí totéž ID jako `Updates.updateId`.
#   `-` místo commitu = aktualizace commit zapsaný nemá.
#
#      scripts/zapis-publikace.sh <kanal> <platforma> <otisk> navrat <čas direktivy>
#   Kanál vrací telefony na vestavěný bundle (`roll-back-to-embedded`):
#   zapíše se do `POST /appka/navrat`, protože ID aktualizace není. Stejné
#   opakování i výstup; patří sem, aby dorovnání zapisovalo jedním skriptem.
#
# Potřebuje APPKA_TOKEN a API_URL. Vypíše NOVE=ano, když záznam v API chyběl,
# NOVE=ne, když už tam byl. Opakuje se jen při výpadku spojení a 5xx; 400,
# 401 ani 404 se opakováním nespraví. Návratový kód 0 = zapsáno (HTTP 200),
# 1 = nezapsáno.
set -euo pipefail

if [[ $# -ne 5 ]]; then
  echo "Použití: scripts/zapis-publikace.sh <kanal> <platforma> <otisk> <aktualizace> <commit|->" >&2
  exit 1
fi
: "${APPKA_TOKEN:?Chybí APPKA_TOKEN — tajemství pro zápis publikací do API}"
: "${API_URL:?Chybí API_URL}"

kanal="$1"
platforma="$2"

cesta=publikace
[[ "$4" == navrat ]] && cesta=navrat
telo=$(python3 -I -c '
import json, sys
v = sys.argv[1:6]
if v[3] == "navrat":
    print(json.dumps({"kanal": v[0], "platforma": v[1], "otisk": v[2], "navratV": v[4]}))
    raise SystemExit
k = ("kanal", "platforma", "otisk", "aktualizace", "commit")
if v[4] == "-":
    v[4] = None
print(json.dumps(dict(zip(k, v))))
' "$@")

odpoved=$(mktemp)
trap 'rm -f "$odpoved"' EXIT

kod=000
for pokus in 1 2 3; do
  kod=$(curl -sS -o "$odpoved" -w '%{http_code}' --max-time 30 \
    -X POST "$API_URL/appka/$cesta" \
    -H 'content-type: application/json' \
    -H "X-Vydani-Token: $APPKA_TOKEN" \
    --data "$telo") || kod=000
  case "$kod" in
    000 | 5??) [[ "$pokus" -lt 3 ]] && sleep $((pokus * 10)) ;;
    *) break ;;
  esac
done

echo "$kanal/$platforma: API odpovědělo $kod: $(head -c 300 "$odpoved")" >&2
if [[ "$kod" != "200" ]]; then
  # 503 = na serveru chybí `/run/secrets/Appka__Token`; 401 = tajemství
  # v GitHubu nesedí se souborem na serveru; 404 = API tenhle endpoint
  # ještě nemá.
  echo "::error::$kanal/$platforma: zápis publikace do API se nepovedl (HTTP $kod)."
  exit 1
fi

nove=$(python3 -I -c '
import json, sys
try:
    print("ano" if json.load(open(sys.argv[1])).get("nove") else "ne")
except Exception:
    print("?")
' "$odpoved")
echo "NOVE=$nove"

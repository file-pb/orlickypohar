#!/usr/bin/env bash
# Co dostane telefon: zeptá se serveru aktualizací stejně, jako se ptá appka.
#
# <b>Proč server, a ne seznam na EAS.</b> Telefon nevidí větve ani skupiny,
# vidí jen odpověď na dotaz „kanál, platforma, otisk". Mapování kanálu na
# větev, pozastavený kanál nebo návrat na vestavěný bundle se projeví tady,
# v seznamu aktualizací ne. Tímhle dotazem se proto rozhoduje, jestli je
# co publikovat (`publikovat.sh`), i ověřuje, že publikace k telefonům
# doopravdy dojde (úloha `aktualizace-appky`).
#
# Adresa je `updates.url` z `app.json` — tatáž, na kterou se ptá appka.
# Hlavičky podle protokolu expo-updates v1
# (https://docs.expo.dev/technical-specs/expo-updates-1/, oddíl Request);
# `expo-channel-name` posílá appka z konfigurace buildu (eas.json `channel`).
#
# Použití: scripts/manifest.sh <kanal> <platforma> <otisk>
#
# Vypisuje řádky KLÍČ=hodnota:
#   STAV=aktualizace  AKTUALIZACE=<uuid>  SKUPINA=<uuid nebo ->
#   STAV=nic          pro tenhle otisk v kanálu nic neleží
#   STAV=navrat       NAVRAT=<čas>, kanál vrací telefony na vestavěný bundle
#   STAV=bez-kanalu   kanál neexistuje
# Návratový kód 0, když se stav podařilo zjistit; 1, když ne (síť, nečekaná
# odpověď) — a pak STAV=nevim.
#
# Tvar odpovědí ověřen 27. 11. 2026 proti u.expo.dev: aktualizace vrací 200
# s částí `manifest` (pole `id`, `runtimeVersion`, `metadata.updateGroup`),
# otisk bez aktualizace 204 s prázdným tělem, neznámý kanál 404 s větou
# „There is no channel named …". `parameters.commitTime` u direktivy
# `rollBackToEmbedded` vyžaduje sám klient (expo-updates 57,
# android/…/loader/RemoteUpdate.kt:26, ios/EXUpdates/AppLoader/UpdateResponse.swift:56).
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Použití: scripts/manifest.sh <kanal> <platforma> <otisk>" >&2
  exit 1
fi
kanal="$1"
platforma="$2"
otisk="$3"

APP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
url=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["expo"]["updates"]["url"])' "$APP/app.json")

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

if ! kod=$(curl -sS --max-time 30 -D "$tmp/hlavicky" -o "$tmp/telo" -w '%{http_code}' "$url" \
  -H "expo-platform: $platforma" \
  -H 'expo-protocol-version: 1' \
  -H "expo-channel-name: $kanal" \
  -H "expo-runtime-version: $otisk" \
  -H 'accept: multipart/mixed'); then
  echo "STAV=nevim"
  echo "Server aktualizací ($url) neodpověděl." >&2
  exit 1
fi

python3 -I - "$kod" "$tmp/hlavicky" "$tmp/telo" "$otisk" <<'PY'
import email
import json
import re
import sys
from email import policy

kod, hlavicky_cesta, telo_cesta, otisk = sys.argv[1:5]
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def nevim(proc):
    print("STAV=nevim")
    print(proc, file=sys.stderr)
    sys.exit(1)


telo = open(telo_cesta, "rb").read()

# Protokol: odpověď bez částí smí přijít jako 204 bez obsahu a prázdné tělo
# se bere jako „nic k dispozici".
if kod == "204" or (kod == "200" and not telo):
    print("STAV=nic")
    sys.exit(0)
if kod == "404":
    text = telo.decode("utf-8", "replace")
    if "no channel" in text.lower():
        print("STAV=bez-kanalu")
        sys.exit(0)
    nevim(f"Server aktualizací vrátil 404: {text[:200]}")
if kod != "200":
    nevim(f"Server aktualizací vrátil HTTP {kod}: {telo[:200]!r}")

# Typ obsahu z poslední sady hlaviček: curl -D zapíše i mezikroky.
typ = None
for radek in open(hlavicky_cesta, encoding="latin-1"):
    if radek.lower().startswith("content-type:"):
        typ = radek.split(":", 1)[1].strip()
if not typ or not typ.lower().startswith("multipart/mixed"):
    nevim(f"Odpověď není multipart/mixed, ale {typ!r}.")

zprava = email.message_from_bytes(
    b"Content-Type: " + typ.encode("latin-1") + b"\r\n\r\n" + telo, policy=policy.HTTP
)
casti = {}
for cast in zprava.iter_parts():
    jmeno = cast.get_param("name", header="content-disposition")
    if jmeno:
        casti[jmeno] = cast.get_payload(decode=True)

if "manifest" in casti:
    m = json.loads(casti["manifest"])
    uid = str(m.get("id", "")).lower()
    if not UUID.match(uid):
        nevim(f"Manifest nemá platné id: {m.get('id')!r}")
    if m.get("runtimeVersion") != otisk:
        nevim(f"Manifest je pro otisk {m.get('runtimeVersion')!r}, dotaz byl na {otisk}.")
    skupina = str((m.get("metadata") or {}).get("updateGroup") or "-").lower()
    print("STAV=aktualizace")
    print(f"AKTUALIZACE={uid}")
    print(f"SKUPINA={skupina}")
    sys.exit(0)

if "directive" in casti:
    d = json.loads(casti["directive"])
    if d.get("type") == "rollBackToEmbedded":
        cas = str((d.get("parameters") or {}).get("commitTime") or "")
        if not cas:
            nevim("Návrat na vestavěný bundle bez parameters.commitTime.")
        print("STAV=navrat")
        print(f"NAVRAT={cas}")
        sys.exit(0)
    nevim(f"Neznámá direktiva {d.get('type')!r}.")

if not casti:
    print("STAV=nic")
    sys.exit(0)
nevim(f"Odpověď nemá část manifest ani directive, jen {sorted(casti)}.")
PY

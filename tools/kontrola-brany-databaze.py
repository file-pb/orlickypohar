#!/usr/bin/env python3
"""Brána, která v CI čeká na databázi zkoušky, proti podstrčeným odpovědím.

Jen standardní knihovna, bez Dockeru a bez sítě — běží jako krok vedle
ostatních kontrol v `build-deploy.yml`.

Proč to existuje: krok *„Nastartuje se API image doopravdy?"* nejdřív čekal na
první úspěšné `pg_isready` a hned za smyčkou se zeptal podruhé naostro. To je
závod, ne kontrola. Entrypoint Postgresu totiž spustí nejprve **dočasný server
pro inicializaci databáze**, ten ohlásí „ready to accept connections", vypne se
a teprve pak jde nahoru ten pravý; v tom okně `pg_isready` odpovídá
`rejecting connections`. Změřeno 5. 12. 2026 na `postgres:17-alpine`, třikrát
ze tří: okno je asi 230 ms z přibližně 2,5 s startu. Běh 47500043475 do něj
spadl a shodil `build` u pull requestu, který měnil jen dokumentaci — tedy
přesně tak, jak vypadá „vrtkavé CI", které se obvykle přerazí opakováním.

Brána proto čeká na **tři úspěchy po sobě, vteřinu od sebe**: do okna širokého
230 ms se tři takové dotazy nevejdou. A protože takovou podmínku nejde ověřit
jedním spuštěním (uspěje i rozbitá brána, když databáze naběhne hezky),
posuzuje se tady na sledech odpovědí, které se jinak nedají vyrobit.

Kód se bere ze workflow, ne z kopie v tomhle souboru: nenajde-li se blok,
kontrola skončí chybou, místo aby prošla naprázdno. Podstrčí se jediná věc —
samotný dotaz na databázi. Zbytek je doslova to, co pojede na runneru.

Ověřeno sabotáží (5. 12. 2026): snížení prahu na jeden i na dva úspěchy,
vynechané nulování počítadla po neúspěchu a `exit 0` místo `exit 1` v chybové
větvi — všechny čtyři tahle kontrola zachytila. První verze zkoušky přitom
hlásila „brána správně selhala" i u případů, kde měla projít: vyřízla smyčku
bez `done` a měřila syntaktickou chybu. Proto se výřez nejdřív nechá přeložit
přes `bash -n` a vyžaduje se v něm `done` i závěrečná kontrola.
"""

import os
import re
import subprocess
import sys
import tempfile

WORKFLOW = ".github/workflows/build-deploy.yml"
KROK = "Nastartuje se API image doopravdy?"

# Sled návratových kódů `pg_isready`; poslední se opakuje do konce.
# 0 = accepting, 1 = rejecting (server je, ale startuje), 2 = no response.
PRIPADY = [
    ("databáze naběhne rovnou", [2, 0, 0, 0], True),
    ("sled ze spadlého běhu 47500043475", [2, 0, 1, 2, 0, 0, 0], True),
    ("přijme až na dvacátý pokus", [2] * 19 + [0], True),
    ("jen dočasný server, pak už nic", [0, 1, 1, 1], False),
    ("dvě přijetí a hned pád, nikdy tři", [0, 0, 1, 0, 0, 1], False),
    ("databáze nenaběhne vůbec", [2], False),
]


def konec(zprava: str) -> None:
    print(f"CHYBA: {zprava}")
    sys.exit(2)


def vyrizni_branu(cesta: str) -> str:
    """Vrátí blok brány z kroku ve workflow, odsazení pryč."""
    try:
        text = open(cesta, encoding="utf-8").read()
    except OSError as e:
        konec(f"{cesta} se nedá přečíst: {e}")

    if KROK not in text:
        konec(f"krok {KROK!r} ve workflow není — přejmenoval se, nebo zmizel")

    od = text.index(KROK)
    m = re.search(r"^ *po_sobe=0\n.*?exit 1\n *fi\n", text[od:], re.S | re.M)
    if not m:
        konec("blok brány se v tom kroku nenašel (hledá se od `po_sobe=0` "
              "po `fi` za `exit 1`)")

    blok = m.group(0)
    odsazeni = len(blok) - len(blok.lstrip(" "))
    blok = "\n".join(r[odsazeni:] if r.startswith(" " * odsazeni) else r
                     for r in blok.splitlines())

    for musi in ("done", 'if [ "$hotovo" != ano ]'):
        if musi not in blok:
            konec(f"výřez je neúplný, chybí v něm {musi!r} — kontrola by "
                  "měřila syntaktickou chybu, ne bránu")

    return blok


def pripravena_brana(blok: str) -> str:
    """Nahradí dotaz na databázi stubem a zkrátí čekání."""
    blok, kolik = re.subn(r"docker exec smoke-db pg_isready[^;\n]*", "dotaz", blok)
    if kolik != 1:
        konec(f"čekal jsem v bráně jeden dotaz na pg_isready, našel {kolik}")
    blok = blok.replace("docker logs smoke-db 2>&1 | tail -30", "echo '(log databáze)'")
    blok = re.sub(r"^(\s*)sleep 1$", r"\1sleep 0", blok, flags=re.M)

    hotovo = subprocess.run(["bash", "-n"], input=blok,
                            capture_output=True, text=True)
    if hotovo.returncode != 0:
        konec(f"výřez z workflow není platný shell: {hotovo.stderr.strip()}")
    return blok


def pust(blok: str, sled: list[int]) -> bool:
    """Pustí bránu proti jednomu sledu odpovědí; True = brána prošla."""
    with tempfile.TemporaryDirectory() as t:
        stav = os.path.join(t, "poradi")
        with open(stav, "w") as f:
            f.write("0")
        skript = os.path.join(t, "brana.sh")
        with open(skript, "w", encoding="utf-8") as f:
            f.write(
                "#!/bin/bash\n"
                "set -euo pipefail\n"
                f"SLED=({' '.join(str(x) for x in sled)})\n"
                "dotaz() {\n"
                "  local i\n"
                f'  i=$(cat "{stav}")\n'
                '  if [ "$i" -ge "${#SLED[@]}" ]; then i=$(( ${#SLED[@]} - 1 )); fi\n'
                f'  echo $(( i + 1 )) > "{stav}"\n'
                '  return "${SLED[$i]}"\n'
                "}\n" + blok + "\n")
        return subprocess.run(["bash", skript],
                              capture_output=True, text=True).returncode == 0


def main() -> int:
    koren = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cesta = os.path.join(koren, WORKFLOW)
    blok = pripravena_brana(vyrizni_branu(cesta))

    print(f"== Brána pro databázi zkoušky ({WORKFLOW}) ==")
    chyb = 0
    for nazev, sled, cekam in PRIPADY:
        prosla = pust(blok, sled)
        sedi = prosla == cekam
        chyb += 0 if sedi else 1
        mel = "projít" if cekam else "selhat"
        je = "prošla" if prosla else "selhala"
        print(f"  {'ok   ' if sedi else 'CHYBA'} {nazev:<36} {je}"
              + ("" if sedi else f"  (měla {mel})"))

    print()
    if chyb:
        print(f"  {chyb} z {len(PRIPADY)} případů nesedí — brána v CI nečeká "
              "na databázi tak, jak si myslí.")
        return 1
    print(f"  {len(PRIPADY)} z {len(PRIPADY)} v pořádku")
    return 0


if __name__ == "__main__":
    sys.exit(main())

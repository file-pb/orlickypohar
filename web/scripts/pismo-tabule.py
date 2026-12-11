#!/usr/bin/env python3
"""Podmnožina písma Inter 400/700 pro celou tabuli.

Proč to tady vůbec leží. Tabule běží na cizím boxu u stadionu a `system-ui`
je na každém jiné písmo — jiná šířka znaků, jiná výška verzálek. Jména lodí
mají `text-overflow: ellipsis`, takže tatáž tabule jedno jméno na jednom boxu
doveze a na druhém ho tiše zkrátí. Tomu se nedá předejít ani rezervou
v šířce, protože se neví, o kolik. Rozhodnuto konziliem nad režií tabule
(`docs/konzilium/rezie-tabule/ZAVER.md`, oddíl *Ostatní, levné a nesporné*).

Dvě řezy stačí: 400 na text, 700 na čísla a jména. Nadpis závodu kreslí
Inter Black ze sousedního `pismo-nadpis.py` a ten je schválně jiný soubor —
drží jen znaky z názvu regaty a váží 7 kB.

Rozsah je Latin-1 a Latin Extended-A, tedy čeština, slovenština, polština
i němčina, protože jméno lodi ani posádky nejde dopředu vyjmenovat. K tomu
interpunkce a značky, které tabule skutečně kreslí (`▲▼` u souboje, `→`,
`·`, `•`, `›`, `…`). Jediná výjimka je `⋮` u ukázkového rozbalovače: Inter
ho nemá, takže ten jeden znak vykreslí systémové písmo. Je to ovladač dema,
ne obsah vysílání.

`tnum` se v podmnožině musí nechat — `.tabule` si na dvaceti místech říká
o `font-variant-numeric: tabular-nums` a bez té vlastnosti písma by čísla
v tabulce poskakovala.

    python3 web/scripts/pismo-tabule.py    (z kořene repozitáře, potřebuje fonttools a brotli)
"""
import os, sys
from fontTools.subset import main as subset

koren = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
zdroj = os.path.join(koren, "app", "scripts", "pismo")
cil = os.path.join(koren, "web", "public", "pismo")

# Základní latinka + Latin-1 + Latin Extended-A (čeština, slovenština,
# polština, němčina) a nad to značky, které tabule kreslí.
ROZSAHY = "U+0020-007E,U+00A0-00FF,U+0100-017F"
ZNACKY = "–—‘’“”„…→−·•›×°▲▼"

for rez, soubor in (("400", "Inter-Regular.ttf"), ("700", "Inter-Bold.ttf")):
    vystup = os.path.join(cil, f"inter-{rez}.woff2")
    subset([
        os.path.join(zdroj, soubor),
        f"--unicodes={ROZSAHY}", f"--text={ZNACKY}",
        "--flavor=woff2", "--layout-features+=tnum",
        f"--output-file={vystup}",
    ])
    print(f"{vystup}  {os.path.getsize(vystup)} B", file=sys.stderr)

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sabotáž kontroly desek: do kopie desky zanese jednu chybu a čeká nález.

Zelený běh `desky.py` sám nedokazuje nic — kontrola, která nehlásí nikdy nic,
je zelená taky. Tenhle skript proto každý druh nálezu vyvolá: chybu zanese do
kopie vyvezených desek, pustí kontrolu a hlásí, jestli ji našla. Desky se
nikde nepřepisují, pracuje se v dočasném adresáři.

A protože sabotáž dokazuje jen to, co kontrola měří, je tu i jedenáctý
případ: deska potichu přijde o data. Kontrola na ní pak nemá co ověřovat
a správně prochází — ale musí být vidět na počtu ověřených lodí, jinak by se
vyprázdněná deska tvářila jako prověřená. Přidáš-li do kontroly nové
pravidlo, přidej sem i jeho sabotáž; pravidlo bez ní netvrdí nic.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

KONTROLA = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'desky.py')

# popis, deska, co zaměnit, čím, jaký druh nálezu se čeká
PRIPADY = [
    ('?loď ve viditelném textu', 'Main.dc.html',
     '>LUNA<', '>PRELUDE<', '?loď'),
    ('?loď v datech skriptu', 'Rank.dc.html',
     '"nazev": "LUNA"', '"nazev": "VYMYSL"', '?loď'),
    ('cizí třída v datech', 'Rank.dc.html',
     '"nazev": "LUNA", "kat": "Pod7m"', '"nazev": "LUNA", "kat": "Race"', 'třída'),
    ('místo ve třídě v datech', 'Rank.dc.html',
     '"zast": 1, "poh": 1', '"zast": 4, "poh": 1', 'místo'),
    ('místo v poháru v datech', 'Rank.dc.html',
     '"zast": 1, "poh": 1', '"zast": 1, "poh": 9', 'pohár'),
    ('místo v poháru u jména (P n.)', 'Zavod-bez-poloh.dc.html',
     '>P 1.<', '>P 23.<', 'pohár'),
    ('rozjížďka, která na zastávce není', 'Main.dc.html',
     '3. rozjížďka', '9. rozjížďka', 'rozjížďka'),
    ('nevyvážené značky', 'Pauza.dc.html',
     '</div>', '', 'značky'),
    ('zbylý zástupce na statické desce', 'Main.dc.html',
     '>LUNA<', '>LUNA {{ x }}<', 'zástupce'),
]

# Žebříček s holými čísly (jméno, pak místo ve třídě a místo v poháru bez
# popisků) se nedá zaměnit textem — čte se pořadím, tak se i sabotuje.
ZEBRICEK = re.compile(r'(text-align: right; flex: none[^>]*>)(\d+)(\.</span>)')
PRIPADY_ZEBRICEK = [
    ('místo ve třídě v žebříčku', 'Zavod-mapa.dc.html', 0, 'místo'),
    ('místo v poháru v žebříčku', 'Zavod-mapa.dc.html', 1, 'pohár'),
]


def pust(adresar):
    return subprocess.run([sys.executable, KONTROLA, adresar],
                          capture_output=True, text=True)


def kopie(zdroj, kam):
    shutil.copytree(zdroj, kam, dirs_exist_ok=True)


def nalez(vystup, druh):
    return [l.strip() for l in vystup.splitlines()
            if l.startswith('     [' + druh + ']')]


def main(zdroj):
    radky = []
    spatne = 0

    for popis, soubor, co, cim, druh in PRIPADY:
        with tempfile.TemporaryDirectory(prefix='sabotaz-') as kam:
            kopie(zdroj, kam)
            cesta = os.path.join(kam, soubor)
            if not os.path.exists(cesta):
                radky.append((popis, 'NELZE', soubor + ' ve vývozu není'))
                spatne += 1
                continue
            with open(cesta, encoding='utf-8') as f:
                t = f.read()
            if co not in t:
                radky.append((popis, 'NELZE', 'kotva %r v %s není' % (co, soubor)))
                spatne += 1
                continue
            with open(cesta, 'w', encoding='utf-8') as f:
                f.write(t.replace(co, cim, 1))
            r = pust(kam)
            n = nalez(r.stdout, druh)
            if r.returncode == 1 and n:
                radky.append((popis, 'CHYCENO', n[0]))
            else:
                radky.append((popis, 'PROŠLO', 'rc=%d, žádný nález druhu %s'
                              % (r.returncode, druh)))
                spatne += 1

    for popis, soubor, kolikaty, druh in PRIPADY_ZEBRICEK:
        with tempfile.TemporaryDirectory(prefix='sabotaz-') as kam:
            kopie(zdroj, kam)
            cesta = os.path.join(kam, soubor)
            with open(cesta, encoding='utf-8') as f:
                t = f.read()
            poradi = [0]

            def zmen(m):
                i = poradi[0]
                poradi[0] += 1
                cislo = str(int(m.group(2)) + 7) if i == kolikaty else m.group(2)
                return m.group(1) + cislo + m.group(3)

            t2 = ZEBRICEK.sub(zmen, t)
            if t2 == t:
                radky.append((popis, 'NELZE', 'žebříček s holými čísly v %s není'
                              % soubor))
                spatne += 1
                continue
            with open(cesta, 'w', encoding='utf-8') as f:
                f.write(t2)
            r = pust(kam)
            n = nalez(r.stdout, druh)
            if r.returncode == 1 and n:
                radky.append((popis, 'CHYCENO', n[0]))
            else:
                radky.append((popis, 'PROŠLO', 'rc=%d, žádný nález druhu %s'
                              % (r.returncode, druh)))
                spatne += 1

    # Deska přijde o data. Prochází správně — ale nesmí to být nepoznat.
    with tempfile.TemporaryDirectory(prefix='sabotaz-') as kam:
        kopie(zdroj, kam)
        cesta = os.path.join(kam, 'Rank.dc.html')
        with open(cesta, encoding='utf-8') as f:
            t = f.read()
        with open(cesta, 'w', encoding='utf-8') as f:
            f.write(re.sub(r'const POLE = .+;\n', 'const POLE = [];\n', t, count=1))
        # Jen řádek té desky, ne kterýkoliv s „Rank" — řádek s otiskem se
        # změní vždycky, a porovnávat ten by znamenalo měřit sabotáž, ne
        # kontrolu.
        def radek_desky(vystup):
            return [l for l in vystup.splitlines()
                    if l[:3] in ('OK ', '!! ') and 'Rank.dc.html' in l]

        pred = radek_desky(pust(zdroj).stdout)
        po = radek_desky(pust(kam).stdout)
        if pred and po and pred[0] != po[0]:
            radky.append(('deska přišla o data', 'VIDĚT',
                          pred[0].strip() + '  →  ' + po[0].strip()))
        else:
            radky.append(('deska přišla o data', 'NEVIDĚT',
                          'počet ověřených lodí se nezměnil'))
            spatne += 1

    for popis, stav, detail in radky:
        print('%-34s %-9s %s' % (popis, stav, detail))
    print()
    if spatne:
        print('%d z %d sabotáží kontrola nezachytila.' % (spatne, len(radky)))
    else:
        print('Všech %d sabotáží kontrola zachytila.' % len(radky))
    return 1 if spatne else 0


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__.strip() + '\n\nPoužití: sabotaz.py <adresář s *.dc.html>')
    sys.exit(main(sys.argv[1]))

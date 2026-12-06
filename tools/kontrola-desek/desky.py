#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kontrola desek návrhu tabule proti datům ročníku.

Hlídá přesně ty druhy chyb, které v návrhu skutečně vznikly: vymyšlená loď,
loď přiřazená k cizí třídě, rozjížďka, která na zastávce neexistuje, a místo
ve třídě nebo v poháru, které nesedí se sešitem rozhodčího. Čte desky
z adresáře s vyvezeným návrhem a data z repozitáře; nic nemění.

Očekávaná čísla se berou ze sešitu rozhodčího (`serie.py`), ne z desek —
jinak by kontrola ověřovala vstup místo výsledku.

Každý z těch druhů je ověřený sabotáží — chyba se do kopie desky schválně
zanesla a kontrola ji nahlásila. Co kontrola NEVIDÍ a vidět se nenaučila:
body v kartách poháru na desce „pauza" (holá čísla bez jména sloupce),
časy, odpočty, počty v panelu rovin a cokoliv, co deska jen tvrdí větou.
Řádek „statická deska" znamená, že se na ní žádná čísla neověřovala —
prošla jen kontrolou jmen, tříd a rozjížděk. Nečti ho jako „v pořádku".

Desky v repozitáři nejsou; žijí v návrhu na claude.ai a sem se vyvážejí.
Adresář s nimi je proto povinný argument — viz README.md vedle tohohle
souboru.
"""
import datetime
import glob
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import serie

REPO = serie.REPO
ZASTAVKA = 'izolepa'          # slug v 2026-nanecisto.json
ZASTAVKA_SESIT = 'Izolepa'    # jméno v 2026-poradi-rozhodci.json

if len(sys.argv) < 2:
    sys.exit(__doc__.strip() + '\n\nPoužití: desky.py <adresář s *.dc.html> '
             '[--zapis <verze návrhu>]')
DESKY = sys.argv[1]
# Verzi návrhu nelze z desek vyčíst, takže ji zápis vyžaduje: jinak by otisk
# tvrdil starou verzi u nových desek.
ZAPIS = None
if '--zapis' in sys.argv:
    k = sys.argv.index('--zapis')
    if len(sys.argv) <= k + 1:
        sys.exit('--zapis chce verzi návrhu (get_artifact → "version").')
    ZAPIS = sys.argv[k + 1]

with open(os.path.join(REPO, 'data', '2026-nanecisto.json'), encoding='utf-8') as f:
    m = json.load(f)
KAT = {p['lod']: p['kategorie'] for p in m['prihlasky']}
TRIDA = {l['nazev']: KAT[l['klic']] for l in m['lode'] if l['klic'] in KAT}
LODE = set(TRIDA)
z = [x for x in m['zavody'] if x['slug'] == ZASTAVKA][0]
ROZJIZDEK = len(z['rozjizdky'])
TRIDY = {'Race', 'Nad7m', 'Pod7m'}
ZKRATKY = {'RACE': 'Race', 'NAD': 'Nad7m', 'POD': 'Pod7m'}

# Místo ve třídě na zastávce a místo v poháru před ní, obojí ze sešitu.
# `i` je dvojmo index zastávky i počet zastávek před ní.
d = serie.nacti()
i = serie.index_zastavky(d, ZASTAVKA_SESIT)
SKRTU = d['pocetSkrtu']
ZAST = {l['lod']: l['zastavky'][i]['misto'] for lode in d['kategorie'].values()
        for l in lode if l['zastavky'][i].get('misto') is not None}
POH = {}
for _k in TRIDY:
    for _p, _jm, _b, _s in serie.poradi(
            [(l['lod'], l['zastavky']) for l in d['kategorie'][_k]], i, SKRTU):
        POH[_jm] = _p


def text(h):
    """Viditelný text desky: obsah mezi značkami, bez skriptu a stylu."""
    h = h.split('<x-dc>')[1].split('<script type="text/x-dc"')[0]
    h = re.sub(r'<style.*?</style>', ' ', h, flags=re.S)
    h = re.sub(r'<!--.*?-->', ' ', h, flags=re.S)
    return h


def prochazej(uzel, kam):
    """Všechny slovníky ve struktuře, i s cestou, kde leží."""
    if isinstance(uzel, dict):
        yield uzel, kam
        for klic, hod in uzel.items():
            yield from prochazej(hod, kam + '.' + str(klic))
    elif isinstance(uzel, list):
        for hod in uzel:
            yield from prochazej(hod, kam)


def nalezy(cesta):
    with open(cesta, encoding='utf-8') as f:
        h = f.read()
    t = text(h)
    overeno = [0]
    jmena = re.findall(r'>([^<>{}]{2,40})<', t)
    out = []

    # 1. loď, která v ročníku není. Co jménem lodi není, i když je to
    #    velkými: číslo plachty, popisek místa v poháru, zkratka třídy.
    NENI = re.compile(r"[A-Z]{3}\s*\d+|P\s*\d+\.|OP|RACE|NAD|POD|[\d :.,−-]+")
    JMENO = re.compile(r"[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9 .@'·]{2,}")
    for j in sorted({x.strip() for x in jmena}):
        if (j and j.upper() == j and len(j) > 3 and j not in LODE
                and not NENI.fullmatch(j) and JMENO.fullmatch(j)):
            out.append(('?loď', j + ' — vypadá jako jméno lodi, ale v ročníku není'))

    # 2. loď u cizí třídy: třída do 300 znaků za jménem
    for lod, kat in TRIDA.items():
        for mt in re.finditer(re.escape('>' + lod + '<'), t):
            okno = t[mt.end():mt.end() + 300]
            for nalez in re.findall(r'>(Race|Nad7m|Pod7m|RACE|NAD|POD)<', okno):
                skut = ZKRATKY.get(nalez, nalez)
                if skut != kat:
                    out.append(('třída', lod + ' je ' + kat + ', deska u ní píše ' + nalez))
                break

    # 2b. místo v poháru napsané u jména jako „P 12." — statické desky
    for lod in TRIDA:
        for mt in re.finditer(re.escape('>' + lod + '<'), t):
            okno = t[mt.end():mt.end() + 700]
            nalez = re.search(r'>P (\d+)\.<', okno)
            if nalez:
                overeno[0] += 1
                if int(nalez.group(1)) != POH.get(lod):
                    out.append(('pohár', lod + ' v poháru ' + str(POH.get(lod))
                                + ', deska píše P ' + nalez.group(1)))

    # 2c. řádek žebříčku bez popisků: jméno a za ním dvě čísla, Z a P.
    #     Deska „rank" je píše holé, takže se musí číst pořadím, ne značkou.
    for radek in re.findall(r'height: 38px;.*?(?=height: 38px;|\Z)', t, flags=re.S):
        jm = re.search(r'white-space: nowrap">([^<]+)</span>', radek)
        cisla = re.findall(r'text-align: right; flex: none[^>]*>(\d+)\.</span>', radek)
        if not jm or len(cisla) != 2:
            continue
        nazev = jm.group(1).strip()
        if nazev not in TRIDA:
            out.append(('?loď', nazev + ' v žebříčku — v ročníku není'))
            continue
        overeno[0] += 1
        if int(cisla[0]) != ZAST.get(nazev):
            out.append(('místo', nazev + ' ve třídě ' + str(ZAST.get(nazev))
                        + ', žebříček má ' + cisla[0]))
        if int(cisla[1]) != POH.get(nazev):
            out.append(('pohár', nazev + ' v poháru ' + str(POH.get(nazev))
                        + ', žebříček má ' + cisla[1]))

    # 3. rozjížďka, která na zastávce není
    for cislo in re.findall(r'(\d+)\. rozjížďk', t):
        if int(cislo) > ROZJIZDEK:
            out.append(('rozjížďka', cislo + '. rozjížďka — ' + ZASTAVKA
                        + ' má jen ' + str(ROZJIZDEK)))

    # 4. data ve skriptu desky — řádky, které kreslí až JavaScript
    for jm_konst, surove in re.findall(r'const (\w+) = (.+);\n', h):
        try:
            hodnota = json.loads(surove)
        except ValueError:
            continue
        for uzel, kam in prochazej(hodnota, jm_konst):
            nazev = uzel.get('nazev')
            if not nazev:
                continue
            overeno[0] += 1
            if nazev not in TRIDA:
                out.append(('?loď', nazev + ' v ' + kam + ' — v ročníku není'))
                continue
            if uzel.get('kat') and uzel['kat'] != TRIDA[nazev]:
                out.append(('třída', nazev + ' je ' + TRIDA[nazev] + ', ' + kam
                            + ' má ' + uzel['kat']))
            if 'zast' in uzel and ZAST.get(nazev) != uzel['zast']:
                out.append(('místo', nazev + ' ve třídě ' + str(ZAST.get(nazev))
                            + ', ' + kam + ' má ' + str(uzel['zast'])))
            if 'poh' in uzel and POH.get(nazev) != uzel['poh']:
                out.append(('pohár', nazev + ' v poháru ' + str(POH.get(nazev))
                            + ', ' + kam + ' má ' + str(uzel['poh'])))

    # 5. nevyvážené značky a zbylé zástupné výrazy na statické desce
    o, c = len(re.findall(r'<div', t)), len(re.findall(r'</div>', t))
    if o != c:
        out.append(('značky', 'div %d otevřených, %d zavřených' % (o, c)))
    staticka = 'renderVals() {\n    return {};' in h
    if staticka and '{{' in t:
        out.append(('zástupce', 'statická deska obsahuje {{ … }}'))
    return out, overeno[0]


def otisk(soubory):
    """Řekne, jestli jsou to tytéž desky, nad kterými byly nálezy změřené.
    Nesoulad není chyba — návrh se mění a čerstvější vývoz je v pořádku —
    ale zelený běh nad jinými deskami nesmí vypadat jako zelený běh nad
    těmi zapsanými. Posunout zápis: `--zapis <verze návrhu>`."""
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                           'otisk.json'), encoding='utf-8') as f:
        zapsano = json.load(f)
    mam = {os.path.basename(c): hashlib.sha256(open(c, 'rb').read()).hexdigest()
           for c in soubory}
    if ZAPIS:
        zapsano['desky'] = mam
        zapsano['verze'] = ZAPIS
        zapsano['zmereno'] = datetime.date.today().isoformat()
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                               'otisk.json'), 'w', encoding='utf-8') as f:
            f.write(json.dumps(zapsano, ensure_ascii=False, indent=2) + '\n')
        return 'otisk zapsán: %d desek, verze návrhu %s' % (len(mam), ZAPIS)
    if mam == zapsano['desky']:
        return 'desky souhlasí s otiskem (verze návrhu %s)' % zapsano['verze']
    jine = sorted(set(mam) ^ set(zapsano['desky'])) + sorted(
        k for k in set(mam) & set(zapsano['desky']) if mam[k] != zapsano['desky'][k])
    return ('POZOR: desky nesouhlasí s otiskem (zapsaná verze návrhu %s) — '
            'jiné: %s' % (zapsano['verze'], ', '.join(jine)))


souboru = sorted(glob.glob(os.path.join(DESKY, '*.dc.html')))
if not souboru:
    sys.exit('V ' + DESKY + ' neleží žádná *.dc.html — kontrola by prošla '
             'zeleně, aniž by cokoliv ověřila.')

print(otisk(souboru))
print()

chyb = 0
for cesta in souboru:
    n, kolik = nalezy(cesta)
    chyb += len(n)
    znak = 'OK ' if not n else '!! '
    print(znak + os.path.basename(cesta).ljust(26)
          + ('%d ověřených lodí' % kolik if kolik else 'statická deska'))
    for druh, zprava in dict.fromkeys(n):
        print('     [' + druh + '] ' + zprava)
print()
print('nálezů celkem:', chyb)
sys.exit(1 if chyb else 0)

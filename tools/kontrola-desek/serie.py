#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Průběžné pořadí seriálu ze sešitu rozhodčího.

Přepočítává pohár z `data/2026-poradi-rozhodci.json` stejnými pravidly jako
`Features/Bodovani` v API: škrty, shodné body se rozsekávají porovnáním míst
a poslední záchranou je české řazení jmen (Serie.cs). Je to modul i skript:
spuštěný vypíše pořadí po zastávce, importovaný dodá `nacti()` a `poradi()`
kontrole desek, aby čísla na deskách měla s čím se porovnat.

Pozor na dvě různá pořadí zastávek. Sešit rozhodčího nezná zrušenou
Radavskou regatu, takže jeho `zastavky[]` jsou o jednu kratší než závody
v `2026-nanecisto.json`. Zastávku proto hledej podle jména (`index_zastavky`),
nikdy podle indexu napsaného v kódu.
"""
import functools
import json
import locale
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SESIT = os.path.join(REPO, 'data', '2026-poradi-rozhodci.json')


def cesky():
    """České řazení. Bez něj by se `Č` řadilo až za `Z` a shodné body by
    padaly jinak než v API (AGENTS.md, past s ICU v Alpine) — tak radši
    spadni hned, než aby kontrola hlásila nálezy kvůli locale."""
    try:
        locale.setlocale(locale.LC_COLLATE, 'cs_CZ.UTF-8')
    except locale.Error:
        sys.exit('Chybí locale cs_CZ.UTF-8; bez něj by se jména řadila '
                 'ordinálně a pořadí by nesedělo s API.')


def nacti():
    cesky()
    with open(SESIT, encoding='utf-8') as f:
        return json.load(f)


def index_zastavky(d, nazev):
    """Kolikátá je zastávka v sešitu, od nuly. Slouží dvojmo: je to index do
    `zastavky[]` i počet zastávek, které jí předcházejí (`doKola`)."""
    return d['zavody'].index(nazev)


def skrtnute(zast, pocet):
    n = len(zast)
    k = min(pocet, max(n - 1, 0))
    idx = sorted(range(n), key=lambda i: (-zast[i]['body'], i))[:k]
    return sorted(idx)


def mista(zast, skrt):
    return sorted(z['misto'] for i, z in enumerate(zast)
                  if z.get('misto') is not None and i not in skrt)


def poradi(lode, doKola, pocetSkrtu):
    """lode: list of (jmeno, zastavky[]); vrátí [(poradi, jmeno, bodyPoSkrtu, skrtnuto)]"""
    radky = []
    for jm, zast in lode:
        z = zast[:doKola]
        sk = skrtnute(z, pocetSkrtu)
        body = sum(x['body'] for i, x in enumerate(z) if i not in sk)
        radky.append({'lod': jm, 'z': z, 'sk': sk, 'body': body, 'mista': mista(z, sk)})

    def cmp(a, b):
        if a['body'] != b['body']: return a['body'] - b['body']
        ma, mb = a['mista'], b['mista']
        for x, y in zip(ma, mb):
            if x != y: return x - y
        if len(ma) != len(mb): return len(mb) - len(ma)
        for i in range(min(len(a['z']), len(b['z'])) - 1, -1, -1):
            if i in a['sk'] or i in b['sk']: continue
            x, y = a['z'][i].get('misto'), b['z'][i].get('misto')
            if x is None or y is None: continue
            if x != y: return x - y
        # Poslední záchrana je české řazení jmen, ne ordinální (Jmena.Cesky, Serie.cs:180).
        return locale.strcoll(a['lod'], b['lod'])

    radky.sort(key=functools.cmp_to_key(cmp))
    return [(i + 1, r['lod'], r['body'], r['sk']) for i, r in enumerate(radky)]


def main(nazev='Izolepa'):
    d = nacti()
    i = index_zastavky(d, nazev)
    skrtu = d['pocetSkrtu']
    for kat, lode in d['kategorie'].items():
        pole = [(l['lod'], l['zastavky']) for l in lode]
        pred = {jm: p for p, jm, _, _ in poradi(pole, i, skrtu)}
        po = poradi(pole, i + 1, skrtu)
        print(f"=== {kat} ({len(pole)} lodí) — pohár po zastávce {nazev} "
              f"({i + 1}. zastávka), šipka proti stavu po {i} zastávkách")
        for p, jm, body, sk in po:
            posun = pred[jm] - p
            sip = f"▲{posun}" if posun > 0 else (f"▼{-posun}" if posun < 0 else "  ·")
            print(f"  {p:2d}. {jm:<18} {body:3d} b  {sip:>4}   (bylo {pred[jm]:2d}.)  škrt {sk}")
        print()


if __name__ == '__main__':
    main(*sys.argv[1:])

#!/usr/bin/env python3
"""Falešné API pro vizuální kontrolu webu.

Servíruje mock ročník ve stejných tvarech jako skutečné API, ale tváří se,
že je publikovaný. Nesahá tím na produkci, kde vymyšlená data zveřejněná
schválně nejsou.

Bodování je tu **opsané** z `Features/Bodovani/Bodovani.cs` a `Serie.cs`.
Pravda o pravidlech leží tam a hlídají ji testy; tenhle přepis existuje jen
proto, aby šly stránky vidět na stroji, kde se databáze rozjet nedá. Když se
pravidlo změní, mění se na obou místech — a rozejít se můžou jen tady.
"""
import functools
import json, os, re, sys, time, unicodedata, uuid
from email.parser import BytesParser
from email.policy import HTTP
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
from datetime import datetime as _Okamzik  # porovnání časů okna (oknoDo)

# Který ročník servírovat. Výchozí je mock; jiný se dá dát argumentem —
# kalendář ročníku bez lodí (data/2027-kalendar.json) se jinak nedá na
# webu vidět, dokud ho někdo nenahraje do databáze.
SOUBOR = sys.argv[1] if len(sys.argv) > 1 else "data/2026-nanecisto.json"
D = json.load(open(SOUBOR, encoding="utf-8"))
LODE = {l["klic"]: l for l in D["lode"]}
OSOBY = {o["klic"]: o for o in D["osoby"]}
KAT = {p["lod"]: p["kategorie"] for p in D["prihlasky"]}
# Kategorie se řadí podle série, ne abecedně — jinak Nad7m předběhne Race.
KAT_PORADI = {k["nazev"]: k["poradi"] for k in D["kategorie"]}
# Importní soubor kategorie čísluje jen pořadím, API jim dává id. Správa
# lodí přeřazuje podle čísla, takže je mock musí mít taky.
KAT_ID = {k["nazev"]: i + 1
          for i, k in enumerate(sorted(D["kategorie"], key=lambda k: k["poradi"]))}

def _nasad_den_regaty(rano=False):
    """
    Regata, která se jede **dnes** — jen na vyžádání: `DEN_REGATY=1`.

    Proč existuje: konzilium nad revizí webu (27. 11. 2026) mělo osm oborů
    a žádný neviděl den regaty. Mock je po sezóně, všechno je odjeté
    a potvrzené, takže řádek přihlášky s nepotvrzenou lodí, upravitelný
    zápis, nepodepsané výsledky ani cíl v běhu nebylo na čem změřit —
    a co se o nich tvrdilo, bylo z kódu. Závěr z toho udělal první podmínku
    stavby (`docs/konzilium/revize-webu/ZAVER.md`, oddíl *V jakém pořadí*).

    Proč přepínač, a ne napořád: stav „po sezóně" je druhý, který se má dát
    vidět, a oba naráz v jednom ročníku neexistují.

    Proč nová regata, a ne přepsaná stávající: odjetých musí zůstat sedm,
    jinak se hne průběžné pořadí, a zrušená musí zůstat zrušená — je na ní
    vidět, jestli se počítá do „z osmi".

    Časy se počítají od chvíle spuštění, takže stav vydrží, jak dlouho
    mock běží: první rozjížďka je podepsaná a venku, druhá dojetá
    a nepodepsaná, třetí se jede a čtvrtá je teprve naplánovaná.
    """
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo

    ted = datetime.now(ZoneInfo("Europe/Prague")).replace(microsecond=0)

    def za(minut):
        return (ted + timedelta(minutes=minut)).isoformat()

    lode = [p["lod"] for p in D["prihlasky"]][:12]
    # Osm lodí prošlo prezencí, tři jsou přihlášené a k prezenci nepřišly —
    # to je řádek, který se u stolu registrace hledá. Dvanáctou doplní
    # požadavek z webu níž: vypsaná regata je první, na kterou míří.
    potvrzene, cekajici = lode[:8], lode[8:11]
    ucasti = [{"lod": l, "kormidelnik": LODE[l]["majitel"], "posadka": None,
               "stav": "Potvrzena", "zaplaceno": i != 5}
              for i, l in enumerate(potvrzene)]
    ucasti += [{"lod": l, "kormidelnik": LODE[l]["majitel"], "posadka": None,
                "stav": "Prihlasena", "zaplaceno": i == 0}
               for i, l in enumerate(cekajici)]

    def dojezdy(start, kolik, po_kolika=4):
        return [{"lod": l, "poradiVCili": i + 1,
                 "dojezdV": za(start + 30 + i * po_kolika),
                 "casSekundy": (30 + i * po_kolika) * 60}
                for i, l in enumerate(potvrzene[:kolik])]

    rozjizdky = [
        {"cislo": 1, "startV": za(-170), "konecV": za(-105), "stav": "Dokoncena",
         "doSerie": True, "stavVysledku": "Potvrzeno", "publikovano": True,
         "vysledky": dojezdy(-170, 7) + [{"lod": potvrzene[7], "kod": "Dnf"}]},
        {"cislo": 2, "startV": za(-95), "konecV": za(-30), "stav": "Dokoncena",
         "doSerie": True, "stavVysledku": "Navrzeno", "publikovano": False,
         "vysledky": dojezdy(-95, 8),
         # Protest podaný posádkou z telefonu (11. 12. 2026): formulář
         # rozhodnutí ukáže tyhle dvě lodě nahoře, ostatní pod rozbalovačem.
         "podani": [{"id": 1, "protestujici": potvrzene[2], "proti": [potvrzene[0]],
                     "popis": "ZPJ 10 u návětrné značky", "podanoV": za(-20),
                     # Vytlačili ji od bóje a uhnula (R13): žádá zproštění.
                     "zadaZprosteni": True}]},
        # Jede se: start před čtvrthodinou, časomíra běží a v cíli jsou
        # zatím dvě lodě.
        {"cislo": 3, "startV": za(-45), "konecV": None, "stav": "Probiha",
         "doSerie": True, "stavVysledku": "Navrzeno", "publikovano": False,
         "vysledky": dojezdy(-45, 2, po_kolika=5)},
        {"cislo": 4, "startV": za(90), "konecV": None, "stav": "Planovana",
         "doSerie": True, "stavVysledku": "Navrzeno", "publikovano": False,
         "vysledky": []},
    ]
    # `RANO_REGATY=1`: táž regata ráno před rozpravou — nic nevyjelo, tři
    # lodě čekají na prezenci. Je na ní vidět Den regaty od prvního kroku
    # (`web/lib/den-regaty.ts`), dokud se nestartuje.
    if rano:
        rozjizdky = [
            {"cislo": c, "startV": None, "konecV": None, "stav": "Planovana",
             "doSerie": True, "stavVysledku": "Navrzeno", "publikovano": False,
             "vysledky": []}
            for c in (1, 2, 3)]
    D["zavody"].append({
        "slug": "zkusebni-regata", "nazev": "Zkušební regata",
        "poradatel": D["zavody"][0]["poradatel"],
        "datum": ted.date().isoformat(), "datumKonce": None, "typ": "okruhový",
        "poradi": max(z["poradi"] for z in D["zavody"]) + 1, "pocetSkrtu": 0,
        "vyhodnoceni": "Oboje", "koeficientDoSerie": 1.0, "posunDoSerie": 0,
        "stav": "Vypsany", "publikovano": False,
        "ucasti": ucasti, "rozjizdky": rozjizdky,
    })


# `KONEC_DNE` stojí na zkušební regatě, takže ji zapíná taky — viz
# `_nasad_konec_dne`.
if os.environ.get("DEN_REGATY") or os.environ.get("KONEC_DNE"):
    _nasad_den_regaty()
elif os.environ.get("RANO_REGATY"):
    _nasad_den_regaty(rano=True)

# Mock vznikl před workflow výsledků a o stavu zápisu neví. Doplní se
# stejně, jako to dělá import: čísla ze sešitu rozhodčího jsou potvrzená
# a veřejná, ne návrh.
for _z in D["zavody"]:
    for _r in _z["rozjizdky"]:
        _r.setdefault("stavVysledku", "Potvrzeno")
        _r.setdefault("publikovano", True)
    # Mock zná jen kola poháru; akce se zakládají v kalendáři.
    _z.setdefault("druh", "Pohar")
    # Nasazený ročník se tváří jako publikovaný — tak ho vydávají i veřejné
    # cesty mocku. V souboru je `publikovano: false`, protože se nahrává
    # nepublikovaný (`gen-mock.py --publikovat`), jenže uvnitř mocku by
    # nepublikovaná regata znamenala, že správa tvrdí opak veřejného webu.
    # Nově **založená** regata zůstává nepublikovaná, a to je na ní vidět.
    _z["publikovano"] = True
    # Účast z mocku je ze sešitu rozhodčího, tedy potvrzená — jako po migraci.
    for _u in _z["ucasti"]:
        _u.setdefault("stav", "Potvrzena")


# <b>Uznání výsledků za celou regatu</b> (konzilium 4. 12. 2026). Opsané
# z `Features/Zavody/Uznani.cs` a `UznaniSprava.cs` v rozsahu, který web
# potřebuje vidět — pravda je v C# a hlídají ji testy.
#
# Jak mezi stavy přepínat (README, oddíl Web):
# - **uznáno**: všechny odjeté regaty jsou uznané, jako po migraci;
# - **v opravě**: Izolepa má uznání vzaté zpět a 2. rozjížďku otevřenou
#   rozhodnutím protestu;
# - **nejde uznat**: `DEN_REGATY=1` — Zkušební regata, třetí rozjížďka se jede;
# - **jde uznat, lhůta běží**: `UZNANI_LHUTA=1` — Zkušební regata dojetá,
#   poslední loď před dvaceti minutami;
# - **druhé klepnutí**: z „jde uznat" klepnutím na „Uznat výsledky regaty".
# Uznání, vzetí zpět a rozhodnutí protestu jdou v mocku i proklikat; stav
# drží, dokud mock běží.
from copy import deepcopy as _hluboka
from datetime import datetime as _Dt, timedelta as _Td, timezone as _Tz

PUSH_UZNANI = []   # co by odešlo do telefonů — jen pro kontrolu ručně
RECIT_UZNANI = "Regata je uznaná. Nejdřív vezmi uznání zpět."


def _utc(text):
    return _Dt.fromisoformat(text.replace("Z", "+00:00"))


def _iso_utc(kdy):
    return kdy.astimezone(_Tz.utc).isoformat().replace("+00:00", "Z")


def _nasad_uznani():
    for z in D["zavody"]:
        if z.get("stav") != "Odjety" or z.get("druh") != "Pohar":
            continue
        # Uznáno večer v den regaty (posledního dne), v 16:41 pražského času.
        den = z.get("datumKonce") or z["datum"]
        kdy = f"{den}T14:41:00Z"
        z["uznani"] = {"uznanoV": kdy, "uznal": "Miloš Zvonař", "snimekV": kdy,
                       "snimek": _hluboka(z["rozjizdky"]), "vzatoZpetV": None,
                       "duvodVzetiZpet": None, "lhutaZkracenaDo": None, "lhutaDuvod": None,
                       "historie": [{"udalost": "Zavedeni", "kdy": kdy, "kdo": None,
                                     "duvod": "Převzato při zavedení uznání."}]}
        for r in z["rozjizdky"]:
            r.setdefault("revize", 0)

    # V opravě: Izolepa, den po regatě vzato zpět kvůli protestu.
    iz = next((z for z in D["zavody"] if z["slug"] == "izolepa" and z.get("uznani")), None)
    if iz and len(iz["rozjizdky"]) >= 2:
        u = iz["uznani"]
        u["uznanoV"] = None
        u["uznal"] = None
        u["vzatoZpetV"] = f'{(_utc(iz["datum"] + "T00:00:00Z") + _Td(days=1)).date()}T08:14:00Z'
        u["duvodVzetiZpet"] = "Protest Rybák proti Kotvě, rozhodnuto v neděli."
        u["historie"].append({"udalost": "VzatoZpet", "kdy": u["vzatoZpetV"], "kdo": "Miloš Zvonař",
                              "duvod": u["duvodVzetiZpet"]})
        r2 = iz["rozjizdky"][1]
        r2["stavVysledku"] = "KRevizi"
        r2["duvodRevize"] = "Rozhodnutí protestu."
        r2["revizePriVraceni"] = r2.get("revize", 0)
        r2["revize"] = r2.get("revize", 0) + 1   # opravený zápis už je uložený


def _nasad_lhutu():
    """`UZNANI_LHUTA=1`: Zkušební regata dojetá, lhůta běží — „jde uznat"."""
    z = next((z for z in D["zavody"] if z["slug"] == "zkusebni-regata"), None)
    if not z:
        return
    ted = _Dt.now(_Tz.utc).replace(microsecond=0)
    z["stav"] = "Odjety"
    z["rozjizdky"] = [r for r in z["rozjizdky"] if r["stav"] != "Planovana"]
    for r in z["rozjizdky"]:
        if r["stav"] == "Probiha":
            r["stav"] = "Dokoncena"
            r["konecV"] = _iso_utc(ted - _Td(minutes=15))
            for i, v in enumerate(r["vysledky"]):
                v["dojezdV"] = _iso_utc(ted - _Td(minutes=20 + 3 * (len(r["vysledky"]) - i)))
            r["vysledky"][-1]["dojezdV"] = _iso_utc(ted - _Td(minutes=20))
        if r["stavVysledku"] == "Navrzeno":
            r["stavVysledku"] = "Schvaleno"   # zamčeno koncem dne od rozhodčího
        r.setdefault("predbezneVyvesenoV", _iso_utc(ted - _Td(minutes=60)))
        r.setdefault("revize", 1)
        r.setdefault("revizePriVyveseni", r["revize"])
    # Po vyvěšení se 2. rozjížďka změnila — souhrn to musí říct.
    if len(z["rozjizdky"]) >= 2:
        z["rozjizdky"][1]["revize"] += 1
        z["rozjizdky"][1]["duvodRevize"] = "Kotva DSQ po protestu."
        # Rozhodnutí protestu v agendě a kladívko na kartě (ZAVER, bod 3).
        v = z["rozjizdky"][1]["vysledky"][1]
        v.update({"poradiVCili": None, "kod": "Dsq", "protestPravidlo": "ZPJ 31",
                  "protestZapsanoV": _iso_utc(ted - _Td(minutes=10))})


_nasad_uznani()
if os.environ.get("UZNANI_LHUTA"):
    if not any(z["slug"] == "zkusebni-regata" for z in D["zavody"]):
        _nasad_den_regaty()
        for _r in D["zavody"][-1]["rozjizdky"]:
            _r.setdefault("stavVysledku", "Potvrzeno")
            _r.setdefault("publikovano", True)
        D["zavody"][-1]["druh"] = "Pohar"
        D["zavody"][-1]["publikovano"] = True
    _nasad_lhutu()


def uznana(z):
    return bool((z.get("uznani") or {}).get("uznanoV"))


def rozjizdky_pro_body(z):
    """Ze snímku, když ho regata má — jako `ZavodEndpoints` a pořadí v API."""
    u = z.get("uznani")
    return u["snimek"] if u and u.get("snimek") is not None else z["rozjizdky"]


def opravuje(z):
    u = z.get("uznani")
    if not u or uznana(z) or u.get("snimek") is None:
        return []
    ve_snimku = {r["cislo"]: r.get("revize", 0) for r in u["snimek"]}
    return sorted(r["cislo"] for r in z["rozjizdky"]
                  if r.get("stavVysledku") != "Eliminovano"
                  and (r.get("stavVysledku") in ("Navrzeno", "KRevizi")
                       or ve_snimku.get(r["cislo"]) != r.get("revize", 0)))


def uznani_verejne(z):
    u = z.get("uznani")
    if not u:
        return None
    if uznana(z):
        return {"uznano": True, "uznanoV": u["uznanoV"], "uznal": u["uznal"], "vzatoZpetV": None,
                "duvodVzetiZpet": None, "opravuje": [], "platiUznaneZ": u["snimekV"], "zeSnimku": True}
    return {"uznano": False, "uznanoV": None, "uznal": None, "vzatoZpetV": u.get("vzatoZpetV"),
            "duvodVzetiZpet": u.get("duvodVzetiZpet"), "opravuje": opravuje(z),
            "platiUznaneZ": u.get("snimekV"), "zeSnimku": u.get("snimek") is not None}


def _cas_praha(iso):
    from zoneinfo import ZoneInfo
    return _utc(iso).astimezone(ZoneInfo("Europe/Prague")).strftime("%H:%M")


def lhuta_regaty(z, ted):
    """(základ, do, uplynula, zkrácená, fixovaná) — `Uznani.Lhuta`."""
    platne = [r for r in z["rozjizdky"] if r.get("stavVysledku") != "Eliminovano"]
    dojezdy = [_utc(v["dojezdV"]) for r in platne for v in r.get("vysledky", []) if v.get("dojezdV")]
    zaklad = max(dojezdy) if dojezdy else None
    u = z.get("uznani") or {}
    if u.get("fixovanaDo", "nic") != "nic":
        do = _utc(u["fixovanaDo"]) if u["fixovanaDo"] else None
        return zaklad, do, do is None or ted >= do, False, True
    if zaklad is None:
        return None, None, True, False, False
    do = zaklad + _Td(hours=2)
    zkraceno = False
    if u.get("lhutaZkracenaDo") and u.get("lhutaZaklad") == _iso_utc(zaklad):
        z_do = _utc(u["lhutaZkracenaDo"])
        if z_do < do:
            do, zkraceno = z_do, True
    return zaklad, do, ted >= do, zkraceno, False


def podminky_uznani(z, ted, s_zkracenim=False):
    p = []
    if uznana(z):
        p.append({"kod": "uznana", "splnena": False, "veta": "Regata je už uznaná.",
                  "detail": "Kdo chce cokoliv opravit, vezme nejdřív uznání zpět.", "zkratitJde": False})
    from zoneinfo import ZoneInfo
    dnes = ted.astimezone(ZoneInfo("Europe/Prague")).date().isoformat()
    skoncila = z.get("stav") == "Odjety" or dnes > (z.get("datumKonce") or z["datum"])
    p.append({"kod": "skoncila", "splnena": skoncila,
              "veta": "Regata skončila." if skoncila else "Regata ještě neskončila.",
              "detail": None if skoncila else "Ukončí ji „Jedeme do přístavu“ s volbou „regata končí“.",
              "zkratitJde": False})
    platne = sorted((r for r in z["rozjizdky"] if r.get("stavVysledku") != "Eliminovano"),
                    key=lambda r: r["cislo"])
    jede = False
    for r in platne:
        if r["stav"] == "Probiha":
            jede = True
            p.append({"kod": "jede", "splnena": False, "veta": f'{r["cislo"]}. rozjížďka se ještě jede.',
                      "rozjizdka": r["cislo"], "zkratitJde": False,
                      "detail": f'Dojelo {sum(1 for v in r["vysledky"] if v.get("poradiVCili"))} lodí.'})
        elif r["stav"] == "Planovana":
            jede = True
            p.append({"kod": "jede", "splnena": False, "veta": f'{r["cislo"]}. rozjížďka je ohlášená a nejela.',
                      "detail": "Odjeď ji, nebo ji zruš.", "rozjizdka": r["cislo"], "zkratitJde": False})
    if not jede:
        p.append({"kod": "jede", "splnena": True, "veta": "Nic se nejede.", "zkratitJde": False})
    dojete = [r for r in platne if r["stav"] == "Dokoncena"]
    ok = any(v.get("poradiVCili") or v.get("dojezdV") for r in dojete for v in r["vysledky"])
    p.append({"kod": "vysledek", "splnena": ok, "zkratitJde": False,
              "veta": (f"{len(dojete)} rozjížďky dojeté." if 2 <= len(dojete) <= 4 else
                       "1 rozjížďka dojetá." if len(dojete) == 1 else f"{len(dojete)} rozjížděk dojetých.")
              if ok else "Žádná rozjížďka nemá loď v cíli."})
    for r in platne:
        if r.get("stavVysledku") == "KRevizi" and r.get("revizePriVraceni") is not None \
                and r.get("revize", 0) <= r["revizePriVraceni"]:
            p.append({"kod": "revize", "splnena": False, "veta": f'{r["cislo"]}. rozjížďka je vrácená k opravě.',
                      "detail": "Od vrácení ji nikdo neuložil.", "rozjizdka": r["cislo"], "zkratitJde": False})
    _, do, uplynula, zkracena, _ = lhuta_regaty(z, ted)
    if not protesty_zapnute(z):
        # Bez protestů podmínka lhůty vůbec není (`Uznani.Podminky`).
        pass
    elif uplynula:
        p.append({"kod": "lhuta", "splnena": True, "zkratitJde": False,
                  "veta": "Protestní lhůta se nepočítá — žádná loď nemá čas dojezdu." if do is None
                  else (f"Protestní lhůta zkrácená, skončila v {_cas_praha(_iso_utc(do))}." if zkracena
                        else f"Protestní lhůta uplynula v {_cas_praha(_iso_utc(do))}.")})
    elif s_zkracenim:
        p.append({"kod": "lhuta", "splnena": True, "zkratitJde": True,
                  "veta": f"Protestní lhůta běží do {_cas_praha(_iso_utc(do))} — zkrátí se na teď."})
    else:
        zbyva = int((do - ted).total_seconds() // 60) + 1
        p.append({"kod": "lhuta", "splnena": False, "zkratitJde": True,
                  "veta": f"Protestní lhůta běží do {_cas_praha(_iso_utc(do))}.",
                  "detail": f"Zbývá {zbyva // 60} h {zbyva % 60} min. Zkrátit jde v témž kroku jako uznání."
                  if zbyva >= 60 else f"Zbývá {zbyva} min. Zkrátit jde v témž kroku jako uznání."})
    for x in p:
        x.setdefault("detail", None)
        x.setdefault("rozjizdka", None)
    return p


def uznani_sprava(z):
    ted = _Dt.now(_Tz.utc)
    u = z.get("uznani") or {}
    podminky = podminky_uznani(z, ted)
    zaklad, do, uplynula, zkracena, fixovana = lhuta_regaty(z, ted)
    nesplnene = [x for x in podminky if not x["splnena"]]
    oprav = opravuje(z)
    from zoneinfo import ZoneInfo
    return {
        "zavod": z["slug"], "zavodNazev": z["nazev"], "uznano": uznana(z),
        "uznanoV": u.get("uznanoV"), "uznal": u.get("uznal"), "snimekV": u.get("snimekV"),
        "smiUznat": smi_ted("Rozhodci") or (bool(z.get("poradatelUznava")) and smi_ted("Organizator", z["slug"])),
        "jdeUznat": not nesplnene,
        "jdeUznatSeZkracenim": bool(nesplnene) and all(x["zkratitJde"] for x in nesplnene),
        "podminky": podminky,
        "protestyZapnute": protesty_zapnute(z),
        "lhuta": {"zaklad": _iso_utc(zaklad) if zaklad else None,
                  "do": _iso_utc(do) if do and protesty_zapnute(z) else None,
                  "uplynula": uplynula or not protesty_zapnute(z), "zkracena": zkracena and protesty_zapnute(z),
                  "fixovana": fixovana,
                  "zkraceniNeplati": None,
                  "duvodZkraceni": u.get("lhutaDuvod") if u.get("lhutaZkracenaDo") else None,
                  "zkratil": "Miloš Zvonař" if u.get("lhutaZkracenaDo") else None},
        "souhrn": {
            "pocitanych": sum(1 for r in z["rozjizdky"] if r.get("stavVysledku") != "Eliminovano"),
            "zrusenych": sum(1 for r in z["rozjizdky"] if r.get("stavVysledku") == "Eliminovano"),
            "lodi": sum(1 for x in z["ucasti"] if x["stav"] in ("Prihlasena", "Potvrzena", "Vyloucena")),
            "kategorii": len({KAT[x["lod"]] for x in z["ucasti"]
                              if x["stav"] in ("Prihlasena", "Potvrzena", "Vyloucena")}),
            "konecDneDal": None,
            "rozjizdky": [{"cislo": r["cislo"], "stav": r["stav"], "stavVysledku": r["stavVysledku"],
                           "doSerie": r["doSerie"], "zrusena": r["stavVysledku"] == "Eliminovano",
                           "duvodZruseni": r.get("duvodZruseni"),
                           "predbezneVyvesenoV": r.get("predbezneVyvesenoV"),
                           "zmenenoPoVyveseni": r.get("revizePriVyveseni") is not None
                           and r.get("revize", 0) > r["revizePriVyveseni"],
                           "duvodRevize": r.get("duvodRevize"), "opravuje": r["cislo"] in oprav,
                           "pocetVysledku": len(r["vysledky"])}
                          for r in sorted(z["rozjizdky"], key=lambda r: r["cislo"])]},
        "otisk": [{"cislo": r["cislo"], "revize": r.get("revize", 0)}
                  for r in sorted(z["rozjizdky"], key=lambda r: r["cislo"])],
        "predvyplnenyDuvod": "Protesty projednané. V "
                             f'{ted.astimezone(ZoneInfo("Europe/Prague")).strftime("%H:%M")}'
                             " po výzvě v klubovně se nikdo další nepřihlásil.",
        "historie": u.get("historie", []),
        "vzatoZpetV": None if uznana(z) else u.get("vzatoZpetV"),
        "duvodVzetiZpet": None if uznana(z) else u.get("duvodVzetiZpet"),
        "opravuje": oprav,
        "poznamka": None if uznana(z) else z.get("poznamkaUznani"),
    }

# Snímek druhého zapisovatele u poslední odjeté regaty: dvě lodě prohozené
# a jedna, kterou jeden z nich nemá. Přesně ty dva případy, které plán
# u porovnání jmenuje.
def zavod_zkousky():
    """
    Zastávka, na které stojí zkouška ovládání: odjetá, s rozjížďkami a
    <b>s nejdelším seznamem lodí</b>. Na tempo v C5 je potřeba dlouhý
    seznam a na C7 druhý zapisovatel — obojí musí sedět na jedné regatě,
    jinak se tempo měří jinde, než kde je připravený konflikt.
    """
    odjete = [z for z in D["zavody"] if z["stav"] == "Odjety" and z["rozjizdky"]]
    return max(odjete, key=lambda z: len(z["ucasti"]), default=None)


def _nasad_druhy_snimek():
    z = zavod_zkousky()
    if not z:
        return
    r = z["rozjizdky"][0]
    poradi = sorted((v for v in r["vysledky"] if v.get("poradiVCili")),
                    key=lambda v: v["poradiVCili"])
    if len(poradi) < 4:
        return

    jina = [v["lod"] for v in poradi]
    jina[1], jina[2] = jina[2], jina[1]
    jina.pop()

    r["navrhy"] = [{
        "uzivatelId": DRUHY_ZAPISOVATEL["id"], "kdo": DRUHY_ZAPISOVATEL["zobrazovane"],
        "zapsanoV": "2026-09-19T14:32:00Z",
        "radky": [{"prihlaskaId": PRIHLASKA_ID[lod], "poradiVCili": i + 1, "kod": None}
                  for i, lod in enumerate(jina)],
    }]


# Jeden požadavek z webu, ať je ve správě vidět fronta: na vypsanou
# zastávku, a když žádná není, na poslední odjetou.
_otevrene = [z for z in D["zavody"] if z.get("stav") in ("Vypsany", "Odjety")]
_otevrene.sort(key=lambda z: (z.get("stav") != "Vypsany", -z["poradi"]))
if _otevrene:
    _z = _otevrene[0]
    _volna = next((p["lod"] for p in D["prihlasky"]
                   if all(u["lod"] != p["lod"] for u in _z["ucasti"])), None)
    if _volna:
        _z["ucasti"].append({"lod": _volna, "kormidelnik": None, "posadka": None, "stav": "Pozadavek"})
    # <b>Online přihlášky z účtu kapitána</b> (prezence, 12. 12. 2026): od
    # 5. 12. jde přihláška z webu jen z účtu a se souhlasem. Dvě takové, ať
    # je vidět „Zapsat 2 prověřené" a osa, na které souhlas i kapitán jsou
    # hotové samy a u stolu zbývá zapsat, příjezd, startovné a telefon.
    # Vazba kapitána se k nim přidá u `_nasad_vazby` (ONLINE_KAPITANI).
    _volne = [p["lod"] for p in D["prihlasky"]
              if all(u["lod"] != p["lod"] for u in _z["ucasti"])][:2]
    for _i, _lod in enumerate(_volne):
        _z["ucasti"].append({
            "lod": _lod, "kormidelnik": LODE[_lod]["majitel"], "posadka": None, "stav": "Pozadavek",
            "kapitan": None, "email": f"kapitan{_i + 1}@example.test", "telefon": "+420 777 000 00" + str(_i),
            "podanoV": "2026-12-05T18:20:00+00:00", "souhlasV": "2026-12-05T18:20:00+00:00",
            "zUctu": True, "onlineKapitan": True,
            # Profil lodi (PL6): druhou poslal účet, který u lodi není
            # a napsal, že ji koupil (PL1-8, jednotná přihláška).
            "znak": "bílý trup, modrý pruh" if _i == 0 else None, "prihlasujeJiny": _i == 1,
            "zmenaKapitana": "Koupe" if _i == 1 else None, "druh": "Vlastni"})

# Posádka na regatu jménem a jeden konflikt rolí (krok 4, 10. 12. 2026):
# u první přihlášené lodi regaty dne dva hosté, z nichž jeden je na téže
# regatě kapitánem jiné lodi. Ať jde kartu přihlášek ukázat i s volbou.
_dnes = [z for z in D["zavody"] if z.get("stav") == "Vypsany"]
if _dnes:
    _zd = min(_dnes, key=lambda z: z["poradi"])
    _pr = [u for u in _zd["ucasti"] if u.get("stav") in ("Prihlasena", "Potvrzena")]
    if len(_pr) >= 2:
        _pr[0]["pocetOsob"] = 3
        _pr[0]["clenove"] = [
            {"id": 9001, "jmeno": "Jarda Host", "puvod": "QrNaRegatu", "maUcet": True},
            {"id": 9002, "jmeno": "Tomáš Kapitán", "puvod": "Prihlaska", "maUcet": True,
             "kapitanLodi": _pr[1]["lod"]},
        ]



def jmeno(klic):
    o = OSOBY[klic]
    # Půjčovna nemá příjmení — bez ořezu by za názvem visela mezera.
    return f'{o["jmeno"]} {o["prijmeni"]}'.strip()


def body_rozjizdky(vysledky, prihlaseno=None):
    """Body v jedné rozjížďce uvnitř jedné kategorie. Vítěz má 1.

    Kódy podle ZPJ A5.2 jako v API: přihlášených do závodu + 1, všechny
    stejně; RDG hned za posledním dokončivším.

    **ZFP je výjimka** (nález R14, 28. 10. 2026): bodový trest se podle
    ZPJ 44.3(c) k dosaženému pořadí **přičítá**, loď tedy dokončila a
    zabírá své místo. Opsané z `Bodovani.BodyRozjizdky`; pravda je tam.
    """
    dokoncily = sorted(
        (v for v in vysledky
         if v.get("kod") in (None, "", "Zfp") and v.get("poradiVCili") is not None),
        key=lambda v: v["poradiVCili"])
    body = {v["lod"]: i + 1 for i, v in enumerate(dokoncily)}
    za_trest = (prihlaseno if prihlaseno is not None else len(vysledky)) + 1
    for v in vysledky:
        if not v.get("kod"):
            continue
        if v["kod"] == "Zfp":
            # 20 % z bodů za nedokončila, 0,5 nahoru, a nikdy hůř než
            # nedokončila (ZPJ 44.3(c)).
            trest = int(za_trest * 0.2 + 0.5)
            body[v["lod"]] = min(body.get(v["lod"], za_trest) + trest, za_trest)
        else:
            body[v["lod"]] = len(dokoncily) + 1 if v["kod"] == "Rdg" else za_trest
    return body


def nelze_skrtnout(kod):
    """Kód, který se nesmí vyškrtnout — ZPJ 90.3(b). Opsané z `Bodovani`."""
    return kod == "Dne"


# Velitelský čas: kdo velí startu které regaty, a doklad o předávání
# (nález R19, rozhodnuto 28. 10. 2026). Řada záznamů, ne přepisovaný
# sloupec — po převzetí musí zůstat doklad. Žije v paměti procesu.
VELITELE = {}


def veleni_dto(slug, ja=None):
    """Kdo velí a doklad o předávání — opsané z `VeleniSprava.PohledAsync`."""
    rada = list(reversed(VELITELE.get(slug, [])))
    ted = next((v for v in rada if v["doV"] is None), None)
    return {"uzivatelId": ted and ted["id"], "jmeno": ted and ted["jmeno"],
            "odV": ted and ted["odV"],
            "jsemTo": bool(ted and ja and ted["id"] == ja["id"]),
            "historie": [{"kdo": v["jmeno"], "odV": v["odV"], "doV": v["doV"],
                          "prevzal": v["prevzal"]} for v in rada]}


# Zaškrtnutí pomocníci (K8): komu se u které regaty otevře cíl. Jen pro
# návrh ukončení (CI5) — zaškrtávání samo mock nemodeluje.
POMOCNICI = {"jana@priklad.cz": {"zkusebni-regata"}}


def jen_pomocnik(slug):
    """Je ten, kdo se ptá, u téhle regaty jen pomocník?"""
    ja = KDO_JSEM[0]
    return bool(ja and slug in POMOCNICI.get(ja["email"], ())
                and not smi_ted("Organizator", slug) and not smi_ted("Rozhodci"))


JEN_NAVRH = "Rozjížďku ukončuje ten, kdo velí. Jako pomocník můžeš ukončení navrhnout."


def ukonceni_dto(z, r):
    """Kdo smí ukončit a jestli leží návrh — opsané z `NavrhUkonceniSprava`."""
    ja, v, n = KDO_JSEM[0], velitel_ted(z["slug"]), r.get("navrhUkonceni")
    velim = bool(v and ja and v["id"] == ja["id"])
    smi = not jen_pomocnik(z["slug"]) or velim
    return {"smiUkoncit": smi, "rozhoduje": v and v["jmeno"],
            "rozhodujesTy": smi and (v is None or velim),
            "navrh": {"kdo": n["kdo"], "navrzenoV": n["navrzenoV"], "zatimNe": n["zatimNe"],
                      "muj": bool(ja and n["id"] == ja["id"])}
            if n and not r.get("konecV") else None}


def velitel_ted(slug):
    """Kdo velí teď, nebo `None`. Opsané z `VeleniSprava.NajdiAsync`."""
    return next((v for v in reversed(VELITELE.get(slug, [])) if v["doV"] is None), None)


# Stavy účasti, se kterými je loď přihlášená do závodu — jako v API.
PRIHLASENA = {"Prihlasena", "Potvrzena", "Nedostavila", "Vyloucena"}


# Vývěska, kterou pořadatel naplní za běhu. Mock ji drží v paměti: po
# restartu zbydou jen ty pevné, aby bylo na tabuli pořád co ukázat.
VYVESKA = {}
# Čísla vydaných zpráv. <b>Počítadlo, ne čas:</b> `int(ted * 1000) % 1000000`
# dalo dvěma zprávám vydaným v téže milisekundě totéž číslo, React pak
# hlásil dva potomky se stejným klíčem a vývěska o jednu zprávu přijít
# mohla. V API je to identita z databáze (nalezeno 27. 10. 2026).
# Pevné zprávy v `zpravy_regaty` mají 1 až 3, tohle navazuje za nimi.
ZPRAVA_ID = [3]


def zpravy_regaty(slug):
    """Vývěska regaty, jak ji vydal pořadatel.

    Mock drží pevnou sadu, ať je na tabuli vidět každý druh: oznámení
    o rozpravě, změna programu a výstraha. Časy jsou relativní k teď,
    aby zprávy nevypadaly po půlnoci jako včerejší.
    """
    import time

    ted = time.time()
    vydane = VYVESKA.get(slug, [])
    return vydane + [
        {"id": 3, "text": "Přechod bouřky — lodě zůstávají na břehu, čekáme na pokyn.",
         "druh": "Vystraha", "vydanoV": cas_iso(ted - 8 * 60),
         "platiDo": cas_iso(ted + 2 * 3600), "stazenoV": None},
        {"id": 2, "text": "Start první rozjížďky se odkládá o 45 minut.",
         "druh": "Program", "vydanoV": cas_iso(ted - 35 * 60),
         "platiDo": None, "stazenoV": None},
        {"id": 1, "text": "Rozprava v 9:00 u klubovny, startovní procedura v 10:25.",
         "druh": "Informace", "vydanoV": cas_iso(ted - 3 * 3600),
         "platiDo": None, "stazenoV": None},
    ]


def telefonu_lodi(lod):
    """Kolik telefonů loď sleduje.

    Deterministicky z názvu: každá sedmá loď nemá žádný (to je ten případ,
    kvůli kterému se údaj vůbec ukazuje), každá pátá má dva.
    """
    h = sum(ord(z) for z in lod)
    if h % 7 == 0:
        return 0
    return 2 if h % 5 == 0 else 1


def baterie_lodi(lod):
    """Stav baterie těch telefonů, v procentech.

    Deterministicky z názvu, ať je na tabuli vidět celá škála: plná,
    poloprázdná, kriticky vybitá i telefon, který stav nehlásí (None) —
    to je případ starší appky a nesmí vypadat jako plná baterie.
    """
    h = sum(ord(z) for z in lod)
    stavy = [None, 12, 34, 58, 77, 96]
    ven = [stavy[(h + i * 3) % len(stavy)] for i in range(telefonu_lodi(lod))]

    # Co doopravdy přišlo z appky, přebíjí vymyšlené — jinak by se cesta
    # „telefon → server → tabule" na mocku nedala projet.
    lod_id = PRIHLASKA_ID.get(lod)
    skutecne = [k["baterieProcent"] for k in KLICE.values()
                if k.get("lodId") == lod_id and k.get("baterieProcent") is not None]
    for i, procent in enumerate(skutecne[:len(ven)]):
        ven[i] = procent
    return ven


def prihlaseno_do_zavodu(z, rozjizdky):
    """Počet lodí přihlášených do závodu po kategoriích (účasti ∪ výsledky)."""
    lode = {(KAT[u["lod"]], u["lod"]) for u in z.get("ucasti", [])
            if u.get("stav", "Potvrzena") in PRIHLASENA}
    lode |= {(KAT[v["lod"]], v["lod"]) for r in rozjizdky for v in r["vysledky"]}
    pocty = {}
    for kategorie, _ in lode:
        pocty[kategorie] = pocty.get(kategorie, 0) + 1
    return pocty


def vysledky_zavodu(rozjizdky, pocet_skrtu=0, prihlaseno_zvenku=None, napric=False):
    """Výsledek závodu po kategoriích: součet bodů se škrty a pořadí.

    S `napric` je celé pole jedna kategorie — celkové pořadí regaty, jako
    v `ZavodEndpoints`. Kategorie lodi se do výstupu vrací k zobrazení."""
    kat = (lambda lod: "") if napric else (lambda lod: KAT[lod])
    lode = {}
    prihlaseno = {}
    for kategorie, lod in {(kat(v["lod"]), v["lod"]) for r in rozjizdky for v in r["vysledky"]}:
        prihlaseno[kategorie] = prihlaseno.get(kategorie, 0) + 1
    for kategorie, pocet in (prihlaseno_zvenku or {}).items():
        prihlaseno[kategorie] = max(pocet, prihlaseno.get(kategorie, 0))
    for r in rozjizdky:
        for kategorie in {kat(v["lod"]) for v in r["vysledky"]}:
            vysledky = [v for v in r["vysledky"] if kat(v["lod"]) == kategorie]
            kody = {v["lod"]: v.get("kod") for v in vysledky}
            for lod, body in body_rozjizdky(vysledky, prihlaseno[kategorie]).items():
                lode.setdefault(lod, (kategorie, []))[1].append(
                    {"cislo": r["cislo"], "body": body, "skrtnuto": False,
                     # Kód si nese jen škrt níž, do odpovědi nejde.
                     "_kod": kody.get(lod)})

    spocteno = []
    for lod, (kategorie, body) in lode.items():
        skrtnout = min(pocet_skrtu, max(len(body) - 1, 0))
        # Nevylučitelná diskvalifikace se neškrtá (ZPJ 90.3(b), nález K1).
        lze = [b for b in body if not nelze_skrtnout(b.get("_kod"))]
        for b in sorted(lze, key=lambda b: (-b["body"], b["cislo"]))[:skrtnout]:
            b["skrtnuto"] = True
        zbylo = [b["body"] for b in body if not b["skrtnuto"]]
        spocteno.append({"lod": lod, "kategorie": kategorie, "body": sum(zbylo),
                         "poradi": 0,
                         "rozjizdky": [{k: v for k, v in b.items() if k != "_kod"}
                                       for b in sorted(body, key=lambda b: b["cislo"])],
                         "_nej": min(zbylo, default=10 ** 6)})

    vysledek = []
    for kategorie in sorted({v["kategorie"] for v in spocteno},
                            key=(lambda k: 0) if napric else KAT_PORADI.get):
        # Shoda podle ZPJ A8 jako v API: seřazené body bez škrtů, pak
        # poslední rozjížďka (i škrtnutá), pak jméno.
        def a8(v):
            serazene = sorted(b["body"] for b in v["rozjizdky"] if not b["skrtnuto"])
            od_konce = [b["body"] for b in sorted(v["rozjizdky"], key=lambda b: -b["cislo"])]
            return (v["body"], serazene, od_konce, v["lod"])
        v_kategorii = sorted((v for v in spocteno if v["kategorie"] == kategorie), key=a8)
        for i, v in enumerate(v_kategorii):
            radek = {**{k: v[k] for k in v if k != "_nej"}, "poradi": i + 1}
            if napric:
                radek["kategorie"] = KAT[v["lod"]]
            vysledek.append(radek)
    return vysledek


def plati(r):
    """Počítá se rozjížďka? Jen publikovaná a needliminovaná — jako v API."""
    return r.get("publikovano", True) and r.get("stavVysledku") != "Eliminovano"


def venku(z, r):
    """
    Jdou čísla téhle rozjížďky ven? Opsané ze `ZavodEndpoints`.

    Publikovaná ano vždycky. Nepublikovaná jen u regaty se zapnutým
    procesním dějem — a ani tam ne, když je zrušená: „neplatí nikde"
    není stupeň rozpracovanosti.
    """
    if r.get("publikovano", True):
        return True
    # Dojetá jde ven sama, jako předběžná (konzilium 4. 12. 2026, bod 6).
    if r.get("stavVysledku") == "Eliminovano":
        return False
    return r.get("stav") == "Dokoncena" or bool(z.get("procesniDej"))


def do_bodovani(z):
    """
    Rozjížďky tak, jak do bodování vstupují v API: zrušená vypadne celá,
    ostatní přijdou s čísly jen tehdy, když jdou ven. Bez tohohle by mock
    s procesním dějem ukazoval nepodepsaná čísla, ale nepočítal je —
    API je počítá (nalezeno 17. 10. 2026).
    """
    return [{**r, "vysledky": r["vysledky"] if venku(z, r) else []}
            for r in z["rozjizdky"] if r.get("stavVysledku") != "Eliminovano"]


def poradi_serie():
    """Průběžné pořadí po kategoriích, jen z odjetých zastávek.

    Pravidla rozhodčího z 22. 9. 2026, stejně jako SerieBodovani v API:
    pořadí v kategorii mínus jedna (plus posun, u 24hodinovky −1), 20 za
    diskvalifikaci v regatě, neúčast = počet lodí kategorie na zastávce,
    škrty podle série a rozstřel počtem lepších umístění, pak poslední
    společně dokončenou regatou.
    """
    # Jen kola poháru — odjetá akce by tu jinak stála jako prázdný sloupec.
    # Od 4. 12. 2026 jen regaty se snímkem uznání, a čísla ze snímku.
    zastavky = [{**z, "rozjizdky": rozjizdky_pro_body(z)} for z in D["zavody"]
                if z.get("stav") == "Odjety" and z["druh"] == "Pohar"
                and (z.get("uznani") or {}).get("snimek") is not None]
    zastavky.sort(key=lambda z: z["poradi"])
    pocet_skrtu = D.get("pocetSkrtu", 1)

    body = {}   # (lod, kat) -> [ (body, misto, kod) | None ]
    for i, z in enumerate(zastavky):
        do_serie = [r for r in z["rozjizdky"] if r["doSerie"] and plati(r)]
        kody = {}
        for r in do_serie:
            for v in r["vysledky"]:
                kody.setdefault(v["lod"], set()).add(v.get("kod"))
        pocet = prihlaseno_do_zavodu(z, do_serie)
        vysledky = vysledky_zavodu(do_serie, z.get("pocetSkrtu", 0), pocet)
        for v in vysledky:
            if kody.get(v["lod"]) == {"Dsq"}:
                zaznam = (20, None, "DSQ")
            else:
                zaznam = (round((v["poradi"] - 1) * z.get("koeficientDoSerie", 1))
                          + z.get("posunDoSerie", 0), v["poradi"], None)
            body.setdefault((v["lod"], v["kategorie"]), [None] * len(zastavky))[i] = zaznam
        byly = {v["lod"] for v in vysledky}
        for p in D["prihlasky"]:
            if p["lod"] not in byly:
                body.setdefault((p["lod"], p["kategorie"]), [None] * len(zastavky))[i] = \
                    (pocet.get(p["kategorie"], 0), None, "DNC")

    def skrtnute(rada):
        obsazene = [(i, x) for i, x in enumerate(rada) if x is not None]
        kolik = min(pocet_skrtu, max(len(obsazene) - 1, 0))
        # Při shodě se škrtá dřívější zastávka (ZPJ A2.1).
        poradi = sorted(obsazene, key=lambda t: (-t[1][0], t[0]))
        return {i for i, _ in poradi[:kolik]}

    def rozstrel(a, b, skrty):
        (ra, sa), (rb, sb) = a, b
        def mista(r, s):
            return sorted(x[1] for i, x in enumerate(r)
                          if x is not None and x[1] is not None and not (skrty and i in s))
        ma, mb = mista(ra, sa), mista(rb, sb)
        for x, y in zip(ma, mb):
            if x != y:
                return -1 if x < y else 1
        if len(ma) != len(mb):
            return -1 if len(ma) > len(mb) else 1
        for i in range(len(ra) - 1, -1, -1):
            if skrty and (i in sa or i in sb):
                continue
            x, y = ra[i], rb[i]
            if x is None or y is None or x[1] is None or y[1] is None:
                continue
            if x[1] != y[1]:
                return -1 if x[1] < y[1] else 1
        return 0

    def shoda(a, b, sa, sb, pred):
        """Proč je `a` před `b` se stejnými body — `SerieBodovani.Rozhodni`."""
        dto = {"pred": nazvy(pred), "duvod": "Abeceda", "misto": None,
               "pocet": None, "proti": None, "zastavka": None}
        mista = [sorted(x[1] for i, x in enumerate(r) if x and x[1] is not None and i not in s)
                 for r, s in ((a, sa), (b, sb))]
        if mista[0] != mista[1]:
            m = next((x for i, x in enumerate(mista[0]) if i >= len(mista[1]) or x != mista[1][i]))
            return {**dto, "duvod": "PocetMist", "misto": m,
                    "pocet": mista[0].count(m), "proti": mista[1].count(m)}
        for i in range(len(a) - 1, -1, -1):
            if i in sa or i in sb or not a[i] or not b[i] or a[i][1] is None or b[i][1] is None:
                continue
            if a[i][1] != b[i][1]:
                return {**dto, "duvod": "PosledniRegata", "misto": a[i][1],
                        "proti": b[i][1], "zastavka": zastavky[i]["slug"]}
        return dto

    def spocti(lode):
        skrty = {lod: skrtnute(b) for lod, b in lode.items()}
        soucty = {lod: sum(x[0] for x in b if x) for lod, b in lode.items()}
        po_skrtu = {lod: sum(x[0] for i, x in enumerate(b) if x and i not in skrty[lod])
                    for lod, b in lode.items()}

        def serad(soucet, se_skrty):
            def porovnej(a, b):
                if soucet[a] != soucet[b]:
                    return soucet[a] - soucet[b]
                r = rozstrel((lode[a], skrty[a]), (lode[b], skrty[b]), se_skrty)
                return r if r else (-1 if a < b else 1 if a > b else 0)
            return {lod: i + 1 for i, lod in enumerate(
                sorted(lode, key=functools.cmp_to_key(porovnej)))}

        return skrty, soucty, po_skrtu, serad(soucty, False), serad(po_skrtu, True)

    kategorie = []
    for k in D["kategorie"]:
        lode = {lod: b for (lod, kat), b in body.items() if kat == k["nazev"]}
        skrty, soucty, po_skrtu, podle_bodu, podle_skrtu = spocti(lode)
        # Pořadí před poslední zastávkou, jako `SerieBodovani.PoradiPredPosledni`:
        # tentýž výpočet nad zkrácenými řadami, žádný druhý vzorec na škrty.
        pred = (spocti({lod: b[:-1] for lod, b in lode.items() if any(b[:-1])})[4]
                if len(zastavky) >= 2 else {})

        razene = sorted(lode, key=lambda x: podle_skrtu[x])
        shody = {x: shoda(lode[x], lode[y], skrty[x], skrty[y], y)
                 for x, y in zip(razene, razene[1:]) if po_skrtu[x] == po_skrtu[y]}

        kategorie.append({"kategorie": k["nazev"], "lode": [
            {"lod": nazvy(lod),
             "majitel": jmeno(LODE[lod]["majitel"]),
             "zastavky": [x[0] if x else None for x in b],
             "body": soucty[lod], "poradi": podle_bodu[lod],
             "bodyPoSkrtu": po_skrtu[lod], "poradiPoSkrtu": podle_skrtu[lod],
             "skrtnuto": (soucty[lod] - po_skrtu[lod]) if skrty[lod] else None,
             "kody": [x[2] if x else None for x in b],
             "skrtnute": sorted(skrty[lod]),
             "poradiPred": pred.get(lod),
             "shoda": shody.get(lod),
             # Půjčovní loď: kormidelník po zastávkách (`PoradiEndpoints.cs`).
             "pujcovni": lod in PUJCOVNI,
             "kormidelnici": [kormidelnik_na(z, lod) for z in zastavky] if lod in PUJCOVNI else None}
            for lod, b in sorted(lode.items(), key=lambda x: podle_skrtu[x[0]])]})

    return {"slug": D["slug"], "nazev": D["nazev"], "rok": D["rok"],
            "zastavky": [{"slug": z["slug"], "nazev": z["nazev"], "datum": z["datum"],
                          "poradi": z["poradi"],
                          # Z původní regaty, ne z pohledu na snímek — „opravuje se"
                          # se počítá z živých rozjížděk.
                          "uznani": uznani_verejne(next(x for x in D["zavody"] if x["slug"] == z["slug"]))}
                         for z in zastavky],
            "kategorie": kategorie,
            "predZastavkou": zastavky[-1]["slug"] if len(zastavky) >= 2 else None,
            "regatCelkem": sum(z["druh"] == "Pohar" and z.get("stav") != "Zruseny" for z in D["zavody"])}


def kormidelnik_na(z, lod):
    """Kdo kormidloval loď na zastávce — jméno, nebo None."""
    jela = any(v["lod"] == lod for r in z.get("rozjizdky", []) for v in r.get("vysledky", []))
    if (z["slug"], lod) in KORMIDELNIK_PUJCOVNI:
        return jmeno(KORMIDELNIK_PUJCOVNI[(z["slug"], lod)]) if jela else None
    u = next((u for u in z.get("ucasti", []) if u["lod"] == lod), None)
    return jmeno(u["kormidelnik"]) if u and u.get("kormidelnik") else None


def jeli_dto(lod):
    """
    Kdo půjčovní loď kormidloval po odjetých regatách, kde má výsledek
    (`SerieEndpoints.cs`, `KormidelnikNaRegateDto`).
    """
    radky = []
    for z in sorted(D["zavody"], key=lambda z: z["poradi"]):
        if z.get("stav") != "Odjety" or not z.get("publikovano", True):
            continue
        jela = any(v["lod"] == lod for r in z.get("rozjizdky", []) for v in r.get("vysledky", []))
        if jela and (k := kormidelnik_na(z, lod)):
            radky.append({"zavod": z["slug"], "zavodNazev": z["nazev"], "kormidelnik": k})
    return radky


def clanek_shrnuti(c):
    """Výpis nese perex, ne tělo — stejně jako ClanekShrnutiDto."""
    z = next((z for z in D["zavody"] if z["slug"] == c.get("zavod")), None)
    return {"slug": c["slug"], "titulek": c["titulek"], "perex": c.get("perex"),
            "autor": c.get("autor"), "publikovanoV": c["publikovanoV"],
            "zavod": z["slug"] if z else None,
            "zavodNazev": z["nazev"] if z else None,
            "obrazek": c.get("obrazek"),
            # Úvodník regaty — stránka regaty ho ukazuje nahoře.
            "uvodnik": bool(c.get("uvodnik"))}


def nazvy_klic(nazev):
    """Řazení jako `Jmena.Cesky` v API — pro falešné API stačí bez diakritiky."""
    return bez_diakritiky_slug(nazev)


def nazvy(hodnota):
    """Klíče lodí v odpovědi nahradí jmény, stejně jako to dělá API."""
    return LODE[hodnota]["nazev"]


# Články se řadí od nejnovějšího, stejně jako je vydává API.
# Obecné články mimo ročník — jen pro náhled webu, správa je nezná.
OBECNE_CLANKY = [{
    "slug": "vitejte-na-webu",
    "titulek": "Vítejte na novém webu Orlické série",
    "perex": "Obecný článek mimo ročník: nepatří žádné sezóně ani zastávce.",
    "telo": "Tohle je ukázka obecného článku.\n\nPíše ho editor webu a na webu zůstane i po skončení ročníku.",
    "autor": "Orlický pohár",
    "publikovanoV": "2026-09-22T10:00:00+02:00",
    "zavod": None, "zavodNazev": None, "obrazek": None,
}]


def clanky_verejne():
    """Co by na webu viděl návštěvník: jen publikované, od nejnovějšího.

    Čte se z téhož seznamu, do kterého zapisuje administrace — jinak by
    falešné API lhalo právě o tom, co se jím zkouší. Napsaný článek by se
    ve správě objevil a na veřejných stránkách ne, a vypadalo by to jako
    chyba v aplikaci.
    """
    venku = [c for c in SPRAVA_CLANKY if c["stav"] == "Publikovano"]

    # Ročník, který výsledky regat veřejně nevydává, mlčí i o nich psaným
    # slovem — zpráva ze závodu je výsledek napsaný větou. Článek celého
    # ročníku zůstává. Jako v API (ClanekEndpoints.Publikovane).
    if not VYSLEDKY_VENKU[0]:
        venku = [c for c in venku if not c.get("zavod")]

    return sorted(venku, key=lambda c: c["publikovanoV"], reverse=True)


# Oprávnění žijí v paměti procesu, takže restart je vrátí do výchozího
# stavu. Je to schválně: falešné API nemá mít stav, který někdo omylem
# začne považovat za data. Přihlášený vývojář je tu správcem ročníku
# stejně jako v odpovědi na /ja.
# Publikace ročníku (23. 9. 2026). Soubor je schválně nepublikovaný, mock
# se ale tváří, že ročník venku je — jinak by neměl co servírovat.
ROCNIK_VENKU = [True]

# Vydává ročník výsledky jednotlivých regat? Výchozí je ze souboru, ale
# správce to přepíná za běhu (`POST /sprava/serie/{slug}/vysledky-zavodu`),
# stejně jako v API — scénář A5 se jinak nedá odjet, protože by chtěl
# druhý ročníkový soubor jen kvůli jednomu příznaku.
VYSLEDKY_VENKU = [bool(D.get("vysledkyZavoduVerejne", True))]


def rocnik_dto():
    """Ročník ve správě, tvarem `SerieSpravaDto`. Na jednom místě, protože
    ho vrací čtení i oba přepínače a rozejít se nesmí."""
    return {"slug": D["slug"], "nazev": D["nazev"], "rok": D["rok"],
            "publikovano": ROCNIK_VENKU[0], "smiPublikovat": smi_ted("Spravce"),
            "vysledkyZavoduVerejne": VYSLEDKY_VENKU[0]}

JA = {
    "id": "01927f4e-0000-7000-8000-000000000001",
    "zobrazovane": "Filip Burda",
    "email": "filip@priklad.cz",
}

# Druhý zapisovatel, který se umí přihlásit. Existuje kvůli zápisu z vody:
# snímek k porovnání je jeden na člověka (`ZapisSprava.SnimekAsync`), takže
# bez druhé identity nejde vyrobit porovnání dvou zápisů a scénář C7 se dá
# zkusit jen do hlášky o konfliktu.
MILOS = {
    "id": "01927f4e-0000-7000-8000-000000000004",
    "zobrazovane": "Miloš Zvonař",
    "email": "milos@priklad.cz",
}

# Správkyně celého webu bez jediné role v ročníku. Existuje kvůli nálezu
# auditu: nabídka se počítala jen z ročníkových rolí, takže tenhle člověk
# neviděl ročníkové položky, ačkoliv na ty obrazovky smí. Bez takového účtu
# se ta oprava nedá vyzkoušet — a scénář E5 taky ne.
#
# Samu roli nese `OPRAVNENI_WEBU`, ne účet: skutečné API vydává pole `web`
# v odpovědi na /ja z téže tabulky, kterou spravuje obrazovka oprávnění
# (`Poskytovatel.WebRoleAsync`). Zapsaná u účtu by přežila i odebrání.
WEBOVA = {
    "id": "01927f4e-0000-7000-8000-000000000005",
    "zobrazovane": "Dana Hlavní",
    "email": "dana@priklad.cz",
}

# Rozhodčí celého ročníku. Existuje kvůli skupině D zkoušky ovládání: role
# `Rozhodci` **nepokrývá** `Organizator` (`web/lib/co-smim.ts:57`), takže
# rozhodčí vidí v rozcestníku jiné položky než správce. Bez vlastního účtu
# by se skupina D odjela jako Filip a měřilo by se, kam se dostane správce.
ROZHODCI = {
    "id": "01927f4e-0000-7000-8000-000000000006",
    "zobrazovane": "Zdeněk Vávra",
    "email": "zdenek@priklad.cz",
}

# Mock token nerozbaluje — nemá čím a nemá proč. Bere ho jako jméno účtu:
# `Bearer milos` je Miloš. Dva různé tokeny jsou tedy dva lidé a stejný token
# ve dvou kartách je jeden člověk; **obojí je potřeba**, protože jeden účet na
# dvou telefonech je vlastní případ s vlastní mezerou (porovnání nemá co
# ukázat) a mock ji nesmí zamaskovat.
#
# <b>Neznámé jméno se odmítá.</b> Dřív padalo na Filipa, jenže při zkoušce
# ovládání je to past: překlep v `milos` by tiše udělal správce ročníku
# a měřilo by se něco jiného, než co se zadalo (oponentura, 6. 10. 2026).
# Kompatibilní výchozí token má proto vlastní jméno — `vyvoj` je Filip, takže
# kdo chce starý postup „přihlásit se čímkoliv", napíše ho výslovně.
TOKENY = {"filip": JA, "vyvoj": JA, "milos": MILOS, "dana": WEBOVA,
          "zdenek": ROZHODCI}

# Náklady: snímek souboru `stav/naklady.json`, který na serveru zapisuje
# přehled platformy. Čísla jsou skutečná (24. 9. 2026), jen zamrzlá —
# stejně jako zbytek mocku. Přirážka je opsaná z Features/Naklady; pravda
# o ní je tam a hlídají ji testy.
NAKLADY_ZDROJ = {
    "kdy": "2026-09-24T06:45:03Z",
    "kurz": {"eur_kc": 24.380},
    "projekty": [{
        "projekt": "orlickypohar",
        # Doména tu schválně není: platí se za celou hračkárnu a pohár sedí
        # na subdoméně, takže ji platforma projektům nerozpočítává.
        "provoz": [
            {"polozka": "Podíl na serveru", "eur_mesicne": 1.26, "kc_mesicne": 30.72,
             "poznamka": "17,1 % stroje Hetzner CX23 za 7,25 € měsíčně",
             # Rozbor té jedné platby, ne další položky.
             "slozky": [
                 {"polozka": "Paměť", "kc_mesicne": 25.95,
                  "poznamka": "222 MB z 3814 MB stroje, váha 50 %"},
                 {"polozka": "Procesor", "kc_mesicne": 0.53,
                  "poznamka": "31 s za 24 h, váha 40 %"},
                 {"polozka": "Disk", "kc_mesicne": 4.24, "poznamka": "1,0 GB, váha 10 %"},
             ]},
        ],
        "servis": [
            {"polozka": "Předplatné Claude Code", "kc_mesicne": 2030.0, "eur_mesicne": 83.27,
             "poznamka": "95 % z 100 $ měsíčně podle podílu odvedené práce"},
            {"polozka": "GitHub Actions", "kc_mesicne": 0,
             "poznamka": "1345 z 2000 minut měsíčně zdarma"},
            {"polozka": "Cloudflare — DNS, proxy, R2", "kc_mesicne": 0,
             "poznamka": "bezplatná hladina"},
            {"polozka": "Expo EAS — build appky", "kc_mesicne": 0, "poznamka": "bezplatná hladina"},
            {"polozka": "Gmail — odesílání alertů", "kc_mesicne": 0,
             "poznamka": "heslo aplikace, bez tarifu"},
        ],
        "prace": {"stavba_h": 119, "udrzba30_h": 119, "ci_minut": 1345, "podil_procent": 95},
        # Vývoj po dnech. Na serveru ho počítá přehled z naklady.csv; tady je
        # vymyšlený, aby šel graf vidět dřív, než se historie nasbírá.
        "historie": [
            {"den": d, "provoz_kc_mesicne": v}
            for d, v in zip(
                [f"2026-09-{den:02d}" for den in range(4, 24)],
                [27.9, 28.4, 28.1, 29.6, 31.2, 30.8, 29.9, 30.4, 33.1, 34.7,
                 32.2, 31.5, 30.9, 30.1, 29.4, 30.6, 31.8, 32.4, 31.1, 30.7],
            )
        ],
        # Kolik už projekt stál dohromady, od prvního zaplaceného měsíce.
        # Na serveru to počítá přehled platformy (`prehled-stav.sh`), tady se
        # to dopočítá z měsíčních částek, aby se mock nerozešel se sebou,
        # kdyby někdo sazbu v tomhle souboru změnil. `od` je skutečné datum
        # prvního zaplaceného měsíce předplatného.
        "zatim": {"od": "2026-09-23", "dnu": None},
    }],
}
NAKLADY_PRIRAZKA = 7.0


def _naklady_zatim():
    """Doplní kumulativní částky do `zatim` podle dnešního dne.

    Dny se počítají ke dnešku, ne k pevnému datu: mock se používá měsíce
    a zamrzlé číslo by při zkoušení vypadalo jako rozbitý výpočet.
    """
    import datetime as _dt

    p = NAKLADY_ZDROJ["projekty"][0]
    z = p["zatim"]
    od = _dt.date.fromisoformat(z["od"])
    z["dnu"] = max((_dt.date.today() - od).days, 0)

    mesicu = z["dnu"] / 30.44
    z["provoz_kc"] = round(sum(x["kc_mesicne"] for x in p["provoz"]) * mesicu, 2)
    z["servis_kc"] = round(sum(x["kc_mesicne"] for x in p["servis"]) * mesicu, 2)
    z["celkem_kc"] = round(z["provoz_kc"] + z["servis_kc"], 2)
    z["poznamka"] = (
        f"Od {z['od']}, tedy {z['dnu']} dní. Podíl na předplatném se v čase "
        "mění, takže je to dopočet z dnešní měsíční částky, ne součet faktur."
    )


_naklady_zatim()


def naklady_dto():
    p = NAKLADY_ZDROJ["projekty"][0]
    nasobek = 1 + NAKLADY_PRIRAZKA / 100

    def radek(x):
        r = {"polozka": x["polozka"],
             "kcMesicne": x["kc_mesicne"] * nasobek,
             "kcRocne": x["kc_mesicne"] * nasobek * 12,
             "poznamka": x.get("poznamka")}
        if x.get("slozky"):
            r["slozky"] = [radek(s) for s in x["slozky"]]
        return r

    def radky(kde):
        return [radek(x) for x in p[kde]]

    provoz, servis = radky("provoz"), radky("servis")
    soucet = lambda r, k: sum(x[k] for x in r)
    return {
        "kdy": NAKLADY_ZDROJ["kdy"],
        "prirazkaProcent": NAKLADY_PRIRAZKA,
        "provoz": provoz, "servis": servis,
        "provozKcMesicne": soucet(provoz, "kcMesicne"),
        "provozKcRocne": soucet(provoz, "kcRocne"),
        "servisKcMesicne": soucet(servis, "kcMesicne"),
        "servisKcRocne": soucet(servis, "kcRocne"),
        "celkemKcMesicne": soucet(provoz, "kcMesicne") + soucet(servis, "kcMesicne"),
        "celkemKcRocne": soucet(provoz, "kcRocne") + soucet(servis, "kcRocne"),
        "prace": {"stavbaH": p["prace"]["stavba_h"],
                  "udrzba30H": p["prace"]["udrzba30_h"],
                  "ciMinut": p["prace"]["ci_minut"]},
        # Přirážka platí i pro historii — jinak by graf ukazoval jiná čísla
        # než tabulka nad ním a vypadalo by to jako pokles.
        "historie": [{"den": d["den"], "provozKcMesicne": d["provoz_kc_mesicne"] * nasobek}
                     for d in p["historie"]],
        # Kumulativní částky nesou přirážku jako všechno ostatní; poznámka
        # ne — ta popisuje, jak k číslu došla platforma, a přirážka se na
        # obrazovce nikde nejmenuje.
        "zatim": {"od": p["zatim"]["od"], "dnu": p["zatim"]["dnu"],
                  "provozKc": p["zatim"]["provoz_kc"] * nasobek,
                  "servisKc": p["zatim"]["servis_kc"] * nasobek,
                  "celkemKc": p["zatim"]["celkem_kc"] * nasobek,
                  "poznamka": p["zatim"]["poznamka"]},
    }
# Druhý zapisovatel u cíle. Mock zná jen jedno přihlášení, takže snímek
# „toho druhého" se nasadí do dat — bez něj by nebylo co porovnávat.
DRUHY_ZAPISOVATEL = MILOS

# Zastávka, u které leží nasazený snímek druhého zapisovatele. Je to tatáž,
# na které se zkouší C5 a C7, takže Miloš na ní musí mít roli — od chvíle,
# kdy mock role vymáhá, by se jinak k zápisu vůbec nedostal.
ZAVOD_DVOU_ZAPISOVATELU = (zavod_zkousky() or {}).get("slug")

OPRAVNENI = [{"id": 1, "uzivatelId": JA["id"], "zobrazovane": JA["zobrazovane"],
              "email": JA["email"], "role": "Spravce", "zavod": None,
              "udelenoV": "2026-01-01T00:00:00+00:00"},
             {"id": 2, "uzivatelId": MILOS["id"], "zobrazovane": MILOS["zobrazovane"],
              "email": MILOS["email"], "role": "Organizator",
              "zavod": ZAVOD_DVOU_ZAPISOVATELU,
              "udelenoV": "2026-04-01T00:00:00+00:00"},
             {"id": 3, "uzivatelId": ROZHODCI["id"],
              "zobrazovane": ROZHODCI["zobrazovane"],
              "email": ROZHODCI["email"], "role": "Rozhodci", "zavod": None,
              "udelenoV": "2026-02-01T00:00:00+00:00"}]

# Oprávnění na **celý web** — ve skutečném API tytéž řádky s prázdnou sérií
# (`Opravneni.SerieId`), jen je vydává vlastní cesta `/sprava/web/opravneni`.
# Dana je tu sama a `filip` tu schválně není: rozdíl mezi správcem ročníku
# a správcem webu je přesně to, co skupina E zkoušky ovládání měří.
OPRAVNENI_WEBU = [{"id": 4, "uzivatelId": WEBOVA["id"],
                   "zobrazovane": WEBOVA["zobrazovane"],
                   "email": WEBOVA["email"], "role": "Spravce", "zavod": None,
                   "udelenoV": "2026-01-15T00:00:00+00:00"}]

# Na web jdou jen tyhle dvě role (`Udeleni.ProcNejdeNaWebu`). Rozhodčí ani
# pořadatel celého webu neexistují — jsou to funkce v ročníku nebo regatě.
ROLE_WEBU = ("Editor", "Spravce")


def novy_id():
    """
    Další číslo oprávnění. Skutečné API má jednu tabulku pro ročník i web,
    takže dvě nezávislé řady by vyrobily dvě oprávnění s týmž `id` —
    a odebrání by se dalo splést.
    """
    return max((o["id"] for o in OPRAVNENI + OPRAVNENI_WEBU), default=0) + 1


# Účty, kterým jde roli udělit. Skutečné API zná jen ty, kdo se aspoň
# jednou přihlásili — bez toho by se nedal vyzkoušet stav „účet neexistuje",
# a ten je na obrazovce vidět nejčastěji.
#
# Tvar je týž jako `ucty` v přehledu oprávnění. Jana se přihlásila, ale
# nemá roli — přesně ten stav, kvůli kterému seznam vznikl.

# Flotila pro správu (`FlotilaDto`) — revize přehledu 7. 12. 2026.
def _radek_flotily(druh, id, popis, stav, hlaseno=None, aktivni=None, aktualizace=None,
                   ceka=None, spusteni="stazena", posledni="0b7e0001-0000-4000-8000-000000000001"):
    hlasil = hlaseno is not None
    return {"druh": druh, "id": id, "popis": popis,
            "platforma": "android" if hlasil else None,
            "cisloBalicku": 19 if hlasil else None,
            "otisk": "8b77efb6" if hlasil else None,
            "kanal": "production" if hlasil else None,
            "spusteni": spusteni if hlasil else None,
            "aktualizace": aktualizace, "ceka": ceka,
            "odV": hlaseno, "hlasenoV": hlaseno, "aktivniV": aktivni or hlaseno,
            "stav": stav, "posledniCisloBalicku": 19,
            "posledniAktualizace": posledni if hlasil else None}

MOCK_FLOTILA = {
    "souhrn": [],
    "balicky": [{"platforma": "android", "cisloBalicku": 19, "otisk": "8b77efb6",
                 "vydanoV": "2026-11-27T07:52:00Z"}],
    "radky": [
        _radek_flotily("ucet", 1, "Filip Burda — Android", "stara-aktualizace",
                       hlaseno="2026-12-06T21:08:00Z", aktualizace="01a24ca0-0000-4000-8000-000000000002"),
        _radek_flotily("zarizeni", 2, "Android", "stara-aktualizace", hlaseno="2026-12-06T21:10:00Z",
                       aktualizace="01a24ca0-0000-4000-8000-000000000002",
                       ceka="0b7e0001-0000-4000-8000-000000000001"),
        _radek_flotily("zarizeni", 3, "Android", "aktualni", hlaseno="2026-12-05T18:00:00Z",
                       spusteni="vestavena"),
        _radek_flotily("zarizeni", 4, "Android", "stara-aktualizace", hlaseno="2026-11-27T08:57:00Z",
                       spusteni="vestavena", aktualizace="0090b716-0000-4000-8000-000000000003"),
    ] + [_radek_flotily("zarizeni", 10 + i, "Android", "bez-hlaseni", aktivni=a)
         for i, a in enumerate(["2026-11-27T01:58:00Z", "2026-11-27T00:07:00Z",
                                "2026-11-26T23:08:00Z", "2026-11-25T10:42:00Z", None, None])],
}

MOCK_PUBLIKACE = [
    {"platforma": "android", "kanal": "production", "otisk": "8b77efb6",
     "aktualizace": "0b7e0001-0000-4000-8000-000000000001", "commit": "d60556fb0000",
     "publikovanoV": "2026-12-06T22:30:00Z", "cisloBalicku": 19},
    {"platforma": "android", "kanal": "production", "otisk": "8b77efb6",
     "aktualizace": "01a24ca0-0000-4000-8000-000000000002", "commit": "4ce2ccc60000",
     "publikovanoV": "2026-12-06T20:50:00Z", "cisloBalicku": 19},
    {"platforma": "android", "kanal": "preview", "otisk": "8b77efb6",
     "aktualizace": "77aa0000-0000-4000-8000-000000000004", "commit": "d60556fb0000",
     "publikovanoV": "2026-12-06T22:31:00Z", "cisloBalicku": 19},
]

UCTY = {u["email"]: u for u in [
    {**JA, "zalozenV": "2026-01-01T00:00:00+00:00",
     "naposledyPrihlasenV": "2026-09-15T12:30:00+00:00"},
    {"id": "01927f4e-0000-7000-8000-000000000002", "zobrazovane": "Petr Svoboda",
     "email": "petr@priklad.cz", "zalozenV": "2026-03-02T08:00:00+00:00",
     "naposledyPrihlasenV": "2026-09-10T17:05:00+00:00"},
    {"id": "01927f4e-0000-7000-8000-000000000003", "zobrazovane": "Jana Nováková",
     "email": "jana@priklad.cz", "zalozenV": "2026-09-14T19:40:00+00:00",
     "naposledyPrihlasenV": "2026-09-14T19:40:00+00:00"},
    {**MILOS, "zalozenV": "2026-04-01T00:00:00+00:00",
     "naposledyPrihlasenV": "2026-09-19T14:30:00+00:00"},
    {**WEBOVA, "zalozenV": "2026-01-15T00:00:00+00:00",
     "naposledyPrihlasenV": "2026-10-01T09:12:00+00:00"},
    # Na konec schválně: `_nasad_vazby` věší vazby prvním třem účtům podle
    # pořadí a vkládat doprostřed by přestavělo výchozí stav lodí.
    {**ROZHODCI, "zalozenV": "2026-02-01T00:00:00+00:00",
     "naposledyPrihlasenV": "2026-10-05T18:00:00+00:00"},
]}
# Petr a Jana jsou v seznamu účtů odjakživa a `_nasad_vazby` je věší k lodím:
# Petr je posádka lodi, která **nemá kapitána**, Jana je **majitelka** jiné.
# Bez tokenu se za ně nedalo přihlásit, takže se skupina B zkoušky ovládání
# (kapitán lodi bez role ve správě) neměla kým zkoušet.
TOKENY["petr"] = UCTY["petr@priklad.cz"]
TOKENY["jana"] = UCTY["jana@priklad.cz"]

JEN_ROCNIK = ("Rozhodci", "Spravce")

# --- Vazby k lodím ----------------------------------------------------------
# Kdo patří ke které lodi. Lodě mock nečísluje, takže se bere totéž číslo
# jako u přihlášky (`PRIHLASKA_ID`) — v ročníku je to jedna loď na jednu
# přihlášku.
#
# Výchozí stav je schválně nehezký, protože právě ten obrazovka řeší:
# první loď má kapitána od připojovacího kódu (ke kontrole), druhá jen
# posádku a žádného kapitána, třetí majitele z párování podle e-mailu.
# Žije v paměti procesu — restart ho vrátí zpátky.
VAZBY = []
ZMENY_ROLI = []
# Značka půjčovní lodi: klíč lodi → kdo a kdy ji dal (`Lod.Pujcovni`,
# `PujcovniZmenilId`, `PujcovniZmenenoV`). V mocku začíná žádná loď
# půjčovní; přepíná ji správce ročníku jako v API.
PUJCOVNI = {}
# QR na regatu od stolu: (klíč lodi, slug regaty) → kolik jich stůl vydal.
# API počítá naskenované klíče (`LodNaZastavceDto.QrNaRegatu`); mock
# skenování nezná, tak počítá vydaná QR.
QR_OD_STOLU = {}
# Lodě s dočasným kapitánem: (klíč lodi, slug regaty). QR od stolu s volbou
# „Dočasný kapitán“, u půjčovní lodi každé (`KliceEndpoints`, 12. 12. 2026).
DOCASNI_KAPITANI = set()
# Podnět „{loď} vypadá jako půjčovní“ (`LodSpravaDto.VypadaJakoPujcovni`):
# lodě bez značky, kterým stůl vydal QR na regatu, ač kormidelník není majitel.
PODNETY_PUJCOVNI = set()


def plachta_klic(cislo):
    """Číslo plachty bez mezer a velikosti písmen, jako `PrihlaskySprava.Plachta`."""
    return "".join(ch for ch in (cislo or "") if ch.isalnum()).upper()


def plachta_pujcovni(lod):
    """Název půjčovní lodi se stejnou plachtou, jako `LodNaZastavceDto.PlachtaPujcovni`."""
    if lod in PUJCOVNI or not LODE[lod].get("cisloPlachty"):
        return None
    moje = plachta_klic(LODE[lod]["cisloPlachty"])
    return next((nazvy(k) for k in PUJCOVNI
                 if k != lod and plachta_klic(LODE[k].get("cisloPlachty")) == moje), None)


def vypada_jako_pujcovni(lod, u):
    """Loď bez značky a bez kapitána, kormidelník není majitel (bod 4 závěru)."""
    bez_kapitana = not any(v["lodId"] == PRIHLASKA_ID[lod] and v["role"] in ("Majitel", "Kapitan")
                           for v in VAZBY)
    kapitan = (u or {}).get("kapitan")
    return (lod not in PUJCOVNI and bez_kapitana and bool(kapitan)
            and kapitan != jmeno(LODE[lod]["majitel"]))

# <b>Jedna půjčovní loď v mock ročníku</b> (konzilium půjčovní lodi, bod 7):
# Depresso patří půjčovně a každou regatu ji kormidloval někdo jiný. Jméno
# půjčovny je schválně dlouhé — na něm se měří výpustek ve druhé řádce
# seriálu (126 px na 390 pt). V datech jen název firmy, bez slova
# „půjčovna“; to skládá obrazovka. Importní soubor se nemění: značku import
# nezná a kontrakt mocku hlídají testy API.
PUJCOVNA_MOCK = "Yacht Point Orlík Velká Ves"
KORMIDELNIK_PUJCOVNI = {}
if "depresso" in LODE:
    OSOBY["pujcovna-mock"] = {"klic": "pujcovna-mock", "jmeno": PUJCOVNA_MOCK, "prijmeni": ""}
    LODE["depresso"] = {**LODE["depresso"], "majitel": "pujcovna-mock"}
    PUJCOVNI["depresso"] = {"zmenilId": None, "kdy": "2026-04-01T08:00:00+00:00"}
    # Kormidelník po regatách: pokaždé jiná osoba z ročníku. Zvlášť, ne do
    # `ucasti` — přidaná účast by v mocku pohnula počtem přihlášených.
    _kdo = [o["klic"] for o in D["osoby"]]
    KORMIDELNIK_PUJCOVNI = {(_z["slug"], "depresso"): _kdo[(_i * 7 + 3) % len(_kdo)]
                            for _i, _z in enumerate(sorted(D["zavody"], key=lambda z: z["poradi"]))}


def _nasad_vazby():
    poradi = list(PRIHLASKA_ID.items())
    ucty = list(UCTY.values())
    vzor = [("Kapitan", "Kod", False), ("Posadka", "Kod", False), ("Majitel", "Email", False)]

    for i, ((_lod, lod_id), (role, puvod, rucne)) in enumerate(zip(poradi, vzor)):
        VAZBY.append({
            "id": i + 1, "lodId": lod_id, "uzivatelId": ucty[i % len(ucty)]["id"],
            "role": role, "puvod": puvod,
            "vzniklaV": "2026-09-20T09:00:00+00:00",
            "roleUrcilId": JA["id"] if rucne else None,
            "roleUrcenaV": "2026-09-20T09:00:00+00:00" if rucne else None,
        })


# --- Připojovací kódy a nároky ---------------------------------------------
# Obojí žije v paměti procesu, stejně jako vazby. Pravidla jsou opsaná
# z `Features/Lode/` — `PripojovaciKod.cs`, `KodySprava.cs` a `NarokNaLod.cs`;
# pravda o nich leží tam a hlídají ji testy API.

KOD_DELKA = 6

# Kód k účtu je o dva znaky delší: na druhé straně je celý účet i s rolemi,
# ne jedna loď. Opsané z `KliceUctuSprava.KodDelka`.
KOD_UCTU_DELKA = 8
KOD_PLATNOST_MINUT = 15
# Propadlý i vymyšlený kód dávají tutéž odpověď: ať z ní nejde vyčíst, že loď
# s takovým kódem existuje.
KOD_NEPLATNY = "Kód neplatí. Nech si vystavit nový."
# Kód přidává posádku, nikdy kapitána.
ROLE_PRO_NOVEHO = "Posadka"
POSLEDNI_ODPOVEDNY = ("Tohle je poslední kapitán lodi. Nejdřív urči jiného, "
                      "pak tohohle odeber.")
NAROK_DVAKRAT = "O tuhle loď už žádáš, kapitán to uvidí."
NAROK_UZ_PATRIS = "K téhle lodi už patříš."
NAROK_ZAMITNUTO = ("O tuhle loď jsi už žádal a kapitán žádost zamítl. "
                   "Domluv se s ním napřímo.")
# `NarokySprava.PoznamkaNejvic` — delší poznámka se tvrdě uřízne, nevrací chybu.
POZNAMKA_NEJVIC = 200

KODY = []
NAROKY = []


def _ted():
    from datetime import datetime, timezone
    return datetime.now(timezone.utc)


def _iso(kdy):
    return kdy.isoformat().replace("+00:00", "Z")


def odstartovala(start_v):
    """
    Odstartovala už rozjížďka? Opsané z `Zapis.Odstartovala` — zapsaný čas
    startu sám nestačí, od 28. 10. 2026 smí nést i **plánovaný** start
    (nález K6 oponentury rozhodčího, nález 7 v `docs/TABULE-DIVAK.md`).
    """
    if not start_v:
        return False
    from datetime import datetime
    return datetime.fromisoformat(start_v.replace("Z", "+00:00")) <= _ted()


# Abeceda bez nul, jedniček, I a O: kód se opisuje z papíru u vody, kde se
# „0" a „O" plete každému. Opsané z `Kody.Abeceda`.
KOD_ABECEDA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


def novy_kod():
    """Šest znaků z téhle abecedy. Mock nepotřebuje kryptografii."""
    import random
    return "".join(random.choice(KOD_ABECEDA) for _ in range(KOD_DELKA))


def uprav_kod(zadany):
    """
    Srovná zadaný kód, jako `Kody.Uprav`: velká písmena a **pryč s každým
    znakem mimo abecedu** — ne jen s mezerami. Pomlčka z opisu tedy zmizí
    a kód projde; nula nebo písmeno O se taky zahodí, nepřeloží.
    """
    return "".join(z for z in (zadany or "").upper() if z in KOD_ABECEDA)


def _nasad_kody():
    """
    Jeden **už prošlý** kód k lodi, kterou má v ruce Filip.

    Čekat při zkoušce ovládání patnáct minut na vypršení rozbije sezení
    (scénář B2), a vyrobit si prošlý kód jinak nejde.
    """
    from datetime import timedelta

    # Kalendář ročníku bez lodí (`data/2027-kalendar.json`) nemá ke komu kód
    # přivěsit a scénář B2 se na takovém ročníku nejede. Dřív tu mock padal
    # na `StopIteration`, takže ten soubor nešel servírovat vůbec — a to je
    # jediný ročník s budoucími termíny, tedy jediný, na kterém jde odjet
    # E5 (nalezeno 9. 10. 2026 při zkoušce ovládání).
    lod_id = next(iter(PRIHLASKA_ID.values()), None)
    if lod_id is None:
        return

    ted = _ted()
    KODY.append({"kod": "PROSLY", "lodId": lod_id, "vystavilId": JA["id"],
                 "vystavenV": _iso(ted - timedelta(minutes=30)),
                 "platiDo": _iso(ted - timedelta(minutes=15)), "pouzit": 0})


def vazba_uzivatele(lod_id, uzivatel_id):
    return next((v for v in VAZBY if v["lodId"] == lod_id and v["uzivatelId"] == uzivatel_id), None)


def smi_vystavit(lod_id, uzivatel_id):
    """Kdo smí přivést dalšího: jen majitel nebo kapitán té lodi."""
    v = vazba_uzivatele(lod_id, uzivatel_id)
    return bool(v and v["role"] in ("Majitel", "Kapitan"))


def smi_vydat_klic(lod_id, uzivatel_id):
    """
    Kdo smí vydat mobilní klíč — majitel, kapitán, <b>i posádka s účtem</b>
    (`KliceSprava.SmiVydavatAsync`, rozhodnutí Filipa z 23. 10. 2026).
    Vlastní funkce schválně: u kódů připojení je okruh užší, a tady je to
    širší rozhodnutí o tom, koho k lodi pustit.
    """
    v = vazba_uzivatele(lod_id, uzivatel_id)
    return bool(v and v["role"] in ("Majitel", "Kapitan", "Posadka"))


def smi_spravovat_klic(lod_id, uzivatel_id):
    """
    Kdo smí cizím klíčem hýbat — <b>jen majitel a kapitán</b>
    (`KliceSprava.SmiSpravovatAsync`): odebrat klíč je zásah do cizího
    telefonu a za posádku odpovídá kapitán.
    """
    v = vazba_uzivatele(lod_id, uzivatel_id)
    return bool(v and v["role"] in ("Majitel", "Kapitan"))


def lod_podle_id(lod_id):
    klic = next((k for k, v in PRIHLASKA_ID.items() if v == lod_id), None)
    return (klic, LODE[klic]) if klic else (None, None)


# Jednotné přihlášky podané v mocku: (zavod, uzivatelId, lodId) → podaná.
PODANE_JEDNOTNE = {}
# Kdo se přidal přes QR z přihlášky (mock ho nepřidává sám).
# Vymyšlení lidé z `posadka_lodi`, které jde odebrat: vazba účtu, klíč telefonu.
MOCK_ID_POSADKY = {"u:mock-pavla": {"vazbaId": 9501}, "k:501": {"klicId": 9502}}
ODEBRANI_Z_POSADKY = set()
NOVI_V_POSADCE = {}


def podana_dto(p):
    return {k: v for k, v in p.items() if not k.startswith("_")} if p else None


def podana_cizi(zavod, kdo, lod_id):
    p = PODANE_JEDNOTNE.get((zavod, kdo, lod_id))
    _, lod = lod_podle_id(lod_id)
    if not p or not lod:
        return None
    return {"lodId": lod_id, "lod": lod["nazev"], "cisloPlachty": lod.get("cisloPlachty"),
            "rocnik": "Schvalena", "regata": p["stav"], "procNe": None, "kategorie": None,
            "poznavaciZnak": None, "pocetOsobZMinula": None, "procNeJednotne": None,
            "podana": podana_dto(p), "vedeJiny": True}


def shoda_dto(lod, lod_id, vede_jiny):
    majitel = OSOBY.get(lod.get("majitel"), {}) if lod else {}
    jmeno = " ".join(x for x in (majitel.get("jmeno"), majitel.get("prijmeni")) if x) or None
    return {"error": f"Loď {lod['nazev'] if lod else ''} v poháru už je.", "lodId": lod_id,
            "lod": lod["nazev"] if lod else "", "cisloPlachty": lod.get("cisloPlachty") if lod else None,
            "kategorie": None, "kapitan": jmeno, "vedeJiny": vede_jiny}


def moje_lode_dto(uzivatel_id):
    lode = []
    for v in VAZBY:
        if v["uzivatelId"] != uzivatel_id:
            continue
        klic, lod = lod_podle_id(v["lodId"])
        if not lod:
            continue
        lode.append({"lodId": v["lodId"], "nazev": lod["nazev"],
                     "cisloPlachty": lod.get("cisloPlachty"), "role": v["role"]})
    return lode


# Stav lodí přihlášeného v poháru (`GET /ja/pohar`, konzilium vstup
# kapitána). První loď je vrácená k doplnění, ať jde vyzkoušet oprava
# (ZAVER bod 3); ostatní jsou v poháru. Drží se v paměti procesu.
STAV_POHARU = {}


def stav_lodi_v_poharu(lod_id, poradi):
    return STAV_POHARU.setdefault(lod_id, {
        "stav": "KDoplneni" if poradi == 0 else "Schvalena",
        "duvod": "Doplň číslo plachty, ať ji rozhodčí pozná na startu." if poradi == 0 else None,
        "kategorie": D["kategorie"][0]["nazev"],
    })


def muj_pohar_dto(uzivatel_id):
    # Přihlášený vývojář dostane tři vlastní lodi, ať Moje lodě ukážou
    # každou skupinu (NA8): vrácenou, jedoucí a nepřihlášenou.
    if not any(v["uzivatelId"] == uzivatel_id for v in VAZBY):
        for i, lod_id in enumerate(list(PRIHLASKA_ID.values())[3:6]):
            VAZBY.append({"id": max([v["id"] for v in VAZBY], default=0) + 1, "lodId": lod_id,
                          "uzivatelId": uzivatel_id, "role": "Majitel" if i == 0 else "Kapitan",
                          "puvod": "Registrace", "vzniklaV": "2026-12-05T18:00:00+01:00",
                          "roleUrcilId": None, "roleUrcenaV": None})
    lode = []
    # Nejbližší regata s prezencí, jako `MujPohar.cs`: první zveřejněná,
    # která ještě neskončila. Druhá loď je v den regaty na místě.
    dnes = _ted().date().isoformat()
    r = next((z for z in sorted(D["zavody"], key=lambda z: z["datum"])
              if (z.get("datumKonce") or z["datum"]) >= dnes), None)
    for i, l in enumerate(moje_lode_dto(uzivatel_id)):
        st = stav_lodi_v_poharu(l["lodId"], i)
        lode.append({**l, "stav": st["stav"], "odKdy": "2026-12-05T18:00:00+01:00",
                     "duvod": st["duvod"] if st["stav"] == "KDoplneni" else None,
                     "kategorie": st["kategorie"], "loniRok": None,
                     "regata": {"slug": r["slug"], "nazev": r["nazev"], "datum": r["datum"],
                                "ucast": "Potvrzena" if i == 1 and r["datum"] <= dnes else None} if r else None,
                     "telefonyAzPoSchvaleni": st["stav"] != "Schvalena"})
    return {"rocnik": {"slug": D["slug"], "nazev": D["nazev"], "rok": D["rok"]},
            "rozhodci": ["Miloš Rozhodčí"], "lode": lode, "prevzeti": [],
            # Loď, kterou rozhodčí předal kupci — Moje lodě to řeknou.
            "predane": [{"lod": "STARÁ LÁSKA", "komu": "Tomáš Kupec", "rozhodl": "Miloš Rozhodčí",
                         "kdy": "2026-12-05T10:15:00+01:00"}]}


def pripojeny_dto(v):
    u = ucet_podle_id(v["uzivatelId"]) or {}
    return {"id": v["id"], "kdo": u.get("zobrazovane", "neznámý účet"),
            "role": v["role"], "puvod": v["puvod"], "vzniklaV": v["vzniklaV"]}


def proc_nejde_odebrat(role, jinych_odpovednych):
    """Opsané z `Kapitanstvi.ProcNejdeOdebrat`."""
    if role in ("Majitel", "Kapitan") and jinych_odpovednych == 0:
        return POSLEDNI_ODPOVEDNY
    return None


def narok_dto(n):
    u = ucet_podle_id(n["uzivatelId"]) or {}
    return {"id": n["id"], "kdo": u.get("zobrazovane", "neznámý účet"),
            "poznamka": n["poznamka"], "podanV": n["podanV"]}


def muj_narok_dto(n):
    _klic, lod = lod_podle_id(n["lodId"])
    return {"id": n["id"], "lodId": n["lodId"], "lod": (lod or {}).get("nazev", "neznámá loď"),
            "poznamka": n["poznamka"], "podanV": n["podanV"],
            "ceka": n["rozhodnutoV"] is None, "prijat": bool(n["prijat"])}


def ke_kontrole(v):
    """Opsané z `Features/Lode/Kapitanstvi.cs` — kapitán od kódu bez potvrzení."""
    return v["role"] in ("Majitel", "Kapitan") and v["puvod"] == "Kod" and not v["roleUrcilId"]


# --- Plachetní směrnice -----------------------------------------------------
# Vyvěšené verze u zastávek. Mock je nemá v datech, takže se jedna nasadí
# k první zastávce — jinak není co stahovat a obrazovka je prázdná.
# Žije v paměti procesu, restart ji vrátí.
SMERNICE = {}

# Obsah nahraných směrnic podle jména souboru v adrese. Nasazené verze tu
# nejsou — ty si `/fake-soubor/` vyrobí.
SMERNICE_SOUBORY = {}


# Odkdy se směrnice ukládají bez cache — opsané z `Vyveseni.CacheVypnutaOd`.
# Co je starší, může po stažení ještě vydávat Cloudflare z edge cache.
CACHE_VYPNUTA_OD = "2026-10-06T02:00:00+00:00"


def _pdf(text):
    """
    Nejmenší platné PDF s jednou stránkou a jedním řádkem textu.

    Skládá se tady, protože v repozitáři žádné PDF neleží a **stažení
    směrnice se bez souboru nedá zkoušet**: adresa vydávaná v `adresa`
    vracela čtyřistačtyřku i před stažením, takže se odvolání nedalo
    poznat od souboru, který nikdy nebyl (scénář F2, 9. 10. 2026).
    """
    obsah = f"BT /F1 18 Tf 60 720 Td ({text}) Tj ET".encode("latin-1", "replace")
    objekty = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        b"<< /Length %d >>\nstream\n%s\nendstream" % (len(obsah), obsah),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]

    out = bytearray(b"%PDF-1.4\n")
    offsety = []
    for i, o in enumerate(objekty, 1):
        offsety.append(len(out))
        out += b"%d 0 obj\n" % i + o + b"\nendobj\n"

    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objekty) + 1)
    for off in offsety:
        out += b"%010d 00000 n \n" % off
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (
        len(objekty) + 1, xref)
    return bytes(out)


def _nasad_smernice():
    if not D["zavody"]:
        return

    def smernice(verze, vyveseno):
        return {
            "verze": verze, "nazev": f"plachetni-smernice-v{verze}.pdf",
            "adresa": f"http://127.0.0.1:8080/fake-soubor/smernice-v{verze}.pdf",
            "vyveseneV": vyveseno,
            "poznamka": None, "vyvesil": JA["zobrazovane"],
            "stazenoV": None, "stahl": None, "duvodStazeni": None,
            "mohlaUvaznoutVCache": vyveseno < CACHE_VYPNUTA_OD,
        }

    # Dvě verze schválně: jedna z doby s roční cache, druhá z doby bez ní.
    # Po stažení se purge připomíná jen u té první.
    SMERNICE[D["zavody"][0]["slug"]] = [
        smernice(1, "2026-09-21T17:00:00+00:00"),
        smernice(2, "2026-10-06T09:00:00+00:00"),
    ]



# --- Otázky k aplikaci (oponentura s rozhodčím) -----------------------------
# Opsané z `Features/Oponentura/`. Mock to potřebuje proto, že bez něj se
# obrazovka nedá zkoušet vůbec — a hlavně **mikrofon**: nahrávání z prohlížeče
# je jediné místo té obrazovky s javascriptem a bez běžícího API se nedá
# ověřit, že nahrávka doopravdy dojde až do úložiště.
#
# <b>Texty otázek se tu neopisují.</b> Čtou se z téhož souboru, který vkládá
# do assembly API (`Features/Oponentura/zaseta-sada.json`) — jinak by sada
# v mocku byla jiná než ta, kterou pak rozhodčí doopravdy dostane, a zkouška
# by měřila něco jiného, než co se posílá.
PRVNI_SADA = json.load(open(
    os.path.join(os.path.dirname(os.path.abspath(__file__)),
                 "..", "src", "OrlickyPohar.Api", "Features", "Oponentura",
                 "zaseta-sada.json"),
    encoding="utf-8"))

# Sady podle slugu. Jedna, stejně jako po nasazení.
SADY = {PRVNI_SADA["slug"]: PRVNI_SADA}
# Odpovědi: (slug sady, kód otázky, id účtu) -> {"volby": [...], "text": ...}.
ODPOVEDI = {}
# Nahrávky: (slug, kód) -> seznam záznamů. Jedna otázka jich může mít víc.
NAHRAVKY = {}
# Obsah nahrávek, jako `SMERNICE_SOUBORY`. Mock nemá úložiště.
NAHRAVKY_OBSAH = {}
# „Mám to" podle (slug, id účtu). Vedené po lidech, jako `VyplneniSad`.
HOTOVO = {}

# Poznání zvuku z obsahu, opsané z `Dotazovani.PoznejZvuk`. Pravda je tam
# a hlídají ji testy; tenhle přepis existuje jen proto, aby mock odmítl totéž,
# co odmítne API — jinak by nahrávání v prohlížeči prošlo lokálně a spadlo
# až na produkci.
def poznej_zvuk(data):
    if data.startswith(b"\x1a\x45\xdf\xa3"):
        return "audio/webm"
    if data.startswith(b"OggS"):
        return "audio/ogg"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        return "audio/mp4"
    if len(data) >= 12 and data.startswith(b"RIFF") and data[8:12] == b"WAVE":
        return "audio/wav"
    if data.startswith(b"ID3") or (len(data) >= 2 and data[0] == 0xFF
                                   and data[1] & 0xE0 == 0xE0):
        return "audio/mpeg"
    return None


def otazka_sady(slug, kod):
    sada = SADY.get(slug)
    if not sada:
        return None
    return next((o for o in sada["otazky"] if o["kod"] == kod), None)


def _odpovezeno(slug):
    """Na kolika otázkách je aspoň něco — volba, text, nebo nahrávka."""
    sada = SADY[slug]
    kody = set()
    for (s, kod, _), o in ODPOVEDI.items():
        if s == slug and (o["volby"] or (o["text"] or "").strip()):
            kody.add(kod)
    for (s, kod), n in NAHRAVKY.items():
        if s == slug and n:
            kody.add(kod)
    return len([k for k in kody if any(o["kod"] == k for o in sada["otazky"])])


def _zmeneno(slug):
    casy = [o["zmenenoV"] for (s, _, _), o in ODPOVEDI.items() if s == slug]
    casy += [z["nahranoV"] for (s, _), n in NAHRAVKY.items() if s == slug for z in n]
    return max(casy) if casy else None


def sada_shrnuti(slug, kdo):
    sada = SADY[slug]
    odpovezeno = _odpovezeno(slug)
    dokonceneV = HOTOVO.get((slug, kdo))
    stav = ("Odpovezeno" if dokonceneV
            else "Rozpracovano" if odpovezeno else "Neodpovezeno")
    return {
        "slug": slug, "nazev": sada["nazev"], "uvod": sada["uvod"],
        "pocetOtazek": len(sada["otazky"]),
        "odpovezeno": odpovezeno,
        "pocetNahravek": sum(len(n) for (s, _), n in NAHRAVKY.items() if s == slug),
        "stav": stav, "dokonceneV": dokonceneV, "zmenenoV": _zmeneno(slug),
    }


def sada_detail(slug, kdo):
    sada = SADY[slug]
    otazky = []
    for o in sada["otazky"]:
        # Nejnovější odpověď, bez ohledu na to, kdo ji dal: pořadatel čte,
        # co odpověděl rozhodčí.
        moje = sorted(
            [x for (s, kod, _), x in ODPOVEDI.items() if s == slug and kod == o["kod"]],
            key=lambda x: x["zmenenoV"], reverse=True)
        odpoved = moje[0] if moje else None
        otazky.append({
            "kod": o["kod"], "text": o["text"],
            "vysvetleni": o.get("vysvetleni"), "uvolni": o.get("uvolni"),
            "volby": o.get("volby") or [], "volbyVice": bool(o.get("volbyVice")),
            "zaskrtnuto": (odpoved or {}).get("volby") or [],
            "odpoved": ((odpoved or {}).get("text") or None),
            "odpovezenoV": (odpoved or {}).get("zmenenoV"),
            "nahravky": NAHRAVKY.get((slug, o["kod"]), []),
        })

    shrnuti = sada_shrnuti(slug, kdo)
    return {
        "slug": slug, "nazev": sada["nazev"], "uvod": sada["uvod"],
        "stav": shrnuti["stav"], "dokonceneV": shrnuti["dokonceneV"],
        "otazky": otazky,
    }


# --- Bóje na trati ----------------------------------------------------------
# Opsané z `Features/Boje/`. Mock je potřebuje proto, že bez nich se
# obrazovka bójí nedá zkoušet vůbec — a polohu z telefonu stejně nic
# jiného než prohlížeč nedá.
#
# <b>Nic se nepřepisuje</b>, stejně jako v API: přenastavení je nový
# záznam a starý se označí za nahrazený, sebrání je razítko. Seznam
# proto drží i to, co už na trati nestojí.
BOJE = {}
BOJE_ID = [0]

# Stavy trati, opsané z `Features/Boje/Trat.cs`. Mock je potřebuje proto, že
# bez nich se nedá v prohlížeči zkusit to podstatné: **zámek**. Přijatá trať
# je veřejná, takže do ní nejde pípnout ani sebrat bóji — kdyby to šlo, byl
# by stav jen nápis.
#
# Drží se **seznam** tratí na zastávku, ne jedna: přestavba trati, podle které
# se už jelo, zakládá novou a stará zůstává přijatá. Je to výjimka (odfouklá
# bójka), ne režim, ale zapsat ji model umět musí.
TRATE = {}
TRAT_ID = [0]

# Prvky trati, opsané z `Features/Boje/PrvekTrati.cs`. Drží se podle id
# trati, protože prvek patří trati — ne závodu a ne bóji.
PRVKY = {}
PRVEK_ID = [0]

# Co komise vyhlásila za jízdy — změna úseku (ZPJ 33) a chybějící značka
# (34). Drží se podle (zastávka, číslo rozjížďky), protože úkon platí pro tu
# rozjížďku, co se zrovna jede, ne pro celý závod. Trať se tím **nemění**:
# je to doklad o rozhodnutí, ne nová verze předpisu (Filip, 28. 10. 2026).
UKONY = {}
UKON_ID = [0]

# Opsané z `Pipnuti` — mock musí odmítat totéž a týmiž slovy, jinak se
# na něm hlášky nedají zkoušet.
NAZEV_NEJVIC = 60
NEJHORSI_PRESNOST_M = 100
SIRKA_OD, SIRKA_DO = 48.5, 51.1
DELKA_OD, DELKA_DO = 12.0, 18.9


def proc_pipnuti_nejde(vstup):
    """Proč pípnutí nejde — nebo None. Doslovně podle `Pipnuti.ProcNejde`."""
    nazev = (vstup.get("nazev") or "").strip()
    if not nazev:
        return "Napiš, čím ta bóje je — třeba „bóje 1\"."
    if len(nazev) > NAZEV_NEJVIC:
        return f"Jméno bóje má nejvýš {NAZEV_NEJVIC} znaků."

    zdroj = vstup.get("zdroj") or "Telefon"
    presnost = vstup.get("presnostM")

    # Přesnost umí říct jen měření; bod odečtený z mapy žádnou nemá.
    if zdroj != "Telefon" and presnost is not None:
        return "Přesnost hlásí jen telefon. U polohy z mapy ji neposílej."

    if presnost is not None and presnost > NEJHORSI_PRESNOST_M:
        return (f"Poloha je přesná jen na {round(presnost)} m. "
                "Počkej na lepší signál a pípni znovu.")

    sirka, delka = vstup.get("sirka"), vstup.get("delka")
    if sirka is None or delka is None \
            or not SIRKA_OD <= sirka <= SIRKA_DO or not DELKA_OD <= delka <= DELKA_DO:
        return ("Tahle poloha není v Česku. Zkontroluj, že telefon má signál z družic."
                if zdroj == "Telefon" else
                "Tahle poloha není v Česku. "
                "Zkontroluj, že se v odkazu neprohodila šířka s délkou.")

    return None


# Mobilní klíče k lodi. Klíč je samotné tajemství, hodnota říká, ke které
# lodi patří a jestli sleduje. Mock drží čitelné tajemství schválně: je to
# mock, ne trezor, a test potřebuje vědět, co appce poslat.
KLICE = {}
POZVANKY = {}

# Napojení telefonu na účet (Moje identifikace na webu). Kódy i klíče drží
# mock čitelné a jen v paměti: je to mock, ne trezor.
NAPOJENI_KODY = {}
KLICE_UCTU = {}

# Trasy nahrané z appky. Klíč je (klíč lodi, lokální id z telefonu) — mock
# drží tutéž jedinečnost jako databáze, jinak by idempotenci nešlo vyzkoušet
# a mock by lhal zrovna v té vlastnosti, na které nahrávání stojí.
TRASY = {}


def klic_z_hlavicky(self):
    """Klíč z hlavičky `X-Klic-Lodi`, nebo None u chybějícího i odepnutého."""
    tajemstvi = (self.headers.get("x-klic-lodi") or "").strip()
    k = KLICE.get(tajemstvi)
    if not (k and k.get("sleduje", True) and not k.get("odebran")):
        return None
    # Kdy se klíč naposledy ozval, je to jediné, co o telefonu kapitán
    # uvidí (`KliceSprava.OverAsync` to zapisuje taky). Bez toho by výpis
    # klíčů tvrdil „nepoužitý" o telefonu, který zrovna posílá.
    k["posledniPouzitiV"] = ted_iso()
    return tajemstvi


# Okna závodních dnů a nastavení zobrazení. Mock je drží v paměti, takže
# restart je srovná — stejně jako skrytí výsledků.
OKNA = {}
NASTAVENI = {}
ZMENY_NASTAVENI = {}

VIDENI_PORADI = {"Nic": 0, "JenSebe": 1, "IOstatni": 2}


def okno_dto(o, ted=None):
    from datetime import datetime, timezone
    ted = ted or datetime.now(timezone.utc)
    bezi = (o["zavrenoV"] is None
            and datetime.fromisoformat(o["tvrdyKonec"].replace("Z", "+00:00")) > ted)
    return {"id": o["id"], "den": o["den"], "otevrenoV": o["otevrenoV"],
            "tvrdyKonec": o["tvrdyKonec"], "zavrenoV": o["zavrenoV"], "bezi": bezi}


def okno_bezici(slug):
    return next((o for o in OKNA.get(slug, []) if okno_dto(o)["bezi"]), None)


def nastaveni_regaty(slug):
    """Nastavení zobrazení. <b>Chybějící řádek je „jen sebe, ven nic"</b> —
    výchozí hodnota musí být bezpečná, protože zamrzne i to, co nikdo
    nenastavil."""
    return NASTAVENI.setdefault(slug, {
        "coVidiPosadky": "JenSebe", "zivyPrenosVen": False,
        "jizdyPoRegateVerejne": False, "zamcenoV": None, "mezSporuM": 200})


def nastaveni_dto(n):
    return {**{k: n[k] for k in
               ("coVidiPosadky", "zivyPrenosVen", "jizdyPoRegateVerejne", "zamcenoV")},
            "zamceno": n["zamcenoV"] is not None, "mezSporuM": n.get("mezSporuM", 200)}


def klice_regaty(slug):
    """Klíče všech lodí, které jedou tuhle regatu — pořadatelův pohled.

    Loď bez jediného klíče se vrací taky: otázka zní „má celé pole zapnutý
    tracker?", a na tu loď chybějící ve výpisu neodpovídá.
    """
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    if not z:
        return None

    lode = sorted({u["lod"] for u in z.get("ucasti", [])
                   if u.get("stav", "Potvrzena") in ("Prihlasena", "Potvrzena")})
    vysledek = []
    for nazev in lode:
        lod_id = PRIHLASKA_ID.get(nazev)
        vysledek.append({
            "lodId": lod_id,
            "lod": LODE.get(nazev, {}).get("nazev", nazev),
            "cisloPlachty": LODE.get(nazev, {}).get("cisloPlachty"),
            "klice": [klic_dto_poradatel(k) for k in sorted(
                (k for k in KLICE.values() if k["lodId"] == lod_id),
                key=lambda k: k["id"])],
        })
    return vysledek


def klic_dto_poradatel(k):
    """Klíč v pořadatelově výpisu regaty: navíc baterie, platforma
    a kormidelník (`KliceSprava.ProRegatuAsync`, Lodě na vodě DR15/DR7).
    Platforma se v mocku střídá podle id, aby šlo vidět obojí."""
    return {**klic_dto(k),
            "baterieProcent": k.get("baterieProcent"),
            "platforma": k.get("platforma") or ("ios" if k["id"] % 3 == 0 else "android"),
            "kormidelnik": bool(k.get("kormidelnik"))}


def klic_regaty(slug, klic_id):
    """Klíč, na který pořadatel té regaty dosáhne — tedy klíč lodi, která ji jede."""
    pole = klice_regaty(slug) or []
    lodi = {l["lodId"] for l in pole}
    k = next((k for k in KLICE.values() if k["id"] == klic_id), None)
    return k if k and k["lodId"] in lodi else None


def klic_pro_sebe(self):
    """
    Klíč, kterým se telefon hlásí <b>o sobě</b> — stačí, že existuje a není
    odebraný (`KliceSprava.ProSebeAsync`). Odepnutý projde schválně, jinak
    by se nemohl připnout zpátky.
    """
    k = KLICE.get((self.headers.get("x-klic-lodi") or "").strip())
    return k if k and not k.get("odebran") else None


def klic_dto(k):
    """Klíč, jak ho vidí kapitán ve výpisu. Bez tajemství — to má jen telefon."""
    return {"id": k["id"], "jmeno": k.get("jmeno"), "vydanV": k["vydanV"],
            "posledniPouzitiV": k.get("posledniPouzitiV"),
            "sleduje": bool(k.get("sleduje", True)),
            "odebran": bool(k.get("odebran"))}


def klic_podle_id(lod_id, klic_id):
    return next((k for k in KLICE.values()
                 if k["id"] == klic_id and k["lodId"] == lod_id), None)


def trasa_dto(t):
    body = t["body"]
    return {
        "lokalniId": t["lokalniId"],
        "lod": t["lod"],
        "regata": t.get("regata"),
        "zdroj": t["zdroj"],
        "zacatek": t["zacatek"],
        "konec": t.get("konec"),
        "pocetBodu": len(body),
        "posunMs": t.get("posunMs"),
        "dokoncena": t.get("dokoncena", False),
        "posledniBod": max(body) if body else None,
    }


def boje_dto(b):
    """Co z bóje vidí klient — `BojeDto`. Přenastavenou od platné nerozliší."""
    return {**{k: b[k] for k in
               ("id", "nazev", "poradi", "sirka", "delka", "presnostM", "postavenaV",
                "postavil", "sebrana", "zdroj")},
            # Fotek může být u bóje víc; mock je drží u záznamu, server
            # vazbou od fotky k bóji (`Fotka.UBojeId`).
            "barva": b.get("barva"), "tvar": b.get("tvar"),
            "znaceni": b.get("znaceni"), "popis": b.get("popis"),
            "fotky": b.get("fotky") or []}


def polohy_zastavky(slug, z):
    """Živé polohy lodí — <b>simulované</b>, protože mock nemá telefony.

    Je to tentýž tvar, jaký vydává `PolohySprava.SnimekAsync`: celé pole
    včetně lodí bez polohy, tři stavy podle stáří a čas serveru v odpovědi.
    Lodě jedou dokola po prvcích trati, aby se na obrazovce dalo poznat,
    že se hýbou; pár jich schválně stárne a mlčí, protože právě na ty se
    pořadatel před procedurou ptá.
    """
    import math
    import time

    uzly = [(b["sirka"], b["delka"]) for b in sorted(
        (b for b in BOJE.get(slug, []) if b["nahrazenaV"] is None and not b["sebrana"]),
        key=lambda b: b["poradi"])]

    lode = sorted({u["lod"] for u in z.get("ucasti", [])
                   if u.get("stav", "Potvrzena") in ("Prihlasena", "Potvrzena")})

    ted = time.time()
    od = ted - 3600
    vysledek = []
    for i, klic in enumerate(lode):
        # Každá třetí loď stárne, každá pátá mlčí úplně — bez nich by
        # obrazovka vypadala, jako že tracking nikdy nevypadne.
        stari = 0.0 if i % 5 else None
        if stari is not None and i % 3 == 0:
            stari = 150.0
        if stari is None:
            vysledek.append({
                "lodId": PRIHLASKA_ID.get(klic, i + 1), "lod": nazev_lodi(klic),
                "cisloPlachty": LODE.get(klic, {}).get("cisloPlachty"),
                "kategorie": KAT.get(klic), "sirka": None, "delka": None,
                "kurz": None, "rychlostMS": None, "casGps": None,
                "stariMs": None, "stav": "Nedostupna"})
            continue

        if len(uzly) >= 2:
            # Pozice po okruhu: fáze podle času a pořadí lodi.
            krok = ((ted - od) / 240.0 + i * 0.11) % 1.0
            kolik = len(uzly)
            misto = krok * kolik
            a = uzly[int(misto) % kolik]
            b = uzly[(int(misto) + 1) % kolik]
            t = misto - int(misto)
            sirka = a[0] + (b[0] - a[0]) * t
            delka = a[1] + (b[1] - a[1]) * t
            kurz = (math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) + 360) % 360
        else:
            sirka, delka, kurz = 49.5163 + i * 0.0004, 14.1651 + i * 0.0004, 180.0

        cas = ted - stari
        vysledek.append({
            "lodId": PRIHLASKA_ID.get(klic, i + 1), "lod": nazev_lodi(klic),
            "cisloPlachty": LODE.get(klic, {}).get("cisloPlachty"),
            "kategorie": KAT.get(klic),
            "sirka": round(sirka, 6), "delka": round(delka, 6),
            "kurz": round(kurz, 1), "rychlostMS": 2.4,
            "casGps": cas_iso(cas),
            "stariMs": int(stari * 1000),
            "stav": "Cerstva" if stari < 60 else ("Starne" if stari < 300 else "Nedostupna")})

    # Okno se už nepředstírá: mock ho má (`OKNA`), takže snímek říká pravdu
    # o tom, jestli závodní den běží. Polohy zůstávají simulované — telefony
    # mock nemá —, ale `oknoBezi` je skutečný stav.
    bezi = okno_bezici(slug) is not None

    # Jedna loď se dvěma telefony na dvou místech (krok 2b posádky na
    # regatu): mapa ukazuje kapitána, telefon posádky je 2,2 km jinde.
    spory = []
    # Spor dává smysl jen u lodi, která dva telefony má (`telefonu_lodi`);
    # jinak by listina kreslila loď bez telefonu, která hlásí dvě místa.
    prvni = next((l for l in vysledek if l["sirka"] is not None and telefonu_lodi(l["lod"]) == 2),
                 next((l for l in vysledek if l["sirka"] is not None), None))
    if prvni:
        spory.append({
            "lodId": prvni["lodId"], "lod": prvni["lod"], "verdikt": "Kapitan",
            "telefony": [
                {"klicId": 9001, "jmeno": "Kapitán", "role": "Kapitan",
                 "sirka": prvni["sirka"], "delka": prvni["delka"], "casGps": prvni["casGps"],
                 "ukazany": True, "vyrazeny": False, "vzdalenostM": 0},
                {"klicId": 9002, "jmeno": "Telefon Petra", "role": None,
                 "sirka": round(prvni["sirka"] + 0.02, 6), "delka": prvni["delka"],
                 "casGps": prvni["casGps"], "ukazany": False, "vyrazeny": True,
                 "vzdalenostM": 2224},
            ]})
    # Zdroj polohy po telefonech (DR7, `ZdrojTelefonu`): všechny GPS, jen
    # jedna loď s androidem hlásí polohu z jiné aplikace — ať je na
    # obrazovce vidět piktogram i podíl v detailu.
    zdroje = []
    podvrh = None
    for l in vysledek:
        if l["sirka"] is None:
            continue
        for k in KLICE.values():
            if k["lodId"] != l["lodId"] or k.get("odebran") or not k.get("sleduje", True):
                continue
            jina = (podvrh in (None, l["lodId"]) and not any(sp["lodId"] == l["lodId"] for sp in spory)
                    and klic_dto_poradatel(k)["platforma"] == "android")
            if jina:
                podvrh = l["lodId"]
            zdroje.append({"lodId": l["lodId"], "klicId": k["id"], "bodu": 380,
                           "podvrzenych": 214 if jina else 0, "posledniPodvrzeny": jina})
    return {"ted": cas_iso(ted), "oknoBezi": bezi, "oknoOd": cas_iso(od), "lode": vysledek,
            "spory": spory, "zdroje": zdroje}


def verejne_polohy(slug, z):
    """Co z poloh jde ven — <b>jen když to rozhodčí pustil a zrovna se jede</b>.

    Obě podmínky musí platit, stejně jako v `PolohySprava.SpoctiVenAsync`.
    Do 25. 10. 2026 tu stál jen běh rozjížďky a přepínač *živý přenos ven*
    se na mocku vyzkoušet nedal vůbec — vysílalo se vždycky.
    """
    snimek = polohy_zastavky(slug, z)
    pusti = nastaveni_regaty(slug)["zivyPrenosVen"]
    # A běží závodní den: rozjížďka může po uzavření dne zůstat „běžící",
    # protože její konec je rozhodnutí rozhodčího, ne dopočet.
    den = okno_bezici(slug) is not None
    jede = pusti and den and any(r.get("stav") == "Probiha" for r in z.get("rozjizdky", []))
    if not jede:
        return {"vysila": False, "ted": snimek["ted"], "lode": []}
    return {"vysila": True, "ted": snimek["ted"],
            "lode": [l for l in snimek["lode"] if l["sirka"] is not None]}


# Obrys nádrže a odpovědi testu „leží to na vodě?". Načítá se z téhož
# souboru, ze kterého ho bere web (`web/lib/orlik-obrys.ts`), aby mock a web
# netvrdily o břehu dvě různé věci. Drží se v paměti: je to kilo a půl bodů
# a test se volá tisíckrát na jednu rozjížďku.
OBRYS = []
VODA_ZNAMA = {}


def _obrys():
    """Prstence obrysu nádrže, načtené z generovaného souboru pro web."""
    if OBRYS:
        return OBRYS
    import json
    import pathlib
    import re

    kde = pathlib.Path(__file__).resolve().parent.parent / "web" / "lib" / "orlik-obrys.ts"
    try:
        text = kde.read_text(encoding="utf-8")
        OBRYS.extend(json.loads(
            re.search(r"=\s*(\[.*\])\s*;?\s*$", text, re.S).group(1).replace("\n", " ")))
    except Exception:
        # Bez obrysu se nic nepokazí, jen se stopy nesrovnají k vodě.
        OBRYS.append([])
    return OBRYS


def na_vode(sirka, delka):
    """Leží bod ve vodě? Týž test bodem v mnohoúhelníku jako `lib/voda.ts`.

    Odpovědi se pamatují po metrové mřížce — bez toho stojí jedna simulovaná
    rozjížďka miliony porovnání a mock je jednovláknový. Hrubší mřížka
    (desetimetrová) nechávala u břehu projít bod, za který ručila sousední
    buňka: z 3 258 bodů jich 23 skončilo na souši.
    """
    klic = (round(sirka, 5), round(delka, 5))
    if klic in VODA_ZNAMA:
        return VODA_ZNAMA[klic]

    uvnitr = False
    for prstenec in _obrys():
        v = False
        j = len(prstenec) - 1
        for i in range(len(prstenec)):
            xi, yi = prstenec[i]
            xj, yj = prstenec[j]
            if (yi > sirka) != (yj > sirka):
                x = (xj - xi) * (sirka - yi) / (yj - yi) + xi
                if delka < x:
                    v = not v
            j = i
        if v:
            uvnitr = True
            break

    VODA_ZNAMA[klic] = uvnitr
    return uvnitr


def k_vode(sirka, delka, smerX, smerY):
    """Srovná bod na vodu kolmo ke směru jízdy.

    <b>Přímka mezi dvěma bójemi vede přes kopec častěji, než by člověk
    řekl</b> (změřeno v `lib/voda.ts`: noha 600–1 200 m v 65 % případů), a
    simulovaná stopa po ní pak leze do lesa — Filip to vyfotil 26. 10. 2026
    (*„proč je trasa mimo vodu?"*). Orlík je zatopené údolí, takže kolmo ke
    směru jízdy je voda skoro vždycky blízko: stačí popojít stranou.
    """
    if na_vode(sirka, delka):
        return sirka, delka

    # Kolmice ke směru nohy, ve stupních na metr.
    kx, ky = -smerY, smerX
    for metru in range(40, 1200, 40):
        for znamenko in (1, -1):
            s2 = sirka + ky * metru * znamenko / 111320.0
            d2 = delka + kx * metru * znamenko / (111320.0 * 0.65)
            if na_vode(s2, d2):
                return s2, d2
    return None


def zaznam_rozjizdky(slug, z, cislo, pro_spravu=False):
    """Záznam dojeté rozjížďky — <b>simulovaný</b>, stejně jako živé polohy.

    Tvar je tentýž, jaký vydává `PolohySprava.ZaznamAsync`, a podmínky taky:
    přepínač *živý přenos ven* a dokončená rozjížďka se známým startem.
    Mock nemá telefony, takže stopy dopočítá týmž okruhem po prvcích trati
    jako `polohy_zastavky` — jen pro časy v minulosti, ne pro „teď".

    Délka rozjížďky se v mocku nebere z `konecV` (bývá prázdné), ale
    z pevných čtyřiceti minut: na podobu přehrávky to stačí a nevymýšlí se
    tím údaj, který by se dal splést se zapsaným koncem.
    """
    import math

    # Pořadatel a rozhodčí vidí záznam i bez *živého přenosu ven* a i z běžící
    # rozjížďky: přepínač rozhoduje o divákovi, ne o závodním výboru, a kdo
    # tohle čte, vidí živé polohy stejně. Totéž dělá `ZaznamProSpravuAsync`.
    pusti = pro_spravu or nastaveni_regaty(slug)["zivyPrenosVen"]
    r = next((x for x in z.get("rozjizdky", []) if x.get("cislo") == cislo), None)
    hotova = pro_spravu or (r or {}).get("stav") == "Dokoncena"
    if not pusti or not r or not hotova or not r.get("startV"):
        return {"vydava": False, "od": None, "do": None, "lode": []}

    from datetime import datetime, timedelta

    # Čas startu nese „Z", a `fromisoformat` ho do Pythonu 3.11 nepřijme —
    # na stroji s 3.9 pak záznam padal na `ValueError` a tabule místo
    # zrychleného review dostávala prázdnou odpověď (nalezeno 26. 10. 2026).
    start = datetime.fromisoformat(r["startV"].replace("Z", "+00:00"))
    od = start - timedelta(minutes=5)
    do = start + timedelta(minutes=40)

    uzly = [(b["sirka"], b["delka"]) for b in sorted(
        (b for b in BOJE.get(slug, []) if b["nahrazenaV"] is None and not b["sebrana"]),
        key=lambda b: b["poradi"])]
    if len(uzly) < 2:
        return {"vydava": True, "od": od.isoformat(), "do": do.isoformat(), "lode": []}

    lode = sorted({u["lod"] for u in z.get("ucasti", [])
                   if u.get("stav", "Potvrzena") in ("Prihlasena", "Potvrzena")})

    krok_s = 15
    kroku = int((do - od).total_seconds() // krok_s)
    vysledek = []
    for i, klic in enumerate(lode):
        # Každá pátá loď záznam nemá — telefon nejel, a to se stává.
        if i % 5 == 4:
            continue
        body = []
        for k in range(kroku + 1):
            cas = od + timedelta(seconds=k * krok_s)
            # <b>Pole vyráží od startu pohromadě a teprve se roztahuje.</b>
            # Fáze podle lodi by ho na začátku rozsypala po celé trati,
            # takže by přehrávka začala tím, co má být její pointa — a
            # mapa by se hned zkraje musela oddálit na celou nádrž.
            postup = min(1.0, k / max(kroku, 1) * (1.0 + (i % 7) * 0.035))
            misto = postup * (len(uzly) - 1)
            a = uzly[min(int(misto), len(uzly) - 1)]
            b = uzly[min(int(misto) + 1, len(uzly) - 1)]
            t = misto - int(misto)
            stranou = math.sin(k * 0.21 + i) * 0.00045
            sirka = a[0] + (b[0] - a[0]) * t + stranou
            delka = a[1] + (b[1] - a[1]) * t + stranou * 0.6
            # Směr nohy, kvůli srovnání na vodu kolmo k němu.
            dx = (b[1] - a[1]) * 0.65
            dy = b[0] - a[0]
            dl = math.hypot(dx, dy) or 1.0
            na = k_vode(sirka, delka, dx / dl, dy / dl)
            if na is None:
                # Voda se nenašla ani stovky metrů stranou: radši bod
                # vynechat než loď postavit na kopec.
                continue
            body.append({"cas": cas.isoformat(), "sirka": na[0], "delka": na[1]})
        vysledek.append({
            "lodId": PRIHLASKA_ID.get(klic, i + 1), "nazev": nazev_lodi(klic),
            "kategorie": KAT.get(klic), "body": body,
        })

    return {"vydava": True, "od": od.isoformat(), "do": do.isoformat(), "lode": vysledek}


def nazev_lodi(klic):
    """Jméno lodi, jak ho vydává API (`Lod.Nazev`), ne klíč z dat.

    Účasti i přihlášky nesou **klíč**, kdežto `PolohaLodi.Lod` a
    `LodZaznamu.Nazev` v API nesou jméno. Dokud to mock nerozlišoval,
    jely živé polohy i záznam pod jmény jako `cervene-cafe` — a na tabuli
    to vypadalo jako vada webu, ne mocku.
    """
    return LODE.get(klic, {}).get("nazev", klic)


def cas_iso(sekundy):
    """Unixový čas na ISO v UTC — tak, jak ho posílá API."""
    from datetime import datetime, timezone

    return datetime.fromtimestamp(sekundy, timezone.utc).isoformat().replace("+00:00", "Z")


def trat_aktualni(slug):
    """Trať, na které se zrovna pracuje. Nejnovější vyhrává."""
    vse = TRATE.get(slug) or []
    return vse[-1] if vse else None


def trat_zaloz(slug, stav="Rozestaveno", nahrazuje=None):
    TRAT_ID[0] += 1
    t = {"id": TRAT_ID[0], "stav": stav, "zalozenaV": ted_iso(),
         "prijatoV": None, "prijal": None, "duvodVraceni": None,
         "rozjizdkaId": None, "nahrazujeId": nahrazuje,
         "zkracenoUPrvkuId": None, "zkracenoV": None, "zkratil": None}
    TRATE.setdefault(slug, []).append(t)
    return t


def rozjizdka_trati(slug, t):
    """Rozjížďka, které trať patří, nebo None. Mock drží `rozjizdkaId` jako
    **číslo** rozjížďky: rozjížďky tu vlastní id nemají a číslo je stejně
    to, čím se adresují v API."""
    if t.get("rozjizdkaId") is None:
        return None
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    return next((r for r in (z or {}).get("rozjizdky", [])
                 if r["cislo"] == t["rozjizdkaId"]), None)


def zamek_jizdy(slug, t):
    """TR7: (věta, proč trať nejde přijmout, číslo rozjížďky, která ji jede).
    Opsané z `Stavba.ProcNejdePrijmoutPoZnameni` a `Stavba.ZamcenoJizdou`:
    hranice je vyzývací znamení, start mínus délka procedury regaty."""
    r = rozjizdka_trati(slug, t)
    if r is None or not r.get("startV") or r.get("stav") == "Zrusena":
        return None, None
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo
    z = next((x for x in D["zavody"] if x["slug"] == slug), None) or {}
    start = datetime.fromisoformat(r["startV"].replace("Z", "+00:00"))
    znameni = start - timedelta(minutes=z.get("delkaProceduryMin", 5))
    if _ted() < znameni:
        return None, None
    proc = (f"Po vyzývacím znamení ({znameni.astimezone(ZoneInfo('Europe/Prague')):%H:%M}) se trať "
            f"pro {r['cislo']}. rozjížďku měnit nesmí.")
    jede = r["cislo"] if r.get("stav", "Planovana") in ("Planovana", "Probiha") else None
    return proc, jede


def otisk_trati(prvky):
    """
    Otisk předpisu trati — opsané z `TratSprava.Otisk`. Prázdná trať
    předpis nemá, takže `None`: prázdno není předpis a dvě prázdné tratě
    spolu nemají nic společného.
    """
    if not prvky:
        return None
    return "|".join(
        ":".join(str(x) for x in (p["typ"], p.get("bojeAId"), p.get("bojeBId"),
                                  p.get("strana"), p.get("smer")))
        for p in sorted(prvky, key=lambda p: (p["poradi"], p["id"])))


def trat_odjeta(slug, t):
    """Jelo se podle téhle trati? Opsané z `TratSprava.OdjetaAsync`.

    Trať rozjížďky se pozná podle **své** rozjížďky — odstartovala, tedy se
    podle ní jelo. U trati, která rozjížďce nepatří, se to dopočítá z času."""
    if (r := rozjizdka_trati(slug, t)) is not None:
        return r.get("startV") is not None
    if not t["prijatoV"]:
        return False
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    return any((r.get("startV") or "") >= t["prijatoV"] for r in (z or {}).get("rozjizdky", []))


def prvek_dto(slug, p):
    def konec(id_boje):
        b = next((x for x in BOJE.get(slug, []) if x["id"] == id_boje), None)
        # <b>Zdroj, barva, tvar a počet fotek</b> přibyly 21. 11. 2026
        # (nález C druhého konzilia): řádka trati i detail prvku se z toho
        # kreslí. Jde ven **počet** fotek, ne seznam — řádka z něj
        # potřebuje jedinou věc, jestli stav „chybí fotka" vznikne.
        return None if not b else {"id": b["id"], "nazev": b["nazev"],
                                   "sirka": b["sirka"], "delka": b["delka"],
                                   "zdroj": b["zdroj"],
                                   "znaceni": b.get("znaceni"),
                                   "barva": b.get("barva"), "tvar": b.get("tvar"),
                                   "fotek": len(b.get("fotky") or [])}

    return {"id": p["id"], "typ": p["typ"], "poradi": p["poradi"], "strana": p["strana"],
            "smer": p.get("smer"), "druhStartu": p.get("druhStartu"),
            "poznamka": p["poznamka"], "a": konec(p["bojeAId"]),
            "b": konec(p["bojeBId"]) if p["bojeBId"] else None}


def prvky_na_boji(slug, id_boje, trat_id=None):
    """Prvky nepřijatých tratí regaty, které stojí na bóji. Opsané z filtru
    `BojeSprava.PrepojPrvkyAsync`: `trat_id` zúží na jednu trať."""
    for t in TRATE.get(slug) or []:
        if t["stav"] == "Prijato" or (trat_id is not None and t["id"] != trat_id):
            continue
        for p in PRVKY.get(t["id"], []):
            if id_boje in (p["bojeAId"], p.get("bojeBId")):
                yield p


def nastupce_boje(slug, stara):
    """Poslední přenastavení v řadě, jen když není sebrané. Opsané
    z `BojeSprava.NastupceAsync`."""
    seznam = BOJE.get(slug) or []
    akt, krok = stara, 0
    while krok < 100:
        dalsi = next((b for b in seznam if b.get("nahrazujeId") == akt["id"]), None)
        if not dalsi:
            break
        akt, krok = dalsi, krok + 1
    return akt if akt is not stara and not akt["sebrana"] else None


def trat_vybrana(slug, trat_id):
    """Trať, kterou si obrazovka vybrala — nebo nejnovější, když si
    nevybrala. Opsané z `TratSprava.VybranaAsync`.

    <b>Cizí trať se nevydá</b>: kontroluje se, že id patří téhle regatě.
    Mock to dřív neuměl vůbec a vracel pořád nejnovější, takže se na něm
    nedala překontrolovat oprava, kvůli které akce sahaly na cizí trať
    (397900b)."""
    if trat_id is None:
        return trat_aktualni(slug)
    return next((x for x in TRATE.get(slug) or [] if x["id"] == trat_id), None)


def ukon_dto(u):
    return {k: u[k] for k in (
        "id", "druh", "vlajka", "prvekId", "prvekPoradi", "prvekTyp",
        "kurz", "delka", "nahradniSirka", "nahradniDelka", "poznamka", "vyhlasenoV")}


def ukony_rozjizdky(slug, cislo):
    """Co platí pro rozjížďku, v pořadí vyhlášení."""
    return [ukon_dto(u) for u in UKONY.get((slug, cislo), [])]


def prvky_trati(slug, trat_id=None):
    t = trat_vybrana(slug, trat_id)
    if not t:
        return []
    vse = PRVKY.get(t["id"], [])
    return [prvek_dto(slug, p) for p in sorted(vse, key=lambda p: (p["poradi"], p["id"]))]


def trat_na_vyber(slug, t):
    """Řádek nabídky „jede se tahle". Opsané z `TratNaVyberDto`."""
    return {"id": t["id"], "stav": t["stav"], "cisloRozjizdky": t.get("rozjizdkaId"),
            "prijatoV": t["prijatoV"], "pocetPrvku": len(PRVKY.get(t["id"], [])),
            "odjeta": trat_odjeta(slug, t), "jdePriradit": t.get("rozjizdkaId") is None,
            # Otisk mock nevydával vůbec, takže „Totéž jedou ještě…" se na
            # něm nedalo vidět ani vyzkoušet (19. 10. 2026).
            "otisk": otisk_trati(PRVKY.get(t["id"], [])),
            "smiPrijmout": smi_ted("Rozhodci") and proc_nejde_prijmout(t["stav"]) is None,
            "procNejdePrijmout": zamek_jizdy(slug, t)[0],
            "zamcenoJizdou": zamek_jizdy(slug, t)[1]}


def volna_rozjizdka(slug, cislo):
    """(číslo, None), když rozjížďka může trať převzít — jinak (None, důvod).
    Opsané z `TratSprava.VolnaRozjizdkaAsync`."""
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    if not any(r["cislo"] == cislo for r in (z or {}).get("rozjizdky", [])):
        return None, f"Rozjížďka číslo {cislo} u téhle regaty není."
    if any(x.get("rozjizdkaId") == cislo for x in TRATE.get(slug) or []):
        return None, "Tahle rozjížďka už trať má. Když se přestavuje, použij přestavbu."
    return cislo, None


def proc_nejde_klon(stav, rozhodci):
    """Opsané z `Stavba.ProcNejdeKlon`."""
    if stav in ("Rozestaveno", "Hotovo"):
        return None
    if stav == "Prijato":
        return None if rozhodci else (
            "Přijmout trať smí jen rozhodčí. Naklonuj ji jako hotovou a nech ji přijmout.")
    return "Klon nemůže začít v přestavbě — přestavuje se trať, která už stojí."


def proc_nejde_prvek(slug, v, trat_id=None):
    """Opsané z `Prvky.ProcNejde` a `PrvkySprava.ProcNejdeAsync`."""
    if (zamceno := proc_nejde_stavet(slug, trat_id)):
        return zamceno
    if not trat_vybrana(slug, trat_id):
        return "Tahle regata zatím nemá ani jednu bóji, takže ani trať."

    typ = v.get("typ")
    if typ not in ("OtocnaBoje", "Brana", "Odskok", "Start", "Cil",
                   "PrujezdniBoje", "OtocnaZona", "OtocnaBrana"):
        return "Neznámý typ prvku."

    # Směr průjezdu patří linii, startovní i cílové — mapka z něj kreslí
    # šipku. Druh vytyčení je jen startu.
    if v.get("smer") and typ not in ("Start", "Cil"):
        return "Směr průjezdu se uvádí jen u startu a cíle."
    if v.get("druhStartu") and typ != "Start":
        return "Čím je start vytyčený, se uvádí jen u startu."

    ma_boji = v.get("bojeBId") is not None
    ma_bod = v.get("konecBSirka") is not None and v.get("konecBDelka") is not None
    # Jednokoncové jsou jen bóje samotné. Odskok má dva konce schválně:
    # otočná a hned za ní odskoková, dohromady jedno místo v řadě.
    dvoukonec = typ not in ("OtocnaBoje", "PrujezdniBoje")

    if ma_boji and ma_bod:
        return "Druhý konec je buď bóje, nebo bod — ne obojí."
    if dvoukonec:
        if not ma_boji and not ma_bod:
            return ("Tenhle prvek má dva konce. Vyber druhou bóji, nebo zadej bod "
                    "(třeba plavidlo komise).")
        if ma_bod and not (v.get("konecBPopis") or "").strip():
            return ("Napiš, čím ten druhý konec je — „plavidlo komise“, „bod na břehu“. "
                    "Bez toho se na vodě nepozná, kam se pluje.")
    elif ma_boji or ma_bod:
        return ("Tenhle prvek je jedna bóje. Dva konce má start, cíl, brána, "
                "otočná brána, odskok a otočná linie.")

    if len((v.get("konecBPopis") or "").strip()) > 60:
        return "Popis konce má nejvýš 60 znaků."
    if len((v.get("poznamka") or "").strip()) > 200:
        return "Poznámka má nejvýš 200 znaků. Na delší vysvětlení je plachetní směrnice."
    if v.get("strana") and typ not in ("OtocnaBoje", "Odskok", "PrujezdniBoje"):
        # Otočná brána tu schválně není: i když se v ní otáčí, stranu volí
        # loď. Opsané z `Prvky.StranaPatri`.
        return ("Strana se uvádí u otočné bóje, průjezdní bóje a odskoku. "
                "U brány — i té otočné — si ji volí loď, u startu a cíle "
                "rozhoduje směr průjezdu.")
    if v.get("bojeAId") == v.get("bojeBId"):
        return "Oba konce nemůžou být tatáž bóje."

    for id_boje in (v.get("bojeAId"), v.get("bojeBId")):
        if id_boje is None:
            continue
        b = next((x for x in BOJE.get(slug, []) if x["id"] == id_boje), None)
        if not b:
            return "Taková bóje u téhle regaty není."
        if b["sebrana"]:
            return "Ta bóje je sebraná z vody, takže k prvku na trati patřit nemůže."
        if b["nahrazenaV"]:
            return "Ta bóje je přenastavená. Vyber tu, která na trati stojí teď."

    return None


def trat_na_rade(slug):
    """Přijatá trať rozjížďky, která je na řadě. Opsané z
    `TratSprava.NaRadeAsync`.

    Pořadí je probíhající → nejbližší plánovaná → poslední dokončená,
    a když ta svou přijatou trať nemá, spadne se na nejnovější přijatou.
    Mock to dřív řešil jen tím posledním krokem, takže lokálně ukazoval
    jinou trať než API — a scénáře o mapce a tabuli by lhaly."""
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    rozjizdky = [r for r in (z or {}).get("rozjizdky", []) if r.get("stav") != "Zrusena"]

    na_rade = (next((r for r in rozjizdky if r.get("stav") == "Probiha"), None)
               or next(iter(sorted((r for r in rozjizdky if r.get("stav") == "Planovana"),
                                   key=lambda r: r["cislo"])), None)
               or next(iter(sorted((r for r in rozjizdky if r.get("stav") == "Dokoncena"),
                                   key=lambda r: -r["cislo"])), None))

    if na_rade is not None:
        jeji = [x for x in TRATE.get(slug) or []
                if x.get("rozjizdkaId") == na_rade["cislo"] and x["stav"] == "Prijato"]
        if jeji:
            return jeji[-1]

    # Záloha se taky ptá, jestli se ta rozjížďka jede — jinak by vydala
    # trať zrušené rozjížďky a tabule by o ní hlásila „Trať schválena".
    # Opsané z `NaRadeAsync`; trať bez rozjížďky zůstává, ta se neruší.
    zrusene = {r["cislo"] for r in (z or {}).get("rozjizdky", [])
               if r.get("stav") == "Zrusena"}
    return next((x for x in reversed(TRATE.get(slug) or [])
                 if x["stav"] == "Prijato" and x.get("rozjizdkaId") not in zrusene), None)


def verejne_rozjizdky(slug):
    """Čísla rozjížděk, které mají přijatou trať — vzestupně. Opsané
    z `TratSprava.VerejneRozjizdkyAsync`: trať bez rozjížďky se nedá
    adresovat a zrušená rozjížďka se nejede, takže do výčtu nepatří."""
    z = next((x for x in D["zavody"] if x["slug"] == slug), None)
    zrusene = {r["cislo"] for r in (z or {}).get("rozjizdky", [])
               if r.get("stav") == "Zrusena"}
    return sorted({t["rozjizdkaId"] for t in TRATE.get(slug) or []
                   if t["stav"] == "Prijato" and t.get("rozjizdkaId") is not None
                   and t["rozjizdkaId"] not in zrusene})


def trat_verejna(slug, rozjizdka=None):
    """Trať pro diváka, nebo None. Opsané z `TratSprava.VerejnaAsync`:
    nepřijatá se nevydá vůbec, u přestavby se vrací jen příznak.

    Bóje se berou k okamžiku přijetí. Mock drží sebrání jako příznak, ne
    čas — vyjde to nastejno, protože sebrat se dá jen u odemčené trati.

    `rozjizdka` vybere trať konkrétní rozjížďky; bez ní se vydá ta na řadě.
    Neznámé číslo vrací None, tedy 404 — vydat místo toho jinou trať by
    diváka tiše poslalo na špatnou vodu (Filip, 20. 10. 2026)."""
    rozjizdky = verejne_rozjizdky(slug)

    # Nejnovější trať rozhoduje jen o přestavbě: to je ta, která se právě
    # mění ve vodě. Jinak se vydává **nejnovější přijatá** — čerstvý klon
    # ve stavu `Hotovo` by jinak veřejně shodil trať, podle které se pluje.
    # Přestavba zamlčí jen trať na řadě: kdo si vybral konkrétní rozjížďku,
    # dostane její trať, protože ta se nepřestavuje.
    if rozjizdka is None and (a := trat_aktualni(slug)) and a["stav"] == "Prestavba":
        return {"prestavba": True, "prijatoV": None, "cisloRozjizdky": None,
                "boje": [], "prvky": [], "rozjizdky": rozjizdky}

    if rozjizdka is None:
        t = trat_na_rade(slug)
    else:
        jeji = [x for x in TRATE.get(slug) or []
                if x.get("rozjizdkaId") == rozjizdka and x["stav"] == "Prijato"
                and rozjizdka in rozjizdky]
        t = jeji[-1] if jeji else None
    if not t:
        return None

    prijato = t["prijatoV"]
    stojici = [b for b in BOJE.get(slug, [])
               if b["postavenaV"] <= prijato
               and (b["nahrazenaV"] is None or b["nahrazenaV"] > prijato)
               and not b["sebrana"]]
    # Veřejně jde ven **trať jako řada prvků**: divák potřebuje vědět, co je
    # čára a co značka. Bóje zůstávají vedle toho, protože starší klient
    # o prvcích neví a bez nich by mu trať zmizela úplně.
    def verejny_konec(p, ktery):
        id_boje = p["bojeAId"] if ktery == "a" else p["bojeBId"]
        if id_boje:
            b = next((x for x in BOJE.get(slug, []) if x["id"] == id_boje), None)
            # Fotky jdou ven s tratí od 15. 10. 2026 — závodník podle nich
            # značku na vodě pozná.
            return None if not b else {"nazev": b["nazev"], "sirka": b["sirka"],
                                       "delka": b["delka"],
                                       "barva": b.get("barva"), "tvar": b.get("tvar"),
                                       "znaceni": b.get("znaceni"),
                                       "fotky": b.get("fotky") or []}
        return None

    vsechny = sorted(PRVKY.get(t["id"], []), key=lambda p: (p["poradi"], p["id"]))

    return {"prestavba": False, "prijatoV": prijato,
            "cisloRozjizdky": t.get("rozjizdkaId"),
            "rozjizdky": rozjizdky,
            # Zkrácení jde ven i závodníkovi: musí vidět, kde je teď cíl.
            "zkracenoUPrvkuId": t.get("zkracenoUPrvkuId"),
            "zkracenoV": t.get("zkracenoV"),
            "boje": [{"nazev": b["nazev"], "poradi": b["poradi"],
                      "sirka": b["sirka"], "delka": b["delka"],
                      "barva": b.get("barva"), "tvar": b.get("tvar"),
                      "znaceni": b.get("znaceni")}
                     for b in sorted(stojici, key=lambda b: (b["poradi"], b["id"]))],
            # Id jde ven: bez něj nejde spárovat zkrácení, které se vydává
            # jako `zkracenoUPrvkuId`.
            "prvky": [{"id": p["id"], "typ": p["typ"], "poradi": p["poradi"],
                       "strana": p["strana"],
                       "smer": p.get("smer"), "druhStartu": p.get("druhStartu"),
                       "poznamka": p["poznamka"], "a": verejny_konec(p, "a"),
                       "b": verejny_konec(p, "b")}
                      for p in vsechny]}


def trat_dto(slug, t):
    rozhodci = smi_ted("Rozhodci")
    stavitel = rozhodci or smi_ted("Organizator", slug)
    return {**{k: t[k] for k in
               ("id", "stav", "zalozenaV", "prijatoV", "prijal", "duvodVraceni", "rozjizdkaId",
                "nahrazujeId")},
            "cisloRozjizdky": t.get("rozjizdkaId"),
            "odjeta": trat_odjeta(slug, t),
            "smiHlasitHotovo": stavitel and proc_nejde_hotovo(t["stav"]) is None,
            "smiPrijmout": rozhodci and proc_nejde_prijmout(t["stav"]) is None,
            "smiPrestavet": stavitel and proc_nejde_prestavba(t["stav"]) is None,
            "zkracenoUPrvkuId": t.get("zkracenoUPrvkuId"),
            "zkracenoV": t.get("zkracenoV"),
            "zkratil": t.get("zkratil"),
            # Opsané z `TratSprava.DtoAsync`: zkracuje rozhodčí a jen to,
            # co se zrovna jede.
            "smiZkratit": rozhodci and t.get("rozjizdkaId") is not None
                          and (rozjizdka_trati(slug, t) or {}).get("stav") == "Probiha",
            "procNejdePrijmout": zamek_jizdy(slug, t)[0],
            "zamcenoJizdou": zamek_jizdy(slug, t)[1]}


# Pravidla přechodů, opsaná z `Stavba` — i s hláškami, aby se v prohlížeči
# zkoušelo totéž, co uvidí člověk na vodě.
def proc_nejde_hotovo(stav):
    if stav in ("Rozestaveno", "Prestavba"):
        return None
    if stav == "Hotovo":
        return "Hotovo už je nahlášené, trať čeká na rozhodčího."
    return "Trať je přijatá a zamčená. Na úpravu ji nejdřív odemkni přestavbou."


def proc_nejde_hotovo_kvuli_znackam(chybejici):
    """
    Hotovo nejde nahlásit, dokud prvek stojí na sebrané značce — opsané
    z `Stavba.ProcNejdeHotovoKvuliZnackam`. Založit takový prvek nejde,
    ale bóje se dá sebrat až potom.
    """
    if not chybejici:
        return None
    vypis = ", ".join(f"{poradi}. ({znacka})" for poradi, znacka in chybejici)
    if len(chybejici) == 1:
        return (f"Prvek {vypis} stojí na značce, která je sebraná z vody. "
                "Pípni ji znovu, nebo prvek smaž — jinak by trať vedla "
                "k bóji, která tam není.")
    return (f"Tyhle prvky stojí na značkách sebraných z vody: {vypis}. "
            "Pípni je znovu, nebo prvky smaž — jinak by trať vedla k bójím, "
            "které tam nejsou.")


def proc_nejde_prijmout(stav):
    if stav == "Hotovo":
        return None
    if stav == "Prijato":
        return "Tahle trať je už přijatá."
    return "Stavitelé zatím nehlásili hotovo. Přijmout jde trať, o které někdo řekl, že stojí."


def proc_nejde_vratit(stav, duvod):
    if stav != "Hotovo":
        return "Vrátit jde jen trať, která čeká na přijetí."
    oriznuty = (duvod or "").strip()
    if not oriznuty:
        return ("Napiš, co na trati chybí. Vrácení bez důvodu je jen „ne“ a stavitelé "
                "nevědí, co mají dodělat.")
    return "Důvod má nejvýš 300 znaků." if len(oriznuty) > 300 else None


def proc_nejde_prestavba(stav):
    if stav == "Prijato":
        return None
    if stav == "Prestavba":
        return "Trať se už přestavuje."
    return "Přestavět jde jen přijatá trať. Rozestavěnou prostě dostav."


def proc_nejde_stavet(slug, trat_id=None):
    """
    Do přijaté trati se nesahá — ani pípnutím, ani sebráním.

    Zámek platí na tu trať, které se úkon týká. Bez `trat_id` zůstává
    dohad „nejnovější" jako u API (`ProcNejdeStavetAsync` má `tratId`
    nepovinné) — pípnutí patří regatě, ne trati.
    """
    t = trat_vybrana(slug, trat_id)
    if t and t["stav"] == "Prijato":
        return ("Trať je přijatá rozhodčím a zamčená. Na úpravu ji nejdřív odemkni "
                "přestavbou — veřejně se tím řekne, že se přestavuje.")
    return None


def _nasad_boje():
    if not D["zavody"]:
        return

    def boje(nazev, poradi, sirka, delka, presnost, postavena, nahrazena=None, sebrana=False,
             zdroj="Telefon", barva=None, tvar=None, znaceni=None, popis=None):
        BOJE_ID[0] += 1
        return {
            "id": BOJE_ID[0], "nazev": nazev, "poradi": poradi,
            "sirka": sirka, "delka": delka, "presnostM": presnost,
            "postavenaV": postavena, "postavil": JA["zobrazovane"],
            "nahrazenaV": nahrazena, "sebrana": sebrana,
            "sebranaV": postavena if sebrana else None, "zdroj": zdroj,
            "barva": barva, "tvar": tvar,
            "znaceni": znaceni, "popis": popis,
        }

    # Trať u zastávky, na které stojí zkouška ovládání — tam má roli
    # organizátora `milos`, takže se obrazovka dá zkoušet i za pořadatele,
    # ne jen za správce. Dvě platné bóje a jedna přenastavená, aby bylo
    # na čem vidět, že se nic nepřepsalo.
    slug = ZAVOD_DVOU_ZAPISOVATELU or D["zavody"][0]["slug"]
    BOJE[slug] = [
        # <b>Linie nemá levobok</b> (nález J4): konec se jmenuje tím, co
        # na něm stojí — startovní plavidlo, startovní bóje.
        boje("start u plavidla", 1, 49.5163, 14.1651, 4.0, "2026-10-08T07:12:00+00:00",
             znaceni="Plavidlo"),
        # <b>Tvar i barva tu nejsou ozdoba.</b> Dokud je neměla žádná
        # otočná, ukazoval seznam trati čtyři kolečka a jedno prázdné
        # místo — slovník tvarů (kuželová, válcová, plovatka, sférický
        # vršek) se na obrazovku nedostal a nedalo se posoudit.
        # Přenastavená bóje má tvar týž: je to ta samá bóje jinde.
        # <b>Otočná je žlutý válec se sférickým vrškem</b>, ten „mimoň"
        # (Filip, 26. 11. 2026) — tvar sportovní zóny, jen bez nápisu
        # SPORT; barva může být i červená nebo zelená. Stála tu oranžová
        # kuželová, což bylo dvakrát špatně: směrnice ročníku říkají
        # „otočné znaky jsou žluté nafukovací", a <b>žlutá kuželová je
        # vždycky zákaz vplutí</b>. Mock má o ročníku mluvit pravdu —
        # posuzuje se podle něj, jak obrazovka vypadá.
        boje("bóje 1", 2, 49.5201, 14.1702, 6.0, "2026-10-08T07:20:00+00:00",
             nahrazena="2026-10-08T08:05:00+00:00",
             barva="Zluta", tvar="SferickyVrsek", znaceni="NaseBoje"),
        boje("bóje 1", 2, 49.5208, 14.1711, 3.0, "2026-10-08T08:05:00+00:00",
             barva="Zluta", tvar="SferickyVrsek", znaceni="NaseBoje"),
        # Jedna odečtená z mapy, ať je na čem vidět, že se měřená od
        # opsané pozná — a že u ní přesnost schválně chybí.
        boje("cíl", 3, 49.4957254, 14.1841419, None, "2026-10-08T08:40:00+00:00",
             zdroj="Mapa", barva="Cervena", tvar="Valcova", znaceni="NaseBoje"),
    ]

    # Jako migrace: regata, která bóje má, dostane trať ve stavu
    # `Rozestaveno`. Přijetí dodnes neexistovalo, takže nikdo nic nepotvrdil.
    trat_zaloz(slug)

    # <b>Dvě přijaté tratě, každá jiné rozjížďce.</b> Bez nich se lokálně
    # nedal vyzkoušet stav, který Filip 20. 10. 2026 hlásil z produkce:
    # *„tady se zobrazuje pouze jedna trať, i když je veřejná trať i ke
    # druhé rozjížďce."* Mock měl jedinou trať, a tu rozestavěnou — veřejná
    # stránka trati tedy lokálně vracela 404 a přepínání nebylo na čem
    # ukázat.
    #
    # Liší se schválně: druhá objíždí otočnou z druhé strany. Kdyby byly
    # stejné, přepnutí záložky by vypadalo, že nic neudělalo.
    start, _, otocna, cil = BOJE[slug]

    # <b>Tři bóje navíc kvůli rozestavěné trati níž.</b> Bez brány se na
    # mocku nedá zkusit dvoukoncový prvek a bez druhého konce startu by
    # řádka hlásila „chybí druhý konec" u všeho.
    startovni, levá, pravá = (
        boje("start u bóje", 4, 49.5159, 14.1668, 3.0, "2026-10-08T07:14:00+00:00",
             barva="Zluta", tvar="SferickyVrsek", znaceni="NaseBoje"),
        boje("brána levá", 5, 49.5188, 14.1739, 5.0, "2026-10-08T07:31:00+00:00",
             barva="Zluta", tvar="Kulova", znaceni="NaseBoje"),
        # Tahle je **odečtená z mapy**, ne změřená u bóje: v plánu z
        # kanceláře poloha je, ale fyzicky se k ní ještě nejelo. Na řádce
        # z toho vznikne stav „z plánu", tedy práce, ne závada. Přesnost
        # u takové schválně chybí — tu umí říct jen měření.
        boje("brána pravá", 6, 49.5192, 14.1751, None, "2026-10-08T07:33:00+00:00",
             zdroj="Mapa", barva="Ruzova", tvar="Kulova", znaceni="NaseBoje"),
    )
    BOJE[slug] += [startovni, levá, pravá]
    for cislo, strana in ((1, "PoPrave"), (2, "PoLeve")):
        t = trat_zaloz(slug, "Prijato")
        t["rozjizdkaId"] = cislo
        t["prijatoV"] = f"2026-10-08T09:{cislo:02d}:00+00:00"
        t["prijal"] = JA["zobrazovane"]
        # Hodnoty musí sedět s enumy v API (`TypPrvku`, `StranaPrvku`,
        # `SvetovaStrana`, `DruhStartu`) — vymyšlená hodnota se na webu
        # vykreslí surově a mock tím lže o tvaru dat.
        for poradi, (typ, boje, bok, smer) in enumerate((
            ("Start", start, None, "S"),
            ("OtocnaBoje", otocna, strana, None),
            ("Cil", cil, None, "J"),
        ), start=1):
            PRVEK_ID[0] += 1
            PRVKY.setdefault(t["id"], []).append({
                "id": PRVEK_ID[0], "typ": typ, "poradi": poradi,
                "strana": bok, "poznamka": None,
                "bojeAId": boje["id"], "bojeBId": None,
                "smer": smer,
                "druhStartu": "PevnaLinie" if typ == "Start" else None,
            })

    # <b>A nakonec rozestavěná trať pro třetí rozjížďku.</b> Je nejnovější,
    # takže ji `trat_aktualni` vybere — a stavitelská obrazovka tím má na
    # čem stát. Dokud tu byly jen dvě přijaté, otevřel ji stavitel do
    # zámku: řádky by hlásily „čeká na odemčení" a nešlo by zkusit nic.
    #
    # Trať je schválně složená tak, aby se na ní poznalo, co rozhodlo
    # druhé konzilium (21. 11. 2026):
    #
    # - **otočná je v trati dvakrát, pokaždé jiným bokem** — na ose z ní
    #   musí být jeden řádek s `2×` a předpisem „ponechat po levoboku,
    #   pak ponechat po pravoboku", ne dva řádky na jednu bóji;
    # - **start a cíl stojí na týchž dvou bójích**, jak to na Orlíku bývá
    #   (totéž předpokládá `CilZTrasovaniSprava`), takže i ty jsou `2×`;
    # - **brána** je dvoukoncový prvek, aby se poznalo, že oba konce jsou
    #   dvě značky, každá jednou;
    # - **cíl je odečtený z mapy**, takže u něj má stát „z plánu".
    t = trat_zaloz(slug)
    t["rozjizdkaId"] = 3
    for poradi, (typ, a_boje, b_boje, bok, smer) in enumerate((
        ("Start", start, startovni, None, "S"),
        ("OtocnaBoje", otocna, None, "PoLeve", None),
        ("Brana", levá, pravá, None, None),
        ("OtocnaBoje", otocna, None, "PoPrave", None),
        ("Cil", start, startovni, None, "J"),
    ), start=1):
        PRVEK_ID[0] += 1
        PRVKY.setdefault(t["id"], []).append({
            "id": PRVEK_ID[0], "typ": typ, "poradi": poradi,
            "strana": bok, "poznamka": None,
            "bojeAId": a_boje["id"], "bojeBId": b_boje["id"] if b_boje else None,
            "smer": smer,
            "druhStartu": "PevnaLinie" if typ == "Start" else None,
        })


def zbytecna_boje(slug, b):
    """Visí na tom záznamu něco? Jádro pravidla, bez mazání.

    Záviset na něm může prvek trati, nebo to, že bóje stála ve vodě, když
    rozhodčí nějakou trať přijal — pak šla ven ve veřejné trati a co bylo
    veřejné, se zpětně nepřepisuje."""
    if any(p["bojeAId"] == b["id"] or p["bojeBId"] == b["id"]
           for prvky in PRVKY.values() for p in prvky):
        return False

    for t in TRATE.get(slug) or []:
        prijato = t.get("prijatoV")
        if (prijato and prijato >= b["postavenaV"]
                and (b["nahrazenaV"] is None or prijato < b["nahrazenaV"])
                and (b.get("sebranaV") is None or prijato < b["sebranaV"])):
            return False
    return True


def zahod_boji(slug, b):
    """Zahodí záznam bóje, na kterém nic nevisí. Opsané z
    `BojeSprava.ZahodAsync`.

    Historie začíná tam, kde na záznamu něco visí (Filip, 9. 10. 2026).
    Překlep při stavbě a hned opravené pořadí nejsou historie, jsou to dva
    pokusy o totéž."""
    if not zbytecna_boje(slug, b):
        return False

    BOJE.get(slug, []).remove(b)
    return True


def boje_zastavky(slug, i_historie):
    """Platné podle pořadí, historie až za nimi — jako `SeznamAsync`."""
    vse = BOJE.get(slug, [])
    if not i_historie:
        vse = [b for b in vse if b["nahrazenaV"] is None and not b["sebrana"]]
    return [boje_dto(b) for b in sorted(
        vse,
        key=lambda b: (0 if b["nahrazenaV"] is None and not b["sebrana"] else 1,
                       b["poradi"], _obracene(b["postavenaV"])))]


def _obracene(iso):
    """Řazení `ThenByDescending(PostavenaV)` bez práce s časem."""
    return [-ord(z) for z in iso]


def ucet_podle_id(id_uctu):
    return next((u for u in UCTY.values() if u["id"] == id_uctu), None)


def vazba_dto(v):
    u = ucet_podle_id(v["uzivatelId"]) or {}
    urcil = ucet_podle_id(v["roleUrcilId"]) if v["roleUrcilId"] else None
    return {
        "id": v["id"], "uzivatelId": v["uzivatelId"],
        "kdo": u.get("zobrazovane", "neznámý účet"), "email": u.get("email"),
        "role": v["role"], "puvod": v["puvod"], "vzniklaV": v["vzniklaV"],
        "roleUrcenaRucne": bool(v["roleUrcilId"]),
        "roleUrcil": (urcil or {}).get("zobrazovane"),
        "roleUrcenaV": v["roleUrcenaV"],
        "keKontrole": ke_kontrole(v),
    }


def lod_sprava_dto(klic):
    lod_id = PRIHLASKA_ID[klic]
    vazby = [vazba_dto(v) for v in VAZBY if v["lodId"] == lod_id]
    vazby.sort(key=lambda v: (("Majitel", "Kapitan", "Posadka", "Fanousek").index(v["role"]),
                              v["vzniklaV"]))
    return {
        "lodId": lod_id, "nazev": LODE[klic]["nazev"],
        "cisloPlachty": LODE[klic].get("cisloPlachty"), "kategorie": KAT[klic],
        "maKapitana": any(v["role"] in ("Majitel", "Kapitan") for v in vazby),
        "keKontrole": any(v["keKontrole"] for v in vazby),
        "vazby": vazby,
        "pujcovni": klic in PUJCOVNI,
        "pujcovniZmenil": (ucet_podle_id(PUJCOVNI[klic]["zmenilId"]) or {}).get("zobrazovane")
        if klic in PUJCOVNI else None,
        "pujcovniZmenenoV": PUJCOVNI[klic]["kdy"] if klic in PUJCOVNI else None,
        "vypadaJakoPujcovni": klic in PODNETY_PUJCOVNI and klic not in PUJCOVNI
        and not any(v["role"] in ("Majitel", "Kapitan") for v in vazby),
    }


def kategorie_spravy_dto():
    """Kategorie ročníku pro nabídku přeřazení, v pořadí zobrazení."""
    return [{"id": KAT_ID[k["nazev"]], "nazev": k["nazev"], "poradi": k["poradi"]}
            for k in sorted(D["kategorie"], key=lambda k: k["poradi"])]


def ted_iso():
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat()


def zaznamenej_zmenu(lod_id, komu, predchozi, nova, zmenil=None):
    ZMENY_ROLI.append({"lodId": lod_id, "uzivatelId": komu, "predchozi": predchozi,
                       "nova": nova, "zmenilId": zmenil or JA["id"],
                       "zmenenoV": ted_iso()})


def zmena_dto(z):
    return {"kdo": (ucet_podle_id(z["uzivatelId"]) or {}).get("zobrazovane", "neznámý účet"),
            "predchozi": z["predchozi"], "nova": z["nova"],
            "zmenil": (ucet_podle_id(z["zmenilId"]) or {}).get("zobrazovane"),
            "zmenenoV": z["zmenenoV"]}


# Články pro administraci. Berou se z mocku a dál žijí v paměti procesu —
# restart je vrátí do výchozího stavu, což je při zkoušení obrazovek žádoucí.
# Mock nezná stavy, takže se dopočítají z příznaku publikace.
SPRAVA_CLANKY = [
    {**c, "stav": "Publikovano" if c.get("publikovano") else "Draft"}
    for c in D.get("clanky", [])
]

# Totéž pro obecné články mimo ročník. Správa je pod `/sprava/web` a chová
# se stejně; jediný rozdíl je, že článek nepatří do ročníku a nemá zastávku.
SPRAVA_OBECNE = [{**c, "stav": "Publikovano"} for c in OBECNE_CLANKY]

# Obrázky nahrané do těl článků, podle slugu. Falešné API je neukládá —
# vrací hotovou adresu, aby šlo vyzkoušet, jak se sekce chová.
OBRAZKY_V_TELE = {}


# Vzorek novinek ze svazu. Skutečné se stahují z RSS sailing.cz úlohou
# v API; tady jsou napevno, aby vývoj webu nesahal na cizí server a aby
# výpis vypadal pokaždé stejně.
PREVZATE = [
    {"titulek": "Jachtař Koláček se připravuje na Route du Rhum",
     "perex": "Milan Koláček se jako jediný Čech postaví na start letošního "
              "ročníku legendárního transatlantického závodu sólových jachtařů.",
     "publikovanoV": "2026-09-23T10:16:47+02:00",
     "odkaz": "https://www.sailing.cz/clanky/kolacek-route-du-rhum",
     # Fotka volně v `ikony-loga` — svaz tam fotky ke článkům ukládá taky,
     # ne jen loga. Do 26. 10. 2026 ji API podle složky zahazovalo.
     "obrazek": "https://www.sailing.cz/uploads_thumbs/ikony-loga/kolacek_4.jpg"},
    {"titulek": "Filip Otta se stal vicemistrem Polska!",
     "perex": "K medailovým pozicím připsala ještě Tereza Ottová 5. místo v dívkách.",
     "publikovanoV": "2026-09-22T13:10:47+02:00",
     "odkaz": "https://www.sailing.cz/clanky/otta-vicemistr-polska",
     "obrazek": "https://www.sailing.cz/uploads_thumbs/clanky/6ab25e38b9df47139/cely_fleet.jpg"},
    {"titulek": "Mistrovství světa iQFoil, Weymouth",
     "perex": "Na start se postavili závodníci z 39 zemí a nechyběla ani česká "
              "reprezentace, kterou tvořilo celkem sedm závodníků.",
     "publikovanoV": "2026-09-18T09:00:00+02:00",
     # Bez fotky schválně: web na ni musí sáhnout po vodoznaku zdroje.
     "odkaz": "https://www.sailing.cz/clanky/ms-iqfoil-weymouth", "obrazek": None},
    {"titulek": "ZÁPIS Z ŘÍJNOVÉHO JEDNÁNÍ VV ČSJ 2026",
     "perex": "Čtvrtek, 22. října 2026, 12:00, elektronickou konferencí "
              "prostřednictvím online schůzky přes Microsoft Teams.",
     "publikovanoV": "2026-10-23T09:00:00+02:00",
     # Adresa v datech je, ale soubor za ní není — stav, který Filip viděl
     # na produkci 29. 10. 2026: v kartě zbyla rozbitá ikona obrázku.
     # Server o tom neví, pozná to až prohlížeč, takže bez tohohle vzorku
     # by se větev s `onError` nedala vyzkoušet.
     "odkaz": "https://www.sailing.cz/clanky/zapis-z-rijnoveho-jednani-vv-csj-2026",
     "obrazek": "https://www.sailing.cz/uploads_thumbs/clanky/neni-tam/zapis.jpg"},
]
for _p in PREVZATE:
    _p.setdefault("obrazek", None)
    _p["zdroj"] = "Český svaz jachtingu"
    _p["zdrojOdkaz"] = "https://www.sailing.cz/clanky"
    # Logo zdroje ke štítku i k vodoznaku. Je to soubor ve webu, ne u svazu —
    # produkční API vydává touž adresu (`/zdroje/csj.webp`).
    _p["zdrojLogo"] = "/zdroje/csj.webp"


def bez_diakritiky_slug(text):
    """Tentýž převod jako `Psani.Slug` v API. Opsaný schválně — jinak by se
    obrazovka zkoušela proti jinému pravidlu, než jaké pak platí."""
    prevod = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return "-".join(x for x in "".join(
        z if z.isalnum() else " " for z in prevod.lower()).split())[:120]


# --- Workflow výsledků ------------------------------------------------------
# Opsané z `Features/Zavody/Workflow.cs`, ze stejného důvodu jako bodování.
# <b>Tři stupně, ne čtyři.</b> `Overeno` zrušil nález K3 (7. 11. 2026)
# a migrace `SlouceniOverenoSchvaleno` přepsala uložené jedničky na dvojky.
# Mock ho nabízel dál ještě 16. 11. 2026 — a protože `STAVY` ve
# `web/lib/vysledky.ts` je `Record<StavVysledku, …>`, kde ten klíč po K3
# chybí, spadla obrazovka výsledků na pětistovku, jakmile rozjížďka
# vylezla z `Potvrzeno`. Na hotové regatě se to nepoznalo: `mozneStavy`
# z `Potvrzeno` vedou jen na `KRevizi` a `Eliminovano`, které karta
# odfiltruje dřív, než sáhne do `STAVY`.
RADA_VYSLEDKU = ["Navrzeno", "Schvaleno", "Potvrzeno"]
VSECHNY_VYSLEDKY = RADA_VYSLEDKU + ["KRevizi", "Eliminovano"]
NAZVY_VYSLEDKU = {"Navrzeno": "Navrženo", "Schvaleno": "Schváleno",
                  "Potvrzeno": "Potvrzeno", "KRevizi": "K revizi",
                  "Eliminovano": "Eliminováno"}


def proc_nejde_vysledek(ze, na, spravce):
    if ze == na or na == "Eliminovano":
        return None
    if na == "KRevizi":
        return {"Navrzeno": "Návrh se nemá k čemu vracet — nikdo ho ještě nekontroloval.",
                "Eliminovano": "Zrušená rozjížďka se nejdřív vrací do hry, opravuje se až potom.",
                }.get(ze)
    if ze in ("KRevizi", "Eliminovano"):
        return None if na == "Navrzeno" else (
            f'Odsud se vrací jako návrh, ne rovnou na \u201e{NAZVY_VYSLEDKU[na]}\u201c. '
            "Opravený zápis musí projít ověřením znovu.")

    z_i, na_i = RADA_VYSLEDKU.index(ze), RADA_VYSLEDKU.index(na)
    if na_i < z_i:
        return (f'Zpátky na \u201e{NAZVY_VYSLEDKU[na]}\u201c se nechodí. '
                "Vrať výsledky k revizi s důvodem.")
    if na_i - z_i == 1 or spravce:
        return None
    return (f'Ze stavu \u201e{NAZVY_VYSLEDKU[ze]}\u201c na \u201e{NAZVY_VYSLEDKU[na]}\u201c '
            "se přeskočit nedá. Každý stupeň je něčí podpis: "
            + " → ".join(NAZVY_VYSLEDKU[s] for s in RADA_VYSLEDKU) + ".")


def kdo_smi_na_stav(ze, na):
    """
    Čí podpis je který stupeň. Opsané z `Workflow.KdoSmi`.

    Zrušení (`Eliminovano`) je stranou té řady: „nefouká, rušíme" dělá
    pořadatel, dokud je zápis otevřený, pak rozhodčí a správce. Zpátky
    z eliminace taky rozhodčí — zrušená rozjížďka otevřený zápis není.
    """
    if "Eliminovano" in (ze, na):
        return "Organizator" if ze in OTEVRENY else "Rozhodci"
    if na == "Navrzeno":
        return "Organizator"
    if na in ("Schvaleno", "KRevizi"):
        return "Rozhodci"
    return "Spravce"


def stav_po_zapisu(z, r):
    """
    Kam rozjížďka patří podle zápisu — opsané z `Zapis.StavPoZapisu`.
    Zrušenou nechává být; o tu se stará ten, kdo ji ruší.
    """
    if r.get("stav") == "Zrusena":
        return r["stav"]
    # Zastavená časomíra rozhoduje dřív než zápis: lodě bez cíle se dopisují
    # dál, ale rozjížďka je dojetá (Filip, 20. 10. 2026).
    if r.get("konecV"):
        return "Dokoncena"
    jedou = {u["lod"] for u in z["ucasti"] if u.get("stav") in VEREJNE_UCASTI}
    maji = {v["lod"] for v in r.get("vysledky", [])}
    if jedou and jedou <= maji:
        return "Dokoncena"
    if r.get("stav") == "Dokoncena":
        return "Probiha" if odstartovala(r.get("startV")) else "Planovana"
    return r["stav"]


def kdo_smi_do_serie(stav):
    """Dokud jsou čísla rozepsaná, rozhoduje pořadatel. Opsané z `KdoSmiDoSerie`."""
    return "Organizator" if stav in OTEVRENY else "Rozhodci"


def zrusit_smi_i_rozhodci(ze, na):
    """Rozepsanou rozjížďku zruší i rozhodčí ročníku — `Workflow.ZrusitSmiIRozhodci` (3. 12. 2026)."""
    return na == "Eliminovano" and ze in ("Navrzeno", "KRevizi")


def do_serie_smi_i_rozhodci(stav):
    """Pohár u rozepsané rozjížďky přepne i rozhodčí — `Workflow.DoSerieSmiIRozhodci`."""
    return stav in ("Navrzeno", "KRevizi")


MESICE_CESKY = ["ledna", "února", "března", "dubna", "května", "června",
                "července", "srpna", "září", "října", "listopadu", "prosince"]


def den_cesky(iso):
    """`2026-06-20` → `20. června 2026`, jako `Vypsani.Den` v API."""
    if not iso:
        return None
    from datetime import date
    d = date.fromisoformat(iso[:10])
    return f"{d.day}. {MESICE_CESKY[d.month - 1]} {d.year}"


def cas_cesky(iso):
    """Hodina v pražské zóně, jako `Vypsani.Cas` v API."""
    if not iso:
        return None
    from datetime import datetime, timezone, timedelta
    kdy = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    # Mock zónu neřeší přesně: stačí posun, který platí přes léto.
    praha = kdy.astimezone(timezone(timedelta(hours=2)))
    return f"{praha.hour}:{praha.minute:02d}"


def vypsani_dto(z):
    """
    Vypsání závodu — opsaná struktura z `Vypsani.Sestav`. Texty jsou
    zkrácené; **autoritativní znění je v API**, tady jde o to, aby
    obrazovka měla co vykreslit a aby bylo vidět, co dokumentu chybí.
    """
    kategorie = [k["nazev"] for k in D.get("kategorie") or []]
    skrty = z.get("pocetSkrtu", 0)
    body = [
        ("J1.1(1)", "Název, místo, datum a pořadatel",
         f"{z['nazev']}, {D['nazev']}\nTermín: {den_cesky(z['datum'])}\n"
         f"Pořadatel: {z.get('poradatel') or 'neuvedený'}\nMísto konání: {z.get('mistoKonani') or 'neuvedené'}"
         + (f"\nPlánovaný počet rozjížděk: {z['pocetRozjizdek']}" if z.get("pocetRozjizdek") else "")),
        ("J1.1(2)", "Podle kterých pravidel se jede",
         "Závod bude řízen podle pravidel, jak jsou definována v Závodních "
         "pravidlech jachtingu (ZPJ) 2025–2028."),
        ("J1.1(3)", "Další dokumenty, které závod řídí",
         "Plachetní směrnice k této regatě jsou vyvěšené v aplikaci na stránce "
         "regaty, v sekci Směrnice, a platí jejich poslední vyvěšená verze."
         if SMERNICE.get(z["slug"]) else
         "Plachetní směrnice vydává pořadatel před závodem a vyvěšují se "
         "v aplikaci na stránce regaty. Zatím vyvěšené nejsou."),
        ("J1.1(4)", "Závodící třídy a podmínky přihlášení",
         f"Závodí se v těchto třídách: {', '.join(kategorie)}. "
         "Loď jede celý ročník v jedné třídě." if kategorie else None),
        ("J1.1(5)", "Přihlášky, uzávěrka a startovné",
         None if not (z.get("uzaverkaPrihlasek") or z.get("startovne")) else
         "Lodě se přihlašují formulářem na stránce regaty, a to od chvíle, "
         "kdy je regata vypsaná.\n"
         f"Uzávěrka přihlášek: {den_cesky(z.get('uzaverkaPrihlasek')) or 'neuvedená'}.\n"
         f"Startovné: {z.get('startovne') or 'neuvedené'}."),
        ("J1.1(6)", "Časy vyzývacích znamení",
         None if not z.get("prvniVyzyvaciZnameni") else
         f"Vyzývací znamení první rozjížďky: {cas_cesky(z['prvniVyzyvaciZnameni'])}, "
         f"{den_cesky(z['prvniVyzyvaciZnameni'])}.\n"
         "Časy dalších rozjížděk oznámí závodní komise na rozpravě."),
        ("J1.3(4)", "Dráha", z.get("draha")),
        ("J1.3(5)", "Bodování",
         "Boduje se podle Dodatku A Závodních pravidel jachtingu (nízkobodový "
         "systém), s těmito odchylkami a doplňky poháru:\n"
         + ("• V této regatě se žádná rozjížďka neškrtá." if skrty == 0
            else f"• V této regatě se škrtá jedna nejhorší rozjížďka." if skrty == 1
            else f"• V této regatě se škrtají {skrty} nejhorší rozjížďky.") + "\n"
         "• Diskvalifikace v regatě znamená do poháru pevných 20 bodů, bez "
         "ohledu na počet lodí.\n"
         f"• Do celkového pořadí poháru jde výsledek této regaty s koeficientem "
         f"{str(z.get('koeficientDoSerie', 1)).replace('.', ',')}."),
        ("J1.3(7)", "Kdy se poslední den už nestartuje", None),
        ("J1.2(6)", "Lhůta pro změny bodování (ZPJ 90.3(e))", None),
        ("J1.3(8)", "Odepření práva na odvolání (ZPJ 70.3)", None),
    ]
    # Opsané z `Vypsani.UcastiSouhlasi` (Filip, 5. 12. 2026): souhlas
    # s pravidly dává účast, takže věta stojí ve vypsání vždycky.
    body.insert(2, ("J1.2(12)", "Souhlas s pravidly a vlastní nebezpečí",
        "Účastí v závodě závodník souhlasí s tím, že bude vázán Závodními "
        "pravidly jachtingu a všemi dalšími pravidly, která řídí tento závod, "
        "a že se závodu účastní na vlastní nebezpečí."))
    return {
        "nazev": z["nazev"],
        "serieNazev": D["nazev"],
        "body": [{"bod": b, "nadpis": n, "text": t} for b, n, t in body],
        "chybi": [n for _, n, t in body if t is None],
    }


def rozjizdka_radek(r, zavod=None):
    """
    Řádek rozjížďky pro správu, podle práv toho, kdo se ptá.

    <b>Obrazovka musí nabízet jen to, co projde.</b> Dřív tu stálo
    `smiPublikovat: True` a všechny stupně naráz, takže rozhodčí viděl
    tlačítka, která by mu server odmítl, a scénáře D2 a D4 měřily něco
    jiného, než co se zadalo (oponentura, 8. 10. 2026).
    """
    smi = smi_ted
    spravce = smi("Spravce")
    organizator = smi("Organizator", zavod)
    # Vypnuté protesty: rozhodnutí ani podání se nevydají (12. 12. 2026).
    regata = next((x for x in D["zavody"] if x["slug"] == zavod), None)
    protesty = regata is None or protesty_zapnute(regata)

    return {"cislo": r["cislo"], "startV": r.get("startV"),
            # Orientační čas startu (10. 12. 2026): jen informace.
            "orientacniStartV": r.get("orientacniStartV"),
            "konecV": r.get("konecV"), "stav": r["stav"],
            "doSerie": r["doSerie"], "stavVysledku": r["stavVysledku"],
            "publikovano": r["publikovano"], "duvodRevize": r.get("duvodRevize"),
            "duvodZruseni": r.get("duvodZruseni"),
            "duvodVraceni": r.get("duvodVraceni"),
            "pocetVysledku": len(r.get("vysledky", [])),
            # Ruční publikace skončila (Z2) — pole zůstává kvůli starším
            # klientům a je vždycky false, jako v API.
            "smiPublikovat": False,
            # Přeskakovat smí jen správce — proto se mu posílá i do `proc_nejde`.
            "mozneStavy": [s for s in VSECHNY_VYSLEDKY
                           if s != r["stavVysledku"]
                           and not proc_nejde_vysledek(r["stavVysledku"], s, spravce)
                           and (smi(kdo_smi_na_stav(r["stavVysledku"], s), zavod)
                                or (zrusit_smi_i_rozhodci(r["stavVysledku"], s) and smi("Rozhodci")))],
            "smiZapisovat": organizator and r["stavVysledku"] in OTEVRENY,
            "smiDoPoharu": smi(kdo_smi_do_serie(r["stavVysledku"]), zavod)
                           or (do_serie_smi_i_rozhodci(r["stavVysledku"]) and smi("Rozhodci")),
            "maPapir": bool(r.get("papir")),
            # Rozhodnutí protestů (ZAVER uznání, bod 3), jako `Protesty` v API.
            "protesty": sorted(
                [{"prihlaskaId": PRIHLASKA_ID[v["lod"]], "lod": nazvy(v["lod"]), "kod": v.get("kod"),
                  "poradiVCili": v.get("poradiVCili"), "pravidlo": v.get("protestPravidlo"),
                  "zapsanoV": v["protestZapsanoV"]}
                 for v in r.get("vysledky", []) if protesty and v.get("protestZapsanoV")],
                key=lambda x: x["zapsanoV"]),
            # Protesty podané z telefonů (11. 12. 2026), jako `Podani` v API.
            "podani": [_podani_dto(p, r["cislo"]) for p in r.get("podani", [])] if protesty else []}


def _podani_dto(p, cislo):
    """Podaný protest, jak ho vydává `PodaniProtestuDto`. Lodě jsou v mocku klíče."""
    def lod(klic):
        return {"prihlaskaId": PRIHLASKA_ID[klic], "lod": nazvy(klic),
                "cisloPlachty": LODE[klic].get("cisloPlachty")}
    return {"id": p["id"], "rozjizdka": cislo, "protestujici": lod(p["protestujici"]),
            "proti": [lod(x) for x in p["proti"]], "popis": p.get("popis"),
            "podanoV": p["podanoV"], "stazenoV": p.get("stazenoV"), "rozhodnuto": False,
            "prilohy": _prilohy_mock(p), "zadaZprosteni": p.get("zadaZprosteni", False)}


# Fotka k protestu jako obrázek v adrese: mock nemá úložiště a náhled má
# být vidět. Video a záznam vedou nikam — přehrávač se ukáže i tak.
_FOTKA_MOCK = ("data:image/svg+xml,"
               "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 72'%3E"
               "%3Crect width='96' height='72' fill='%2385b6d6'/%3E"
               "%3Crect y='52' width='96' height='20' fill='%232f6f9f'/%3E"
               "%3Cpath d='M40 50 L40 12 L62 50 Z' fill='white'/%3E"
               "%3Cpath d='M30 52 L70 52 L64 58 L36 58 Z' fill='%23333'/%3E%3C/svg%3E")


def _prilohy_mock(p):
    """Přílohy podání (12. 12. 2026), jak je vydává `PrilohaProtestuDto` komisi."""
    from datetime import datetime, timedelta, timezone
    plati = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
    def priloha(i, druh, typ, adresa, sekund=None, nahled=None):
        return {"id": f"0193b000-0000-7000-8000-{p['id']:06d}{i:06d}", "druh": druh, "typ": typ,
                "velikost": 1_200_000, "sekund": sekund, "nahranoV": p["podanoV"],
                "adresa": adresa, "nahled": nahled, "platiDo": plati}
    return [
        priloha(1, "Foto", "image/webp", _FOTKA_MOCK, nahled=_FOTKA_MOCK),
        priloha(2, "Foto", "image/webp", _FOTKA_MOCK, nahled=_FOTKA_MOCK),
        priloha(3, "Video", "video/mp4", "/mock-prilohy/video.mp4", sekund=24),
        priloha(4, "Zvuk", "audio/mp4", "/mock-prilohy/zaznam.m4a", sekund=48),
    ]


# --- Zápis výsledků ---------------------------------------------------------
# Opsané z `Features/Zavody/Zapis.cs`, ze stejného důvodu jako bodování.
# Přihlášky mock nečísluje, takže dostanou číslo podle pořadí v souboru.
PRIHLASKA_ID = {p["lod"]: i + 1 for i, p in enumerate(D["prihlasky"])}
LOD_PODLE_ID = {i: lod for lod, i in PRIHLASKA_ID.items()}

# Až tady, protože snímek i vazby k lodím potřebují čísla přihlášek.
_nasad_druhy_snimek()
_nasad_vazby()
for _z in D["zavody"]:
    for _u in _z["ucasti"]:
        if _u.get("onlineKapitan") and _u["lod"] in PRIHLASKA_ID:
            _u["kapitan"] = jmeno(LODE[_u["lod"]]["majitel"])
            VAZBY.append({"id": max([v["id"] for v in VAZBY], default=0) + 1,
                          "lodId": PRIHLASKA_ID[_u["lod"]], "uzivatelId": list(UCTY.values())[0]["id"],
                          "role": "Kapitan", "puvod": "Email", "vzniklaV": "2026-12-05T18:20:00+00:00",
                          "roleUrcilId": None, "roleUrcenaV": None})
_nasad_smernice()
_nasad_boje()


def _nasad_trat_dne():
    """Tratě Zkušební regaty v den regaty (Lodě na vodě, DR16): mapa
    ukazuje jednu trať podle pořadí rozjížděk (`web/lib/trat-panelu.ts`).
    Bóje i tvar se půjčí od zastávky zkoušky ovládání; lodě pak jezdí po
    nich. Ráno (`RANO_REGATY`) je jen předběžná, za jízdy dvě odjeté
    a aktuální pro běžící třetí rozjížďku."""
    z = next((x for x in D["zavody"] if x["slug"] == "zkusebni-regata"), None)
    zdroj = ZAVOD_DVOU_ZAPISOVATELU or (D["zavody"][0]["slug"] if D["zavody"] else None)
    if not z or not zdroj or not BOJE.get(zdroj):
        return
    BOJE["zkusebni-regata"] = list(BOJE[zdroj])
    vzory = [t for t in TRATE.get(zdroj, []) if PRVKY.get(t["id"])]
    cisla = [r["cislo"] for r in z["rozjizdky"]] or [None]
    for cislo, vzor in zip(cisla, vzory * 3):
        t = trat_zaloz("zkusebni-regata", "Prijato" if cislo else "Rozestaveno")
        t["rozjizdkaId"] = cislo
        PRVKY[t["id"]] = [dict(p) for p in PRVKY[vzor["id"]]]


    # Telefony lodí, jak je vidí pořadatel: počet podle `telefonu_lodi`,
    # baterie a platforma rozházené, aby šly vidět všechny tóny (DR15).
    baterie = (82, 64, 12, 47, 23, None, 91, 38)
    for i, u in enumerate(sorted({u["lod"] for u in z["ucasti"]})):
        lod_id = PRIHLASKA_ID.get(u)
        for j in range(telefonu_lodi(nazev_lodi(u))):
            n = len(KLICE) + 1
            KLICE[f"klic-den-{n}"] = {
                "id": n, "lodId": lod_id, "jmeno": "Kapitán" if j == 0 else "Telefon posádky",
                "sleduje": True, "odebran": False, "vydanV": "2026-12-01T08:00:00+00:00",
                "posledniPouzitiV": None, "baterieProcent": baterie[(i + j) % len(baterie)],
                "kormidelnik": j == 0}


if os.environ.get("DEN_REGATY") or os.environ.get("RANO_REGATY"):
    _nasad_trat_dne()
_nasad_kody()
OTEVRENY = ("Navrzeno", "KRevizi")

# --- Přihlášky ročníku ------------------------------------------------------
# Opsané z `Features/Serial/PrihlaskyRocniku.cs`. Mock je jinak celý
# schválený; tři lodi od konce dostanou ostatní stavy, aby obrazovka
# `/sprava/{ročník}/lode/{id}` ukázala všechny úkony za druhým klepnutím.
MOZNE_Z = {
    "Ceka": ["Schvalena", "KDoplneni", "Odmitnuta"],
    "KDoplneni": ["Schvalena", "Odmitnuta"],
    "Odmitnuta": ["Schvalena"],
    "Schvalena": ["Deaktivovana"],
    "Deaktivovana": ["Schvalena"],
}
PORADI_STAVU = ["Ceka", "KDoplneni", "Schvalena", "Deaktivovana", "Odmitnuta"]
STAV_PRIHLASEK = {i: {"stav": "Schvalena", "duvod": None, "zmeneno": None, "rozhodci": False}
                  for i in LOD_PODLE_ID}
for _i, (_stav, _duvod) in zip(sorted(LOD_PODLE_ID)[-3:], [
        ("Ceka", None), ("KDoplneni", "Chybí číslo plachty."), ("Deaktivovana", None)]):
    STAV_PRIHLASEK[_i].update(stav=_stav, duvod=_duvod)
# Čekající loď v mocku jela jako všechny ostatní; v API by přihláška
# z webu výsledky neměla. Bez tohohle by se „Vyndat z poháru" nikde
# neukázalo a kontrola dotyku by ho nezměřila.
# Ročník před sezónou lodě nemá (`data/2027-kalendar.json`), proto řezy:
# prázdný seznam dá prázdnou množinu, ne pád při startu.
BEZ_VYSLEDKU = set(sorted(LOD_PODLE_ID)[-3:-2])


def ma_vysledky_v_rocniku(klic):
    return any(v["lod"] == klic for z in D["zavody"] for r in z["rozjizdky"]
               for v in r["vysledky"])


def prihlaska_rocniku_dto(lod_id):
    klic, st = LOD_PODLE_ID[lod_id], STAV_PRIHLASEK[lod_id]
    vysledky = lod_id not in BEZ_VYSLEDKU and ma_vysledky_v_rocniku(klic)
    return {
        "id": lod_id, "lodId": lod_id, "lod": LODE[klic]["nazev"],
        "cisloPlachty": LODE[klic].get("cisloPlachty"), "typ": LODE[klic].get("typ"),
        "kategorie": KAT[klic], "majitel": LODE[klic].get("majitel") or "Majitel lodi",
        "stav": st["stav"], "duvod": st["duvod"], "zmeneno": st["zmeneno"],
        "rozhodlRozhodci": st["rozhodci"], "maVysledky": vysledky,
        "moznosti": MOZNE_Z[st["stav"]], "smiVyndat": not vysledky,
        "ucet": ucet_majitele(lod_id, st["stav"]),
        "prevzeti": PREVZETI.get(lod_id),
        "predani": PREDANI.get(lod_id),
        # SENDY jela loni jako SANDY — rozhodčí ji přejmenoval (bod 11).
        "drive": ["SANDY"] if LODE[klic]["nazev"] == "SENDY" else [],
        "znak": LODE[klic].get("znak"),
    }


# Čekající žádost o převzetí lodi (`PrevzetiLodi.cs`) u první lodi
# ročníku, ať je ve správě vidět, jak ji rozhodčí vyřídí.
PREVZETI = {lod_id: {
    "narok": 1, "kdo": "Petra Malá", "email": "petra.mala@example.test", "emailOvereno": True,
    "poznamka": "Loď jsme koupili loni na podzim.", "podanV": "2026-12-04T19:30:00+01:00",
} for lod_id in sorted(LOD_PODLE_ID)[:1]}


# Loď, kterou rozhodčí nedávno předal — ve správě je u ní *Vrátit předání*.
PREDANI = {lod_id: {
    "komu": "Tomáš Kupec", "od": "Karel Prodal", "kdy": "2026-12-05T10:15:00+01:00",
} for lod_id in sorted(LOD_PODLE_ID)[1:2]}


def ucet_majitele(lod_id, stav):
    # Čekající lodě přišly z registrace, takže mají účet — střídavě
    # s potvrzeným a nepotvrzeným e-mailem, ať jsou ve správě vidět obě
    # podoby. Ostatní lodě zapsal rozhodčí a účet nemají.
    if stav != "Ceka":
        return None
    return {"email": f"kapitan{lod_id}@example.test", "emailOvereno": lod_id % 2 == 0}


AKCE_BEZ_POHARU = "Komunitní akce nemá rozjížďky, výsledky ani přihlášky lodí."


def proc_nejde_na_zavod(stav, druh="Pohar"):
    if druh == "Akce":
        return AKCE_BEZ_POHARU
    if stav in ("Vypsany", "Odjety"):
        return None
    if stav == "Zruseny":
        return "Zastávka je zrušená, výsledky nemá."
    return "Závod ještě není vypsaný. Výsledky se zapisují od vypsání."


def proc_nejde_prepsat(z, r, rozhodci=False):
    if (chyba := proc_nejde_na_zavod(z["stav"], z["druh"])):
        return chyba
    if r["stavVysledku"] in OTEVRENY:
        return None
    # `Zapis.RozhodciOpravuje`: podepsanou rozjížďku opraví rozhodčí sám,
    # dokud regata není uznaná (Filip, 6. 12. 2026). Uznání hlídá volající.
    if rozhodci and r["stavVysledku"] in ("Schvaleno", "Potvrzeno"):
        return None
    return (f'Výsledky jsou ve stavu „{NAZVY_VYSLEDKU[r["stavVysledku"]]}“ '
            "a dál se nepřepisují. Když je v nich chyba, musí je rozhodčí vrátit k revizi.")


def proc_nejde_ulozit(radky):
    """radky: [(lod, kategorie, poradi, kod)] — jen pro hlášky, jako v API."""
    videne = set()
    for lod, _, poradi, kod in radky:
        if lod in videne:
            return f"Loď {nazvy(lod)} je v zápisu dvakrát."
        videne.add(lod)
        if poradi is not None and poradi < 1:
            return f"{nazvy(lod)}: pořadí v cíli začíná jedničkou."
        # Bodový trest je jediná výjimka: ZFP se k pořadí přičítá
        # (ZPJ 44.3(c), nález R14) — opsané z `Zapis.ProcNejdeUlozit`.
        if kod == "Zfp" and poradi is None:
            return (f"{nazvy(lod)} má bodový trest ZFP, ale ne pořadí v cíli. "
                    "Trest se k pořadí přičítá; loď, která nedokončila, má DNF.")
        if poradi is not None and kod and kod != "Zfp":
            return f"{nazvy(lod)} má pořadí i kód. Buď dojela, nebo platí kód."

    # Dvě lodě na témž místě jsou shoda v cíli (K7, ZPJ A7), ne chyba.
    return None


# --- Přihlášky lodí na zastávku --------------------------------------------
# Opsané z `Features/Zavody/Prihlasky.cs`, ze stejného důvodu jako bodování.
STAVY_UCASTI = ["Prihlasena", "Potvrzena", "Zrusena", "Pozadavek", "KDoplneni",
                "Odmitnuta", "Nedostavila", "Vyloucena"]
VEREJNE_UCASTI = ("Prihlasena", "Potvrzena", "Vyloucena")
S_DUVODEM = ("KDoplneni", "Odmitnuta", "Vyloucena")


def proc_nejde_prepnout(ze, na, vysledky, kdo="Poradatel"):
    """
    Opsané z `Prihlasky.ProcNejdePrepnout`. `kdo` je `Poradatel`, nebo
    `Rozhodci` — role rozhoduje, a mock ji do 16. 10. 2026 ignoroval, takže
    `mozneStavy` nenabídlo `Vyloucena` nikomu a scénář 2.10 nešel lokálně
    odjet. POST ji přitom vymáhal, takže mock odporoval sám sobě.
    """
    if ze == na:
        return None
    if na == "Pozadavek":
        return "Požadavek vzniká jen přihláškou z webu. Loď zapiš, nebo vrať k doplnění."
    vylouceni = "Vyloucena" in (ze, na)
    if vylouceni and kdo != "Rozhodci":
        return "O vyloučení ze závodu rozhoduje rozhodčí."
    if not vylouceni and kdo == "Rozhodci":
        return "Přihlášky vede pořadatel. Rozhodčí jen vylučuje."
    if vysledky and na in ("Zrusena", "Odmitnuta", "KDoplneni", "Nedostavila"):
        return ("Loď už má na zastávce výsledky, takže přijela. "
                "Tenhle stav jde nastavit, až výsledky v zápisu rozjížděk smažeš.")
    return None


def proc_nejde_prihlasit(stav, druh="Pohar"):
    if druh == "Akce":
        return AKCE_BEZ_POHARU
    if stav in ("Vypsany", "Odjety"):
        return None
    if stav == "Zruseny":
        return "Zastávka je zrušená, lodě se na ni nepřihlašují."
    return "Závod ještě není vypsaný. Lodě se přihlašují od vypsání."


def ma_vysledky(z, lod):
    return any(v["lod"] == lod for r in z["rozjizdky"] for v in r["vysledky"])


def profil_lodi(z, lod, u):
    """Profil lodi pro schválení (`ProfilLodiDto`, PL6, 14. 12. 2026).

    Předchozí regaty lodi z mocku; nové je, co se liší od té poslední.
    """
    if not u:
        return None
    drive = [(r, x) for r in D["zavody"] if r["datum"] < z["datum"]
             for x in r["ucasti"] if x["lod"] == lod
             and x["stav"] in ("Prihlasena", "Potvrzena", "Vyloucena", "Nedostavila")]
    drive.sort(key=lambda d: d[0]["datum"], reverse=True)
    posledni = drive[0][1] if drive else None
    nove = []
    if posledni and u.get("kapitan") and posledni.get("kapitan") and u["kapitan"] != posledni["kapitan"]:
        nove.append("kapitan")
    if posledni and u.get("znak") and posledni.get("znak") and u["znak"] != posledni["znak"]:
        nove.append("znak")
    return {"poznavaciZnak": u.get("znak") or LODE[lod].get("znak"),
            "novaLod": not drive, "regatVRocniku": len(drive),
            "prihlasujeJiny": bool(u.get("prihlasujeJiny")), "nove": nove,
            "zmenaKapitana": u.get("zmenaKapitana"), "druh": u.get("druh")}


def lod_na_zastavce(z, lod, smi=True):
    u = next((u for u in z["ucasti"] if u["lod"] == lod), None)
    vysledky = ma_vysledky(z, lod)
    # Stejné rozhodnutí jako `PrihlaskySprava.Kdo`: pořadatel vede přihlášky,
    # rozhodčí jen vylučuje, kdo není ani jeden, nepřepíná nic.
    kdo = ("Poradatel" if smi_ted("Organizator", z["slug"])
           else "Rozhodci" if smi_ted("Rozhodci") else None)
    return {"prihlaskaId": PRIHLASKA_ID[lod],
            # `LodId` vydává `LodNaZastavceDto` od 4. 10. 2026 a obrazovka
            # přihlášek na něm staví vystavení připojovacího kódu od stolu
            # registrace. Mock ho neposílal, takže se do skrytého pole
            # dostávalo prázdno a každé vystavení skončilo na „Kód se
            # nepovedlo vystavit" (nalezeno 9. 10. 2026 při scénáři F1).
            "lodId": PRIHLASKA_ID[lod],
            "lod": nazvy(lod),
            "cisloPlachty": LODE[lod].get("cisloPlachty"), "typLodi": LODE[lod].get("typ"),
            "majitel": jmeno(LODE[lod]["majitel"]), "kategorie": KAT[lod],
            "stav": u["stav"] if u else None, "maVysledky": vysledky,
            "duvod": u.get("duvod") if u else None,
            "kapitan": (u or {}).get("kapitan"), "email": (u or {}).get("email"),
            "telefon": (u or {}).get("telefon"), "posadka": (u or {}).get("posadka"),
            # Posádka na regatu a konflikt rolí, jako `LodNaZastavceDto` od 10. 12. 2026.
            "pocetOsob": (u or {}).get("pocetOsob"),
            "clenove": [{k: c[k] for k in ("id", "jmeno", "puvod", "maUcet")}
                        for c in (u or {}).get("clenove", [])] or None,
            "konflikty": [{"clenId": c["id"],
                           "veta": f'{c["jmeno"]} je v posádce a zároveň kapitánem lodi {nazvy(c["kapitanLodi"])}. Rozhodni, kde jede.'}
                          for c in (u or {}).get("clenove", []) if c.get("kapitanLodi")] or None,
            "poznamka": (u or {}).get("poznamka"), "podanoV": (u or {}).get("podanoV"),
            "zaplaceno": (u or {}).get("zaplaceno", False),
            # Souhlas s pravidly a vlastním nebezpečím (nález R9,
            # 28. 10. 2026). Prázdno znamená „nemá ho", ne „nevíme" —
            # u poháru, který pořadatelsky ofiko není, je to jediná vazba
            # závodníka na pravidla.
            "souhlasV": (u or {}).get("souhlasV"),
            "startovnePoznamka": (u or {}).get("startovnePoznamka"),
            "historie": (u or {}).get("historie", []),
            # Rozhodl naposledy rozhodčí? Jako `LodNaZastavceDto.RozhodlRozhodci`.
            "rozhodlRozhodci": bool((u or {}).get("historie"))
                               and bool(u["historie"][-1].get("rozhodci")),
            # Loď bez majitele i kapitána s účtem: u stolu jde dát kapitánovi
            # do appky (`LodNaZastavceDto.BezKapitana`, 9. 12. 2026).
            "bezKapitana": not any(v["lodId"] == PRIHLASKA_ID[lod]
                                   and v["role"] in ("Majitel", "Kapitan") for v in VAZBY),
            # Půjčovní loď (`LodNaZastavceDto`, 11. 12. 2026).
            "pujcovni": lod in PUJCOVNI,
            "qrNaRegatu": QR_OD_STOLU.get((lod, z["slug"]), 0),
            # Dočasný kapitán: klíč kormidelníka od stolu (`LodNaZastavceDto`, 12. 12. 2026).
            "docasnyKapitan": (lod, z["slug"]) in DOCASNI_KAPITANI,
            "zUctuKapitana": bool((u or {}).get("zUctu")),
            "vypadaJakoPujcovni": vypada_jako_pujcovni(lod, u),
            "plachtaPujcovni": plachta_pujcovni(lod),
            "profil": profil_lodi(z, lod, u),
            "smiSmazat": bool(u) and smi and not vysledky
                         and u["stav"] in ("Pozadavek", "KDoplneni", "Odmitnuta"),
            "mozneStavy": [] if not u or not smi or not kdo else
            [s for s in STAVY_UCASTI
             if s != u["stav"] and not proc_nejde_prepnout(u["stav"], s, vysledky, kdo)]}


def prihlasky_dto(z):
    chyba = proc_nejde_prihlasit(z["stav"], z["druh"])
    lode = sorted(D["prihlasky"], key=lambda p: (KAT_PORADI[p["kategorie"]], nazvy(p["lod"])))
    return {"serie": D["slug"], "serieNazev": D["nazev"], "zavod": z["slug"],
            "zavodNazev": z["nazev"], "stavZavodu": z["stav"],
            # Přihlášky vede pořadatel; rozhodčí jen vylučuje (`Prihlasky.cs`).
            "smiSpravovat": chyba is None and smi_ted("Organizator", z["slug"]),
            "procNelze": chyba or (None if smi_ted("Organizator", z["slug"]) else
                                   "Přihlášky vede pořadatel regaty. Rozhodčí "
                                   "rozhoduje jen o vyloučení ze závodu."),
            "kategorie": [k["nazev"] for k in sorted(D["kategorie"], key=lambda k: k["poradi"])],
            "lode": [lod_na_zastavce(z, p["lod"], chyba is None) for p in lode]}


def zapis_dto(z, r):
    rozhodci = smi_ted("Rozhodci")
    chyba = proc_nejde_prepsat(z, r, rozhodci)
    podle_lodi = {v["lod"]: v for v in r["vysledky"]}
    ucasti = {u["lod"]: u for u in z["ucasti"]}
    lode = sorted(D["prihlasky"], key=lambda p: (KAT_PORADI[p["kategorie"]], nazvy(p["lod"])))
    return {"serie": D["slug"], "serieNazev": D["nazev"], "zavod": z["slug"],
            "zavodNazev": z["nazev"], "stavZavodu": z["stav"], "cislo": r["cislo"],
            "stavVysledku": r["stavVysledku"], "duvodRevize": r.get("duvodRevize"),
            # Zapisuje pořadatel i rozhodčí ročníku, jako v API
            # (`SmiZapsatVysledkyAsync`); rozhodčí navíc opraví podepsanou
            # rozjížďku do uznání. Scénář D4 („rozhodčí do čísel nesahá")
            # Filip 6. 12. 2026 změnil.
            "smiZapisovat": chyba is None and (smi_ted("Organizator", z["slug"]) or rozhodci
                                                   or jen_pomocnik(z["slug"])),
            "procNelze": chyba or (None if smi_ted("Organizator", z["slug"]) or rozhodci
                                   or jen_pomocnik(z["slug"]) else
                                   "Výsledky zapisuje pořadatel regaty a rozhodčí ročníku."),
            "lode": [{"prihlaskaId": PRIHLASKA_ID[p["lod"]], "lod": nazvy(p["lod"]),
                      "cisloPlachty": LODE[p["lod"]].get("cisloPlachty"),
                      "kategorie": p["kategorie"],
                      "poradiVCili": podle_lodi.get(p["lod"], {}).get("poradiVCili"),
                      "kod": podle_lodi.get(p["lod"], {}).get("kod"),
                      "casSekundy": podle_lodi.get(p["lod"], {}).get("casSekundy"),
                      "dojezdV": podle_lodi.get(p["lod"], {}).get("dojezdV"),
                      "naRegate": ucasti.get(p["lod"], {}).get("stav") in VEREJNE_UCASTI,
                      "poznavaciZnak": ucasti.get(p["lod"], {}).get("poznavaciZnak"),
                      "poProtestu": True if podle_lodi.get(p["lod"], {}).get("protestZapsanoV") else None}
                     for p in lode],
            "startV": r.get("startV"), "konecV": r.get("konecV"),
            "stav": r["stav"], "doSerie": r.get("doSerie", True),
            "papir": {k: v for k, v in r["papir"].items() if k != "id"} if r.get("papir") else None,
            "smiPapir": smi_ted("Organizator", z["slug"]), "pocetNavrhu": len(r.get("navrhy", [])),
            # Podoba sady, ze které klient vychází. Posílá ji zpátky při
            # uložení a server tím pozná starší data (nález B).
            "revize": r.get("revize", 0),
            # Startovní procedura (nálezy R5 a R12, 28. 10. 2026). Délka je
            # parametr regaty — pětka v ZPJ 26 má hvězdičku.
            "delkaProceduryMin": z.get("delkaProceduryMin", 5),
            "opakovanychStartu": r.get("opakovanychStartu", 0),
            # Visí první opakovač? Dokud visí, nový čas startu neexistuje
            # — běží od svěšení, ne od odvolání (ZPJ 29.2, 8. 11. 2026).
            "opakovacOd": r.get("opakovacOd"),
            # Velitelský čas (nález R19). Kdo velí a jestli to je ten,
            # kdo se ptá — obrazovka podle toho nabídne „přebírám velení".
            "velitel": (v := velitel_ted(z["slug"])) and v["jmeno"],
            "veliS": bool(v and KDO_JSEM[0] and v["id"] == KDO_JSEM[0]["id"])}


def cas_od_startu(start, dojezd):
    """Naměřený čas v sekundách jako `Zapis.NamerenyCas`: bez startu nebo
    se záporným rozdílem žádný."""
    if not start or not dojezd:
        return None
    from datetime import datetime
    rozdil = (datetime.fromisoformat(dojezd.replace("Z", "+00:00"))
              - datetime.fromisoformat(start.replace("Z", "+00:00"))).total_seconds()
    return int(rozdil) if rozdil >= 0 else None


# --- Kalendář ---------------------------------------------------------------
# Pravidla přechodů jsou **opsaná** z `Features/Zavody/Kalendar.cs`, ze
# stejného důvodu jako bodování: aby šla obrazovka zkoušet na stroji, kde
# databáze nejede. Pravda o nich leží tam a hlídají ji testy.
RADA = ["Planovany", "Potvrzeny", "Vypsany", "Odjety"]
# Pořadí, ve kterém stavy vydává API — podle čísel výčtu, ne podle řady v čase.
VSECHNY_STAVY = ["Planovany", "Vypsany", "Odjety", "Zruseny", "Potvrzeny"]
NAZVY_STAVU = {"Planovany": "Plánovaný", "Potvrzeny": "Potvrzený", "Vypsany": "Vypsaný",
               "Odjety": "Odjetý", "Zruseny": "Zrušený"}


def v_poharu(z):
    """
    Kolik rozjížděk regaty se právě počítá do poháru — opsané
    z `KalendarSprava.VPoharu`, tedy z dotazu na průběžné pořadí.
    """
    if not z.get("publikovano", True) or z.get("druh", "Pohar") != "Pohar":
        return 0
    return sum(1 for r in z.get("rozjizdky", [])
               if r.get("doSerie", True) and plati(r) and r.get("vysledky"))


def proc_nejde_zpet_z_odjete(ze, na, pocet):
    """
    Odjetá regata se mezi vypsané nevrací, dokud se z ní něco počítá do
    poháru (`Kalendar.ProcNejdeZpetZOdjete`, konzilium 27. 11. 2026).
    """
    if ze != "Odjety" or na != "Vypsany" or pocet <= 0:
        return None
    kolik = ("1 rozjížďka se z ní počítá" if pocet == 1
             else f"{pocet} rozjížďky se z ní počítají" if pocet <= 4
             else f"{pocet} rozjížděk se z ní počítá")
    return (f"Mezi vypsané ji vrátit nejde — {kolik} do poháru a průběžné pořadí "
            "by se přepočítalo bez ní. Co do poháru nepatří, vrať k revizi nebo vyndej "
            "z poháru ve Výsledcích; prázdná regata se pak vrátit dá.")


def proc_nejde(ze, na, pocet_v_poharu):
    """Proč zastávku takhle posunout nejde, nebo None."""
    if ze == na:
        return None
    if (zpet := proc_nejde_zpet_z_odjete(ze, na, pocet_v_poharu)):
        return zpet
    if na == "Zruseny":
        return ("Odjetý závod zrušit nejde — jsou v něm výsledky, "
                "které se počítají do poháru.") if ze == "Odjety" else None
    if ze == "Zruseny":
        return None if na == "Planovany" else (
            "Zrušená zastávka se vrací jako plánovaná. Termín pak znovu potvrď.")
    if abs(RADA.index(ze) - RADA.index(na)) == 1:
        return None
    return (f'Ze stavu \u201e{NAZVY_STAVU[ze]}\u201c se na \u201e{NAZVY_STAVU[na]}\u201c neskáče. '
            "Jde to jen po jednom kroku: " + " → ".join(NAZVY_STAVU[s] for s in RADA) + ".")


def prerad_kalendar():
    """Kalendář se řadí časem — stejně jako `Kalendar.Preradit`."""
    # Každý druh zvlášť, jako v API: akce nesmí posunout číslo kola.
    for druh in {z["druh"] for z in D["zavody"]}:
        stejne = [z for z in D["zavody"] if z["druh"] == druh]
        for i, z in enumerate(sorted(stejne, key=lambda z: (z["datum"], z["poradi"]))):
            z["poradi"] = i + 1


def protesty_zapnute(z):
    """
    Vede regata protesty? (`Zavod.ProtestyVypnute`, Filip 12. 12. 2026.)
    Výchozí ano; přepíná `PUT …/zastavky/{z}/protesty`. Vypnuté schovají
    lhůtu, podání i rozhodnutí v řádcích rozjížděk, podmínku lhůty
    v uznání a protesty v appce — v datech mocku přitom zůstanou.
    """
    return not z.get("protestyVypnute")


# Kolonky vypsání, jak je vydává řádek kalendáře a přijímá `PUT …/vypsani`.
KOLONKY_VYPSANI = ("mistoKonani", "draha", "posledniStartV", "uzaverkaPrihlasek",
                   "startovne", "prvniVyzyvaciZnameni", "pocetRozjizdek")


def orientacni_start(z):
    """Start podle vypsání: znamení plus procedura (`Vypsani.OrientacniStart`)."""
    if not (znameni := z.get("prvniVyzyvaciZnameni")):
        return None
    return (_Dt.fromisoformat(znameni.replace("Z", "+00:00"))
            + _Td(minutes=z.get("delkaProceduryMin", 5))).isoformat()


def zaloz_prvni_rozjizdku(z):
    """První rozjížďka z vypsání (VR6) jako `ZapisSprava.ZalozPrvniAsync`."""
    from datetime import date
    if (z["stav"] != "Vypsany" or z.get("druh", "Pohar") != "Pohar" or z["rozjizdky"]
            or (z.get("datumKonce") or z["datum"]) < date.today().isoformat()):
        return
    z["rozjizdky"].append({
        "cislo": 1, "startV": None, "konecV": None, "stav": "Planovana", "doSerie": True,
        "orientacniStartV": orientacni_start(z),
        "stavVysledku": "Navrzeno", "publikovano": False, "vysledky": []})


def zastavka_radek(z):
    # Kalendář je práce rozhodčího: vypsat regatu, posunout termín, zrušit.
    rozhodci = smi_ted("Rozhodci")
    # Pořadatel **téhle** zastávky. Řádek vidí i pořadatel jiné regaty
    # (kalendář je celoroční), takže se to musí ptát na ni — jinak mu
    # obrazovka nabídne tlačítka a odkazy, které API odmítne. Opsané
    # z `Pohled.Radek` v `KalendarEndpoints`.
    organizator = smi_ted("Organizator", z["slug"])
    return {**{k: z.get(k) for k in
               ("slug", "nazev", "datum", "datumKonce", "typ", "poradatel", "poradi",
                "stav", "puvodniDatum", "publikovano")},
            # Publikace zastávky je správcovská, ne rozhodčího
            # (`KalendarEndpoints.PublikaceAsync`, `Pozadavek(Role.Spravce)`).
            "smiUpravit": rozhodci, "smiPublikovat": smi_ted("Spravce"), "druh": z["druh"],
            "poradatelSlug": poradatel_zastavky(z)["slug"] if poradatel_zastavky(z) else None,
            "smiMedailonek": bool(poradatel_zastavky(z)) and (rozhodci or organizator),
            "vyhodnoceni": z.get("vyhodnoceni", "PoKategoriich"),
            # Počty do poháru: formulář je potřebuje předvyplnit.
            "pocetSkrtu": z.get("pocetSkrtu", 0),
            "koeficientDoSerie": z.get("koeficientDoSerie", 1.0),
            "posunDoSerie": z.get("posunDoSerie", 0),
            # <b>Procesní děj řádek nese</b> (`ZastavkaRadek` v API,
            # `z.ProcesniDej`). Dokud ho mock vynechával, formulář úpravy
            # regaty ho měl lokálně vždycky na „ne" — a uložení termínu
            # by ho tím potichu vypnulo, ačkoliv proti API se to nestane
            # (nalezeno 27. 10. 2026).
            "procesniDej": bool(z.get("procesniDej")),
            "poradatelUznava": bool(z.get("poradatelUznava")),
            # Pořadatelský tým zvládne sám (UR9, `Zavod.PoradatelZapisujeVysledky`).
            "poradatelZapisujeVysledky": bool(z.get("poradatelZapisujeVysledky")),
            "vysledkyUznanoV": (z.get("uznani") or {}).get("uznanoV"),
            # Protesty u regaty (`ZastavkaRadek.ProtestyZapnute`, 12. 12. 2026).
            # Přepíná pořadatel té regaty, rozhodčí i správce.
            "protestyZapnute": protesty_zapnute(z),
            "smiProtesty": rozhodci or organizator,
            **{k: z.get(k) for k in KOLONKY_VYPSANI},
            "delkaProceduryMin": z.get("delkaProceduryMin", 5),
            # Vypsat a odjet patří pořadateli, zbytek řady rozhodčímu
            # (`Kalendar.KdoSmi`); zrušit smí i pořadatel té regaty
            # (`Kalendar.SmiIPoradatel`, Filip 10. 12. 2026).
            "mozneStavy": [s for s in VSECHNY_STAVY
                           if s != z["stav"] and not proc_nejde(z["stav"], s, v_poharu(z))
                           and ((organizator if s in ("Vypsany", "Odjety") else rozhodci)
                                or (s == "Zruseny" and organizator))],
            # Věta jen pro toho, kdo by krok jinak směl (`Pohled.Radek`).
            "procNejdeZpet": proc_nejde_zpet_z_odjete(z["stav"], "Vypsany", v_poharu(z))
                             if organizator else None}


# Pořadatelé jako záznam — v API `Features/Poradatele`. Páruje se podle
# slugu jména, stejně jako `PoradateleSprava.PriradAsync`. Medailonek
# Yacht Clubu Písek je vyplněný ukázkovými kontakty (example.cz, nuly),
# aby šla vidět celá karta; skutečný je jen web.
PORADATELE = {}

# Nahrané fotky v paměti. Skutečné API je přepočítá do WebP a uloží do R2;
# tady se vrací, jak přišly — jde o obrazovky, ne o zpracování obrázku.
FOTKY = {}


def poradatel_zastavky(z):
    """Záznam pořadatele zastávky, případně ho založí z textu."""
    slug = bez_diakritiky_slug(z.get("poradatel") or "")[:80].rstrip("-")
    if not slug:
        return None
    if slug not in PORADATELE:
        PORADATELE[slug] = {"slug": slug, "nazev": z["poradatel"], "web": None, "popis": None,
                            "email": None, "telefon": None, "kontaktniOsoba": None,
                            "adresa": None, "sirka": None, "delka": None, "obrazek": None}
    z["poradatel"] = PORADATELE[slug]["nazev"]
    return PORADATELE[slug]


PORADATELE["yacht-club-pisek"] = {
    "slug": "yacht-club-pisek", "nazev": "Yacht Club Písek",
    "web": "https://yachtclubpisek.cz/",
    "popis": "Ukázkový popis pro falešné API.\n\nDruhý odstavec, ať je vidět, jak se text láme.",
    "email": "info@example.cz", "telefon": "+420 000 000 000",
    "kontaktniOsoba": "Ukázková Osoba", "adresa": "Ukázková adresa přístavu",
    "sirka": 49.5086, "delka": 14.1735}


def proc_nejde_medailonek(v):
    """Opis `Medailonek.ProcNejdeUlozit` a `NormalizujWeb`. Vrací (web, chyba)."""
    nazev = (v.get("nazev") or "").strip()
    if not nazev:
        return None, "Pořadatel musí mít název."
    web = (v.get("web") or "").strip() or None
    if web:
        if ":" in web and "://" not in web:
            return None, "Web musí být adresa stránky, třeba https://yachtclubpisek.cz."
        if "://" not in web:
            web = "https://" + web
        if not re.match(r"^https?://[^\s/]+\.[^\s/]+", web):
            return None, "Web musí být adresa stránky, třeba https://yachtclubpisek.cz."
    email = (v.get("email") or "").strip()
    if email and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s.]+$", email):
        return None, "E-mail nevypadá jako e-mailová adresa."
    telefon = (v.get("telefon") or "").strip()
    if telefon and (not re.match(r"^[0-9 +()/-]+$", telefon)
                    or not 9 <= sum(c.isdigit() for c in telefon) <= 15):
        return None, "Telefon může obsahovat číslice, mezery a „+“ a musí mít aspoň devět číslic."
    s, d = v.get("sirka"), v.get("delka")
    if (s is None) != (d is None):
        return None, "Souřadnice musí mít obě čísla, šířku i délku."
    if s is not None and not -90 <= s <= 90:
        return None, "Zeměpisná šířka musí být mezi −90 a 90."
    if d is not None and not -180 <= d <= 180:
        return None, "Zeměpisná délka musí být mezi −180 a 180."
    return web, None


def poradatel_sprava(p):
    return {"serie": D["slug"], "serieNazev": D["nazev"], "poradatel": p,
            # Zjednodušení proti API: `Medailonek.SmiUpravit` váže pořadatele
            # na jeho vlastní zastávky, tady stačí role v ročníku.
            "smiUpravit": smi_ted("Rozhodci") or smi_ted("Organizator"),
            "zastavky": [{"slug": z["slug"], "nazev": z["nazev"], "datum": z["datum"],
                          "druh": z["druh"]}
                         for z in sorted(D["zavody"], key=lambda z: z["datum"])
                         if poradatel_zastavky(z) is p],
            "zastavekJinde": 0}


def zastavka_ze_vstupu(vstup):
    """Společná kontrola založení i úpravy. Vrací (hodnoty, chyba)."""
    nazev = (vstup.get("nazev") or "").strip()
    datum, konec = vstup.get("datum"), vstup.get("datumKonce") or None

    if not nazev:
        return None, "Zastávka musí mít název."
    if not bez_diakritiky_slug(nazev):
        return None, ("Z názvu nejde udělat adresa. "
                      "Napiš do něj aspoň jedno písmeno nebo číslici.")
    if not datum:
        return None, "Zastávka musí mít termín."
    if konec and konec < datum:
        return None, "Konec závodu je dřív než jeho začátek."

    # Regata patří do roku svého ročníku — opsané z `Kalendar.ProcNejdeUlozit`.
    rok = D["rok"]
    if datum[:4] != str(rok):
        return None, (f"Ročník je {rok}, ale termín vychází na rok {datum[:4]}. "
                      "Oprav termín, nebo regatu vypiš v ročníku, kam patří.")
    if konec and konec[:4] != str(rok):
        return None, f"Ročník je {rok}, ale konec závodu vychází na rok {konec[:4]}."

    vyhodnoceni = vstup.get("vyhodnoceni") or "PoKategoriich"
    if vyhodnoceni not in ("PoKategoriich", "CelePole", "Oboje"):
        return None, f"Neznámé vyhodnocení {vyhodnoceni}."

    # Počty do poháru — opsané z `Kalendar.ProcNejdouPocty`. Nezadáno není
    # nula: starý klient je neposílá a úprava termínu by jinak
    # naimportovanému ročníku vynulovala škrty i koeficient.
    skrty, koeficient = vstup.get("pocetSkrtu"), vstup.get("koeficientDoSerie")
    if skrty is not None and skrty < 0:
        return None, "Počet škrtů nemůže být záporný."
    if skrty is not None and skrty > 20:
        return None, "Škrtat jde nejvýš 20 rozjížděk. Vyšší číslo bývá překlep."
    if koeficient is not None:
        if koeficient <= 0:
            return None, ("Koeficient do poháru musí být kladný. Regatu, která se "
                          "do poháru počítat nemá, z něj vyndej u rozjížďky.")
        if koeficient > 10:
            return None, "Koeficient do poháru je nejvýš 10. Vyšší číslo bývá překlep."

    hodnoty = {"nazev": nazev, "datum": datum, "datumKonce": konec,
               "typ": (vstup.get("typ") or "").strip() or None,
               "vyhodnoceni": vyhodnoceni,
               "poradatel": (vstup.get("poradatel") or "").strip() or None}

    for klic, hodnota in (("pocetSkrtu", skrty), ("koeficientDoSerie", koeficient),
                          ("posunDoSerie", vstup.get("posunDoSerie")),
                          # <b>Procesní děj se tu zahazoval.</b> Obrazovka
                          # kalendáře ho posílá (`<select name="procesniDej">`)
                          # a API ho ukládá, mock ne — takže přepínač lokálně
                          # nedělal nic a nešlo vyzkoušet, že tabule hlásí
                          # dojezdy, jak padají. Nalezeno 20. 10. 2026 při
                          # hledání, proč alert „v cíli" přijde pozdě.
                          ("procesniDej", vstup.get("procesniDej")),
                          ("poradatelUznava", vstup.get("poradatelUznava"))):
        if hodnota is not None:
            hodnoty[klic] = hodnota

    return hodnoty, None


# Telefony přihlášené k odběru upozornění. Mock je drží jen v paměti —
# jde o to, aby se dala vyzkoušet registrace a její chybové hlášky.
ZARIZENI = {}


def clanek_radek(c):
    z = next((z for z in D["zavody"] if z["slug"] == c.get("zavod")), None)
    return {"slug": c["slug"], "titulek": c["titulek"], "perex": c.get("perex"),
            "autor": c.get("autor"), "publikovanoV": c["publikovanoV"],
            "stav": c["stav"],
            "zavod": z["slug"] if z else None, "zavodNazev": z["nazev"] if z else None,
            "obrazek": c.get("obrazek"), "uvodnik": bool(c.get("uvodnik"))}


# --- Kdo smí do správy ročníku ----------------------------------------------
# Opsané z `Prava.Smi` a `web/lib/co-smim.ts`. <b>Dřív to mock nehlídal</b>
# a přihlášeného bral všude jako pořadatele, takže scénáře o odmítnutí (D4,
# D5, E4) měřily hlášku, ne oprávnění — a skupina D by se dala odjet účtem,
# který na ni právo nemá (oponentura, 8. 10. 2026).
#
# Hlídá se jen `/sprava/**`. Veřejné stránky a osobní cesty `/ja/**` mají
# vlastní pravidla a ta už mock vymáhal podle vztahu k lodi.

# Která udělená role pokrývá tu požadovanou. Rozhodčí není stupeň: nedá ho
# editor ani organizátor, a sám nepokrývá organizátora.
POKRYVA = {
    "Ctenar": {"Ctenar", "Editor", "Organizator", "Rozhodci", "Spravce"},
    "Editor": {"Editor", "Organizator", "Spravce"},
    "Organizator": {"Organizator", "Spravce"},
    "Rozhodci": {"Rozhodci", "Spravce"},
    "Spravce": {"Spravce"},
}

# Pseudorole pro cesty, kam server pouští pořadatele zastávky *nebo*
# rozhodčího ročníku: výsledky, přihlášky, směrnice, medailonky.
NAHLED = "Nahled"


def prava_uctu(kdo):
    """Udělená práva účtu — ročníková i na celý web, v jednom seznamu."""
    if not kdo:
        return []

    return [{"role": o["role"], "zavod": o["zavod"], "web": False}
            for o in OPRAVNENI if o["email"] == kdo["email"]] + [
        {"role": o["role"], "zavod": None, "web": True}
        for o in OPRAVNENI_WEBU if o["email"] == kdo["email"]]


def smi_role(prava, role, zavod=None):
    """Má někdo s těmihle právy na tohle? Opsané z `Prava.Smi`."""
    if role == "Ctenar":
        return True
    if role == NAHLED:
        if smi_role(prava, "Rozhodci"):
            return True
        if zavod is not None:
            return smi_role(prava, "Organizator", zavod)
        # Otázka na celý ročník: pověření k jedné zastávce stačí. Přehled
        # výsledků pouští i pořadatele jediné regaty — `PohledAsync` se ptá
        # `zavody.Count > 0`, ne na právo k celému ročníku.
        return any(u["role"] in POKRYVA["Organizator"] for u in prava)

    for u in prava:
        # Právo na celý web platí všude; pověření k jedné zastávce jen na ni.
        if not u["web"] and u["zavod"] is not None and u["zavod"] != zavod:
            continue
        if u["role"] in POKRYVA[role]:
            return True
    return False


# Práva toho, kdo se právě ptá. Server je jednovláknový (`HTTPServer`, ne
# `ThreadingHTTPServer`), takže jeden požadavek nikdy nepřepíše druhý —
# a DTO se díky tomu nemusí plnit právy skrz pět vrstev argumentů.
KDO_SE_PTA = [[]]
# Kdo se ptá — účet, ne jen práva. Potřebuje to velitelský čas: obrazovka
# musí vědět, jestli velí právě ten, kdo se dívá (nález R19).
KDO_JSEM = [None]


def smi_ted(role, zavod=None):
    """Smí to ten, kdo poslal právě obsluhovaný požadavek?"""
    return smi_role(KDO_SE_PTA[0], role, zavod)


def role_pro_cestu(metoda, cesta):
    """
    Jakou roli ta cesta chce — `(role, zastávka)`, nebo `None`, když se
    nehlídá. Zastávka `None` znamená otázku na celý ročník.

    Workflow výsledků a stav přihlášky tu nejsou: tam role závisí na tom,
    *co* se posílá, a hlídají si to ty handlery samy.
    """
    if cesta.startswith("/sprava/web/clanky"):
        return ("Editor", "web")
    # Role na celý web uděluje a odebírá jen správce webu — na ročníkovou
    # roli se sem nedostane nikdo (`OpravneniEndpoints.SpravceWebu`).
    if cesta.startswith("/sprava/web/opravneni"):
        return ("Spravce", "web")
    if cesta == "/sprava/naklady":
        return ("Spravce", "web")

    zaklad = f'/sprava/serie/{D["slug"]}'
    if not cesta.startswith(zaklad):
        return None
    zbytek = cesta[len(zaklad):]

    if zbytek in ("", "/"):
        return (NAHLED, None)
    if zbytek == "/publikace":
        return ("Spravce", None)
    if zbytek.startswith("/opravneni"):
        return ("Rozhodci", None)
    # <b>Otázky k aplikaci</b>: čte rozhodčí i pořadatel ročníku, odpovídá
    # jen rozhodčí (`OponenturaEndpoints.SmiCistAsync` / `SmiOdpovidatAsync`).
    # Zakládání sady je správce, ale to obrazovka nedělá — chodí tam curl.
    if zbytek.startswith("/oponentura"):
        if metoda == "GET":
            return (NAHLED, None)
        return ("Spravce", None) if zbytek in ("/oponentura", "/oponentura/") \
            else ("Rozhodci", None)
    if zbytek.startswith("/clanky"):
        # Pověření k jedné regatě stačí (`KdeSmiAsync` v API); přehled se
        # pak zúží na ni. Rozsah u zápisu jednoho článku mock nehlídá.
        psane = next((u["zavod"] for u in KDO_SE_PTA[0] if u["role"] in POKRYVA["Editor"]), None)
        return ("Editor", psane)
    if zbytek.startswith("/lode"):
        # Kód k cizí lodi si pořadatelskou výjimku hlídá sám (`poradatel_kod`).
        return None if zbytek.endswith("/kod") else ("Spravce", None)

    if zbytek == "/vysledky-zavodu":
        return ("Spravce", None)

    if (m := re.match(r'^/vysledky(?:/([a-z0-9-]+))?', zbytek)):
        zavod = m.group(1)
        # <b>Čtení je otázka na celý ročník</b>, ne na zastávku:
        # `VysledkyEndpoints.PohledAsync` se ptá jen na `SerieId` a pouští
        # rozhodčího i **pořadatele jediné zastávky** — na cizí zastávku ho
        # pak omezují příznaky v řádcích, ne odmítnutí. Mock tu dřív chtěl
        # roli k té zastávce, takže byl přísnější než API a schovával, co
        # pořadatel na cizí regatě doopravdy vidí.
        if metoda == "GET":
            return (NAHLED, None)
        if zbytek.endswith("/stav") or zbytek.endswith("/pohar"):
            return None
        # Uznání si práva hlídá samo: rozhodčí ročníku, nebo pořadatel
        # s přepínačem regaty (`Uznani.Smi`).
        if (zbytek.endswith("/uznani") or zbytek.endswith("/uznani/zpet")
                or zbytek.endswith("/uznani/poznamka")):
            return None
        # Jedeme do přístavu dává pořadatel té regaty, nebo rozhodčí
        # ročníku (`KonecDne.Smi`) — na vodě ho vyhlašuje právě rozhodčí,
        # a role `Rozhodci` pořadatele nepokrývá.
        if zbytek.endswith("/konec-dne"):
            return (NAHLED, zavod)
        # Rozjížďku ohlásí pořadatel té regaty, nebo rozhodčí ročníku
        # (`Workflow.SmiOhlasitRozjizdku`, 3. 12. 2026); pomocník ne.
        if zbytek.endswith("/rozjizdky") and metoda == "POST":
            return (NAHLED, zavod)
        # Sadu výsledků uloží pořadatel té regaty i rozhodčí ročníku
        # (`SmiZapsatVysledkyAsync`); hlídá to `uloz_zapis`, protože role
        # `Rozhodci` pořadatele nepokrývá.
        if re.search(r'/rozjizdky/\d+/vysledky$', zbytek):
            return (NAHLED, zavod)
        return ("Organizator", zavod)

    if (m := re.match(r'^/zastavky(?:/([a-z0-9-]+))?', zbytek)):
        zavod = m.group(1)
        if "/smernice" in zbytek:
            return (NAHLED, zavod)
        # <b>Živé polohy, okna závodního dne a nastavení trackingu</b>:
        # organizátor **té** regaty, nebo rozhodčí ročníku
        # (`PolohyEndpoints.SmiAsync`, `OknaEndpoints.SmiAsync`,
        # `NastaveniEndpoints.SmiCistAsync`). Dřív to propadlo do kalendářní
        # větve, tedy na otázku na celý ročník — a pořadatel jedné zastávky
        # tak z mocku dostal polohy cizí regaty, kterou mu API nevydá
        # (změřeno 24. 10. 2026: `milos` na `jarni-vitr` → 200, 11 lodí).
        if ("/polohy" in zbytek or "/okna" in zbytek or "/tracker" in zbytek
                or "/klice" in zbytek):
            return (NAHLED, zavod)
        if "/trat" in zbytek:
            # Přijmout a vrátit smí jen rozhodčí — přijetí je to, co trať
            # zveřejní. Hlásit hotovo a odemknout smí i organizátor regaty,
            # protože trať přestavuje on a na vodě nemá jak shánět rozhodčího.
            # Zkrácení taky: je to rozhodnutí rozhodčího za jízdy
            # (`TratEndpoints`, jenRozhodci: true).
            if (zbytek.endswith("/prijeti") or zbytek.endswith("/vraceni")
                    or zbytek.endswith("/zkraceni")):
                return ("Rozhodci", None)
            return (NAHLED, zavod)
        if "/boje" in zbytek:
            # Táž dvojice jako u směrnice: organizátor té regaty, nebo
            # rozhodčí ročníku (`BojeEndpoints.SmiAsync`).
            return (NAHLED, zavod)
        if "/lode" in zbytek:
            # Vyloučení patří rozhodčímu; řeší to `prepni_lod`.
            return (NAHLED, zavod) if metoda == "GET" or zbytek.endswith("/stav") \
                else ("Organizator", zavod)
        # Kalendář. <b>Čtení pouští i pořadatele jediné zastávky</b> —
        # `KalendarEndpoints.PohledAsync` se ptá `zavody.Count > 0` a jen
        # schová tlačítka (`smiKalendar`). Mock tu dřív chtěl rozhodčího na
        # celý ročník, takže pořadatel kalendář vůbec neotevřel a nešlo
        # vyzkoušet, co z něj vidí (9. 10. 2026).
        if metoda == "GET":
            return (NAHLED, None)
        # Stav si práva hlídá sám (`prepni_stav_zastavky`): vypsat a odjet
        # smí pořadatel té regaty, zrušit i pořadatel (11. 12. 2026), zbytek
        # rozhodčí. Brána tu dřív chtěla rozhodčího, takže pořadatel v mocku
        # neprošel ani na krok, který mu API dovolí.
        if zbytek.endswith("/stav"):
            return (NAHLED, zavod)
        # Protesty zapnout a vypnout: pořadatel té regaty, nebo rozhodčí
        # (`KalendarEndpoints.ProtestyAsync`, 12. 12. 2026). Hlídá to
        # `prepni_protesty`, protože `Rozhodci` pořadatele nepokrývá.
        if zbytek.endswith("/protesty"):
            return (NAHLED, zavod)
        # Pořadatelský tým (UR9): jen rozhodčí, hlídá `nastav_tym`.
        if zbytek.endswith("/poradatelsky-tym"):
            return (NAHLED, zavod)
        # Zápis do kalendáře: založit regatu, posunout termín.
        return ("Rozhodci", None)

    if (m := re.match(r'^/poradatele(?:/([a-z0-9-]+))?', zbytek)):
        return (NAHLED, None)

    return None


# --- Jedeme do přístavu: konec závodního dne z vody (AP nad A) -------------
# Opsané z `Features/Zavody/KonecDne.cs` a `KonecDneSprava.cs`. Pravda
# o pravidlech je tam a hlídají ji `KonecDneTests` a `KonecDneSpravaTests`;
# tohle je přepis kvůli obrazovkám, ne druhý zdroj pravidel.
#
# Mock ho drží v paměti jako okna, takže ho restart srovná. Klíč je slug
# regaty, hodnota totéž, co si pamatuje `Zavod`: kdy, proč, jestli končí
# regata, které rozjížďky vyřadil a jak dlouhé bylo okno, které zkrátil.
KONEC_DNE = {}

# Tatáž čísla jako `KonecDne.RezervaNaNavrat`, `LhutaVraceni`,
# `NejdelsiJizda` a `HlaseniStartu`.
KONEC_DNE_REZERVA_MIN = 90
KONEC_DNE_VRACENI_MIN = 15
KONEC_DNE_NEJDELSI_JIZDA_H = 30
KONEC_DNE_HLASENI_STARTU_MIN = 15

# Kódy důvodů, jak je zná API (`DuvodKonceDne`), a jejich názvy — stejnými
# slovy jako appka, web (`web/lib/konec-dne.ts`) a `KonecDne.Nazev`.
NAZVY_DUVODU_KONCE = {
    "ProgramOdjety": "Program je odjetý",
    "NedostatekVetru": "Nedostatek větru",
    "Pocasi": "Počasí",
    "Bezpecnost": "Bezpečnost",
    "PosledniStart": "Poslední možný start",
}


def _praha():
    from zoneinfo import ZoneInfo
    return ZoneInfo("Europe/Prague")


def _cas(iso):
    """ISO okamžik → datetime s pásmem. Mock píše `Z` i `+02:00`."""
    from datetime import datetime
    return datetime.fromisoformat(iso.replace("Z", "+00:00"))


def cas_v_praze(kdy):
    """„H:mm" v čase Orlíku, jako `Vypsani.CasVPraze`."""
    p = (_cas(kdy) if isinstance(kdy, str) else kdy).astimezone(_praha())
    return f"{p.hour}:{p.minute:02d}"


def pulnoc_po(kdy):
    """Pražská půlnoc, která po `kdy` přijde — opsané z `Praha.PulnocPo`."""
    from datetime import datetime, time, timedelta
    den = kdy.astimezone(_praha()).date() + timedelta(days=1)
    return datetime.combine(den, time(0, 0), tzinfo=_praha())


def cas_klienta(z_klienta, ted):
    """
    Okamžik rozhodnutí z telefonu, nebo teď — opsané z `CasKlienta.Kdy`.
    Appka drží úkon ve frontě, dokud nechytí signál, a konec dne platí od
    stisku, ne od doručení. Čas z budoucnosti a starší než dva dny neplatí.
    """
    from datetime import timedelta
    try:
        klient = _cas(z_klienta) if z_klienta else None
    except ValueError:
        klient = None
    if (klient is None or klient.tzinfo is None
            or klient > ted + timedelta(minutes=2) or klient < ted - timedelta(days=2)):
        return ted
    return klient


def posledni_rozprava(slug):
    """Kdy se naposledy otevřelo okno dne — `PosledniRozpravaAsync`."""
    return max((_cas(o["otevrenoV"]) for o in OKNA.get(slug, [])), default=None)


def konec_dne_plati(k, slug, ted):
    """
    Platí konec dne? Opsané z `KonecDne.Plati`: dokud nezačal nový den
    rozpravou a — u konce „pro dnešek" — dokud nepřišla pražská půlnoc.
    Konec regaty půlnocí nevyprší.
    """
    if not k:
        return False
    v = _cas(k["v"])
    rozprava = posledni_rozprava(slug)
    if rozprava is not None and rozprava > v:
        return False
    return k["regataKonci"] or ted < pulnoc_po(v)


def konec_dne_verejny(slug, ted=None):
    """Konec dne pro detail regaty, nebo `None`, když neplatí (`KonecDne.Verejne`)."""
    from datetime import timedelta
    ted = ted or _ted()
    k = KONEC_DNE.get(slug)
    if not konec_dne_plati(k, slug, ted):
        return None
    v = _cas(k["v"])
    return {"v": k["v"], "duvod": k["duvod"], "regataKonci": k["regataKonci"],
            "platiDo": None if k["regataKonci"] else pulnoc_po(v).isoformat(),
            "vratitDo": _iso(v + timedelta(minutes=KONEC_DNE_VRACENI_MIN))}


def roztrid_pri_konci_dne(r, ted, delka_min):
    """Co konec dne udělá s rozjížďkou — opsané z `KonecDne.Roztrid`."""
    from datetime import timedelta
    # Eliminovaná rozjížďka ze souboru mívá uložený starý `stav` (viz detail
    # regaty), takže rozhoduje i stav zápisu.
    if r["stav"] in ("Dokoncena", "Zrusena") or r.get("stavVysledku") == "Eliminovano":
        return "Netyka"
    start = _cas(r["startV"]) if r.get("startV") else None
    if r["stav"] == "Probiha":
        return ("Zbyla" if start and ted - start > timedelta(hours=KONEC_DNE_NEJDELSI_JIZDA_H)
                else "Jede")
    # Visící opakovač panel ukazuje vždycky: rozhodčí ho svěsí, nebo
    # rozjížďku zruší.
    if r.get("opakovacOd"):
        return "Opakovac"
    if start:
        # Start v minulosti je buď ten, který appka zrovna hlásí, nebo
        # start, o kterém server nikdy neslyšel — ten se nechá stát.
        if start <= ted:
            return ("Jede" if ted - start <= timedelta(minutes=KONEC_DNE_HLASENI_STARTU_MIN)
                    else "Zbyla")
        if start - timedelta(minutes=delka_min) <= ted:
            return "Procedura"
    # Plánovaná s výsledky je přepis papíru z břehu, ne čekání na vítr.
    return "Zbyla" if r.get("vysledky") else "Cekajici"


def proc_nejde_kvuli_rozjizdce(cislo, nalozeni):
    """Věta, kterou konec dne odmítne — opsané z `KonecDne.ProcNejdeKvuliRozjizdce`."""
    return {
        "Procedura": (f"Rozjížďce {cislo} běží startovní procedura. "
                      "Nejdřív start odlož, nebo rozjížďku zruš."),
        "Opakovac": (f"U rozjížďky {cislo} visí první opakovač. "
                     "Nejdřív ho svěs, nebo rozjížďku zruš."),
        "Jede": (f"Rozjížďka {cislo} podle appky pořád jede. Je-li dojetá, zastav v cíli "
                 "časomíru — dojezdy z papíru se dopíšou. Zrušit ji jde jen z důvodu "
                 "podle ZPJ 32.1."),
    }.get(nalozeni)


def proc_nejde_ukoncit_den(z, den_regaty):
    """Proč tu regatu ukončit nejde — opsané z `KonecDne.ProcNejde`."""
    if z.get("druh") == "Akce":
        return AKCE_BEZ_POHARU
    if z["stav"] not in ("Vypsany", "Odjety"):
        return ("Den se ukončuje u vypsané regaty. Tahle je ve stavu "
                f'„{NAZVY_STAVU[z["stav"]]}“.')
    if not den_regaty:
        return "Regata se dnes nejede, takže není co ukončit."
    return None


def dojete_rozjizdky(z):
    """
    (má dojetou, má dojetou venku): započítaná dokončená rozjížďka s lodí
    v cíli. Opsané z `KonecDneSprava.DojeteAsync`.
    """
    dojete = [r for r in z["rozjizdky"]
              if r.get("doSerie") and r["stav"] == "Dokoncena"
              and r.get("stavVysledku") != "Eliminovano"
              and any(v.get("poradiVCili") is not None or v.get("dojezdV")
                      for v in r.get("vysledky", []))]
    # Dojetá je venku vždycky, jako předběžná — ruční publikace od revize
    # průchodů (Z2, 6. 12. 2026) není.
    return bool(dojete), bool(dojete)


def _cisla_rozjizdek(cisla):
    """„Rozjížďky 4 a 5", „Rozjížďky 3, 4 a 5"."""
    return f"Rozjížďky {', '.join(str(c) for c in cisla[:-1])} a {cisla[-1]}"


def veta_konce_dne(regata_konci, odlozene, vyrazene, zbylo, okno_do, stav, ma_dojetou):
    """Věta pro rozhodčího: co se stalo a co zbývá — opsané z `KonecDne.Veta`."""
    casti = ["Regata skončila." if regata_konci else "Pro dnešek konec."]
    if odlozene:
        casti.append(
            f"Rozjížďka {odlozene[0]} je odložená, pojede se pod svým číslem další závodní den."
            if len(odlozene) == 1 else
            f"{_cisla_rozjizdek(odlozene)} jsou odložené, pojedou se pod svými čísly "
            "další závodní den.")
    if vyrazene:
        casti.append(f"Rozjížďka {vyrazene[0]} se nejela." if len(vyrazene) == 1
                     else f"{_cisla_rozjizdek(vyrazene)} se nejely.")
    if zbylo:
        casti.append(f"Rozjížďka {zbylo[0]} zůstala otevřená — vyřeš ji na webu."
                     if len(zbylo) == 1
                     else f"{_cisla_rozjizdek(zbylo)} zůstaly otevřené — vyřeš je na webu.")
    if okno_do:
        casti.append(f"Záznam tras doběhne v {cas_v_praze(okno_do)}.")
    if regata_konci:
        casti.append(
            "Regata je odjetá." if stav == "Odjety"
            else "Odjetá bude uznáním výsledků." if ma_dojetou
            else ("Žádná rozjížďka nemá loď v cíli — o zrušení nebo náhradním termínu "
                  "rozhodne rozhodčí na webu."))
    return " ".join(casti)


def konec_dne_dto(z, ted, odlozene, vyrazene, zbylo, okno, ma_dojetou):
    """Odpověď rozhodčímu ve tvaru `KonecDneDto`."""
    okno_do = okno["tvrdyKonec"] if okno else None
    return {"konec": konec_dne_verejny(z["slug"], ted),
            "odlozene": odlozene, "vyrazene": vyrazene, "zbylo": zbylo,
            "oknoDo": okno_do, "stav": z["stav"],
            "veta": veta_konce_dne(KONEC_DNE[z["slug"]]["regataKonci"], odlozene, vyrazene,
                                   zbylo, okno_do, z["stav"], ma_dojetou)}


def ukonci_den_regaty(z, vstup, ted=None):
    """
    Jedeme do přístavu — opsané z `KonecDneSprava.UkonciAsync`. Vrací
    `(KonecDneDto, None)`, nebo `(None, věta odmítnutí)`.

    <b>Odkládá, neruší</b>: neodstartovaná rozjížďka přijde o čas a pojede
    se další závodní den pod svým číslem. Vyřadí se jen tehdy, když končí
    celá regata — poslední vypsaný den, nebo když to rozhodčí řekne.
    """
    from datetime import timedelta, timezone
    ted = ted or _ted()
    slug = z["slug"]
    kdy = cas_klienta((vstup.get("okolnosti") or {}).get("kdyRozhodl"), ted)
    okno = okno_bezici(slug)
    dnes = ted.astimezone(_praha()).date().isoformat()
    posledni_den = z.get("datumKonce") or z["datum"]
    den_regaty = okno is not None or z["datum"] <= dnes <= posledni_den
    if (nejde := proc_nejde_ukoncit_den(z, den_regaty)):
        return None, nejde

    duvod = vstup.get("duvod")
    if duvod is not None and duvod not in NAZVY_DUVODU_KONCE:
        return None, "Takový důvod konce dne API nezná."
    regata_konci = bool(vstup.get("regataKonci")) or dnes >= posledni_den
    stary = KONEC_DNE.get(slug)
    uz_plati = konec_dne_plati(stary, slug, ted)

    # Druhé klepnutí nic nepřidá — ani druhý telefon, ani fronta, která
    # poslala podruhé. Jediné, co se smí stát, je povýšení dnešku na konec
    # regaty.
    if uz_plati and (stary["regataKonci"] or not regata_konci):
        return konec_dne_dto(z, ted, [], [], [], okno, dojete_rozjizdky(z)[0]), None

    delka = z.get("delkaProceduryMin", 5)
    trideni = [(r, roztrid_pri_konci_dne(r, ted, delka))
               for r in sorted(z["rozjizdky"], key=lambda r: r["cislo"])]
    for r, nalozeni in trideni:
        if (brzdi := proc_nejde_kvuli_rozjizdce(r["cislo"], nalozeni)):
            return None, brzdi

    odlozene, vyrazene, zbylo = [], [], []
    for r, nalozeni in trideni:
        if nalozeni == "Zbyla":
            zbylo.append(r["cislo"])
        elif nalozeni == "Cekajici" and regata_konci:
            # Jako zrušení ve workflow (`stav` jde s eliminací), jen
            # s vlastním důvodem: není to ZPJ 32.1, rozjížďka nestartovala.
            r["stavVysledku"] = "Eliminovano"
            r["stav"] = "Zrusena"
            r["duvodZruseni"] = ("Nejela — dnes se už nezávodí (AP nad A)"
                                 + (f" · {NAZVY_DUVODU_KONCE[duvod]}" if duvod else ""))
            vyrazene.append(r["cislo"])
        elif nalozeni == "Cekajici":
            # Plánovaný čas padá jako u odložení (ZPJ 27.3): další den by
            # z něj byl zapomenutý čas v minulosti a panel by ji schoval.
            r["startV"] = None
            odlozene.append(r["cislo"])

    if not uz_plati:
        KONEC_DNE[slug] = {"v": _iso(kdy.astimezone(timezone.utc)), "duvod": duvod,
                           "regataKonci": regata_konci, "vyrazene": [],
                           "oknoId": None, "puvodniKonecOkna": None}
    k = KONEC_DNE[slug]
    k["regataKonci"] = regata_konci
    k["vyrazene"] += vyrazene

    # Okno se zkracuje, nezavírá: lodě teprve jedou do přístavu a poslední
    # poloha je v počasí, kvůli kterému se končí, to nejcennější. Původní
    # konec se pamatuje kvůli vrácení.
    if okno:
        if k["oknoId"] != okno["id"]:
            k["oknoId"], k["puvodniKonecOkna"] = okno["id"], okno["tvrdyKonec"]
        okno["tvrdyKonec"] = _iso(min(ted + timedelta(minutes=KONEC_DNE_REZERVA_MIN),
                                      _cas(okno["tvrdyKonec"])))

    # Odjetá je regata až s dojetou rozjížďkou, která je venku sama jako
    # předběžná (`KonecDne.MaSeRegataUzavrit`, Z2).
    ma_dojetou, ma_venku = dojete_rozjizdky(z)
    if z["stav"] == "Vypsany" and regata_konci and ma_venku:
        z["stav"] = "Odjety"

    return konec_dne_dto(z, ted, odlozene, vyrazene, zbylo, okno, ma_dojetou), None


def vrat_konec_dne_regaty(z, ted=None):
    """
    Vrácení konce dne do čtvrt hodiny, oprava omylu — opsané
    z `KonecDneSprava.VratAsync`. Vyřazené rozjížďky jdou zpátky do programu
    a okno na původní konec. <b>Stav regaty se nevrací</b> a odložené
    rozjížďce ani čas: po čtvrthodině by stejně neplatil.
    """
    from datetime import timedelta
    ted = ted or _ted()
    slug = z["slug"]
    k = KONEC_DNE.get(slug)
    if not konec_dne_plati(k, slug, ted):
        return {"vraceno": False, "veta": "Konec dne neplatí, není co brát zpět."}, None
    v = _cas(k["v"])
    if ted > v + timedelta(minutes=KONEC_DNE_VRACENI_MIN):
        return None, (f"Konec dne z {cas_v_praze(v)} už vzít zpět nejde — bere se zpět jen do čtvrt "
                      "hodiny, než lodě odjedou. Pokračovat se dá novou rozpravou.")

    vracene = []
    for cislo in k["vyrazene"]:
        r = next((r for r in z["rozjizdky"] if r["cislo"] == cislo), None)
        if not r or r.get("stavVysledku") != "Eliminovano":
            continue
        # Jako návrat ze zrušení ve workflow výsledků.
        r["stav"] = "Planovana"
        r["stav"] = stav_po_zapisu(z, r)
        r["stavVysledku"] = "Navrzeno"
        r["duvodVraceni"] = "konec dne vzatý zpět"
        vracene.append(cislo)

    # Okno, které mezitím uzavřel web, se znovu neotevírá: to udělal člověk,
    # až byli všichni v přístavu.
    okno = next((o for o in OKNA.get(slug, []) if o["id"] == k["oknoId"]), None)
    if (okno and okno["zavrenoV"] is None and k["puvodniKonecOkna"]
            and _cas(k["puvodniKonecOkna"]) > _cas(okno["tvrdyKonec"])):
        okno["tvrdyKonec"] = k["puvodniKonecOkna"]

    del KONEC_DNE[slug]
    if not vracene:
        veta = "Konec dne je vzatý zpět. Pojede se dál."
    elif len(vracene) == 1:
        veta = f"Konec dne je vzatý zpět, rozjížďka {vracene[0]} je zpátky v programu."
    else:
        veta = (f"Konec dne je vzatý zpět, rozjížďky {', '.join(map(str, vracene))} "
                "jsou zpátky v programu.")
    return {"vraceno": True, "veta": veta}, None


def _nasad_konec_dne():
    """
    Zkušební regata po „Jedeme do přístavu" — jen na vyžádání:
    `KONEC_DNE=1` ukončí dnešek, `KONEC_DNE=regata` celou regatu. Zapíná
    i `DEN_REGATY`, protože konec dne má smysl jen v den regaty.

    Proč existuje: pruh nad regatou i tabule po konci dne mluví jinak, a ani
    v „po sezóně", ani v „den regaty" to není vidět. Ručně to jde přes
    POST `…/vysledky/zkusebni-regata/konec-dne`, jenže třetí rozjížďka se
    jede a přes ni konec dne neprojde.

    Stav vzniká týmiž kroky jako na vodě: rozhodčí dojede třetí rozjížďku
    a před pěti minutami dá Jedeme do přístavu — vrátit se to dá ještě
    deset minut. <b>Pro dnešek</b> potřebuje vícedenní regatu (poslední
    vypsaný den končí regatu sám), takže zkušební regata dostane i zítřek;
    čtvrtá rozjížďka se odloží a zůstane plánovaná bez času. <b>Konec
    regaty</b> ji vyřadí a regatu uzavře jako odjetou, protože první
    rozjížďka je venku — odjetých je pak osm a průběžné pořadí se hne.
    """
    from datetime import timedelta
    z = next(z for z in D["zavody"] if z["slug"] == "zkusebni-regata")
    ted = _ted()
    regata = os.environ["KONEC_DNE"].strip().lower() == "regata"
    if not regata:
        zitra = ted.astimezone(_praha()).date() + timedelta(days=1)
        z["datumKonce"] = zitra.isoformat()
    for r in z["rozjizdky"]:
        if r["stav"] == "Probiha":
            r["konecV"] = _iso(ted - timedelta(minutes=8))
            r["stav"] = stav_po_zapisu(z, r)
    _, chyba = ukonci_den_regaty(z, {
        "duvod": "Pocasi" if regata else "NedostatekVetru",
        "regataKonci": regata,
        "okolnosti": {"kdyRozhodl": _iso(ted - timedelta(minutes=5))},
    }, ted)
    if chyba:
        raise SystemExit(f"KONEC_DNE: {chyba}")


if os.environ.get("KONEC_DNE"):
    _nasad_konec_dne()


class H(BaseHTTPRequestHandler):
    # --- Osobní cesty: moje lodě, kódy, připojení, nároky ------------------
    # Opsané z `Features/Lode/KodyEndpoints.cs` a `Features/Identita`. Mock
    # je potřebuje proto, že bez nich se skupina B zkoušky ovládání (kapitán
    # lodi) nedá vyzkoušet vůbec — web volá cesty, které tu nebyly.

    def _kdo_a_lod(self, lod_id, musi_smet=True):
        """(uživatel, chyba už odeslaná?) — 403 jako skutečné API."""
        kdo = self.prihlaseny()
        if musi_smet and not smi_vystavit(lod_id, kdo["id"]):
            self.send_error(403)
            return None
        return kdo

    def moje_lode(self):
        return self.odpoved(moje_lode_dto(self.prihlaseny()["id"]))

    def vystav_kod(self, lod_id):
        if not (kdo := self._kdo_a_lod(lod_id)):
            return None
        return self.odpoved(self._vystav(lod_id, kdo["id"]))

    def _vystav(self, lod_id, kym):
        from datetime import timedelta
        ted = _ted()
        kod = {"kod": novy_kod(), "lodId": lod_id, "vystavilId": kym,
               "vystavenV": _iso(ted),
               "platiDo": _iso(ted + timedelta(minutes=KOD_PLATNOST_MINUT)), "pouzit": 0}
        KODY.append(kod)
        return {"kod": kod["kod"], "platiDo": kod["platiDo"]}

    def poradatel_kod(self, lod_id):
        """
        Pořadatel u registrace, kdy loď ještě kapitána nemá.

        <b>Tahle jediná cesta ve správě roli doopravdy kontroluje.</b> Jinde
        mock přihlášeného bere jako pořadatele, jenže tady je odmítnutí celý
        smysl scénáře: kdo na ročník roli nemá, nesmí k cizí lodi vystavit
        kód. Vyžaduje se **organizátor nebo rozhodčí celého ročníku** —
        pověření k jedné zastávce nestačí, stejně jako v `Prava`.
        """
        kdo = self.prihlaseny()
        smi = any(
            o["email"] == kdo["email"] and o["zavod"] is None
            and o["role"] in ("Organizator", "Rozhodci", "Spravce")
            for o in OPRAVNENI
        ) or any(o["email"] == kdo["email"] and o["role"] == "Spravce"
                 for o in OPRAVNENI_WEBU)
        if not smi:
            return self.send_error(403)

        if lod_id not in PRIHLASKA_ID.values():
            return self.send_error(404)
        return self.odpoved(self._vystav(lod_id, kdo["id"]))

    def pripojeni_lodi(self, lod_id):
        if not self._kdo_a_lod(lod_id):
            return None
        vazby = [v for v in VAZBY if v["lodId"] == lod_id]
        vazby.sort(key=lambda v: (("Majitel", "Kapitan", "Posadka", "Fanousek").index(v["role"]),
                                  v["vzniklaV"]))
        return self.odpoved([pripojeny_dto(v) for v in vazby])

    def odeber_pripojeni(self, lod_id, vazba_id):
        if not self._kdo_a_lod(lod_id):
            return None
        if self._odeber_z_posadky(lod_id, "vazbaId", vazba_id):
            return self._prazdna_odpoved()

        vazba = next((v for v in VAZBY if v["id"] == vazba_id and v["lodId"] == lod_id), None)
        if not vazba:
            return self.chyba(400, "Takové připojení u lodi není.")

        jinych = sum(1 for v in VAZBY if v["lodId"] == lod_id and v["id"] != vazba_id
                     and v["role"] in ("Majitel", "Kapitan"))
        if (chyba := proc_nejde_odebrat(vazba["role"], jinych)):
            return self.chyba(400, chyba)

        # Kdo odebral, se tu **nezapisuje**: kapitánská cesta volá odebrání
        # bez autora, takže `ZmenilId` zůstane prázdné (KodyEndpoints.cs:129).
        # Mock to nemá vylepšovat — zkouška má vidět totéž co provoz.
        zaznamenej_zmenu(lod_id, vazba["uzivatelId"], vazba["role"], None)
        VAZBY.remove(vazba)
        return self._prazdna_odpoved()

    def zaloz_trasu(self):
        """
        Založí trasu, nebo vrátí tu, která pod tímtéž lokálním identifikátorem
        už existuje.

        <b>Idempotence není pohodlí, je to podstata.</b> Na vodě signál padá
        a appka nahrání zopakuje; kdyby mock pokaždé založil novou trasu,
        vypadalo by to, že to funguje, a na skutečném API by se trasy
        zdvojily. Mock proto drží tutéž jedinečnost jako databáze.
        """
        kdo = klic_z_hlavicky(self)
        if not kdo:
            return self.send_error(401)

        t = self.telo_zadosti() or {}
        lokalni = (t.get("lokalniId") or "").strip()
        lod = (t.get("lod") or "").strip()
        if not lokalni:
            return self.chyba(400, "Identifikátor trasy z telefonu chybí.")
        # Jméno lodi je povinné schválně: přejímací podmínka č. 6 je telefon
        # přiřazený ke špatné lodi.
        if not lod:
            return self.chyba(400, "Jméno lodi chybí.")

        klic = (kdo, lokalni)
        if klic not in TRASY:
            TRASY[klic] = {
                "lokalniId": lokalni,
                "lod": lod,
                "regata": (t.get("regata") or "").strip() or None,
                "zdroj": t.get("zdroj", "Gps"),
                "zacatek": t.get("zacatek"),
                "konec": None,
                "posunMs": 0,
                "dokoncena": False,
                "body": {},
            }
        return self.odpoved(trasa_dto(TRASY[klic]))

    def pridej_body(self, lokalni):
        """
        Přijme dávku. Body, které už pod svým pořadovým číslem dorazily, se
        přeskočí — opakované poslání téže dávky tedy nic nezdvojí.
        """
        kdo = klic_z_hlavicky(self)
        if not kdo:
            return self.send_error(401)
        t = TRASY.get((kdo, lokalni))
        if not t:
            return self.send_error(404)

        prichozi = self.telo_zadosti() or []
        prijato = 0
        for b in prichozi:
            cislo = b.get("lokalniId")
            if cislo is None or cislo in t["body"]:
                continue
            t["body"][cislo] = b
            prijato += 1

        # <b>Baterie se drží u klíče, ne u bodu</b> — tak jako
        # `TrasySprava`. Bere se poslední nenulová z dávky: zajímá nás stav
        # telefonu, ne historie nabíjení. Bez tohohle by mock vracel na
        # tabuli jen vymyšlená čísla a cesta z appky by se nedala ověřit.
        stav = next((b.get("baterieProcent") for b in reversed(prichozi)
                     if b.get("baterieProcent") is not None), None)
        if stav is not None:
            KLICE[kdo]["baterieProcent"] = max(0, min(100, int(stav)))

        return self.odpoved({
            "prijato": prijato,
            "preskoceno": len(prichozi) - prijato,
            "posledniBod": max(t["body"]) if t["body"] else None,
        })

    def dokonci_trasu(self, lokalni):
        """Uzavře nahrávání. Do té doby je trasa rozdělaná a smí se doposílat."""
        kdo = klic_z_hlavicky(self)
        if not kdo:
            return self.send_error(401)
        t = TRASY.get((kdo, lokalni))
        if not t:
            return self.send_error(404)

        t["dokoncena"] = True
        konec = (self.telo_zadosti() or {}).get("konec")
        if konec:
            t["konec"] = konec
        return self.odpoved(trasa_dto(t))

    def okna_regaty(self, slug):
        return self.odpoved([okno_dto(o) for o in OKNA.get(slug, [])])

    def vydej_zpravu(self, slug):
        """Vydá zprávu na vývěsku. Pravidla jako v API: text povinný a
        s mezí, lhůta v hodinách a taky s mezí."""
        import time

        vstup = self.telo_zadosti() or {}
        text = (vstup.get("text") or "").strip()
        if not text or len(text) > 400:
            return self.send_error(400)
        hodin = vstup.get("platiHodin")
        if hodin is not None and (not isinstance(hodin, (int, float)) or hodin <= 0 or hodin > 72):
            return self.send_error(400)

        ted = time.time()
        ZPRAVA_ID[0] += 1
        zprava = {
            "id": ZPRAVA_ID[0],
            "text": text,
            "druh": vstup.get("druh") or "Informace",
            "vydanoV": cas_iso(ted),
            "platiDo": cas_iso(ted + hodin * 3600) if hodin else None,
            "stazenoV": None,
        }
        VYVESKA.setdefault(slug, []).insert(0, zprava)
        return self.odpoved(zprava)

    def stahni_zpravu(self, slug, id_zpravy):
        """Stažení je odvolání, ne smazání — řádek zůstává."""
        import time

        for z in VYVESKA.get(slug, []):
            if z["id"] == id_zpravy:
                z["stazenoV"] = z["stazenoV"] or cas_iso(time.time())
                return self.odpoved(z)
        return self.send_error(404)

    def rozprava(self, slug):
        """
        Rozpravou se otevře okno závodního dne a <b>zaklapne nastavení</b>.
        Druhá rozprava druhé okno nezaloží — na vodě se klikne dvakrát spíš
        než vůbec.
        """
        from datetime import datetime, timedelta, timezone

        if (bezi := okno_bezici(slug)):
            return self.odpoved(okno_dto(bezi))

        hodin = (self.telo_zadosti() or {}).get("trvaniHodin") or 14
        hodin = max(1, min(int(hodin), 36))
        ted = datetime.now(timezone.utc)
        o = {"id": sum(len(v) for v in OKNA.values()) + 1,
             "den": len(OKNA.get(slug, [])) + 1,
             "otevrenoV": _iso(ted), "tvrdyKonec": _iso(ted + timedelta(hours=hodin)),
             "zavrenoV": None}
        OKNA.setdefault(slug, []).append(o)

        # Zámek je poslední řádek v tom, co okna postaví.
        n = nastaveni_regaty(slug)
        if n["zamcenoV"] is None:
            n["zamcenoV"] = _iso(ted)

        return self.odpoved(okno_dto(o))

    def vrat_den(self, slug):
        """
        Omylem otevřený den zpátky — jako `OknaSprava.VratAsync`: do 15 minut
        a dokud nepadl start. Mock nehlídá trasy ani změny listiny.
        """
        from datetime import datetime, timedelta, timezone

        o = okno_bezici(slug)
        if not o:
            return self.chyba(409, "Žádný otevřený den tu není.")
        od = datetime.fromisoformat(o["otevrenoV"].replace("Z", "+00:00"))
        if datetime.now(timezone.utc) - od > timedelta(minutes=15):
            return self.chyba(409, "Den je otevřený déle než 15 minut, vrátit ho už nejde.")
        OKNA[slug].remove(o)
        n = nastaveni_regaty(slug)
        if not OKNA[slug] and n["zamcenoV"] == o["otevrenoV"]:
            n["zamcenoV"] = None
        self.send_response(204)
        self.end_headers()

    def uzavri_den(self, slug):
        """Uzavřít zavřené není chyba."""
        o = okno_bezici(slug)
        if not o:
            posledni = (OKNA.get(slug) or [None])[-1]
            if not posledni:
                return self.send_error(404)
            return self.odpoved(okno_dto(posledni))

        o["zavrenoV"] = ted_iso()
        return self.odpoved({**okno_dto(o), "zbylo": {"rozjizdky": [], "trasy": 0}})

    def nastaveni_trackeru(self, slug):
        return self.odpoved(nastaveni_dto(nastaveni_regaty(slug)))

    def uloz_nastaveni(self, slug):
        """
        Do rozpravy pořadatel i rozhodčí, po ní <b>jen rozhodčí a jen
        zpřísnění</b> — a s důvodem. Zamčené nastavení je zároveň doklad.
        """
        n = nastaveni_regaty(slug)
        v = self.telo_zadosti() or {}
        nove = {
            "coVidiPosadky": v.get("coVidiPosadky", n["coVidiPosadky"]),
            "zivyPrenosVen": bool(v.get("zivyPrenosVen")),
            "jizdyPoRegateVerejne": bool(v.get("jizdyPoRegateVerejne")),
        }
        mez = v.get("mezSporuM")
        if mez is not None and not (50 <= int(mez) <= 2000):
            return self.chyba(409, "Mez sporu dvou telefonů je mezi 50 a 2000 m.")

        if n["zamcenoV"] is not None:
            if not smi_ted("Rozhodci"):
                return self.chyba(403, "Po rozpravě s nastavením hýbe jen rozhodčí.")
            if (VIDENI_PORADI.get(nove["coVidiPosadky"], 1)
                    > VIDENI_PORADI.get(n["coVidiPosadky"], 1)):
                return self.chyba(409, "Zamčené nastavení jde jen zpřísnit.")
            if nove["zivyPrenosVen"] and not n["zivyPrenosVen"]:
                return self.chyba(409, "Zamčené nastavení jde jen zpřísnit.")
            meni_se = any(nove[k] != n[k] for k in nove)
            if meni_se and not (v.get("duvod") or "").strip():
                return self.chyba(409, "Zásah do zamčeného nastavení potřebuje důvod.")

        ZMENY_NASTAVENI.setdefault(slug, []).append({
            "kdy": ted_iso(), "kdo": (self.prihlaseny() or {}).get("zobrazovane", "?"),
            "zPosadky": n["coVidiPosadky"], "naPosadky": nove["coVidiPosadky"],
            "zVen": n["zivyPrenosVen"], "naVen": nove["zivyPrenosVen"],
            "zJizdy": n["jizdyPoRegateVerejne"], "naJizdy": nove["jizdyPoRegateVerejne"],
            "duvod": (v.get("duvod") or None), "poZamku": n["zamcenoV"] is not None,
        })
        n.update(nove)
        if mez is not None:
            n["mezSporuM"] = int(mez)
        return self.odpoved(nastaveni_dto(n))

    def zmeny_nastaveni(self, slug):
        return self.odpoved(ZMENY_NASTAVENI.get(slug, []))

    def klice_lodi(self, lod_id):
        """
        Výpis spárovaných telefonů. <b>Vidět je smí každý, kdo smí vydávat</b>
        — majitel, kapitán i posádka (`KliceEndpoints.SeznamAsync` se ptá
        `SmiVydavatAsync`).
        """
        kdo = self.prihlaseny()
        if not kdo:
            return self.send_error(401)
        if not smi_vydat_klic(lod_id, kdo["id"]):
            return self.send_error(403)

        return self.odpoved([klic_dto(k) for k in sorted(
            (k for k in KLICE.values() if k["lodId"] == lod_id),
            key=lambda k: k["id"])])

    def sledovani_klice(self, lod_id, klic_id):
        """
        Odepne nebo zase připne klíč. <b>Jen majitel a kapitán</b>
        (`KliceSprava.SmiSpravovatAsync`) — vydat klíč smí víc lidí než ho
        vzít.
        """
        kdo = self.prihlaseny()
        if not kdo:
            return self.send_error(401)
        if not smi_spravovat_klic(lod_id, kdo["id"]):
            return self.send_error(403)

        k = klic_podle_id(lod_id, klic_id)
        if not k or k.get("odebran"):
            return self.send_error(404)

        k["sleduje"] = bool((self.telo_zadosti() or {}).get("sleduje", True))
        self.send_response(204)
        self.end_headers()
        return None

    def odeber_klic(self, lod_id, klic_id):
        """Trvalé odebrání. Klíč zaniká a nedá se oživit."""
        kdo = self.prihlaseny()
        if not kdo:
            return self.send_error(401)
        if not smi_spravovat_klic(lod_id, kdo["id"]):
            return self.send_error(403)

        if self._odeber_z_posadky(lod_id, "klicId", klic_id):
            return self._prazdna_odpoved()

        k = klic_podle_id(lod_id, klic_id)
        if not k:
            return self.send_error(404)

        k["odebran"] = True
        k["sleduje"] = False
        self.send_response(204)
        self.end_headers()
        return None

    def pozvi_klicem(self, lod_id):
        """Kapitán vytvoří pozvánku pro člena posádky. Kód vrátí jednou."""
        kdo = self.prihlaseny()
        if not kdo:
            return self.send_error(401)
        # Klíč k lodi je oprávnění posílat její polohy. Mock ho dřív vydal
        # komukoliv přihlášenému ke kterékoliv lodi (změřeno 24. 10. 2026:
        # `jana` na cizí SENDY → 201), takže se na něm nedalo vyzkoušet to,
        # co API hlídá v `SmiVydavatAsync`.
        if not smi_vydat_klic(lod_id, kdo["id"]):
            return self.send_error(403)

        from datetime import timedelta

        jmeno = ((self.telo_zadosti() or {}).get("jmeno") or "").strip() or None
        kod = f"poz-{len(POZVANKY) + 1}"
        POZVANKY[kod] = {"lodId": lod_id, "jmeno": jmeno, "uplatnena": False}
        return self.odpoved(
            {"id": len(POZVANKY), "kod": kod, "jmeno": jmeno,
             "platiDo": _iso(_ted() + _Td(hours=48))},
            201)

    def uplatni_pozvanku(self):
        """
        Vymění pozvánku za klíč. Vymyšlená, propadlá i už uplatněná dávají
        tutéž odpověď — z chyby se nesmí dát nic vyčíst.
        """
        kod = ((self.telo_zadosti() or {}).get("kod") or "").strip()
        p = POZVANKY.get(kod)
        if not p or p["uplatnena"]:
            return self.chyba(400, "Pozvánka neplatí.")

        p["uplatnena"] = True
        tajemstvi = f"klic-{len(KLICE) + 1}"
        KLICE[tajemstvi] = {"id": len(KLICE) + 1, "lodId": p["lodId"],
                            "jmeno": p["jmeno"], "sleduje": True, "odebran": False,
                            "vydanV": ted_iso(), "posledniPouzitiV": None}
        _klic, lod = lod_podle_id(p["lodId"])
        return self.odpoved({
            "klic": tajemstvi,
            "lodId": p["lodId"],
            "lodNazev": (lod or {}).get("nazev", ""),
            "jmeno": p["jmeno"],
        })

    def pripoj_se(self):
        """Uplatnění kódu. Propadlý a vymyšlený musí dát tutéž odpověď."""
        kdo = self.prihlaseny()
        hledany = uprav_kod((self.telo_zadosti() or {}).get("kod"))
        if len(hledany) != KOD_DELKA:
            return self.chyba(400, KOD_NEPLATNY)

        ted = _iso(_ted())
        kod = next((k for k in KODY if k["kod"] == hledany and k["platiDo"] > ted), None)
        if not kod:
            return self.chyba(400, KOD_NEPLATNY)

        _klic, lod = lod_podle_id(kod["lodId"])
        if not lod:
            return self.chyba(400, KOD_NEPLATNY)

        # Kdo už u lodi roli má, o ni zadáním kódu nepřijde.
        if (vazba := vazba_uzivatele(kod["lodId"], kdo["id"])):
            return self.odpoved({"lodId": kod["lodId"], "nazev": lod["nazev"],
                                 "role": vazba["role"], "jizBylo": True})

        VAZBY.append({"id": max([v["id"] for v in VAZBY], default=0) + 1,
                      "lodId": kod["lodId"], "uzivatelId": kdo["id"],
                      "role": ROLE_PRO_NOVEHO, "puvod": "Kod", "vzniklaV": ted,
                      "roleUrcilId": None, "roleUrcenaV": None})
        kod["pouzit"] += 1
        return self.odpoved({"lodId": kod["lodId"], "nazev": lod["nazev"],
                             "role": ROLE_PRO_NOVEHO, "jizBylo": False})

    def podej_narok(self):
        kdo = self.prihlaseny()
        vstup = self.telo_zadosti() or {}
        lod_id = vstup.get("lodId")

        if lod_id not in PRIHLASKA_ID.values():
            return self.chyba(400, "Taková loď tu není.")
        if vazba_uzivatele(lod_id, kdo["id"]):
            return self.chyba(400, NAROK_UZ_PATRIS)

        drivejsi = next((n for n in reversed(NAROKY)
                         if n["lodId"] == lod_id and n["uzivatelId"] == kdo["id"]), None)
        if drivejsi and drivejsi["rozhodnutoV"] is None:
            return self.chyba(400, NAROK_DVAKRAT)
        # Zamítnutí platí: další žádost by byla obcházení kapitánova ne.
        if drivejsi and drivejsi["rozhodnutoV"] and not drivejsi["prijat"]:
            return self.chyba(400, NAROK_ZAMITNUTO)

        poznamka = ((vstup.get("poznamka") or "").strip() or None)
        if poznamka:
            poznamka = poznamka[:POZNAMKA_NEJVIC]
        NAROKY.append({"id": max([n["id"] for n in NAROKY], default=0) + 1,
                       "lodId": lod_id, "uzivatelId": kdo["id"], "poznamka": poznamka,
                       "podanV": _iso(_ted()), "rozhodnutoV": None, "rozhodlId": None,
                       "prijat": False})
        return self._prazdna_odpoved()

    def zaregistruj_lod(self, slug):
        # Registrace nové lodi z účtu kapitána (`RegistraceLodi.cs`). Mock
        # hlídá jen to, co web ukazuje jako chybu: známou loď a kategorii.
        vstup = self.telo_zadosti() or {}
        nazev = (vstup.get("lod") or "").strip()
        if not nazev:
            return self.chyba(400, "Loď musí mít název.")
        if nazev.casefold() in {l["nazev"].casefold() for l in D["lode"]}:
            return self.chyba(400, f"Loď {nazev} už v evidenci je. Jestli je tvoje, napiš to "
                                   "rozhodčímu — převezme ji na tvůj účet.")
        kategorie = (vstup.get("kategorie") or "").strip()
        if not kategorie:
            return self.chyba(400, "Vyber kategorii, ve které loď pojede.")
        return self.odpoved({"prihlaska": 9999, "lod": nazev, "kategorie": kategorie, "stav": "Ceka"},
                            kod=201)

    def pozadej_o_prevzeti(self, slug):
        # Žádost o převzetí známé lodi (`PrevzetiLodi.cs`). Mock loď jen
        # najde; v API vznikne nárok a případně přihláška, která čeká.
        vstup = self.telo_zadosti() or {}
        nazev = (vstup.get("lod") or "").strip()
        lod = next((l for l in D["lode"] if l["nazev"] == nazev), None)
        if not lod:
            return self.chyba(400, f"Loď {nazev} v poháru neznáme.")
        return self.odpoved({"prihlaska": 9998, "lod": nazev,
                             "kategorie": vstup.get("kategorie") or "", "stav": "Ceka"}, kod=201)

    def lode_kapitana(self):
        # Lodě přihlášeného vůči regatě (`PrihlaskaKapitana.cs`): z jeho
        # vazeb majitel/kapitán. První jde přihlásit, ostatní čekají na
        # schválení do poháru — ať jsou na stránce vidět obě podoby.
        # Jednotná přihláška (PL1, API-2): kategorie, podaná přihláška
        # na tuhle regatu (z PODANE_JEDNOTNE) a loď, kterou vede jiný.
        zavod = self.path.split("?")[0].split("/")[5]
        kdo = self.prihlaseny()["id"]
        moje = [l for l in moje_lode_dto(kdo) if l["role"] in ("Majitel", "Kapitan")]
        cizi = [podana_cizi(zavod, kdo, lod_id) for (z, u, lod_id) in PODANE_JEDNOTNE
                if z == zavod and u == kdo and lod_id not in {l["lodId"] for l in moje}]
        return self.odpoved([
            {"lodId": l["lodId"], "lod": l["nazev"], "cisloPlachty": l.get("cisloPlachty"),
             "rocnik": "Schvalena" if i == 0 else "Ceka", "regata": None,
             "procNe": None if i == 0 else
             "Loď čeká na schválení do poháru. Až ji rozhodčí schválí, přihlásíš ji tady.",
             "kategorie": D["kategorie"][0]["nazev"], "poznavaciZnak": "bílý trup, modrý pruh" if i == 0 else None,
             "pocetOsobZMinula": 3 if i == 0 else None, "procNeJednotne": None,
             "podana": podana_dto(PODANE_JEDNOTNE.get((zavod, kdo, l["lodId"]))), "vedeJiny": False}
            for i, l in enumerate(moje)] + [c for c in cizi if c])

    def moje_prihlasky(self):
        # Moje lodě na regatách ročníku (`MojePrihlasky.cs`, API-1). Mock
        # rozdá první lodi na vypsaných regatách postupně čtyři podoby
        # řádku, ať jsou v kalendáři vidět všechny (PL4).
        moje = [l for l in moje_lode_dto(self.prihlaseny()["id"]) if l["role"] in ("Majitel", "Kapitan")]
        podoby = [("Ceka", None), ("Vraceno", "doplň poznávací znak"), ("Schvaleno", None), (None, None)]
        radky, vypsanych = [], 0
        for z in sorted(D["zavody"], key=lambda z: z["datum"]):
            if z.get("druh", "Pohar") != "Pohar":
                continue
            stav_regaty = z.get("stav")
            for i, l in enumerate(moje):
                stav, duvod = None, None
                if i == 0 and stav_regaty == "Vypsany":
                    stav, duvod = podoby[vypsanych % len(podoby)]
                elif i == 0 and stav_regaty == "Odjety":
                    stav = "Schvaleno"
                # Druhá loď jede nejbližší regatu a na další čeká, třetí nic
                # (skupiny a mřížka Mých lodí, NA8).
                elif i == 1 and stav_regaty == "Vypsany" and vypsanych < 2:
                    stav = ("Schvaleno", "Ceka")[vypsanych]
                elif i == 1 and stav_regaty == "Odjety":
                    stav = "Schvaleno"
                radky.append({
                    "zavod": z["slug"], "lodId": l["lodId"], "lod": l["nazev"], "stav": stav, "duvod": duvod,
                    "odeslanoV": "2026-12-12T18:40:00Z" if stav else None,
                    "rozhodnutoV": "2026-12-13T09:00:00Z" if stav in ("Vraceno", "Schvaleno") else None,
                    "smiUpravit": stav in ("Ceka", "Vraceno", "Schvaleno") and stav_regaty == "Vypsany",
                    "procNejde": None, "pujcena": False,
                })
            if stav_regaty == "Vypsany":
                vypsanych += 1
        return self.odpoved(radky)

    def nejblizsi_regata_lodi(self):
        # Nejbližší regata lodi, ke které má telefon klíč (API-5, ZA7-14).
        # Loď je v mocku na regatě, když na ni má účast.
        if not klic_z_hlavicky(self):
            return self.send_error(401)
        k = KLICE[(self.headers.get("x-klic-lodi") or "").strip()]
        dnes = _iso(_ted())[:10]
        z = next((z for z in sorted(D["zavody"], key=lambda z: z["datum"])
                  if (z.get("datumKonce") or z["datum"]) >= dnes and z.get("stav") != "Zruseny"), None)
        if not z:
            self.send_response(204)
            self.end_headers()
            return None
        klic_lodi, lod = lod_podle_id(k["lodId"])
        jede = any(klic_lodi == u.get("lod") for u in z.get("ucasti") or [])
        return self.odpoved({
            "serie": D["slug"], "zavod": z["slug"], "nazev": z["nazev"], "datum": z["datum"],
            "datumKonce": z.get("datumKonce"), "stavRegaty": z.get("stav"),
            "lod": (lod or {}).get("nazev", ""), "stavLodi": "Jede" if jede else "Neprihlasena"})

    def lode_z_pujcovny(self):
        # Lodě se značkou pro výběr (`PrihlaskySprava.LodeZPujcovnyAsync`):
        # přihlásí je kdokoli s účtem.
        return self.odpoved([
            {"lodId": PRIHLASKA_ID[k], "lod": LODE[k]["nazev"], "cisloPlachty": LODE[k].get("cisloPlachty"),
             "rocnik": "Schvalena", "regata": None, "procNe": None}
            for k in PUJCOVNI if k in PRIHLASKA_ID])

    def prihlas_z_uctu(self, uprava=False):
        vstup = self.telo_zadosti() or {}
        if not vstup.get("souhlas"):
            return self.chyba(400, "Bez souhlasu s pravidly se přihlásit nejde.")
        if vstup.get("druh") or uprava:
            return self.jednotna_prihlaska(vstup, uprava)
        # Půjčovní loď: kormidelník povinný, majitel se nedosadí (bod 6).
        pujcovni = {PRIHLASKA_ID[k] for k in PUJCOVNI if k in PRIHLASKA_ID}
        if vstup.get("lodId") in pujcovni and not (vstup.get("kormidelnik") or "").strip():
            return self.chyba(400, "Napiš kormidelníka jménem i příjmením. "
                                   "U lodi z půjčovny stojí ve výsledcích on.")
        return self.odpoved({"zavod": "Regata", "lod": "loď", "stav": "Pozadavek"}, kod=201)

    def jednotna_prihlaska(self, vstup, uprava):
        # Jednotná přihláška (`JednotnaPrihlaska.cs`, PL1, API-2). Mock hlídá
        # to, co web ukazuje: znak nové lodi, shodu jména (409 s lodí)
        # a loď jiného kapitána bez odpovědi koupil(a) / půjčil(a).
        zavod = self.path.split("?")[0].split("/")[5]
        kdo = self.prihlaseny()
        moje = {l["lodId"] for l in moje_lode_dto(kdo["id"])}
        druh = vstup.get("druh") or "Vlastni"
        nova = vstup.get("novaLod")
        lod_id = vstup.get("lodId") or 0
        if nova:
            nazev = (nova.get("nazev") or "").strip()
            znama = next((l for l in D["lode"] if l["nazev"].casefold() == nazev.casefold()), None)
            if znama and not nova.get("jinaLod"):
                lid = PRIHLASKA_ID.get(znama["klic"], 0)
                return self.odpoved(shoda_dto(znama, lid, lid not in moje), kod=409)
            if druh == "PujcenaOdMajitele":
                return self.chyba(400, f"Loď {nazev} v poháru neznáme. Půjčená od majitele musí pohár už jet; "
                                       "jinak ji přihlas jako vlastní.")
            if not (vstup.get("poznavaciZnak") or "").strip():
                return self.chyba(400, "Napiš poznávací znak lodi, ať ji rozhodčí v cíli pozná.")
            if not (vstup.get("kategorie") or "").strip():
                return self.chyba(400, "Vyber kategorii, ve které loď pojede.")
            lod_id, lod = 9990, nazev
        else:
            klic, znama = lod_podle_id(lod_id)
            lod = znama["nazev"] if znama else "loď"
            if druh != "ZPujcovny" and lod_id not in moje and not vstup.get("zmenaKapitana"):
                return self.odpoved(shoda_dto(znama, lod_id, True), kod=409)
        klic = (zavod, kdo["id"], lod_id)
        if uprava and klic not in PODANE_JEDNOTNE:
            return self.chyba(400, "Přihláška na tuhle regatu není podaná, není co upravit.")
        stav = PODANE_JEDNOTNE[klic]["stav"] if uprava else "Pozadavek"
        PODANE_JEDNOTNE[klic] = {
            "stav": stav, "druh": druh, "zmenaKapitana": vstup.get("zmenaKapitana"),
            "pocetOsob": vstup.get("pocetOsob") or 1 + len(vstup.get("jedou") or []),
            "poznamka": vstup.get("poznamka"), "poznavaciZnak": vstup.get("poznavaciZnak"),
            "kapitan": vstup.get("kapitan"), "smiUpravit": True, "_jedou": vstup.get("jedou"),
            "_lod": lod,
        }
        return self.odpoved({"zavod": "Regata", "lod": lod, "stav": stav}, kod=200 if uprava else 201)

    def posadka_lodi(self, lod_id):
        # Lidé lodi s přepínačem jede (`PosadkaLodi.cs`, API-4).
        kdo = self.prihlaseny()
        if lod_id not in {l["lodId"] for l in moje_lode_dto(kdo["id"])}:
            return self.send_error(403)
        _, lod = lod_podle_id(lod_id)
        zavod = (parse_qs(urlparse(self.path).query).get("zavod") or [""])[0]
        podana = PODANE_JEDNOTNE.get((zavod, kdo["id"], lod_id))
        lide = [{"klic": f"u:{kdo['id']}", "jmeno": kdo.get("zobrazovane") or "Já", "role": "Kapitan",
                 "naposledyJel": None, "jede": True, "maTelefon": True, "smimOdebrat": False, "ja": True}]
        for klic, jmeno, role, jel, tel in ([("u:mock-pavla", "Pavla Krátká", "Posadka", "2026-09-20", True),
                                            ("k:501", "Telefon Honza", None, "2026-09-20", True),
                                            ("j:ota sýkora", "Ota Sýkora", None, "2025-08-30", False)]
            + [(f"u:{k}", j, "Posadka", None, True) for k, j in NOVI_V_POSADCE.get(lod_id, [])]):
            if (lod_id, klic) in ODEBRANI_Z_POSADKY:
                continue
            jede = klic in (podana.get("_jedou") or []) if podana else jel == "2026-09-20"
            lide.append({"klic": klic, "jmeno": jmeno, "role": role, "naposledyJel": jel, "jede": jede,
                         "maTelefon": tel, "smimOdebrat": klic in MOCK_ID_POSADKY, "ja": False,
                         **MOCK_ID_POSADKY.get(klic, {})})
        return self.odpoved({"lodId": lod_id, "lod": lod["nazev"] if lod else "loď",
                             "parovatJde": lod_id in {l["lodId"] for l in moje_lode_dto(kdo["id"])[:1]},
                             "lide": lide})

    def _odeber_z_posadky(self, lod_id, pole, cislo):
        klic = next((k for k, v in MOCK_ID_POSADKY.items() if v.get(pole) == cislo), None)
        if klic:
            ODEBRANI_Z_POSADKY.add((lod_id, klic))
        return klic is not None

    def pozvanka_lodi(self, lod_id):
        # QR pro nového člena přímo z přihlášky (API-4, PL1-10).
        kdo = self.prihlaseny()
        moje = moje_lode_dto(kdo["id"])
        vstup = self.telo_zadosti() or {}
        # Půjčená loď na regatu (NA8-4): QR jen na tu regatu, po schválení.
        podana = PODANE_JEDNOTNE.get((vstup.get("zavod"), kdo["id"], lod_id))
        if podana and podana["druh"] in ("ZPujcovny", "PujcenaOdMajitele"):
            if podana["stav"] not in ("Prihlasena", "Potvrzena"):
                return self.chyba(409, "Telefony se k lodi připojí, až ji rozhodčí do poháru schválí.")
            return self.odpoved({"kod": "mock-pozvanka-regata", "kratkyKod": "R4T8",
                                 "adresa": "/klic#kod=mock-pozvanka-regata",
                                 "platiDo": _iso(_ted() + _Td(hours=48))}, kod=201)
        if lod_id not in {l["lodId"] for l in moje}:
            return self.send_error(403)
        if lod_id != moje[0]["lodId"]:
            return self.chyba(409, "Telefony se k lodi připojí, až ji rozhodčí do poháru schválí.")
        return self.odpoved({"kod": "mock-pozvanka-lodi", "kratkyKod": "K7Q2", "adresa": "/klic#kod=mock-pozvanka-lodi",
                             "platiDo": _iso(_ted() + _Td(hours=48))}, kod=201)

    def moje_naroky(self):
        kdo = self.prihlaseny()
        moje = [n for n in NAROKY if n["uzivatelId"] == kdo["id"]]
        moje.sort(key=lambda n: n["podanV"], reverse=True)
        return self.odpoved([muj_narok_dto(n) for n in moje])

    def naroky_lodi(self, lod_id):
        # Totéž právo jako na vystavení kódu: kdo smí někoho přivést, smí
        # i rozhodnout, kdo se hlásí sám.
        if not self._kdo_a_lod(lod_id):
            return None
        cekaji = [n for n in NAROKY if n["lodId"] == lod_id and n["rozhodnutoV"] is None]
        cekaji.sort(key=lambda n: n["podanV"])
        return self.odpoved([narok_dto(n) for n in cekaji])

    def rozhodni_narok(self, lod_id, narok_id):
        if not (kdo := self._kdo_a_lod(lod_id)):
            return None

        narok = next((n for n in NAROKY if n["id"] == narok_id and n["lodId"] == lod_id), None)
        if not narok:
            return self.chyba(400, "Takový nárok u lodi není.")
        if narok["rozhodnutoV"]:
            return self.chyba(400, "O tomhle nároku už je rozhodnuto.")

        prijmout = bool((self.telo_zadosti() or {}).get("prijmout"))
        ted = _iso(_ted())
        narok["rozhodnutoV"], narok["rozhodlId"], narok["prijat"] = ted, kdo["id"], prijmout

        # Přijetí dělá z žadatele **posádku** — kapitána z nikoho nedělá nárok.
        if prijmout and not vazba_uzivatele(lod_id, narok["uzivatelId"]):
            VAZBY.append({"id": max([v["id"] for v in VAZBY], default=0) + 1,
                          "lodId": lod_id, "uzivatelId": narok["uzivatelId"],
                          "role": "Posadka", "puvod": "Narok", "vzniklaV": ted,
                          "roleUrcilId": None, "roleUrcenaV": None})
            # Do historie rolí se přijatý nárok **nezapisuje** — na rozdíl od
            # všech ostatních cest, které roli dávají nebo berou. Posádka
            # vzniklá z nároku tak v historii nemá řádek (NarokNaLod.cs:141).
        return self._prazdna_odpoved()

    def token_nesedi(self):
        """
        Je v hlavičce jméno, které neznáme? Odmítne se hned, na jednom místě.

        Bez hlavičky se nic neodmítá: veřejné stránky mock servíruje i
        nepřihlášenému a na chráněné odpovídají endpointy čtyřistajedničkou
        samy.
        """
        # Telefon napojený na účet (`X-Klic-Uctu`) je na osobních cestách
        # totéž co přihlášení. Mock napojuje vždycky Miloše, viz
        # `/klice/napojit`; klíč z minulého běhu mocku platí dál.
        if (not self.headers.get("authorization")
                and (self.headers.get("x-klic-uctu") or "").startswith("mock-klic-")):
            self.headers["authorization"] = "Bearer milos"
        hlavicka = self.headers.get("authorization")
        if not hlavicka:
            return False
        if self.prihlaseny():
            return False

        # Důvod jde jen do těla. Do `WWW-Authenticate` nepatří: hlavičky se
        # kódují latin-1, takže by na první háčkované souhlásce spadl server
        # a z odpovědi by nezbylo nic — ani ta čtyřistajednička.
        self.chyba(401, "Takový účet mock nezná. Jména jsou: "
                        + ", ".join(sorted(TOKENY)) + ".")
        return True

    def prava_nesedi(self):
        """
        Nemá volající na tuhle cestu roli? Odmítne se na jednom místě.

        Běží hned za `token_nesedi`, tedy dřív než kterýkoliv handler.
        Nepřihlášeného nechává projít: čtyřistajedničku na chráněné cestě
        vrací handler sám a tohle pořadí se nemá měnit — jinak by se
        „nepřihlášen" hlásilo jako „nemáš práva".
        """
        KDO_SE_PTA[0] = prava_uctu(self.prihlaseny())
        KDO_JSEM[0] = self.prihlaseny()

        if not self.headers.get("authorization"):
            return False

        chce = role_pro_cestu(self.command, urlparse(self.path).path)
        if not chce:
            return False

        role, kde = chce
        prava = KDO_SE_PTA[0]
        if kde == "web":
            prava = [u for u in prava if u["web"]]
            kde = None
        if smi_role(prava, role, kde):
            return False
        if (m := re.search(r'/vysledky/([a-z0-9-]+)/(?:rozjizdky/\d+(?:/|$)|velitel$)',
                           urlparse(self.path).path)) and jen_pomocnik(m.group(1)):
            return False

        self.chyba(403, "Na tohle nemáš v ročníku roli.")
        return True

    def prihlaseny(self):
        """
        Kdo volá, nebo `None` u neznámého jména — viz TOKENY.

        Prázdná hlavička se sem nedostane: na ni odpovídají endpointy
        čtyřistajedničkou dřív. Neznámé jméno vrací `None` a volající ho
        odmítne; tiše dosadit správce by při zkoušce ovládání znamenalo měřit
        něco jiného, než co se zadalo.
        """
        hlavicka = self.headers.get("authorization") or ""
        token = hlavicka.split(" ", 1)[-1].strip().lower()
        return TOKENY.get(token)

    def smaz_ucet(self):
        """
        Samoobslužné smazání účtu — opsané z `Features/Identita/SmazaniUctu.cs`.

        <b>Proč to mock vůbec umí:</b> celá cesta, kterou má člověk projít
        sám, vede přes web, a web se bez databáze zkouší jenom tady. Bez
        tohohle endpointu by se dala vyzkoušet jen polovina — formulář ano,
        účtenka ne.

        <b>Co mock schválně nedělá:</b> nemaže nic ze závodní historie, protože
        ji nedrží. Náhrobek ale dělá stejně jako API: účet zůstane bez jména
        a e-mailu a jeho tokeny přestanou platit.
        """
        kdo = self.prihlaseny()
        if not kdo:
            return self.send_error(401)

        telo = self.telo_zadosti() or {}
        if (telo.get("potvrzeni") or "").strip() != "SMAZAT":
            return self.chyba(400, "Pro smazání účtu opiš do pole slovo SMAZAT.")

        id_uctu = kdo["id"]

        def vyhod(seznam, klic="uzivatelId"):
            kolik = len([x for x in seznam if x.get(klic) == id_uctu])
            seznam[:] = [x for x in seznam if x.get(klic) != id_uctu]
            return kolik

        vazeb = vyhod(VAZBY)
        zmen = vyhod(ZMENY_ROLI)
        naroku = vyhod(NAROKY)
        opravneni = vyhod(OPRAVNENI) + vyhod(OPRAVNENI_WEBU)

        velitelstvi = 0
        for slug, radky in list(VELITELE.items()):
            pred = len(radky)
            VELITELE[slug] = [r for r in radky if r.get("uzivatelId") != id_uctu]
            velitelstvi += pred - len(VELITELE[slug])

        # Náhrobek: řádek zůstane, jméno a e-mail ne.
        kdo["zobrazovane"] = "Smazaný účet"
        kdo["email"] = None

        # Bez tokenu se tím účtem nedá přihlásit — v API to zařídí smazání
        # vazby (vydavatel, subjekt), tady zmizení z tabulky tokenů.
        for jmeno in [j for j, u in TOKENY.items() if u.get("id") == id_uctu]:
            del TOKENY[jmeno]

        return self.odpoved({
            "prihlaseni": 1,
            "opravneni": opravneni,
            "vazebKLodim": vazeb,
            "zmenRoli": zmen,
            "naroku": naroku,
            "pomocniku": 0,
            "velitelstvi": velitelstvi,
            "osobOdpojeno": 0,
            "kontaktu": 0,
            "prihlasekSKontaktem": 0,
            "klicuTelefonu": 1,
            # V nasazení se ruší i přihlášení u poskytovatele, tokenem toho
            # člověka. Mock poskytovatele nemá, takže hlásí, co by se stalo
            # s vyplněným `Identita__ZruseniUctu`.
            "poskytovatelZrusen": True,
            "poskytovatelDuvod": None,
        })

    def telo_zadosti(self):
        delka = int(self.headers.get("Content-Length", "0") or 0)
        return json.loads(self.rfile.read(delka) or b"{}")

    def telo_zadosti_pamet(self):
        """Tělo, které se dá přečíst víckrát. Ze socketu jde jen jednou."""
        if not hasattr(self, "_telo"):
            self._telo = self.telo_zadosti()
        return self._telo

    def chyba(self, kod, text, potvrdit=False):
        """
        Chyba ve tvaru, ve kterém ji vydává API: {"error": "..."}.

        `potvrdit` přibalí příznak, podle kterého obrazovka pozná, že se
        server ptá podruhé — na 409 se ptá, na 400 jen hlásí. Bez něj by
        musela číst text hlášky.
        """
        telo = {"error": text}
        if potvrdit:
            telo["potvrdit"] = True
        data = json.dumps(telo, ensure_ascii=False).encode()
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_PUT(self):
        cesta = urlparse(self.path).path

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/tracker/nastaveni$', cesta)):
            if self.token_nesedi() or self.prava_nesedi():
                return None
            return self.uloz_nastaveni(m.group(1))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/boje/(\d+)/znaceni$', cesta)):
            if self.token_nesedi() or self.prava_nesedi():
                return None
            return self.znaceni_boje(m.group(1), int(m.group(2)), self.telo_zadosti())

        # <b>Registrace zařízení je bez přihlášení</b> — veřejná upozornění
        # nesmějí vyžadovat účet (plán, *Dvě úrovně upozornění*). Proto
        # stojí **před** kontrolou tokenu, která platí pro zbytek správy.
        if cesta == "/zarizeni":
            return self.zapis_zarizeni()

        # Úprava jednotné přihlášky (API-2): účet, ne token správy.
        if re.match(r'^/ja/serie/[^/]+/zavody/[^/]+/prihlaska$', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.prihlas_z_uctu(uprava=True)

        if self.token_nesedi() or self.prava_nesedi():
            return None

        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)'
                r'/otazky/([A-Za-z0-9-]+)$', cesta)):
            return self.otazka_odpovez(m.group(1), m.group(2))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/trat/prvky/(\d+)$', cesta)):
            return self.prvek_uprav(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/lode/(\d+)/znak$', cesta)):
            return self.znak(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/orientacni-start$', cesta)):
            return self.orientacni_start(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/papir$', cesta)):
            return self.nahraj_papir(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/vysledky$', cesta)):
            return self.uloz_zapis(m.group(1), int(m.group(2)))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/prihlasky/(\d+)/stav$', cesta)):
            return self.prepni_prihlasku_rocniku(int(m.group(1)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/kapitan$', cesta)):
            return self.urci_kapitana(int(m.group(1)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/vazby/(\d+)/role$', cesta)):
            return self.zmen_roli(int(m.group(1)), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/kategorie$', cesta)):
            return self.zmen_kategorii(int(m.group(1)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/pujcovni$', cesta)):
            return self.nastav_pujcovni(int(m.group(1)))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/protesty$', cesta)):
            return self.prepni_protesty(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/vypsani$', cesta)):
            return self.uloz_vypsani(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/poradatelsky-tym$', cesta)):
            return self.nastav_tym(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)$', cesta)):
            return self.uprav_zastavku(m.group(1))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/(clanky|poradatele)/([a-z0-9-]+)/obrazek$', cesta)):
            return self.nahraj_obrazek(m.group(1), m.group(2))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/poradatele/([a-z0-9-]+)$', cesta)):
            return self.uloz_poradatele(m.group(1))
        if (m := re.match(r'^/sprava/web/clanky/([a-z0-9-]+)$', cesta)):
            return self.uloz_clanek(m.group(1), SPRAVA_OBECNE)

        m = re.match(rf'^/sprava/serie/{D["slug"]}/clanky/([a-z0-9-]+)$', cesta)
        if not m:
            return self.send_error(404)
        return self.uloz_clanek(m.group(1), SPRAVA_CLANKY)

    def zapis_zarizeni(self):
        """
        Zápis telefonu k odběru — opsané z `UpozorneniSprava.ZapisZarizeniAsync`
        a `Odbery.ProcNejdeZapsat`.

        Mock zařízení nikam neposílá, jen drží seznam: na tom se dá vyzkoušet
        obrazovka a chybové hlášky. Jestli push doopravdy dojde, se pozná až
        proti skutečnému Expu.
        """
        v = self.telo_zadosti() or {}
        token = (v.get("token") or "").strip()
        odbery = v.get("odbery") or []

        if not token:
            return self.chyba(400, "Chybí token zařízení.")
        if not (token.startswith("ExponentPushToken[") and token.endswith("]")):
            return self.chyba(400, "Token nemá tvar, jaký Expo vydává.")
        if len(odbery) > 50:
            return self.chyba(400, "Zařízení smí odebírat nejvýš 50 věcí.")
        if any(not (o.startswith("serie:") or o.startswith("zavod:")) for o in odbery):
            return self.chyba(400, "Odběr musí být „serie:…“ nebo „zavod:…“.")

        # Idempotentně: appka registruje při každém spuštění, protože Expo
        # token po přeinstalaci mění.
        ZARIZENI[token] = {"token": token,
                           "platforma": v.get("platforma") or "Android",
                           "odbery": sorted(set(odbery)),
                           "naposledyV": ted_iso()}
        self.send_response(204)
        self.end_headers()
        return None

    def uloz_clanek(self, slug, seznam):
        if not self.headers.get("authorization"):
            return self.send_error(401)

        c = next((c for c in seznam if c["slug"] == slug), None)
        if not c:
            return self.send_error(404)

        vstup = self.telo_zadosti()
        if not (vstup.get("titulek") or "").strip():
            return self.chyba(400, "Článek musí mít titulek.")
        if not (vstup.get("telo") or "").strip():
            return self.chyba(400, "Článek musí mít text.")

        # Slug se schválně nemění — adresa už mohla někam odejít.
        c.update({k: vstup.get(k) for k in ("titulek", "telo", "perex", "autor", "zavod")})
        # **Falešné API vložený text nečistí**, jen si formát pamatuje —
        # čistička je v `Features/Clanky/Bloky.cs` a opisovat parser HTML do
        # Pythonu by znamenalo mít dvě různá pravidla. Formulář se tu tedy
        # dá vyzkoušet, ale jak bude článek nakonec vypadat, se pozná až
        # proti skutečnému API. Web tělo ve formátu `Html` vypíše jako text,
        # takže se tu nic nerozbije.
        c["format"] = vstup.get("format") or "Text"

        # Úvodník — opsané z `ClankySprava`: platí jen u článku s regatou
        # a nejvýš jeden na regatu, takže nový odznačí předchozí. Přepsáním,
        # ne chybou: kdo označuje nový úvodník, chce právě to.
        uvodnik = bool(vstup.get("uvodnik"))
        if uvodnik and not c.get("zavod"):
            return self.chyba(400, "Úvodník patří k regatě. "
                                   "Vyber zastávku, nebo příznak odškrtni.")
        c["uvodnik"] = uvodnik
        if uvodnik:
            for x in seznam:
                if x is not c and x.get("zavod") == c["zavod"]:
                    x["uvodnik"] = False

        return self.odpoved(clanek_radek(c))

    def _lod_nebo_404(self, lod_id):
        if not self.headers.get("authorization"):
            self.send_error(401)
            return None
        klic = LOD_PODLE_ID.get(lod_id)
        if not klic:
            self.send_error(404)
            return None
        return klic

    def _prazdna_odpoved(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def urci_kapitana(self, lod_id):
        if not self._lod_nebo_404(lod_id):
            return None

        kdo = (self.telo_zadosti() or {}).get("uzivatelId")
        if not ucet_podle_id(kdo):
            return self.chyba(400, "Takový účet tu není. Kapitánem jde určit jen "
                                   "někoho, kdo se už přihlásil.")

        ted = ted_iso()
        urcil = self.prihlaseny()["id"]
        vazby = [v for v in VAZBY if v["lodId"] == lod_id]
        novy = next((v for v in vazby if v["uzivatelId"] == kdo), None)

        if novy is None:
            novy = {"id": max([v["id"] for v in VAZBY], default=0) + 1, "lodId": lod_id,
                    "uzivatelId": kdo, "role": "Kapitan", "puvod": "Rucne", "vzniklaV": ted,
                    "roleUrcilId": urcil, "roleUrcenaV": ted}
            VAZBY.append(novy)
            zaznamenej_zmenu(lod_id, kdo, None, "Kapitan", urcil)
        else:
            if novy["role"] not in ("Kapitan", "Majitel"):
                zaznamenej_zmenu(lod_id, kdo, novy["role"], "Kapitan", urcil)
                novy["role"] = "Kapitan"
            novy["roleUrcilId"], novy["roleUrcenaV"] = urcil, ted

        # Dosavadní kapitán spadne na posádku, majitel zůstává majitelem.
        for stara in vazby:
            if stara["uzivatelId"] == kdo or stara["role"] != "Kapitan":
                continue
            zaznamenej_zmenu(lod_id, stara["uzivatelId"], "Kapitan", "Posadka", urcil)
            stara["role"] = "Posadka"
            stara["roleUrcilId"], stara["roleUrcenaV"] = urcil, ted

        return self._prazdna_odpoved()

    def prepni_prihlasku_rocniku(self, prihlaska):
        st = STAV_PRIHLASEK.get(prihlaska)
        if not st:
            return self.send_error(404)
        vstup = self.telo_zadosti() or {}
        na, duvod = vstup.get("stav"), (vstup.get("duvod") or "").strip()
        if na != st["stav"] and na not in MOZNE_Z[st["stav"]]:
            return self.chyba(400, "Z tohohle stavu loď takhle přepnout nejde.")
        if na in ("KDoplneni", "Odmitnuta") and not duvod:
            return self.chyba(400, "Vrácení i odmítnutí potřebuje důvod.")
        st.update(stav=na, duvod=duvod, zmeneno=ted_iso(), rozhodci=True)
        return self._prazdna_odpoved()

    def rozhodni_prevzeti(self, prihlaska):
        if prihlaska not in STAV_PRIHLASEK:
            return self.send_error(404)
        if not PREVZETI.pop(prihlaska, None):
            return self.chyba(400, "U téhle lodi žádné převzetí nečeká.")
        if (self.telo_zadosti() or {}).get("prijmout"):
            LODE[LOD_PODLE_ID[prihlaska]]["majitel"] = "Petra Malá"
        return self.odpoved(prihlaska_rocniku_dto(prihlaska))

    def vyndej_prihlasku_rocniku(self, prihlaska):
        if prihlaska not in STAV_PRIHLASEK:
            return self.send_error(404)
        if prihlaska not in BEZ_VYSLEDKU and ma_vysledky_v_rocniku(LOD_PODLE_ID[prihlaska]):
            return self.chyba(400, "Loď má v ročníku výsledky. Vyndat ji nejde, jen deaktivovat.")
        del STAV_PRIHLASEK[prihlaska]
        return self._prazdna_odpoved()

    def nastav_pujcovni(self, lod_id):
        """
        Značka půjčovní lodi, jako `PujcovniSprava.NastavAsync`. Zapnutí
        uklidí vazby: kapitán a posádka odejdou se záznamem `nova = None`,
        majitel spadne na fanouška. Klíče a kódy mock po lodích neuklízí —
        úklid končí u vazeb. Sundání nic nevrací.
        """
        klic = self._lod_nebo_404(lod_id)
        if not klic:
            return None

        zapnout = bool((self.telo_zadosti() or {}).get("pujcovni"))
        if zapnout == (klic in PUJCOVNI):
            return self._prazdna_odpoved()

        kdo = self.prihlaseny()["id"]
        if zapnout:
            for v in [v for v in VAZBY if v["lodId"] == lod_id and v["role"] != "Fanousek"]:
                if v["role"] == "Majitel":
                    zaznamenej_zmenu(lod_id, v["uzivatelId"], "Majitel", "Fanousek", kdo)
                    v["role"] = "Fanousek"
                else:
                    zaznamenej_zmenu(lod_id, v["uzivatelId"], v["role"], None, kdo)
                    VAZBY.remove(v)
            PUJCOVNI[klic] = {"zmenilId": kdo, "kdy": ted_iso()}
        else:
            del PUJCOVNI[klic]
        return self._prazdna_odpoved()

    def zmen_kategorii(self, lod_id):
        """
        Přeřadí loď do jiné kategorie ročníku.

        Mock tím doopravdy přepočítá pořadí, protože `KAT` čte i počítání
        bodů — body v rozjížďce vznikají uvnitř kategorie. Přeřazení tedy
        na obrazovce pořadí seriálu změní obě kategorie, stejně jako v API.
        """
        klic = self._lod_nebo_404(lod_id)
        if not klic:
            return None

        kam = (self.telo_zadosti() or {}).get("kategorieId")
        nazev = next((n for n, i in KAT_ID.items() if i == kam), None)
        if not nazev:
            return self.chyba(400, "Taková kategorie v ročníku není.")

        KAT[klic] = nazev
        for p in D["prihlasky"]:
            if p["lod"] == klic:
                p["kategorie"] = nazev
        return self._prazdna_odpoved()

    def zmen_roli(self, lod_id, vazba_id):
        if not self._lod_nebo_404(lod_id):
            return None

        vazba = next((v for v in VAZBY if v["id"] == vazba_id and v["lodId"] == lod_id), None)
        if not vazba:
            return self.chyba(400, "Takové připojení u lodi není.")

        nova = (self.telo_zadosti() or {}).get("role")
        if nova == "Majitel":
            return self.chyba(400, "Majitele určuje vlastnictví lodi v ročníku, ne tahle "
                                   "obrazovka. Komu má loď patřit, oprav v přihláškách ročníku.")
        if nova not in ("Kapitan", "Posadka", "Fanousek"):
            return self.chyba(400, "Takovou roli loď nezná.")

        jinych = sum(1 for v in VAZBY if v["lodId"] == lod_id and v["id"] != vazba_id
                     and v["role"] in ("Majitel", "Kapitan"))
        if vazba["role"] in ("Majitel", "Kapitan") and nova not in ("Majitel", "Kapitan") \
                and jinych == 0:
            return self.chyba(400, self.POSLEDNI_ODPOVEDNY)

        if vazba["role"] != nova:
            zaznamenej_zmenu(lod_id, vazba["uzivatelId"], vazba["role"], nova,
                             self.prihlaseny()["id"])
        vazba["role"] = nova
        vazba["roleUrcilId"], vazba["roleUrcenaV"] = self.prihlaseny()["id"], ted_iso()
        return self._prazdna_odpoved()

    def odeber_vazbu(self, lod_id, vazba_id):
        if not self._lod_nebo_404(lod_id):
            return None

        vazba = next((v for v in VAZBY if v["id"] == vazba_id and v["lodId"] == lod_id), None)
        if not vazba:
            return self.chyba(400, "Takové připojení u lodi není.")

        jinych = sum(1 for v in VAZBY if v["lodId"] == lod_id and v["id"] != vazba_id
                     and v["role"] in ("Majitel", "Kapitan"))
        if vazba["role"] in ("Majitel", "Kapitan") and jinych == 0:
            return self.chyba(400, self.POSLEDNI_ODPOVEDNY)

        zaznamenej_zmenu(lod_id, vazba["uzivatelId"], vazba["role"], None,
                         self.prihlaseny()["id"])
        VAZBY.remove(vazba)
        return self._prazdna_odpoved()

    def vyves_smernici(self, slug):
        """Nová verze směrnice. Opsané z `Features/Smernice`: kontroly jsou
        tytéž jako `Vyveseni.ProcNejde` a `JePdf`, verze je `max + 1` a starší
        zůstávají — oprava je nová verze, ne přepis."""
        if not self.headers.get("authorization"):
            return self.send_error(401)
        if not self.zastavka(slug):
            return None

        pole, soubor = self.nahrany_soubor()
        if not soubor:
            return None
        data, nazev = soubor

        poznamka = (pole["poznamka"].get_payload(decode=True).decode()
                    if pole.get("poznamka") else "") or ""
        if len(poznamka.strip()) > 300:
            return self.chyba(400, "Poznámka může mít nejvýš 300 znaků.")

        verze = max((x["verze"] for x in SMERNICE.get(slug, [])), default=0) + 1
        klic = f"smernice-{uuid.uuid4().hex}.pdf"
        SMERNICE_SOUBORY[klic] = data

        s = {"verze": verze, "nazev": nazev,
             "adresa": f"http://127.0.0.1:{PORT}/fake-soubor/{klic}",
             "vyveseneV": ted_iso(),
             "poznamka": poznamka.strip() or None,
             "vyvesil": self.prihlaseny()["zobrazovane"],
             "stazenoV": None, "stahl": None, "duvodStazeni": None,
             # Nově vyvěšené už nemůže uvíznout v edge cache: hlavička se
             # dává při nahrání a od 6. 10. 2026 je `no-store`.
             "mohlaUvaznoutVCache": False}
        SMERNICE.setdefault(slug, []).append(s)
        return self.odpoved(s, 201)

    def stahni_smernici(self, slug, verze):
        """Opsané z `Features/Smernice/SmerniceSprava.cs`: záznam zůstává,
        soubor mizí. Důvod je povinný."""
        if not self.headers.get("authorization"):
            return self.send_error(401)
        if not self.zastavka(slug):
            return None

        s = next((x for x in SMERNICE.get(slug, []) if x["verze"] == verze), None)
        if not s:
            return self.chyba(400, "Takovou verzi tahle regata nemá.")
        if s["stazenoV"]:
            return self.chyba(400, "Tahle verze je už stažená.")

        duvod = (self.telo_zadosti() or {}).get("duvod") or ""
        if not duvod.strip():
            return self.chyba(400,
                              "Napiš, proč se směrnice stahuje. U dokumentu, podle kterého "
                              "se jede, musí jít po sezóně dohledat, co se odvolalo a proč.")

        s["stazenoV"] = ted_iso()
        s["stahl"] = self.prihlaseny()["zobrazovane"]
        s["duvodStazeni"] = duvod.strip()
        return self._prazdna_odpoved()

    def ukony_seznam(self, slug, cislo):
        if not self.zastavka(slug):
            return None
        return self.odpoved(ukony_rozjizdky(slug, cislo))

    def ukon_vyhlas(self, slug, cislo):
        """Vyhlásí úkon za jízdy. Tytéž meze jako `UkonyZaJizdySprava`."""
        z = self.zastavka(slug)
        if not z:
            return None

        r = next((x for x in z.get("rozjizdky", []) if x.get("cislo") == cislo), None)
        if not r:
            return self.chyba(400, "Taková rozjížďka u téhle regaty není.")
        if r.get("stav") != "Probiha":
            return self.chyba(400, "Rozjížďka je dojetá. Co se za jízdy vyhlásilo, se zpětně nedoplňuje."
                              if r.get("stav") == "Dokoncena"
                              else "Rozjížďka se nejede. Dokud se nevyjelo, stav rovnou jinou trať.")

        v = self.telo_zadosti() or {}
        druh = v.get("druh") or "ZmenaUseku"
        if druh not in ("ZmenaUseku", "ChybejiciZnacka"):
            return self.chyba(400, f"Neznámý druh úkonu {druh}.")

        prvek = next((p for t in TRATE.get(slug, []) for p in PRVKY.get(t["id"], [])
                      if p["id"] == v.get("prvek") and t.get("rozjizdkaId") == cislo), None)
        if not prvek:
            return self.chyba(400, "Takový prvek na trati téhle rozjížďky není.")

        kurz = v.get("kurz")
        delka = v.get("delka") or "Beze"
        if druh == "ZmenaUseku" and kurz is None and delka == "Beze":
            return self.chyba(400, "Změna úseku musí říct kurz, délku, nebo obojí.")
        if kurz is not None and not (0 <= int(kurz) <= 359):
            return self.chyba(400, "Kurz je ve stupních, tedy 0 až 359.")

        UKON_ID[0] += 1
        UKONY.setdefault((slug, cislo), []).append({
            "id": UKON_ID[0],
            "druh": druh,
            "vlajka": "M" if druh == "ChybejiciZnacka" else "C",
            "prvekId": prvek["id"],
            "prvekPoradi": prvek["poradi"],
            "prvekTyp": prvek["typ"],
            # U chybějící značky se kurz ani délka nevyhlašují, i kdyby je
            # klient poslal — stejně jako na serveru.
            "kurz": kurz if druh == "ZmenaUseku" else None,
            "delka": delka if druh == "ZmenaUseku" else "Beze",
            "nahradniSirka": v.get("nahradniSirka") if druh == "ChybejiciZnacka" else None,
            "nahradniDelka": v.get("nahradniDelka") if druh == "ChybejiciZnacka" else None,
            "poznamka": (v.get("poznamka") or "").strip() or None,
            "vyhlasenoV": ted_iso(),
        })
        return self.odpoved(None, 204)

    def ukon_odvolej(self, slug, cislo, ukon_id):
        z = self.zastavka(slug)
        if not z:
            return None
        r = next((x for x in z.get("rozjizdky", []) if x.get("cislo") == cislo), None)
        seznam = UKONY.get((slug, cislo), [])
        u = next((x for x in seznam if x["id"] == ukon_id), None)
        if not u:
            return self.chyba(400, "Takový úkon u téhle rozjížďky není.")
        if not r or r.get("stav") != "Probiha":
            return self.chyba(400, "Rozjížďka se nejede. Co viselo na stěžni, se zpětně nemaže.")
        seznam.remove(u)
        return self.odpoved(None, 204)

    def prvky_seznam(self, slug):
        if not self.zastavka(slug):
            return None
        return self.odpoved(prvky_trati(slug, self._vybrana_trat()))

    def prvek_zaloz(self, slug):
        if not self.zastavka(slug):
            return None
        v = self.telo_zadosti() or {}
        if (chyba := proc_nejde_prvek(slug, v, self._vybrana_trat())):
            return self.chyba(400, chyba)

        # Nebójový bod se zapíše jako záznam značky — opsané
        # z `PrvkySprava.ZaznamBoduAsync`. Tři kolonky na prvku nové
        # prvky už neplní vůbec.
        boje_b = self.znacka_z_bodu(slug, v)

        # Pořadí určuje server a nový prvek jde na konec trati — opsané
        # z `PrvkySprava.ZalozAsync`. Bere se nejvyšší pořadí, ne počet:
        # čísla se smějí opakovat, takže počet by vrátil číslo, které už
        # někdo má.
        sourozenci = PRVKY.get(trat_vybrana(slug, self._vybrana_trat())["id"], [])
        poradi = max((x["poradi"] for x in sourozenci), default=0) + 1

        PRVEK_ID[0] += 1
        p = {"id": PRVEK_ID[0], "typ": v["typ"], "poradi": poradi,
             "strana": v.get("strana"), "poznamka": (v.get("poznamka") or "").strip() or None,
             "bojeAId": v["bojeAId"], "bojeBId": boje_b,
             "smer": v.get("smer"), "druhStartu": v.get("druhStartu")}
        PRVKY.setdefault(trat_vybrana(slug, self._vybrana_trat())["id"], []).append(p)
        return self.odpoved(prvek_dto(slug, p), 201)

    def znacka_z_bodu(self, slug, v):
        """
        Nebójový bod prvku jako záznam značky — opsané
        z `PrvkySprava.ZaznamBoduAsync`.

        Zdroj je mapa, ne telefon: jsou to opsané souřadnice, které nikdo
        neměřil, takže přesnost zůstane prázdná. Značení se nedoplňuje,
        když ho vstup neřekne — hádat se v záznamu nemá.
        """
        if v.get("bojeBId"):
            return v["bojeBId"]
        if v.get("konecBSirka") is None or v.get("konecBDelka") is None:
            return None

        seznam = BOJE.setdefault(slug, [])
        poradi = max((b["poradi"] for b in seznam
                      if b["nahrazenaV"] is None and not b["sebrana"]), default=0) + 1

        BOJE_ID[0] += 1
        seznam.append({
            "id": BOJE_ID[0], "nazev": (v.get("konecBPopis") or "").strip(),
            "poradi": poradi, "sirka": v["konecBSirka"], "delka": v["konecBDelka"],
            "presnostM": None, "postavenaV": ted_iso(),
            "postavil": self.prihlaseny()["zobrazovane"],
            "nahrazenaV": None, "sebrana": False, "sebranaV": None,
            "zdroj": "Mapa", "barva": None, "tvar": None,
            "znaceni": v.get("konecBZnaceni"), "popis": None,
        })
        return BOJE_ID[0]

    def _prvek(self, slug, prvek_id):
        """
        Prvek <b>vybrané</b> trati. Stálo tu `trat_aktualni`, tedy dohad
        „nejnovější" — takže úprava, posun i smazání prvku v jiné než
        poslední trati spadly na „Takový prvek na téhle trati není."
        API se přitom ptá na `?trat=` (`PrvkySprava.NajdiAsync` má
        `tratId`). Nalezeno 17. 10. 2026 při pokusu zopakovat Filipovo
        hlášení — na tomhle mocku se ověřit nedalo nic.
        """
        t = trat_vybrana(slug, self._vybrana_trat())
        vse = PRVKY.get(t["id"], []) if t else []
        return next((x for x in vse if x["id"] == prvek_id), None)

    def prvek_uprav(self, slug, prvek_id):
        if not self.zastavka(slug):
            return None
        v = self.telo_zadosti() or {}
        if (chyba := proc_nejde_prvek(slug, v, self._vybrana_trat())):
            return self.chyba(400, chyba)
        # Jen při úpravě: při zakládání si pořadí počítá server sám.
        if (v.get("poradi") or 0) <= 0:
            return self.chyba(400, "Pořadí v trati začíná jedničkou.")
        if not (p := self._prvek(slug, prvek_id)):
            return self.chyba(400, "Takový prvek na téhle trati není.")

        ma_bod = (v.get("konecBSirka") is not None
                  and v.get("konecBDelka") is not None)
        if p.get("bojeBId") and not v.get("bojeBId") and ma_bod:
            return self.chyba(400, "Tenhle prvek už má druhý konec jako značku. "
                                   "Vyber značku, nebo prvek smaž a postav znovu.")

        p.update({"typ": v["typ"], "poradi": v["poradi"], "strana": v.get("strana"),
                  "poznamka": (v.get("poznamka") or "").strip() or None,
                  "bojeAId": v["bojeAId"],
                  "bojeBId": self.znacka_z_bodu(slug, v),
                  "smer": v.get("smer"), "druhStartu": v.get("druhStartu")})
        return self.odpoved(prvek_dto(slug, p))

    def prvek_smaz(self, slug, prvek_id):
        if not self.zastavka(slug):
            return None
        if (zamceno := proc_nejde_stavet(slug, self._vybrana_trat())):
            return self.chyba(400, zamceno)
        if not (p := self._prvek(slug, prvek_id)):
            return self.chyba(400, "Takový prvek na téhle trati není.")

        # Prvek se maže doopravdy, na rozdíl od bóje: není to měření.
        PRVKY[trat_vybrana(slug, self._vybrana_trat())["id"]].remove(p)
        return self._prazdna_odpoved()

    def trat_seznam(self, slug):
        if not self.zastavka(slug):
            return None
        return self.odpoved([trat_na_vyber(slug, t)
                             for t in reversed(TRATE.get(slug) or [])])

    def trat_prirad(self, slug, trat_id):
        """Volná trať se přiřadí rozjížďce; obsazená ne — ta se klonuje."""
        if not self.zastavka(slug):
            return None
        t = next((x for x in TRATE.get(slug) or [] if x["id"] == trat_id), None)
        if not t:
            return self.chyba(400, "Taková trať u téhle regaty není.")
        if t.get("rozjizdkaId") is not None:
            return self.chyba(400, "Tahle trať už rozjížďce patří. Odebrat by znamenalo "
                                   "přepsat, podle čeho se jelo — naklonuj ji.")

        cislo, chyba = volna_rozjizdka(slug, (self.telo_zadosti() or {}).get("rozjizdka"))
        if chyba:
            return self.chyba(400, chyba)

        t["rozjizdkaId"] = cislo
        return self.odpoved(trat_dto(slug, t))

    def trat_klon(self, slug, trat_id):
        """Kopie prvků na tytéž bóje. **Žádná nová pípnutí** — vyrobila by
        se tím měření, která se nestala."""
        if not self.zastavka(slug):
            return None
        v = self.telo_zadosti() or {}
        stav = v.get("stav") or "Hotovo"
        if (chyba := proc_nejde_klon(stav, smi_ted("Rozhodci"))):
            return self.chyba(400, chyba)

        zdroj = next((x for x in TRATE.get(slug) or [] if x["id"] == trat_id), None)
        if not zdroj:
            return self.chyba(400, "Taková trať u téhle regaty není.")

        cislo = None
        if v.get("rozjizdka") is not None:
            cislo, chyba = volna_rozjizdka(slug, v["rozjizdka"])
            if chyba:
                return self.chyba(400, chyba)

        nova = trat_zaloz(slug, stav)
        nova["rozjizdkaId"] = cislo
        if stav == "Prijato":
            nova["prijatoV"] = ted_iso()
            nova["prijal"] = self.prihlaseny()["zobrazovane"]

        for x in sorted(PRVKY.get(zdroj["id"], []), key=lambda q: (q["poradi"], q["id"])):
            PRVEK_ID[0] += 1
            PRVKY.setdefault(nova["id"], []).append({**x, "id": PRVEK_ID[0]})

        return self.odpoved(trat_dto(slug, nova), 201)

    def trat_dalsi(self, slug):
        """
        Další, prázdná trať regaty — opsané z `TratSprava.DalsiAsync`.

        <b>Rozjížďka se nepřiřazuje.</b> Pořadí je volné: dá se postavit
        napřed trať a pak jí přiřadit rozjížďku, nebo vyhlásit rozjížďku
        a stavět, zatímco lodě čekají na vodě.

        <b>Prázdná trať bez rozjížďky se nezakládá dvakrát.</b> Kdo klikne
        na plus dvakrát, dostane tutéž — jinak by regatě přibývaly prázdné
        tratě, které nejdou nijak uklidit. Hledá se od nejnovější, stejně
        jako `OrderByDescending(t => t.Id)` v API.
        """
        if not self.zastavka(slug):
            return None

        volna = next(
            (t for t in sorted(TRATE.get(slug) or [], key=lambda x: x["id"], reverse=True)
             if t["rozjizdkaId"] is None and not PRVKY.get(t["id"])),
            None,
        )
        return self.odpoved(trat_dto(slug, volna or trat_zaloz(slug)), 201)

    def trat_stav(self, slug):
        """Stav trati regaty. 404, dokud nemá ani jednu bóji — stavba
        začíná prvním pípnutím, ne zvláštním knoflíkem."""
        if not self.zastavka(slug):
            return None
        t = trat_vybrana(slug, self._vybrana_trat())
        return self.odpoved(trat_dto(slug, t)) if t else self.send_error(404)

    def _vybrana_trat(self):
        """`?trat=` z adresy, nebo None. Stav i prvky se dělají na trati,
        kterou obrazovka ukazuje (397900b)."""
        hodnota = (parse_qs(urlparse(self.path).query).get("trat") or [None])[0]
        return int(hodnota) if hodnota and hodnota.isdigit() else None

    def _trat(self, slug):
        """Trať regaty, nebo None s už odeslanou chybou."""
        if not self.zastavka(slug):
            return None
        t = trat_vybrana(slug, self._vybrana_trat())
        if not t:
            self.chyba(400, "Tahle regata zatím nemá ani jednu bóji.")
            return None
        return t

    def trat_hotovo(self, slug):
        if not (t := self._trat(slug)):
            return None
        if (chyba := proc_nejde_hotovo(t["stav"])):
            return self.chyba(400, chyba)

        # Prvky, kterým některý konec leží na sebrané značce. Přenastavení
        # se nehlídá: to prvky přepojuje samo.
        podle_id = {b["id"]: b for b in BOJE.get(slug, [])}
        chybejici = []
        for p in sorted(PRVKY.get(t["id"], []), key=lambda x: (x["poradi"], x["id"])):
            for konec in ("bojeAId", "bojeBId"):
                b = podle_id.get(p.get(konec))
                if b and b.get("sebranaV"):
                    chybejici.append((p["poradi"], b["nazev"]))
                    break
        if (chyba := proc_nejde_hotovo_kvuli_znackam(chybejici)):
            return self.chyba(400, chyba)

        t["stav"], t["duvodVraceni"] = "Hotovo", None
        return self.odpoved(trat_dto(slug, t))

    def trat_prijmi(self, slug):
        if not (t := self._trat(slug)):
            return None
        if (chyba := proc_nejde_prijmout(t["stav"]) or zamek_jizdy(slug, t)[0]):
            return self.chyba(400, chyba)
        t["stav"], t["prijatoV"] = "Prijato", ted_iso()
        t["prijal"], t["duvodVraceni"] = self.prihlaseny()["zobrazovane"], None
        return self.odpoved(trat_dto(slug, t))

    def trat_vrat(self, slug):
        if not (t := self._trat(slug)):
            return None
        duvod = (self.telo_zadosti() or {}).get("duvod")
        if (chyba := proc_nejde_vratit(t["stav"], duvod)):
            return self.chyba(400, chyba)
        t["stav"], t["duvodVraceni"] = "Rozestaveno", duvod.strip()
        return self.odpoved(trat_dto(slug, t))

    def trat_prestavba(self, slug):
        if not (t := self._trat(slug)):
            return None
        if (chyba := proc_nejde_prestavba(t["stav"])):
            return self.chyba(400, chyba)

        # Podle odjeté trati se už jelo, takže se nepřepisuje: vznikne nová
        # a stará zůstane přijatá navždy. Je to výjimka, ne běžná cesta.
        if trat_odjeta(slug, t):
            nova = trat_zaloz(slug, "Prestavba", nahrazuje=t["id"])
            nova["rozjizdkaId"] = t["rozjizdkaId"]
            return self.odpoved(trat_dto(slug, nova))

        # `prijatoV` se schválně nemaže: je to doklad, že trať chvíli byla
        # veřejná, a podle něj se pozná, jestli se záznam bóje smí zahodit.
        # Co platí teď, říká `stav`.
        t["stav"] = "Prestavba"
        return self.odpoved(trat_dto(slug, t))

    def pipni_boji(self, slug):
        """
        Opsané z `Features/Boje/BojeSprava.PipniAsync`.

        <b>Přenastavení je nový záznam</b> a ten starý se označí za
        nahrazený. Pořadí se po staré bóji převezme, **jméno ne** — to
        chce API vždycky, i když komentář u `PipniAsync` slibuje opak.

        Do přijaté trati se nesahá — bez toho by byl zámek jen nápis.
        """
        if (zamceno := proc_nejde_stavet(slug, self._vybrana_trat())):
            return self.chyba(400, zamceno)
        if not self.zastavka(slug):
            return None

        vstup = self.telo_zadosti() or {}
        if (chyba := proc_pipnuti_nejde(vstup)) is not None:
            return self.chyba(400, chyba)

        seznam = BOJE.setdefault(slug, [])
        stara = None
        if (nahrazuje := vstup.get("nahrazujeId")) is not None:
            stara = next((b for b in seznam if b["id"] == nahrazuje), None)
            if not stara:
                return self.chyba(400, "Bóje, kterou chceš přenastavit, u téhle regaty není.")
            if stara["nahrazenaV"] is not None:
                return self.chyba(400, "Tahle bóje už je přenastavená.")
            # Sebraná bóje ve vodě není — opsáno z `PipniAsync`.
            if stara["sebrana"]:
                return self.chyba(400, "Tahle bóje je sebraná z vody. Pípni ji jako novou.")

        poradi = vstup.get("poradi") or 0
        if poradi <= 0:
            # „Za poslední" se počítá jen z toho, co na trati stojí.
            poradi = stara["poradi"] if stara else max(
                (b["poradi"] for b in seznam
                 if b["nahrazenaV"] is None and not b["sebrana"]), default=0) + 1

        ted = ted_iso()
        BOJE_ID[0] += 1
        nova = {
            "id": BOJE_ID[0], "nazev": (vstup.get("nazev") or "").strip(), "poradi": poradi,
            "sirka": vstup["sirka"], "delka": vstup["delka"],
            "presnostM": vstup.get("presnostM"),
            "postavenaV": ted, "postavil": self.prihlaseny()["zobrazovane"],
            "nahrazenaV": None, "sebrana": False, "sebranaV": None,
            "zdroj": vstup.get("zdroj") or "Telefon",
            # Barvu a tvar si přenastavená bóje přebírá po té staré: je to
            # tentýž kus plastu, jen jinde. Opsané z `PipniAsync`.
            "barva": vstup.get("barva") or (stara or {}).get("barva"),
            "tvar": vstup.get("tvar") or (stara or {}).get("tvar"),
            # Totéž u značení a poznámky: je to tatáž věc, jen jinde.
            "znaceni": vstup.get("znaceni") or (stara or {}).get("znaceni"),
            "popis": (vstup.get("popis") or "").strip() or (stara or {}).get("popis"),
        }
        seznam.append(nova)
        if stara:
            # Vazba na předchůdce jako `Boje.NahrazujeId` v API; bez ní
            # `/klony` nástupce nenajde (11. 12. 2026).
            nova["nahrazujeId"] = stara["id"]
            stara["nahrazenaV"] = ted
            # Prvky trati jdou s bójí: přenastavení je tentýž kus plastu
            # jinde. Opsané z `BojeSprava.PrepojPrvkyAsync` — bez toho by
            # prvek zůstal viset na starém záznamu a mapka i GPX by trať
            # kreslily podle staré polohy.
            # Prvky leží pod id trati, ne pod slugem — dřív se tu hledalo
            # podle slugu a přenastavení v mocku nepřepojilo nic. A jako
            # v API jen trať, na které se staví (`tratId`); klony nejetých
            # rozjížděk zůstanou a nabídne je `/klony` (11. 12. 2026).
            bylo_v_prvku = False
            for p in prvky_na_boji(slug, stara["id"], vstup.get("tratId")):
                if p["bojeAId"] == stara["id"]:
                    p["bojeAId"] = nova["id"]
                    bylo_v_prvku = True
                if p.get("bojeBId") == stara["id"]:
                    p["bojeBId"] = nova["id"]
                    bylo_v_prvku = True
            # Záznam, který byl v prvku, se drží: `zahod_boji` je na
            # překlepy, ne na doklad o tom, jak trať vypadala.
            if not bylo_v_prvku and zahod_boji(slug, stara):
                nova["nahrazujeId"] = stara.get("nahrazujeId")

        # Stavba začíná první bójí, ne zvláštním knoflíkem — opsané
        # z `BojeSprava.PipniAsync`, která volá `ZalozPokudChybiAsync`.
        # Dokud to mock neuměl, zůstal stav trati u regaty bez trati na 404
        # navždycky a obrazovka přijetí se nedala vyzkoušet vůbec.
        if not trat_aktualni(slug):
            trat_zaloz(slug)

        return self.odpoved(boje_dto(nova), 201)

    def klony_boje(self, slug, boje_id):
        """Opsané z `BojeSprava.KlonyNaStareAsync` (11. 12. 2026)."""
        if not self.zastavka(slug):
            return None
        stara = next((b for b in BOJE.get(slug) or [] if b["id"] == boje_id), None)
        if not stara:
            return self.chyba(404, "Bóje u téhle regaty není.")
        nova = nastupce_boje(slug, stara)
        if not nova:
            return self.odpoved({"novaId": None, "nazev": stara["nazev"], "trate": []})
        trate = {}
        for t in TRATE.get(slug) or []:
            if t["stav"] == "Prijato":
                continue
            if any(stara["id"] in (p["bojeAId"], p.get("bojeBId")) for p in PRVKY.get(t["id"], [])):
                trate[t["id"]] = {"tratId": t["id"], "rozjizdka": t.get("rozjizdkaId"),
                                  "stav": t["stav"]}
        serazene = sorted(trate.values(),
                          key=lambda x: (x["rozjizdka"] is None, x["rozjizdka"] or 0))
        return self.odpoved({"novaId": nova["id"], "nazev": stara["nazev"], "trate": serazene})

    def prepoj_klony(self, slug, boje_id):
        """Opsané z `BojeSprava.PrepojKlonyAsync`: přijatou trať přeskočí."""
        if not self.zastavka(slug):
            return None
        stara = next((b for b in BOJE.get(slug) or [] if b["id"] == boje_id), None)
        if not stara:
            return self.chyba(400, "Bóje u téhle regaty není.")
        nova = nastupce_boje(slug, stara)
        if not nova:
            return self.chyba(400, "Tahle bóje přenastavená není, nebo je její nástupce "
                                   "sebraný z vody.")
        vybrane = set((self.telo_zadosti() or {}).get("trate") or [])
        pocet = 0
        for t_id in vybrane:
            for p in prvky_na_boji(slug, stara["id"], t_id):
                if p["bojeAId"] == stara["id"]:
                    p["bojeAId"] = nova["id"]
                if p.get("bojeBId") == stara["id"]:
                    p["bojeBId"] = nova["id"]
                pocet += 1
        return self.odpoved({"pocet": pocet})

    def nahraj_fotku_boje(self, slug, boje_id):
        """Fotka k bóji. Autora doplní API, souhlas se neptá — je to doklad
        k poloze, ne obrázek na web. Fotek může být u bóje víc."""
        boje = next((b for b in BOJE.get(slug, []) if b["id"] == boje_id), None)
        if not boje:
            return self.chyba(400, "Taková bóje u téhle regaty není.")

        pole, fotka = self.nahrana_fotka()
        if not fotka:
            return None

        data, typ = fotka
        id = uuid.uuid4().hex
        FOTKY[id] = (data, typ)
        adresa = f"http://127.0.0.1:{PORT}/fake-foto/{id}"
        obrazek = {"id": id, "nahled": adresa, "velky": adresa, "sirka": 1600, "vyska": 1067,
                   "autor": self.prihlaseny()["zobrazovane"], "popis": f"Bóje {boje['nazev']}"}
        boje.setdefault("fotky", []).append(obrazek)
        return self.odpoved(obrazek, 201)

    def odeber_fotku_boje(self, slug, boje_id, fotka_id):
        """Odebere jednu fotku bóje. Sebrání bóje fotky nemaže."""
        boje = next((b for b in BOJE.get(slug, []) if b["id"] == boje_id), None)
        if not boje:
            return self.chyba(400, "Taková bóje u téhle regaty není.")

        zbyde = [f for f in boje.get("fotky", []) if f["id"] != fotka_id]
        FOTKY.pop(fotka_id, None)
        boje["fotky"] = zbyde
        return self._prazdna_odpoved()

    def k_uklizeni(self, slug):
        """Kolik záznamů historie je k zahození. Nic nemaže."""
        if not self.zastavka(slug):
            return None
        return self.odpoved({"pocet": sum(
            1 for b in BOJE.get(slug, [])
            if (b["nahrazenaV"] or b["sebrana"]) and zbytecna_boje(slug, b))})

    def uklid_historie(self, slug):
        """Jednorázový úklid (Filip, 10. 10. 2026). Tentýž rozsudek jako
        při pípnutí a sebrání — drží se jen to, na čem něco visí."""
        if not self.zastavka(slug):
            return None
        # Odzadu, ať se řetěz přenastavení rozplétá od nejnovějšího.
        pocet = 0
        for b in list(reversed(BOJE.get(slug, []))):
            if (b["nahrazenaV"] or b["sebrana"]) and zahod_boji(slug, b):
                pocet += 1
        return self.odpoved({"pocet": pocet})

    def zahod_zaznam(self, slug, boje_id):
        """Zahození jednoho záznamu historie (Filip, 12. 10. 2026). Tentýž
        rozsudek jako u hromadného úklidu; stojící bóje není historie."""
        if not self.zastavka(slug):
            return None

        b = next((x for x in BOJE.get(slug, []) if x["id"] == boje_id), None)
        if not b:
            return self.chyba(400, "Takový záznam u téhle regaty není.")
        if not b["nahrazenaV"] and not b["sebrana"]:
            return self.chyba(
                400, "Tahle bóje na trati pořád stojí. Nejdřív ji seber, nebo přenastav.")
        if not zbytecna_boje(slug, b):
            return self.chyba(
                400,
                "Na tomhle záznamu něco visí: ukazuje na něj prvek trati, nebo bóje "
                "stála ve vodě, když rozhodčí trať přijal. Takový záznam je doklad "
                "k poloze, podle které se možná jelo.")

        if not zahod_boji(slug, b):
            return self.chyba(400, "Záznam se zahodit nepodařilo.")
        self.send_response(204)
        self.end_headers()
        return True

    def trat_zkrat(self, slug, trat_id):
        """Zkrácení trati. Opsané z `TratSprava.ZkratAsync` — i s pořadím
        kontrol, aby se v prohlížeči zkoušelo totéž, co uvidí rozhodčí."""
        if not smi_ted("Rozhodci"):
            return self.chyba(403, "Trať zkracuje rozhodčí ročníku.")

        t = next((x for x in TRATE.get(slug, []) if x["id"] == trat_id), None)
        if not t:
            return self.chyba(400, "Taková trať u téhle regaty není.")
        if t.get("rozjizdkaId") is None:
            return self.chyba(400, "Trať nepatří žádné rozjížďce, takže není co zkracovat.")

        r = rozjizdka_trati(slug, t)
        if (r or {}).get("stav") != "Probiha":
            return self.chyba(400, "Rozjížďka je dojetá. Trať, podle které se jelo, se už nemění."
                              if (r or {}).get("stav") == "Dokoncena"
                              else "Rozjížďka se nejede. Dokud se nevyjelo, stavěj rovnou kratší trať.")

        prvek_id = (self.telo_zadosti() or {}).get("prvek")
        vsechny = [p["id"] for p in sorted(PRVKY.get(t["id"], []),
                                           key=lambda p: (p["poradi"], p["id"]))]
        if prvek_id not in vsechny:
            return self.chyba(400, "Takový prvek na téhle trati není.")
        if vsechny.index(prvek_id) == len(vsechny) - 1:
            return self.chyba(400, "U posledního prvku už cíl je, zkrátit se tam nedá.")

        t["zkracenoUPrvkuId"], t["zkracenoV"] = prvek_id, ted_iso()
        t["zkratil"] = self.prihlaseny()["zobrazovane"]
        return self._prazdna_odpoved()

    def _proc_nejde_sahnout(self, slug, t, potvrzeno):
        """
        Proč do trati nejde sáhnout — `(text, chce_potvrdit)`. Opsané
        z `TratSprava.ProcNejdeSahnoutAsync`.
        """
        if trat_odjeta(slug, t):
            if potvrzeno:
                return None, False
            return ("Podle téhle trati se jelo. Zahodit ji může rozkopat výsledky té "
                    "rozjížďky a celé je to pak vrátí do schvalování. "
                    "Potvrď, že to tak chceš."), True
        if t["stav"] == "Prijato":
            return "Trať je přijatá a visí veřejně. Na změnu je přestavba.", False
        return None, False

    def _potvrzeno(self):
        return (parse_qs(urlparse(self.path).query).get("potvrzeno") or [""])[0] == "true"

    def trat_odvaz(self, slug, trat_id):
        """
        Odškrtne trati rozjížďku. Opsané z `TratSprava.OdvazAsync` —
        včetně toho, že instance navíc (tentýž předpis jinde) se smaže
        celá, místo aby zůstala viset bez rozjížďky.
        """
        if not self.zastavka(slug):
            return None
        t = next((x for x in TRATE.get(slug) or [] if x["id"] == trat_id), None)
        if not t:
            return self.chyba(400, "Taková trať u téhle regaty není.")
        if t.get("rozjizdkaId") is None:
            return self.chyba(400, "Tahle trať žádné rozjížďce nepatří, "
                                   "takže není co odškrtnout.")

        proc, ptat = self._proc_nejde_sahnout(slug, t, self._potvrzeno())
        if proc:
            return self.chyba(409 if ptat else 400, proc, potvrdit=ptat)

        muj = otisk_trati(PRVKY.get(t["id"], []))
        jinde = muj is not None and any(
            x["id"] != t["id"] and otisk_trati(PRVKY.get(x["id"], [])) == muj
            for x in TRATE.get(slug) or [])

        if jinde:
            self._smaz_trat(slug, t)
        else:
            t["rozjizdkaId"] = None
        return self._prazdna_odpoved()

    def trat_zahod(self, slug, trat_id):
        """Zahodí trať i s prvky — opsané z `TratSprava.ZahodAsync`."""
        if not self.zastavka(slug):
            return None
        t = next((x for x in TRATE.get(slug) or [] if x["id"] == trat_id), None)
        if not t:
            return self.chyba(400, "Taková trať u téhle regaty není.")

        proc, ptat = self._proc_nejde_sahnout(slug, t, self._potvrzeno())
        if proc:
            return self.chyba(409 if ptat else 400, proc, potvrdit=ptat)

        self._smaz_trat(slug, t)
        return self._prazdna_odpoved()

    def _smaz_trat(self, slug, t):
        """Trať i s prvky pryč. Záznamy bójí zůstávají — stojí ve vodě."""
        PRVKY.pop(t["id"], None)
        TRATE[slug] = [x for x in TRATE.get(slug) or [] if x["id"] != t["id"]]

    def trat_zrus_zkraceni(self, slug, trat_id):
        """Zrušení zkrácení — jede se zase celá trať."""
        if not smi_ted("Rozhodci"):
            return self.chyba(403, "Trať zkracuje rozhodčí ročníku.")

        t = next((x for x in TRATE.get(slug, []) if x["id"] == trat_id), None)
        if not t:
            return self.chyba(400, "Taková trať u téhle regaty není.")
        if t.get("zkracenoUPrvkuId") is None:
            return self.chyba(400, "Tahle trať zkrácená není.")
        if (rozjizdka_trati(slug, t) or {}).get("stav") != "Probiha":
            return self.chyba(400, "Rozjížďka se nejede, zkrácení se už nemění.")

        t["zkracenoUPrvkuId"] = t["zkracenoV"] = t["zkratil"] = None
        return self._prazdna_odpoved()

    def znaceni_boje(self, slug, boje_id, vstup):
        """Přepíše, **čím ta značka je** — barvu, tvar, druh a poznámku.

        Měření se nedotkne: poloha, přesnost, zdroj ani čas se nemění.
        Opsané z `BojeSprava.ZnaceniAsync` i s tím, že přenastavený
        záznam se nepřebarvuje (platí jen pro dobu, kdy platil) a sebraný
        ano — špatně zapsanou barvu musí jít opravit i večer na břehu.
        """
        if (zamceno := proc_nejde_stavet(slug, self._vybrana_trat())):
            return self.chyba(400, zamceno)
        if not self.zastavka(slug):
            return None

        b = next((x for x in BOJE.get(slug, []) if x["id"] == boje_id), None)
        if not b:
            return self.chyba(400, "Taková bóje u téhle regaty není.")
        if b["nahrazenaV"] is not None:
            return self.chyba(
                400,
                "Tenhle záznam je přenastavený. Čím ta značka je, řekni u té, "
                "která stojí teď.")

        b["barva"] = vstup.get("barva")
        b["tvar"] = vstup.get("tvar")
        b["znaceni"] = vstup.get("znaceni")
        b["popis"] = (vstup.get("popis") or "").strip() or None
        return self._prazdna_odpoved()

    def seber_boji(self, slug, boje_id):
        """Razítko, ne smazání — pokud na bóji něco visí. Když ne, zmizí
        i ten záznam (`zahod_boji`)."""
        if (zamceno := proc_nejde_stavet(slug, self._vybrana_trat())):
            return self.chyba(400, zamceno)
        if not self.zastavka(slug):
            return None

        b = next((x for x in BOJE.get(slug, []) if x["id"] == boje_id), None)
        if not b:
            return self.chyba(400, "Taková bóje u téhle regaty není.")

        # Druhé sebrání API nepovažuje za chybu; mock se chová stejně.
        if not b["sebrana"]:
            # Čas, ne jen příznak: po sebrání se musí dát zjistit, jestli
            # bóje stála ve vodě, když se přijímala nějaká trať. Dokud se
            # sebrané bóje jen razítkovaly, šlo to zahodit i to, co už
            # bylo veřejné.
            b["sebrana"], b["sebranaV"] = True, ted_iso()
            zahod_boji(slug, b)
        return self._prazdna_odpoved()

    def do_POST(self):
        if self.token_nesedi() or self.prava_nesedi():
            return None
        cesta = urlparse(self.path).path

        # Osobní cesty. Stojí první, protože nepatří pod ročník.
        if not self.headers.get("authorization") and cesta.startswith("/ja"):
            return self.send_error(401)
        if cesta == "/ja/smazani":
            return self.smaz_ucet()
        if cesta == "/klice/sledovani":
            k = klic_pro_sebe(self)
            if not k:
                return self.send_error(401)
            telo = self.telo_zadosti() or {}
            if not isinstance(telo.get("sleduje"), bool):
                return self.chyba(400, "Čekalo se `true` nebo `false`.")
            k["sleduje"] = telo["sleduje"]
            return self.odpoved({"sleduje": k["sleduje"]})

        if (m := re.match(r'^/ja/pohar/lode/(\d+)/oprava$', cesta)):
            st = STAV_POHARU.get(int(m.group(1)))
            if not st or st["stav"] != "KDoplneni":
                return self.chyba(400, "Přihláška lodi není vrácená k doplnění.")
            telo = self.telo_zadosti() or {}
            st.update(stav="Ceka", duvod=None, kategorie=telo.get("kategorie") or st["kategorie"])
            self.send_response(204)
            self.end_headers()
            return None

        if cesta == "/ja/klice/kod":
            # Vystavení kódu pro napojení telefonu na účet. Mock nic
            # nešifruje ani neotiskuje — jde o to, aby se dala prohlédnout
            # stránka *Moje identifikace*, ne aby se zkoušela bezpečnost.
            import random
            from datetime import datetime, timedelta, timezone
            # Táž abeceda a tatáž délka jako na serveru
            # (`KliceUctuSprava.Abeceda`, `KodDelka`). Do 26. 11. 2026 tu
            # stál vlastní osmiznakový kód, zatímco server vydával
            # base64url ze 32 bajtů — mock tedy dodržoval pravidlo, které
            # produkce neměla, a napojení se zkoušelo jen proti němu.
            kod = "".join(random.choice(KOD_ABECEDA) for _ in range(KOD_UCTU_DELKA))
            NAPOJENI_KODY.clear()
            NAPOJENI_KODY[kod] = True
            platido = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
            return self.odpoved({"kod": kod, "platiDo": platido})

        if cesta == "/klice/napojit":
            # Jediná cesta bez přihlášení, stejně jako uplatnění pozvánky
            # k lodi: kód sám je to oprávnění.
            telo = self.telo_zadosti() or {}
            # Srovnává server, ne klient — `uprav_kod` je totéž, co dělá
            # `KliceUctuSprava.Uprav`: velká písmena a pryč s každým
            # znakem mimo abecedu, tedy i s mezerami a pomlčkami z opisu.
            kod = uprav_kod(telo.get("kod"))
            if not NAPOJENI_KODY.pop(kod, None):
                return self.send_error(401)
            from datetime import datetime, timezone
            cislo = (max(KLICE_UCTU) if KLICE_UCTU else 0) + 1
            KLICE_UCTU[cislo] = {
                "id": cislo,
                "zarizeni": telo.get("zarizeni"),
                "vydanV": datetime.now(timezone.utc).isoformat(),
                "ozvalSeV": None,
            }
            return self.odpoved({"klic": f"mock-klic-{cislo}", "zobrazovane": "Miloš Zvonař"})

        if cesta == "/klice/uplatnit":
            # Jediný endpoint bez přihlášení, a musí být: kdyby ho
            # vyžadoval, posádka by potřebovala účet a smysl QR by padl.
            return self.uplatni_pozvanku()
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/zpravy/(\d+)/stahnout$', cesta)):
            return self.stahni_zpravu(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/zpravy$', cesta)):
            return self.vydej_zpravu(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/okna/rozprava$', cesta)):
            return self.rozprava(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/ukony$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.ukon_vyhlas(m.group(1), int(m.group(2)))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/okna/vratit$', cesta)):
            return self.vrat_den(m.group(1))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/okna/uzavrit$', cesta)):
            return self.uzavri_den(m.group(1))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/klice/(\d+)/sledovani$', cesta)):
            k = klic_regaty(m.group(1), int(m.group(2)))
            if not k:
                return self.send_error(404)
            if k.get("odebran"):
                return self.send_error(404)
            k["sleduje"] = bool((self.telo_zadosti() or {}).get("sleduje", True))
            self.send_response(204)
            self.end_headers()
            return None

        if (m := re.match(r'^/ja/lode/(\d+)/klice/(\d+)/sledovani$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.sledovani_klice(int(m.group(1)), int(m.group(2)))

        # QR na regatu od stolu prezence (krok 3b, 10. 12. 2026): jako
        # `KliceEndpoints.QrNaRegatuOdStoluAsync` — pořadatel nebo rozhodčí,
        # jen pro loď, která regatu jede (jinak 409 s větou).
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/klice/qr-na-regatu$', cesta)):
            z = next((z for z in D["zavody"] if z["slug"] == m.group(1)), None)
            if not z:
                return self.send_error(404)
            if not (smi_ted("Organizator", z["slug"]) or smi_ted("Rozhodci")):
                return self.send_error(403)
            from datetime import timedelta
            telo = self.telo_zadosti() or {}
            lod = next((l for l, i in PRIHLASKA_ID.items() if i == telo.get("lodId")), None)
            if not lod or not any(u["lod"] == lod and u["stav"] in ("Prihlasena", "Potvrzena", "Pozadavek", "KDoplneni")
                                  for u in z["ucasti"]):
                return self.odpoved({"chyba": "Loď na tuhle regatu zapsaná není, nebo regata už skončila. "
                                              "QR na regatu jde jen pro loď, která ji jede."}, 409)
            jmeno = (telo.get("jmeno") or "").strip() or None
            QR_OD_STOLU[(lod, z["slug"])] = QR_OD_STOLU.get((lod, z["slug"]), 0) + 1
            kormidelnik = lod in PUJCOVNI or bool(telo.get("docasnyKapitan"))
            if kormidelnik:
                DOCASNI_KAPITANI.add((lod, z["slug"]))
            u = next(u for u in z["ucasti"] if u["lod"] == lod)
            if vypada_jako_pujcovni(lod, u):
                PODNETY_PUJCOVNI.add(lod)
            kod = f"poz-{len(POZVANKY) + 1}"
            POZVANKY[kod] = {"lodId": telo["lodId"], "jmeno": jmeno, "uplatnena": False}
            return self.odpoved(
                {"id": len(POZVANKY), "kod": kod, "jmeno": jmeno, "kratkyKod": f"{len(POZVANKY):06d}",
                 "platiDo": _iso(_ted() + _Td(hours=48)), "zavodId": z.get("id"),
                 "regata": z["nazev"], "regataOd": z["datum"], "regataDo": z.get("datumKonce") or z["datum"],
                 # U půjčovní lodi je QR od stolu klíč kormidelníka (bod 2),
                 # u ostatních na volbu „Dočasný kapitán“.
                 "kormidelnik": kormidelnik},
                201)

        if (m := re.match(r'^/ja/lode/(\d+)/klice$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.pozvi_klicem(int(m.group(1)))

        if cesta == "/trasy":
            return self.zaloz_trasu()
        if (m := re.match(r'^/trasy/([A-Za-z0-9_-]+)/body$', cesta)):
            return self.pridej_body(m.group(1))
        if (m := re.match(r'^/trasy/([A-Za-z0-9_-]+)/dokonceno$', cesta)):
            return self.dokonci_trasu(m.group(1))

        if (m := re.match(r'^/ja/serie/([^/]+)/prihlaska$', cesta)):
            return self.zaregistruj_lod(m.group(1))
        if re.match(r'^/ja/serie/[^/]+/zavody/[^/]+/prihlaska$', cesta):
            return self.prihlas_z_uctu()
        if (m := re.match(r'^/ja/lode/(\d+)/pozvanka$', cesta)):
            return self.pozvanka_lodi(int(m.group(1)))
        if re.match(r'^/ja/serie/[^/]+/obnova$', cesta):
            vstup = self.telo_zadosti() or {}
            return self.odpoved({"prihlaska": 9997, "lod": "Loňská Vlnka",
                                 "kategorie": vstup.get("kategorie") or "", "stav": "Ceka"}, kod=201)
        if (m := re.match(r'^/ja/serie/([^/]+)/prevzeti$', cesta)):
            return self.pozadej_o_prevzeti(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/prihlasky/(\d+)/prevzeti$', cesta)):
            return self.rozhodni_prevzeti(int(m.group(1)))
        if cesta == "/ja/pripojeni":
            return self.pripoj_se()
        if cesta == "/ja/naroky":
            return self.podej_narok()
        if (m := re.match(r'^/ja/lode/(\d+)/kod$', cesta)):
            return self.vystav_kod(int(m.group(1)))
        if (m := re.match(r'^/ja/lode/(\d+)/naroky/(\d+)$', cesta)):
            return self.rozhodni_narok(int(m.group(1)), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/kod$', cesta)):
            return self.poradatel_kod(int(m.group(1)))

        if cesta == f'/sprava/serie/{D["slug"]}/publikace':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            ROCNIK_VENKU[0] = bool(self.telo_zadosti().get("publikovano"))
            return self.odpoved(rocnik_dto())
        if cesta == f'/sprava/serie/{D["slug"]}/vysledky-zavodu':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            VYSLEDKY_VENKU[0] = bool(self.telo_zadosti().get("verejne"))
            return self.odpoved(rocnik_dto())
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/(stav|pohar)$', cesta)):
            return self.workflow(m.group(1), int(m.group(2)), m.group(3))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/protest$', cesta)):
            return self.protest(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/uznani$', cesta)):
            return self.uznej(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/uznani/zpet$', cesta)):
            return self.vezmi_uznani_zpet(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/uznani/poznamka$', cesta)):
            return self.poznamka_uznani(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/rozjizdky$', cesta)):
            return self.pridej_rozjizdku(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/velitel$', cesta)):
            return self.prevezmi_veleni(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/konec-dne$', cesta)):
            return self.jedeme_do_pristavu(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/procedura$', cesta)):
            return self.procedura(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/start$', cesta)):
            return self.odstartuj(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/konec$', cesta)):
            return self.konec_rozjizdky(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/navrh-ukonceni$', cesta)):
            return self.navrh_ukonceni(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/navrhy/papir$', cesta)):
            return self.snimek_z_papiru(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/navrhy/([0-9a-f-]+)/pouzit$', cesta)):
            return self.pouzij_navrh(m.group(1), int(m.group(2)), m.group(3))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/uklid$', cesta)):
            return self.uklid_historie(m.group(1))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje$', cesta)):
            return self.pipni_boji(m.group(1))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/trat/prvky$', cesta)):
            return self.prvek_zaloz(m.group(1))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/trat/(\d+)/rozjizdka$', cesta)):
            return self.trat_prirad(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/trat/(\d+)/klon$', cesta)):
            return self.trat_klon(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/trat/(\d+)/zkraceni$', cesta)):
            return self.trat_zkrat(m.group(1), int(m.group(2)))
        # <b>Plus v záložkách tratí.</b> V mocku tahle cesta chyběla, takže
        # „+" lokálně mlčky nic nezaložilo, zatímco na produkci trať
        # vznikla (`TratEndpoints.cs`, `MapPost("/dalsi")`). Opraveno
        # 19. 10. 2026.
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/trat/dalsi$', cesta)):
            return self.trat_dalsi(m.group(1))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/trat/(hotovo|prijeti|vraceni|prestavba)$', cesta)):
            return {"hotovo": self.trat_hotovo, "prijeti": self.trat_prijmi,
                    "vraceni": self.trat_vrat,
                    "prestavba": self.trat_prestavba}[m.group(2)](m.group(1))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)/sebrana$', cesta)):
            return self.seber_boji(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)/prepoj$', cesta)):
            return self.prepoj_klony(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)/fotky$', cesta)):
            return self.nahraj_fotku_boje(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/smernice/(\d+)/stazeni$',
                cesta)):
            return self.stahni_smernici(m.group(1), int(m.group(2)))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)'
                r'/otazky/([A-Za-z0-9-]+)/nahravky$', cesta)):
            return self.hlas_nahraj(m.group(1), m.group(2))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)/dokonceni$', cesta)):
            return self.sada_dokonci(m.group(1))
        if cesta == f'/sprava/serie/{D["slug"]}/oponentura':
            return self.sada_zaloz()

        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/smernice$', cesta)):
            return self.vyves_smernici(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/lode$', cesta)):
            return self.prihlas_lod(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/lode/(\d+)/stav$', cesta)):
            return self.prepni_lod(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/lode/(\d+)/startovne$', cesta)):
            z = self.zastavka(m.group(1))
            if not z:
                return None
            lod = LOD_PODLE_ID.get(int(m.group(2)))
            u = next((u for u in z["ucasti"] if u["lod"] == lod), None)
            if not u:
                return self.send_error(404)
            v = self.telo_zadosti()
            u["zaplaceno"], u["startovnePoznamka"] = bool(v.get("zaplaceno")), v.get("poznamka")
            return self.odpoved(lod_na_zastavce(z, lod))

        if cesta == f'/sprava/serie/{D["slug"]}/zastavky':
            return self.zaloz_zastavku()
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/stav$', cesta)):
            return self.prepni_stav_zastavky(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/publikace$', cesta)):
            return self.publikuj_zastavku(m.group(1))

        if cesta == f'/sprava/serie/{D["slug"]}/clanky':
            return self.zaloz_clanek()
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/clanky/([a-z0-9-]+)/stav$', cesta)):
            return self.prepni_stav(m.group(1))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/clanky/([a-z0-9-]+)/obrazky$', cesta)):
            return self.nahraj_do_tela(m.group(1))

        # Obecné články mimo ročník. Chovají se stejně, jen nepatří do
        # ročníku a nemají zastávku.
        if cesta == '/sprava/web/clanky':
            return self.zaloz_clanek(SPRAVA_OBECNE)
        if (m := re.match(r'^/sprava/web/clanky/([a-z0-9-]+)/stav$', cesta)):
            return self.prepni_stav(m.group(1), SPRAVA_OBECNE)
        if (m := re.match(r'^/sprava/web/clanky/([a-z0-9-]+)/obrazky$', cesta)):
            return self.nahraj_do_tela(m.group(1))

        if cesta == '/sprava/web/opravneni':
            return self.udel_na_webu()


        if cesta != f'/sprava/serie/{D["slug"]}/opravneni':
            return self.send_error(404)
        if not self.headers.get("authorization"):
            return self.send_error(401)

        vstup = self.telo_zadosti()
        email = (vstup.get("email") or "").strip().lower()
        role, zavod = vstup.get("role"), vstup.get("zavod")

        if role == "Ctenar":
            return self.chyba(400, "Čtenář se neuděluje: je to každý, i nepřihlášený.")
        if role in JEN_ROCNIK and zavod:
            return self.chyba(400, f"Role {role} platí pro celý ročník, ne pro jednu zastávku.")
        # Rozhodčí přiřazuje pořadatele a editora jedné zastávce, nic víc
        # (`Udeleni.RozhodciSmiUdelit`). Mock tu dřív nekontroloval nic a
        # bránu stačilo projít rozhodčím, takže si rozhodčí mohl udělit
        # správce ročníku — a měřil by se mock, ne aplikace (audit obsazení,
        # 26. 10. 2026).
        if not smi_ted("Spravce") and not (zavod and role in ("Organizator", "Editor")):
            return self.send_error(403)
        if email not in UCTY:
            return self.chyba(404, f"Na e-mail {email} se zatím nikdo nepřihlásil. "
                                   "Účet vzniká až prvním přihlášením, rolí se pozvat nedá.")

        stavajici = next((o for o in OPRAVNENI if o["email"] == email
                          and o["role"] == role and o["zavod"] == zavod), None)
        if stavajici:
            return self.odpoved(stavajici)

        novy = {"id": novy_id(),
                "uzivatelId": UCTY[email]["id"], "zobrazovane": UCTY[email]["zobrazovane"],
                "email": email,
                "role": role, "zavod": zavod, "udelenoV": "2026-01-01T00:00:00+00:00"}
        OPRAVNENI.append(novy)
        return self.odpoved(novy, 201)

    def udel_na_webu(self):
        """
        Udělení role na celý web. Opsané z `OpravneniEndpoints.WebUdelAsync`
        a `Udeleni.ProcNejdeNaWebu`: rozsah se nedá zúžit na regatu a projdou
        jen editor a správce. Roli smí dát jen správce webu, a to hlídá
        brána (`role_pro_cestu`) dřív, než se sem dojde.
        """
        if not self.headers.get("authorization"):
            return self.send_error(401)

        vstup = self.telo_zadosti()
        email = (vstup.get("email") or "").strip().lower()
        role = vstup.get("role")

        if vstup.get("zavod"):
            return self.chyba(400, "Právo na celý web se nedá omezit na regatu.")
        if role == "Ctenar":
            return self.chyba(400, "Čtenář se neuděluje: je to každý, i nepřihlášený.")
        if role not in ROLE_WEBU:
            return self.chyba(
                400, f"Role {role} patří k ročníku nebo zastávce, ne k celému webu.")
        if email not in UCTY:
            return self.chyba(404, f"Na e-mail {email} se zatím nikdo nepřihlásil. "
                                   "Účet vzniká až prvním přihlášením, rolí se pozvat nedá.")

        # Druhé udělení téhož není chyba: vrací týž řádek a dvěstěčku.
        stavajici = next((o for o in OPRAVNENI_WEBU
                          if o["email"] == email and o["role"] == role), None)
        if stavajici:
            return self.odpoved(stavajici)

        novy = {"id": novy_id(), "uzivatelId": UCTY[email]["id"],
                "zobrazovane": UCTY[email]["zobrazovane"], "email": email,
                "role": role, "zavod": None,
                "udelenoV": "2026-01-01T00:00:00+00:00"}
        OPRAVNENI_WEBU.append(novy)
        return self.odpoved(novy, 201)

    def odeber_z_webu(self, id_opravneni):
        """
        Opsané z `WebOdeberAsync`: posledního správce webu odebrat nejde —
        tím by se všichni zamkli ven a zpátky by vedl jen importní token.
        """
        if not self.headers.get("authorization"):
            return self.send_error(401)

        o = next((o for o in OPRAVNENI_WEBU if o["id"] == id_opravneni), None)
        if not o:
            return self.send_error(404)
        if o["role"] == "Spravce" \
                and sum(1 for x in OPRAVNENI_WEBU if x["role"] == "Spravce") <= 1:
            return self.chyba(409, "Poslední správce webu se odebrat nedá. "
                                   "Nejdřív udělte roli někomu jinému.")

        OPRAVNENI_WEBU.remove(o)
        return self._prazdna_odpoved()

    def zastavka(self, slug):
        """Zastávka, nebo None. Hlídá i přihlášení — jako skutečné API."""
        if not self.headers.get("authorization"):
            self.send_error(401)
            return None

        z = next((z for z in D["zavody"] if z["slug"] == slug), None)
        if not z:
            self.send_error(404)
        return z

    def uznej(self, slug):
        """`UznaniSprava.UznejAsync` v rozsahu, který web potřebuje."""
        z = self.zastavka(slug)
        if not z:
            return None
        if not (smi_ted("Rozhodci") or (z.get("poradatelUznava") and smi_ted("Organizator", slug))):
            return self.chyba(403, "Uznat výsledky smí rozhodčí ročníku.")
        vstup = self.telo_zadosti()
        if uznana(z):
            return self.odpoved({"error": "Regata je už uznaná.", "uznani": uznani_sprava(z)}, 409)
        poslane = {o["cislo"]: o["revize"] for o in vstup.get("otisk") or []}
        for r in sorted(z["rozjizdky"], key=lambda r: r["cislo"]):
            if poslane.get(r["cislo"]) != r.get("revize", 0):
                return self.odpoved({"error": f'{r["cislo"]}. rozjížďka se mezitím změnila. '
                                              "Souhrn neplatí, načti ho znovu.",
                                     "uznani": uznani_sprava(z)}, 409)
        duvod = (vstup.get("duvodZkraceni") or "").strip()
        ted = _Dt.now(_Tz.utc).replace(microsecond=0)
        nesplnene = [x for x in podminky_uznani(z, ted, bool(duvod)) if not x["splnena"]]
        if nesplnene:
            return self.odpoved({"error": "Výsledky regaty zatím uznat nejde: "
                                          + " ".join(x["veta"] for x in nesplnene),
                                 "podminky": nesplnene}, 400)
        u = z.setdefault("uznani", {"historie": []})
        zaklad, do, uplynula, _, _ = lhuta_regaty(z, ted)
        if duvod and not uplynula:
            u["lhutaZkracenaDo"] = _iso_utc(ted)
            u["lhutaZaklad"] = _iso_utc(zaklad)
            u["lhutaDuvod"] = duvod
            do = ted
        for r in z["rozjizdky"]:
            if r.get("stavVysledku") != "Eliminovano":
                if r["stavVysledku"] != "Potvrzeno":
                    r["stavVysledku"] = "Schvaleno"
                r["publikovano"] = True
        opakovane = u.get("snimek") is not None
        ja = (self.prihlaseny() or {}).get("zobrazovane", "Rozhodčí")
        u.update({"uznanoV": _iso_utc(ted), "uznal": ja, "snimekV": _iso_utc(ted),
                  "snimek": _hluboka(z["rozjizdky"]), "vzatoZpetV": None, "duvodVzetiZpet": None,
                  "fixovanaDo": _iso_utc(do) if do else None})
        u["historie"].append({"udalost": "Uznano", "kdy": _iso_utc(ted), "kdo": ja,
                              "duvod": f"Lhůta zkrácena: {duvod}" if duvod else None})
        z["stav"] = "Odjety"
        # Věta „uznání čekám do…" s uznáním zmizí (Z4).
        z.pop("poznamkaUznani", None)
        PUSH_UZNANI.append((z["nazev"], "Opravené výsledky jsou znovu uznané." if opakovane
                            else "Výsledky jsou uznané. Počítají se do poháru."))
        return self.odpoved(uznani_sprava(z))

    def poznamka_uznani(self, slug):
        """`UznaniSprava.PoznamkaAsync`: věta pro veřejnost, prázdná ji smaže (Z4)."""
        z = self.zastavka(slug)
        if not z:
            return None
        if not (smi_ted("Rozhodci") or (z.get("poradatelUznava") and smi_ted("Organizator", slug))):
            return self.chyba(403, "Uznat výsledky smí rozhodčí ročníku.")
        if uznana(z):
            return self.chyba(400, "Regata je uznaná. Věta pro veřejnost patří k předběžným výsledkům.")
        veta = (self.telo_zadosti().get("poznamka") or "").strip()
        if len(veta) > 200:
            return self.chyba(400, "Věta je delší než 200 znaků.")
        if veta:
            z["poznamkaUznani"] = veta
        else:
            z.pop("poznamkaUznani", None)
        return self.odpoved(uznani_sprava(z))

    def vezmi_uznani_zpet(self, slug):
        z = self.zastavka(slug)
        if not z:
            return None
        if not (smi_ted("Rozhodci") or (z.get("poradatelUznava") and smi_ted("Organizator", slug))):
            return self.chyba(403, "Vzít uznání zpět smí rozhodčí ročníku.")
        duvod = (self.telo_zadosti().get("duvod") or "").strip()
        if not uznana(z):
            return self.chyba(400, "Regata uznaná není, není co brát zpět.")
        if not duvod:
            return self.chyba(400, "Napiš, proč se uznání bere zpět. Důvod se uloží do historie regaty.")
        u = z["uznani"]
        ted = _iso_utc(_Dt.now(_Tz.utc).replace(microsecond=0))
        ja = (self.prihlaseny() or {}).get("zobrazovane", "Rozhodčí")
        u.update({"uznanoV": None, "uznal": None, "vzatoZpetV": ted, "duvodVzetiZpet": duvod})
        u["historie"].append({"udalost": "VzatoZpet", "kdy": ted, "kdo": ja, "duvod": duvod})
        return self.odpoved(uznani_sprava(z))

    def workflow(self, zavod, cislo, co):
        if not self.headers.get("authorization"):
            return self.send_error(401)

        z = next((z for z in D["zavody"] if z["slug"] == zavod), None)
        r = next((r for r in z["rozjizdky"] if r["cislo"] == cislo), None) if z else None
        if not r:
            return self.send_error(404)

        vstup = self.telo_zadosti()
        muze = smi_ted

        if co == "pohar" and uznana(z):
            return self.chyba(400, RECIT_UZNANI)

        if co == "pohar":
            # Dokud jsou čísla rozepsaná, rozhoduje pořadatel; po podpisu rozhodčí.
            if not (muze(kdo_smi_do_serie(r["stavVysledku"]), zavod)
                    or (do_serie_smi_i_rozhodci(r["stavVysledku"]) and muze("Rozhodci"))):
                return self.chyba(403, "Na tohle nemáš v ročníku roli.")
            r["doSerie"] = bool(vstup.get("doSerie"))
            return self.odpoved(rozjizdka_radek(r, zavod))

        na, duvod = vstup.get("stav"), (vstup.get("duvod") or "").strip()
        if na in VSECHNY_VYSLEDKY and not (
                muze(kdo_smi_na_stav(r["stavVysledku"], na), zavod)
                or (zrusit_smi_i_rozhodci(r["stavVysledku"], na) and muze("Rozhodci"))):
            return self.chyba(403, f'Stav „{NAZVY_VYSLEDKU[na]}" je podpis někoho jiného.')
        if (chyba := proc_nejde_vysledek(r["stavVysledku"], na, muze("Spravce"))):
            return self.chyba(400, chyba)
        # Nejetou ani jedoucí nejde zamknout (`Workflow.ProcNejdeNedojeta`).
        if na in ("Schvaleno", "Potvrzeno") and r["stav"] in ("Planovana", "Probiha"):
            return self.chyba(400, "Rozjížďka se nejela. Odjeď ji, nebo ji zruš."
                              if r["stav"] == "Planovana" else
                              "Rozjížďka ještě jede. Zamknout jde až po dojezdu.")
        if na == "KRevizi" and not duvod:
            return self.chyba(400, "Napiš, co je špatně. Bez důvodu začne ten, "
                                   "kdo to má opravit, hledáním.")
        # Zrušení potřebuje důvod od 28. 10. 2026 (nálezy R13 a R17):
        # rozjížďka mizí z poháru a ZPJ 32.1 má čtyři různé příčiny.
        # Opsané z `Workflow.ProcNejdeBezDuvodu`.
        if na == "Eliminovano" and not duvod:
            return self.chyba(400, "Napiš, proč se rozjížďka ruší. Mizí tím z poháru "
                                   "a bude se to vysvětlovat — ZPJ 32.1 rozlišuje chybu "
                                   "v proceduře, počasí, posunutou značku a jiný důvod, "
                                   "který ovlivnil regulérnost.")

        # Zrušená se vrací jen ze dvou důvodů (VY6, `Workflow.ProcNejdeVratitZrusenou`).
        vraceni = vstup.get("vraceni")
        if r["stavVysledku"] == "Eliminovano" and na == "Navrzeno":
            if vraceni not in ("OmylVZapisu", "RozhodlaKomise"):
                return self.chyba(400, "Zrušenou rozjížďku jde vrátit, jen když N nevisela, "
                                       "nebo o tom rozhodla komise. Vyber, co z toho platí.")
            if vraceni == "RozhodlaKomise" and not duvod:
                return self.chyba(400, "Napiš, co komise rozhodla. Stačí číslo rozhodnutí nebo věta.")
            r["duvodVraceni"] = (f"rozhodla komise: {duvod}" if vraceni == "RozhodlaKomise"
                                 else "N nevisela")

        if na == "KRevizi":
            r["duvodRevize"] = duvod
            r["revizePriVraceni"] = r.get("revize", 0)
        if na == "Eliminovano":
            r["duvodZruseni"] = duvod
            r["duvodVraceni"] = None

        # Zrušená rozjížďka se nejede — `stav` jde s eliminací, jinak by
        # `Zrusena` nenastalo nikdy a semafor na tabuli by o zrušení
        # nevěděl. Opsané z `VysledkySprava.PrepniStavAsync`.
        if na == "Eliminovano":
            r["stav"] = "Zrusena"
        elif r["stavVysledku"] == "Eliminovano":
            r["stav"] = "Planovana"
            r["stav"] = stav_po_zapisu(z, r)

        r["stavVysledku"] = na
        return self.odpoved(rozjizdka_radek(r, zavod))

    def rozjizdka(self, zavod, cislo):
        """(zastávka, rozjížďka), nebo (None, None) s už odeslanou chybou."""
        if not self.headers.get("authorization"):
            self.send_error(401)
            return None, None
        z = next((z for z in D["zavody"] if z["slug"] == zavod), None)
        r = next((r for r in z["rozjizdky"] if r["cislo"] == cislo), None) if z else None
        if not r:
            self.send_error(404)
            return None, None
        return z, r

    def protest(self, zavod, cislo):
        """Rozhodnutí protestu u lodí — opsané z `ZapisSprava.ProtestAsync`."""
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if not smi_ted("Rozhodci"):
            return self.chyba(403, "Rozhodnutí protestu zapisuje rozhodčí ročníku.")
        if not protesty_zapnute(z):
            return self.chyba(409, "Protesty jsou u téhle regaty vypnuté. Zapnout je jde ve Vypsání závodu.")
        if uznana(z):
            return self.chyba(400, RECIT_UZNANI)
        if r["stav"] != "Dokoncena":
            return self.chyba(400, "Protest jde zapsat jen u odjeté rozjížďky.")
        vstup = self.telo_zadosti()
        lode = vstup.get("lode") or []
        if not lode:
            return self.chyba(400, "Vyber aspoň jednu loď a u ní rozhodnutí.")
        if vstup.get("revize") != r.get("revize", 0):
            return self.chyba(409, "Rozjížďku mezitím uložil někdo jiný. Obnov stránku a zapiš znovu.")
        ted = _iso_utc(_Dt.now(_Tz.utc).replace(microsecond=0))
        for l in lode:
            lod = LOD_PODLE_ID.get(l.get("prihlaskaId"))
            if not lod:
                return self.chyba(400, f'Přihláška {l.get("prihlaskaId")} do ročníku nepatří.')
            v = next((v for v in r["vysledky"] if v["lod"] == lod), None)
            if v is None:
                v = {"lod": lod}
                r["vysledky"].append(v)
            if l["kod"] != "Zfp":
                v["poradiVCili"] = None
            v["kod"] = l["kod"]
            v["protestZapsanoV"] = ted
            v["protestPravidlo"] = (l.get("pravidlo") or "").strip() or None
        r["revize"] = r.get("revize", 0) + 1
        if r["stavVysledku"] not in OTEVRENY:
            r["stavVysledku"] = "Navrzeno"
        return self.odpoved(zapis_dto(z, r))

    def uloz_zapis(self, zavod, cislo):
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if uznana(z):
            return self.chyba(400, RECIT_UZNANI)
        rozhodci = smi_ted("Rozhodci")
        if not (rozhodci or smi_ted("Organizator", z["slug"]) or jen_pomocnik(z["slug"])):
            return self.chyba(403, "Na tohle nemáš v ročníku roli.")
        if (chyba := proc_nejde_prepsat(z, r, rozhodci)):
            return self.chyba(400, chyba)
        # Oprava podepsané rozjížďky rozhodčím podpis zruší (níž).
        rusi_podpis = r["stavVysledku"] not in OTEVRENY

        # Kontrola revize jako v `Zapis.ProcNejdeUlozitRevizi`: kdo pošle
        # starší podobu sady, neprojde — uložení maže, co v sadě není.
        # Sada bez revize neprojde vůbec: není to „tak tedy bez kontroly",
        # protože sada odeslaná naslepo umí smazat opravu, o které klient
        # nevěděl.
        poslana = self.telo_zadosti_pamet().get("revize")
        if poslana is None:
            return self.chyba(
                400,
                "Zápis přišel bez revize, ze které vycházel, a tím se ukládat nedá — "
                "uložení maže lodě, které v sadě nejsou. Obnov stránku a ulož znovu.")
        if poslana != r.get("revize", 0):
            return self.chyba(
                409,
                "Rozjížďku mezitím uložil někdo jiný, takže tvoje sada vychází ze "
                "starších čísel. Tvůj zápis se nikam neztratil: otevři porovnání "
                "zápisů, podívej se, co se liší, a ulož znovu.")

        radky = []
        for radek in self.telo_zadosti_pamet().get("radky") or []:
            lod = LOD_PODLE_ID.get(radek.get("prihlaskaId"))
            if not lod:
                return self.chyba(400, f'Přihláška {radek.get("prihlaskaId")} do ročníku nepatří.')
            radky.append((lod, KAT[lod], radek.get("poradiVCili"), radek.get("kod"), radek.get("dojezdV")))
        if (chyba := proc_nejde_ulozit([r[:4] for r in radky])):
            return self.chyba(400, chyba)

        # Celá sada najednou, jako v API: co v zápisu není, výsledek nemá.
        # Čas u lodi, která výsledek už měla, zůstává — formulář ho nemění.
        # Cílová obrazovka posílá dojezd a ten se uloží i s časem od startu.
        puvodni = {v["lod"]: v for v in r["vysledky"]}
        r["vysledky"] = [{**puvodni.get(lod, {}), "lod": lod, "poradiVCili": poradi, "kod": kod,
                          **({"dojezdV": dojezd, "casSekundy": cas_od_startu(r.get("startV"), dojezd)}
                             if dojezd else {})}
                         for lod, _, poradi, kod, dojezd in radky if poradi is not None or kod]
        # Loď s výsledkem přijela, jako v API; vyloučená zůstává vyloučená.
        self.uloz_snimek(r, self.prihlaseny(), [
            {"prihlaskaId": PRIHLASKA_ID[lod], "poradiVCili": poradi, "kod": kod}
            for lod, _, poradi, kod, _ in radky if poradi is not None or kod])

        # Nová podoba sady — klient, který vyšel ze staré, už neprojde.
        r["revize"] = r.get("revize", 0) + 1
        if rusi_podpis:
            r["stavVysledku"] = "Navrzeno"

        for lod in (v["lod"] for v in r["vysledky"]):
            u = next((u for u in z["ucasti"] if u["lod"] == lod), None)
            if not u:
                z["ucasti"].append({"lod": lod, "kormidelnik": None, "posadka": None, "stav": "Potvrzena"})
            elif u["stav"] != "Vyloucena":
                u["stav"] = "Potvrzena"

        # Rozjížďka je dojetá, až má každá loď na vodě dojezd nebo kód —
        # opsané z `ZapisSprava.PrepocitejStav`. Počítají se jen lodě, které
        # jedou (`VEREJNE_UCASTI`); odhlášená ani nedostavená se nečeká.
        if r.get("stav") != "Zrusena":
            r["stav"] = stav_po_zapisu(z, r)

        return self.odpoved(zapis_dto(z, r))

    def prihlas_lod(self, zavod):
        z = self.zastavka(zavod)
        if not z:
            return None
        if (chyba := proc_nejde_prihlasit(z["stav"], z["druh"])):
            return self.chyba(400, chyba)

        vstup = self.telo_zadosti()
        if bool(vstup.get("prihlaskaId")) == bool(vstup.get("novaLod")):
            return self.chyba(400, "Přihlas buď loď z ročníku, nebo novou loď — jedno z toho.")

        if (pid := vstup.get("prihlaskaId")):
            lod = LOD_PODLE_ID.get(pid)
            if not lod:
                return self.chyba(400, f"Přihláška {pid} do ročníku nepatří.")
        else:
            n = vstup["novaLod"]
            nazev = (n.get("nazev") or "").strip()
            kategorie = (n.get("kategorie") or "").strip()
            if not nazev:
                return self.chyba(400, "Loď musí mít název.")
            if not kategorie:
                return self.chyba(400, "Vyber kategorii, ve které loď pojede.")
            if not (n.get("majitelJmeno") or "").strip() or not (n.get("majitelPrijmeni") or "").strip():
                return self.chyba(400, "Vyplň jméno i příjmení majitele. Ve výsledcích stojí vedle lodi.")
            if kategorie not in KAT_PORADI:
                return self.chyba(400, f"Kategorie {kategorie} v ročníku není.")

            lod = next((k for k, l in LODE.items() if l["nazev"] == nazev), None)
            if lod and lod in KAT and KAT[lod] != kategorie:
                return self.chyba(400, f"Loď {nazev} už v ročníku je, a to v kategorii {KAT[lod]}. "
                                       "Přihlas ji ze seznamu lodí ročníku.")

        u = next((u for u in z["ucasti"] if u["lod"] == lod), None) if lod else None

        # Pozdní přihláška do vyhlášené regaty se ptá — opsané
        # z `PrihlaskySprava.PrihlasAsync`. Ptá se jen na to, co počet
        # přihlášených opravdu zvýší, proto `PRIHLASENA`: vrátit loď
        # z „nedostavila se" nebo z vyloučení počet nemění.
        #
        # <b>Až tady, před každou změnou.</b> Odmítnutá přihláška nesmí
        # nechat v ročníku novou loď — v API se neuloží vůbec nic.
        if ((u is None or u["stav"] not in PRIHLASENA)
                and not vstup.get("potvrzeno")
                and any(r.get("publikovano") for r in z["rozjizdky"])):
            return self.chyba(
                409,
                "Výsledky téhle regaty jsou venku. Přidáním lodi se změní počet přihlášených, "
                "ze kterého se počítají body za kódy a za neúčast v seriálu — i lodím, "
                "které už mají výsledek vyhlášený.")

        if vstup.get("novaLod"):
            n = vstup["novaLod"]
            if not lod:
                # Nová loď i s majitelem, jako v API. Klíče jsou jen pro mock.
                lod = f"nova-{len(LODE) + 1}"
                osoba = f"osoba-nova-{len(OSOBY) + 1}"
                OSOBY[osoba] = {"klic": osoba, "jmeno": n["majitelJmeno"].strip(),
                                "prijmeni": n["majitelPrijmeni"].strip()}
                LODE[lod] = {"klic": lod, "nazev": nazev, "majitel": osoba,
                             "cisloPlachty": (n.get("cisloPlachty") or "").strip() or None,
                             "typ": (n.get("typ") or "").strip() or None}
            if lod not in KAT:
                D["prihlasky"].append({"lod": lod, "kategorie": kategorie})
                KAT[lod] = kategorie
                PRIHLASKA_ID[lod] = max(PRIHLASKA_ID.values()) + 1
                LOD_PODLE_ID[PRIHLASKA_ID[lod]] = lod

        # Souhlas se jen **přidává** a nevynucuje: tady ho pořadatel
        # zaznamenává za kapitána, ne dává za něj (nález R9, 28. 10. 2026).
        def zapis_souhlas(ucast):
            if vstup.get("souhlas") and not ucast.get("souhlasV"):
                ucast["souhlasV"] = _iso(_ted())
                ucast["souhlasVerze"] = 2

        # Přihlášení na místě (`PrihlaseniVstup.NaMiste`, 12. 12. 2026): loď
        # stojí u stolu, zapíše se rovnou jako na místě.
        def na_miste(ucast):
            if vstup.get("naMiste") and ucast["stav"] == "Prihlasena":
                ucast["stav"] = "Potvrzena"

        if u and u["stav"] in VEREJNE_UCASTI:
            zapis_souhlas(u)
            na_miste(u)
            return self.odpoved(lod_na_zastavce(z, lod))
        if u:
            u["stav"], u["duvod"] = "Prihlasena", None
            zapis_souhlas(u)
        else:
            u = {"lod": lod, "kormidelnik": None, "posadka": None, "stav": "Prihlasena"}
            zapis_souhlas(u)
            z["ucasti"].append(u)
        na_miste(u)
        return self.odpoved(lod_na_zastavce(z, lod), 201)

    def prepni_lod(self, zavod, prihlaska):
        z = self.zastavka(zavod)
        if not z:
            return None
        if (chyba := proc_nejde_prihlasit(z["stav"], z["druh"])):
            return self.chyba(400, chyba)

        lod = LOD_PODLE_ID.get(prihlaska)
        u = next((u for u in z["ucasti"] if u["lod"] == lod), None) if lod else None
        if not u:
            return self.send_error(404)

        telo = self.telo_zadosti()
        na, duvod = telo.get("stav"), (telo.get("duvod") or "").strip()

        # Pořadatel vede přihlášky, rozhodčí vylučuje — opsané z `Prihlasky.cs`.
        # Vrátit loď zpátky z vyloučení je taky rozhodnutí o vyloučení, proto
        # se role posuzuje z obou stavů, ne jen z cílového.
        if "Vyloucena" in (u["stav"], na):
            kdo = "Rozhodci"
            if not smi_ted("Rozhodci"):
                return self.chyba(403, "O vyloučení ze závodu rozhoduje rozhodčí.")
        else:
            kdo = "Poradatel"
            if not smi_ted("Organizator", z["slug"]):
                return self.chyba(403, "Přihlášky vede pořadatel. Rozhodčí jen vylučuje.")

        if (chyba := proc_nejde_prepnout(u["stav"], na, ma_vysledky(z, lod), kdo)):
            return self.chyba(400, chyba)
        if na in S_DUVODEM and not duvod:
            return self.chyba(400, "Napiš důvod.")
        from datetime import datetime, timezone
        u.setdefault("historie", []).append(
            {"ze": u["stav"], "na": na, "kdo": self.prihlaseny()["zobrazovane"],
             "duvod": duvod or None, "rozhodci": kdo == "Rozhodci",
             "kdy": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")})
        u["stav"], u["duvod"] = na, duvod or None
        return self.odpoved(lod_na_zastavce(z, lod))

    def znak(self, zavod, prihlaska):
        """Poznávací znak lodi na regatě, jako `ZapisSprava.ZnakAsync`."""
        z = self.zastavka(zavod)
        if not z:
            return None
        lod = LOD_PODLE_ID.get(prihlaska)
        u = next((u for u in z["ucasti"] if u["lod"] == lod), None) if lod else None
        if not u or u["stav"] not in VEREJNE_UCASTI:
            return self.chyba(400, "Loď na regatu přihlášená není. Přihlas ji, nebo jí rovnou zapiš dojezd.")
        znak = (self.telo_zadosti().get("znak") or "").strip()
        if len(znak) > 60:
            return self.chyba(400, "Poznávací znak má nejvýš 60 znaků, ať se vejde na tlačítko.")
        u["poznavaciZnak"] = znak or None
        self.send_response(204)
        self.end_headers()
        return None

    def uloz_snimek(self, r, kdo, radky):
        """Snímek zápisu jednoho zapisovatele, jako `ZapisSprava.SnimekAsync`."""
        from datetime import datetime, timezone
        navrhy = r.setdefault("navrhy", [])
        # <b>Ruční snímek je jiný než ten z papíru</b>, i když patří témuž
        # účtu — na serveru je `ZPapiru` součástí unikátního klíče. Bez
        # téhle podmínky by uložení zápisu přepsalo snímek z fotky celou
        # sadou a v porovnání by nebylo co porovnávat (zjištěno zkouškou
        # na mocku 20. 11. 2026).
        navrh = next((n for n in navrhy
                      if n["uzivatelId"] == kdo["id"] and not n.get("zPapiru")), None)
        if not navrh:
            navrh = {"uzivatelId": kdo["id"], "kdo": kdo["zobrazovane"], "zPapiru": False}
            navrhy.append(navrh)
        navrh["zapsanoV"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        navrh["radky"] = radky
        navrh.setdefault("zPapiru", False)

    def snimek_z_papiru(self, zavod, cislo):
        """
        Snímek přečtený z fotky papíru — `ZapisSprava.ZPapiruAsync`.

        Výsledky rozjížďky nemění: je to třetí zapisovatel vedle dvou
        lidských. Drží se k dvojici rozjížďka × vkladatel **zvlášť** od
        jeho ručního, takže si navzájem nepřepíšou; na serveru je to
        `ZPapiru` v unikátním klíči.
        """
        from datetime import datetime, timezone
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if not (kdo := self.prihlaseny()):
            return self.send_error(401)
        if not smi_ted("Organizator", z["slug"]):
            return self.send_error(403)
        # Zamčený zápis snímek nepřijme: je to doklad k číslům, která se
        # ještě mění. Táž podmínka jako u `pouzij_navrh`.
        if (chyba := proc_nejde_prepsat(z, r)):
            return self.chyba(400, chyba)

        telo = self.telo_zadosti() or {}
        radky = [x for x in telo.get("radky", [])
                 if x.get("poradiVCili") is not None or x.get("kod") is not None]
        if any(x["prihlaskaId"] not in LOD_PODLE_ID for x in radky):
            return self.chyba(400, "Snímek nese loď, která v tomhle ročníku není přihlášená.")

        navrhy = r.setdefault("navrhy", [])
        navrh = next((n for n in navrhy
                      if n["uzivatelId"] == kdo["id"] and n.get("zPapiru")), None)
        if not navrh:
            navrh = {"uzivatelId": kdo["id"], "kdo": kdo["zobrazovane"], "zPapiru": True}
            navrhy.append(navrh)
        navrh["zapsanoV"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        navrh["radky"] = radky
        navrh["neprecteno"] = list(telo.get("neprecteno") or [])
        return self.navrhy(zavod, cislo)

    def navrhy(self, zavod, cislo):
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        return self.odpoved({
            "zavod": z["slug"], "zavodNazev": z["nazev"], "cislo": r["cislo"],
            "navrhy": [{
                "uzivatelId": n["uzivatelId"], "kdo": n["kdo"], "zapsanoV": n["zapsanoV"],
                # „Můj" znamená „tohle jsem zapsal já", a to o snímku
                # z papíru neplatí ani pro toho, kdo ho vložil.
                "muj": not n.get("zPapiru") and n["uzivatelId"] == self.prihlaseny()["id"],
                "zPapiru": bool(n.get("zPapiru")),
                "neprecteno": n.get("neprecteno") or [],
                "radky": [{**radek,
                           "lod": nazvy(LOD_PODLE_ID[radek["prihlaskaId"]]),
                           "kategorie": KAT[LOD_PODLE_ID[radek["prihlaskaId"]]]}
                          for radek in sorted(n["radky"],
                                              key=lambda x: x.get("poradiVCili") or 10 ** 6)],
            } for n in sorted(r.get("navrhy", []), key=lambda n: n["zapsanoV"], reverse=True)]})

    def pouzij_navrh(self, zavod, cislo, autor):
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        navrh = next((n for n in r.get("navrhy", []) if n["uzivatelId"] == autor), None)
        if not navrh:
            return self.send_error(404)
        if (chyba := proc_nejde_prepsat(z, r)):
            return self.chyba(400, chyba)

        puvodni = {v["lod"]: v for v in r["vysledky"]}
        r["vysledky"] = [{**puvodni.get(LOD_PODLE_ID[x["prihlaskaId"]], {}),
                          "lod": LOD_PODLE_ID[x["prihlaskaId"]],
                          "poradiVCili": x.get("poradiVCili"), "kod": x.get("kod")}
                         for x in navrh["radky"]]
        self.uloz_snimek(r, self.prihlaseny(), navrh["radky"])
        return self.odpoved(zapis_dto(z, r))

    def odstartuj(self, zavod, cislo):
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if (chyba := proc_nejde_prepsat(z, r)):
            return self.chyba(400, chyba)

        # <b>Velitelský čas</b> (nález R19, 28. 10. 2026): start zapsaný
        # hlavním startérem nesmí přepsat nikdo jiný. Opsané z `Veleni`.
        velitel = velitel_ted(z["slug"])
        ja = self.prihlaseny()
        if (velitel and ja and velitel["id"] != ja["id"] and r.get("startOdVelitele")):
            return self.chyba(400, "Velitelský čas drží hlavní startér. "
                                   "Chceš-li startovat, převezmi velení.")

        from datetime import datetime, timezone
        r["startV"] = self.telo_zadosti().get("startV") or \
            datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        r["startOdVelitele"] = bool(velitel and ja and velitel["id"] == ja["id"])
        # <b>Čas v budoucnu je plánovaný start a rozjížďku nerozjede</b>
        # (nález K6 oponentury rozhodčího, 28. 10. 2026) — opsané z
        # `ZapisSprava.StartAsync`. U běžící rozjížďky se čas jen přepíše:
        # tam je oprava dopředu „klepl jsem pozdě", ne „dnes nestartujeme".
        planovany = r.get("stav") == "Planovana" and not odstartovala(r["startV"])
        # Nový start je opakování startu: zastavený čas se zruší, jinak by
        # rozjížďka vypadala jako dojetá, zatímco se zrovna rozjela znovu.
        r["konecV"] = None
        if not planovany and r.get("stav") != "Zrusena":
            r["stav"] = "Probiha"
        # Časy dojetých se přepočítají k novému startu, jako v API.
        for v in r["vysledky"]:
            if v.get("dojezdV"):
                v["casSekundy"] = cas_od_startu(r["startV"], v["dojezdV"])
        return self.odpoved(zapis_dto(z, r))

    def prevezmi_veleni(self, zavod):
        """
        Převzetí velení startu — opsané z `VeleniSprava.PrevezmiAsync`
        (nález R19, rozhodnuto 28. 10. 2026). Slave požádá, server udělí;
        po převzetí zůstane doklad, kdo a kdy.
        """
        z = self.zastavka(zavod)
        if not z:
            return None

        ja = self.prihlaseny()
        stavajici = velitel_ted(z["slug"])
        if stavajici and stavajici["id"] == ja["id"]:
            return self.chyba(400, "Velení už máš.")

        ted = _iso(_ted())
        if stavajici:
            stavajici["doV"] = ted
            stavajici["prevzal"] = ja["zobrazovane"]
        VELITELE.setdefault(z["slug"], []).append(
            {"id": ja["id"], "jmeno": ja["zobrazovane"], "odV": ted,
             "doV": None, "prevzal": None})
        return self.odpoved(veleni_dto(z["slug"], ja))

    def procedura(self, zavod, cislo):
        """
        Startovní procedura a její přerušení — opsané z
        `ZapisSprava.ProceduraAsync` a `Procedura` (nálezy R5 a R12,
        28. 10. 2026). Pravda o pravidlech je v API.
        """
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if (chyba := proc_nejde_prepsat(z, r)):
            return self.chyba(400, chyba)

        druh = (self.telo_zadosti() or {}).get("druh")
        if druh not in ("Spustit", "Odlozit", "Odvolat", "OpakovacDolu"):
            return self.chyba(400, "Neznámý úkon procedury.")

        stav = r.get("stav")
        opakovac = r.get("opakovacOd")
        if stav == "Zrusena":
            return self.chyba(400, "Rozjížďka je zrušená, takže se nestartuje. "
                                   "Vrať ji do hry.")
        if stav == "Dokoncena":
            return self.chyba(400, "Rozjížďka je dojetá. Nový start je opakování "
                                   "startu — pusť nejdřív časomíru znovu.")
        # Dokud visí první opakovač, nic jiného se nestartuje: nový start
        # se počítá od jeho svěšení (ZPJ 29.2).
        if opakovac and druh != "OpakovacDolu":
            return self.chyba(400, "Visí první opakovač. Nejdřív ho svěs — od toho "
                                   "okamžiku běží minuta do vyzývacího znamení (ZPJ 29.2).")
        if druh == "OpakovacDolu" and stav == "Planovana" and not opakovac:
            return self.chyba(400, "Žádný opakovač nevisí, takže není co svěsit. Nový "
                                   "start odvolané rozjížďky začíná všeobecným odvoláním.")
        if druh == "Spustit" and stav == "Probiha":
            return self.chyba(400, "Rozjížďka už jede. Na nový start je všeobecné odvolání.")
        # Totéž během odpočtu (`Procedura.BeziOdpocet`, požadavek 8a,
        # 9. 12. 2026): odpočet nechává rozjížďku plánovanou a druhé
        # spuštění by start posunulo.
        if druh == "Spustit" and stav == "Planovana" and r.get("startV"):
            from datetime import datetime, timedelta
            start = datetime.fromisoformat(r["startV"].replace("Z", "+00:00"))
            if start - timedelta(minutes=z.get("delkaProceduryMin", 5)) <= _ted() < start:
                return self.chyba(400, "Startovní procedura už běží. Druhé spuštění by posunulo "
                                       "start lodím, které podle odpočtu najíždějí. Chceš-li "
                                       "jiný čas, start odlož.")
        if druh == "Odlozit" and stav == "Probiha":
            return self.chyba(400, "Rozjížďka už odstartovala, takže se neodkládá "
                                   "(ZPJ 27.3 platí před startem). Po startu je na to "
                                   "všeobecné odvolání.")
        if druh == "Odlozit" and not r.get("startV"):
            return self.chyba(400, "Rozjížďka nemá nastavený čas startu, takže není co odložit.")
        if druh == "Odvolat" and stav == "Planovana":
            return self.chyba(400, "Rozjížďka ještě nestartovala, takže není co odvolat "
                                   "(ZPJ 29.2 platí po startu). Před startem se odkládá.")

        from datetime import timedelta
        delka = z.get("delkaProceduryMin", 5)
        if druh == "Spustit":
            r["startV"] = _iso(_ted() + timedelta(minutes=delka))
        elif druh == "OpakovacDolu":
            # ZPJ 29.2: minuta po **svěšení** opakovače, pak celá procedura.
            r["startV"] = _iso(_ted() + timedelta(minutes=1 + delka))
            # Svěšení, které dohnalo neodeslané odvolání — appka drží
            # jediný čekající úkon, takže ve výpadku dojde jen to druhé.
            if stav == "Probiha":
                r["opakovanychStartu"] = r.get("opakovanychStartu", 0) + 1
        else:
            # Odklad (ZPJ 27.3) i odvolání (29.2) nechávají rozjížďku bez
            # času: u odkladu je volný, u odvolání vznikne až svěšením.
            r["startV"] = None
            if druh == "Odvolat":
                r["opakovanychStartu"] = r.get("opakovanychStartu", 0) + 1

        # Opakovač vyvěsí odvolání a svěsí ho kterýkoliv další úkon.
        r["opakovacOd"] = _iso(_ted()) if druh == "Odvolat" else None

        r["stav"] = "Planovana"
        r["konecV"] = None
        # Nový čas vzešel z pravidla, ne z velitelových hodin.
        r["startOdVelitele"] = False
        for v in r["vysledky"]:
            if v.get("dojezdV"):
                v["casSekundy"] = cas_od_startu(r["startV"], v["dojezdV"])
        return self.odpoved(zapis_dto(z, r))

    def navrh_ukonceni(self, zavod, cislo):
        """Praporek pomocníka — opsané z `NavrhUkonceniSprava.ProvedAsync`."""
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        ukon, ja, n = (self.telo_zadosti() or {}).get("ukon"), KDO_JSEM[0], r.get("navrhUkonceni")
        ceka = n and not n["zatimNe"]
        if ukon == "Navrhnout":
            if r.get("konecV"):
                return self.chyba(400, "Rozjížďka už je ukončená.")
            if not r.get("startV"):
                return self.chyba(400, "Rozjížďka není odstartovaná, takže není co ukončit.")
            if not ceka:
                r["navrhUkonceni"] = {"id": ja["id"], "kdo": ja["zobrazovane"],
                                      "navrzenoV": _iso(_ted()), "zatimNe": None}
        elif ukon == "VzitZpet":
            if n and n["id"] == ja["id"]:
                r["navrhUkonceni"] = None
        elif not ukonceni_dto(z, r)["smiUkoncit"]:
            return self.chyba(400, JEN_NAVRH)
        elif ceka:
            n["zatimNe"] = ja["zobrazovane"]
        return self.odpoved(ukonceni_dto(z, r))

    def konec_rozjizdky(self, zavod, cislo):
        """Zastaví časomíru, nebo ji pustí znovu — opsané z `ZapisSprava.KonecAsync`."""
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None
        if not ukonceni_dto(z, r)["smiUkoncit"]:
            return self.chyba(400, JEN_NAVRH)
        if (chyba := proc_nejde_prepsat(z, r)):
            return self.chyba(400, chyba)

        from datetime import datetime, timezone
        v = self.telo_zadosti() or {}
        if v.get("pustit") is True:
            r["konecV"] = None
        else:
            if not r.get("startV"):
                return self.chyba(400, "Rozjížďka není odstartovaná, takže není co zastavit.")
            konec = v.get("konecV") or \
                datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
            # Časy, ne texty: start v mocku nese +01:00, konec Z.
            if datetime.fromisoformat(konec.replace("Z", "+00:00")) < \
                    datetime.fromisoformat(r["startV"].replace("Z", "+00:00")):
                return self.chyba(400, "Konec vychází před startem. "
                                       "Oprav čas startu, nebo konce.")
            r["konecV"] = konec
            r["navrhUkonceni"] = None

        r["stav"] = stav_po_zapisu(z, r)
        return self.odpoved(zapis_dto(z, r))

    def jedeme_do_pristavu(self, zavod):
        """Konec závodního dne z vody. Pravidla v `ukonci_den_regaty`."""
        z = self.zastavka(zavod)
        if not z:
            return None
        dto, chyba = ukonci_den_regaty(z, self.telo_zadosti() or {})
        # Odmítnutí je 400, ne 409: fronta v appce bere čtyřistovku jako
        # větu pravidla, kterou opakování nespraví (`KonecDneEndpoints`).
        return self.chyba(400, chyba) if chyba else self.odpoved(dto)

    def vrat_jedeme_do_pristavu(self, zavod):
        """Vrácení konce dne. Pravidla ve `vrat_konec_dne_regaty`."""
        z = self.zastavka(zavod)
        if not z:
            return None
        dto, chyba = vrat_konec_dne_regaty(z)
        return self.chyba(400, chyba) if chyba else self.odpoved(dto)

    def orientacni_start(self, zavod, cislo):
        """Orientační čas startu. Jako `VysledkySprava.OrientacniStartAsync`:
        jen dokud rozjížďka nemá start."""
        z = self.zastavka(zavod)
        r = next((x for x in (z or {}).get("rozjizdky", []) if x["cislo"] == cislo), None)
        if not r:
            return None
        if r["stav"] != "Planovana" or r.get("startV"):
            return self.chyba(400, "Rozjížďka už nečeká na start. Orientační čas se říká jen předem, "
                                   "teď platí skutečný start.")
        r["orientacniStartV"] = self.telo_zadosti().get("orientacniStartV")
        return self.odpoved(rozjizdka_radek(r, zavod))

    def pridej_rozjizdku(self, zavod):
        z = self.zastavka(zavod)
        if not z:
            return None
        if (chyba := proc_nejde_na_zavod(z["stav"], z["druh"])):
            return self.chyba(400, chyba)
        if uznana(z):
            return self.chyba(400, RECIT_UZNANI)

        # Nová rozjížďka je návrh a venku není — stejně jako v API.
        nova = {"cislo": max((r["cislo"] for r in z["rozjizdky"]), default=0) + 1,
                "startV": None, "konecV": None, "stav": "Planovana",
                "doSerie": (telo := self.telo_zadosti()).get("doSerie", True) is not False,
                "orientacniStartV": telo.get("orientacniStartV"),
                "stavVysledku": "Navrzeno", "publikovano": False, "vysledky": []}
        z["rozjizdky"].append(nova)
        return self.odpoved(rozjizdka_radek(nova, zavod), 201)

    def vlastnik_obrazku(self, druh, klic):
        if druh == "clanky":
            return next((c for c in SPRAVA_CLANKY if c["slug"] == klic), None)
        return PORADATELE.get(klic)

    def nahrana_fotka(self):
        """Pole formuláře a data souboru, nebo (None, None) s odeslanou chybou.

        Společné pro obrázek článku i pro fotku papírového zápisu; kontroly
        souboru jsou tytéž jako `Nahravani.ProcNejde` v API."""
        delka = int(self.headers.get("Content-Length", "0") or 0)
        zprava = BytesParser(policy=HTTP).parsebytes(
            b"Content-Type: " + self.headers["Content-Type"].encode() + b"\r\n\r\n"
            + self.rfile.read(delka))
        pole = {c.get_param("name", header="content-disposition"): c for c in zprava.iter_parts()}

        soubor = pole.get("soubor")
        data = soubor.get_payload(decode=True) if soubor else b""
        if not data:
            self.chyba(400, "Vyber soubor s fotkou.")
            return None, None
        if len(data) > 15 * 1024 * 1024:
            self.chyba(400, "Fotka může mít nejvýš 15 MB.")
            return None, None
        if soubor.get_content_type() not in ("image/jpeg", "image/png", "image/webp"):
            self.chyba(400, "Soubor se nedá přečíst jako fotka. Nahraj JPEG, PNG nebo WebP.")
            return None, None

        return pole, (data, soubor.get_content_type())

    def nahrany_soubor(self):
        """Pole formuláře a (data, jméno) směrnice, nebo (None, None) s odeslanou
        chybou. Kontroly jsou tytéž jako `Vyveseni.ProcNejde` a `JePdf` v API —
        včetně toho, že o PDF rozhoduje **obsah**, ne koncovka."""
        delka = int(self.headers.get("Content-Length", "0") or 0)
        zprava = BytesParser(policy=HTTP).parsebytes(
            b"Content-Type: " + self.headers["Content-Type"].encode() + b"\r\n\r\n"
            + self.rfile.read(delka))
        pole = {c.get_param("name", header="content-disposition"): c for c in zprava.iter_parts()}

        soubor = pole.get("soubor")
        data = soubor.get_payload(decode=True) if soubor else b""
        nazev = (soubor.get_filename() or "").strip() if soubor else ""
        if not data:
            self.chyba(400, "Vyber soubor se směrnicí.")
            return None, None
        if len(data) > 20 * 1024 * 1024:
            self.chyba(400, "Směrnice může mít nejvýš 20 MB.")
            return None, None
        if not nazev:
            self.chyba(400, "Soubor nemá jméno.")
            return None, None
        if len(nazev) > 200:
            self.chyba(400, "Jméno souboru má nejvýš 200 znaků.")
            return None, None
        if not data.startswith(b"%PDF-"):
            self.chyba(400, "Směrnice musí být PDF. Word nebo sken ulož jako PDF a nahraj znovu.")
            return None, None

        return pole, (data, nazev)

    def uloz_fotku(self, vlastnik, klic, data, typ, autor, popis):
        """Uloží fotku vlastníkovi a starou zahodí i ze „soubory"."""
        if vlastnik.get(klic):
            FOTKY.pop(vlastnik[klic]["id"], None)
        id = uuid.uuid4().hex
        FOTKY[id] = (data, typ)
        adresa = f"http://127.0.0.1:{PORT}/fake-foto/{id}"
        vlastnik[klic] = {"id": id, "nahled": adresa, "velky": adresa, "sirka": 1600,
                          "vyska": 1067, "autor": autor, "popis": popis}
        return {k: v for k, v in vlastnik[klic].items() if k != "id"}

    def nahraj_papir(self, zavod, cislo):
        """Fotka papírového zápisu. Autora doplní API, souhlas se neptá."""
        z, r = self.rozjizdka(zavod, cislo)
        if not r:
            return None

        pole, fotka = self.nahrana_fotka()
        if not fotka:
            return None

        return self.odpoved(self.uloz_fotku(
            r, "papir", *fotka, self.prihlaseny()["zobrazovane"],
            f"Papírový zápis {cislo}. rozjížďky"))

    def nahraj_obrazek(self, druh, klic):
        """Stejné kontroly jako `Nahravani.ProcNejde` v API."""
        if not self.headers.get("authorization"):
            return self.send_error(401)
        vlastnik = self.vlastnik_obrazku(druh, klic)
        if not vlastnik:
            return self.send_error(404)

        pole, fotka = self.nahrana_fotka()
        if not fotka:
            return None

        # Části bez charsetu by e-mailový parser četl jako ASCII; formulář je UTF-8.
        text = lambda k: (pole[k].get_payload(decode=True).decode("utf-8").strip() if k in pole else "")
        if not text("autor"):
            return self.chyba(400, "Napiš, kdo fotku fotil. Na webu se pod ní ukáže.")
        if text("souhlas") != "true":
            return self.chyba(400, "Potvrď, že autor souhlasí se zveřejněním fotky na webu.")

        # Dřív si tahle větev skládala fotku sama a sahala přitom na `data`
        # a `soubor`, které v jejím rozsahu nejsou — spadlo by to na
        # NameError. `uloz_fotku` dělá totéž a dělá to na jednom místě.
        return self.odpoved(self.uloz_fotku(
            vlastnik, "obrazek", *fotka, text("autor"), text("popis") or None))

    def nahraj_do_tela(self, slug):
        """Obrázek do těla článku. Na rozdíl od hlavního nic nenahrazuje —
        v textu jich může být víc, takže se jen přidá do seznamu."""
        if not self.headers.get("authorization"):
            return self.send_error(401)

        pole, fotka = self.nahrana_fotka()
        if not fotka:
            return None

        text = lambda k: (pole[k].get_payload(decode=True).decode("utf-8").strip() if k in pole else "")
        if not text("autor"):
            return self.chyba(400, "Napiš, kdo fotku fotil. Na webu se pod ní ukáže.")
        if text("souhlas") != "true":
            return self.chyba(400, "Potvrď, že autor souhlasí se zveřejněním fotky na webu.")

        data, typ = fotka
        id = uuid.uuid4().hex
        FOTKY[id] = (data, typ)
        adresa = f"http://127.0.0.1:{PORT}/fake-foto/{id}"
        obrazek = {"nahled": adresa, "velky": adresa, "sirka": 1600, "vyska": 1067,
                   "autor": text("autor"), "popis": text("popis") or None}
        OBRAZKY_V_TELE.setdefault(slug, []).insert(0, obrazek)
        return self.odpoved(obrazek)

    def uloz_poradatele(self, slug):
        if not self.headers.get("authorization"):
            return self.send_error(401)
        p = PORADATELE.get(slug)
        if not p or not poradatel_sprava(p)["zastavky"]:
            return self.send_error(404)

        v = self.telo_zadosti()
        web, chyba = proc_nejde_medailonek(v)
        if chyba:
            return self.chyba(400, chyba)

        nazev = v["nazev"].strip()
        novy = bez_diakritiky_slug(nazev)[:80].rstrip("-")
        if novy != slug and novy in PORADATELE:
            return self.chyba(400, f"Pořadatel se jménem „{nazev}“ už existuje. "
                                   "Zastávku mu přiřaď v kalendáři.")

        # Přejmenování přepíše text na zastávkách a slug jde se jménem — jako v API.
        zastavky = [z for z in D["zavody"] if poradatel_zastavky(z) is p]
        text = lambda k: (v.get(k) or "").strip() or None
        p.update({"slug": novy, "nazev": nazev, "web": web, "popis": text("popis"),
                  "email": text("email"), "telefon": text("telefon"),
                  "kontaktniOsoba": text("kontaktniOsoba"), "adresa": text("adresa"),
                  "sirka": v.get("sirka"), "delka": v.get("delka")})
        del PORADATELE[slug]
        PORADATELE[novy] = p
        for z in zastavky:
            z["poradatel"] = nazev
        return self.odpoved(poradatel_sprava(p))

    def zaloz_zastavku(self):
        if not self.headers.get("authorization"):
            return self.send_error(401)

        vstup = self.telo_zadosti()
        hodnoty, chyba = zastavka_ze_vstupu(vstup)
        if chyba:
            return self.chyba(400, chyba)

        # Sloupec zastávky má 80 znaků, kdežto článek 120.
        slug = bez_diakritiky_slug(hodnoty["nazev"])[:80].rstrip("-")
        if any(z["slug"] == slug for z in D["zavody"]):
            return self.chyba(400, f"Zastávka s adresou \u201e{slug}\u201c už v ročníku je. "
                                   "Změň název.")

        # Nová zastávka je vždycky plánovaná a nepublikovaná — stejně jako v API.
        nova = {"pocetSkrtu": 0, "koeficientDoSerie": 1.0, "posunDoSerie": 0,
                **hodnoty, "slug": slug, "stav": "Planovany", "publikovano": False,
                "puvodniDatum": None, "poradi": 0,
                "ucasti": [], "rozjizdky": [], "druh": vstup.get("druh") or "Pohar"}
        D["zavody"].append(nova)
        prerad_kalendar()
        return self.odpoved(zastavka_radek(nova), 201)

    def uprav_zastavku(self, slug):
        z = self.zastavka(slug)
        if not z:
            return None

        hodnoty, chyba = zastavka_ze_vstupu(self.telo_zadosti())
        if chyba:
            return self.chyba(400, chyba)

        # Přesun není stav, zůstává po něm jen původní datum — a u plánované
        # zastávky se nepamatuje vůbec: předběžný kalendář je návrh.
        if hodnoty["datum"] != z["datum"] and z["stav"] != "Planovany":
            z["puvodniDatum"] = z.get("puvodniDatum") or z["datum"]

        z.update(hodnoty)
        prerad_kalendar()
        return self.odpoved(zastavka_radek(z))

    def uloz_vypsani(self, slug):
        """Kolonky vypsání; prázdné maže (`KalendarSprava.VypsaniAsync`)."""
        z = self.zastavka(slug)
        if not z:
            return None
        if not (smi_ted("Rozhodci") or smi_ted("Organizator", slug)):
            return self.send_error(403)
        telo = self.telo_zadosti()
        pocet = telo.get("pocetRozjizdek")
        if pocet is not None and not 1 <= pocet <= 30:
            return self.chyba(400, "Počet rozjížděk je od 1 do 30, nebo nech pole prázdné.")
        stary = orientacni_start(z)
        z.update({k: telo.get(k) for k in KOLONKY_VYPSANI})
        z["delkaProceduryMin"] = telo.get("delkaProceduryMin") or 5
        for r in z["rozjizdky"]:
            if (r["cislo"] == 1 and r["stav"] == "Planovana" and not r.get("startV")
                    and r.get("orientacniStartV") == stary):
                r["orientacniStartV"] = orientacni_start(z)
        zaloz_prvni_rozjizdku(z)
        return self.odpoved(zastavka_radek(z))

    def prepni_protesty(self, slug):
        """Zapne, nebo vypne protesty (`KalendarEndpoints.ProtestyAsync`)."""
        z = self.zastavka(slug)
        if not z:
            return None
        if not (smi_ted("Rozhodci") or smi_ted("Organizator", slug)):
            return self.chyba(403, "Protesty přepíná pořadatel té regaty, rozhodčí nebo správce.")
        z["protestyVypnute"] = not bool(self.telo_zadosti().get("zapnute"))
        return self.odpoved(zastavka_radek(z))

    def nastav_tym(self, slug):
        """Dva přepínače pořadatelského týmu (`KalendarEndpoints.PoradatelskyTymAsync`)."""
        z = self.zastavka(slug)
        if not z:
            return None
        if not smi_ted("Rozhodci", slug):
            return self.send_error(403)
        telo = self.telo_zadosti()
        sam = bool(telo.get("zvladneSam"))
        z["poradatelZapisujeVysledky"] = sam
        z["poradatelUznava"] = sam and bool(telo.get("smiUznat"))
        return self.odpoved(zastavka_radek(z))

    def prepni_stav_zastavky(self, slug):
        z = self.zastavka(slug)
        if not z:
            return None

        na = self.telo_zadosti().get("stav")
        if (chyba := proc_nejde(z["stav"], na, v_poharu(z))):
            return self.chyba(400, chyba)

        # <b>Vypsat a odjet patří pořadateli té regaty</b>, zbytek řady
        # rozhodčímu (`Kalendar.KdoSmi`). Brána pouští celou kalendářní
        # cestu na rozhodčího, takže bez tohohle řádku mock dovolil
        # rozhodčímu vypsat regatu, ke které pořadatelem není — a obrazovka
        # mu to přitom správně nenabídla (`mozneStavy`). Audit obsazení,
        # 26. 10. 2026.
        smi = smi_ted("Organizator" if na in ("Vypsany", "Odjety") else "Rozhodci", z["slug"])
        # Zrušit smí navíc pořadatel té regaty (`Kalendar.SmiIPoradatel`,
        # Filip 10. 12. 2026).
        if not smi and not (na == "Zruseny" and smi_ted("Organizator", z["slug"])):
            return self.send_error(403)

        z["stav"] = na
        zaloz_prvni_rozjizdku(z)
        return self.odpoved(zastavka_radek(z))

    def publikuj_zastavku(self, slug):
        z = self.zastavka(slug)
        if not z:
            return None

        # Správce ročníku, ne rozhodčí (`KalendarEndpoints.PublikaceAsync`).
        if not smi_ted("Spravce"):
            return self.send_error(403)

        z["publikovano"] = bool(self.telo_zadosti().get("publikovano"))
        return self.odpoved(zastavka_radek(z))

    def zaloz_clanek(self, seznam=None):
        seznam = SPRAVA_CLANKY if seznam is None else seznam
        if not self.headers.get("authorization"):
            return self.send_error(401)

        vstup = self.telo_zadosti()
        titulek = (vstup.get("titulek") or "").strip()
        if not titulek:
            return self.chyba(400, "Článek musí mít titulek.")
        if not (vstup.get("telo") or "").strip():
            return self.chyba(400, "Článek musí mít text.")

        slug = bez_diakritiky_slug(titulek)
        if not slug:
            return self.chyba(400, "Z titulku nejde udělat adresa. "
                                   "Napiš do něj aspoň jedno písmeno nebo číslici.")
        if any(c["slug"] == slug for c in seznam):
            return self.chyba(400, f"Článek s adresou „{slug}“ už je. Změň titulek.")

        # Nový článek je vždycky koncept — stejně jako v API.
        novy = {"slug": slug, "titulek": titulek, "telo": vstup.get("telo"),
                "format": vstup.get("format") or "Text",
                "perex": vstup.get("perex"), "autor": vstup.get("autor"),
                "zavod": vstup.get("zavod"), "stav": "Draft",
                "publikovanoV": "2026-09-11T12:00:00+00:00"}
        seznam.insert(0, novy)
        return self.odpoved(clanek_radek(novy), 201)

    def prepni_stav(self, slug, seznam=None):
        seznam = SPRAVA_CLANKY if seznam is None else seznam
        if not self.headers.get("authorization"):
            return self.send_error(401)

        c = next((c for c in seznam if c["slug"] == slug), None)
        if not c:
            return self.send_error(404)

        na = self.telo_zadosti().get("stav")
        if c["stav"] == "Smazano" and na == "Publikovano":
            return self.chyba(400, "Smazaný článek se nejdřív vrátí jako koncept, "
                                   "teprve pak se publikuje.")

        c["stav"] = na
        return self.odpoved(clanek_radek(c))

    def do_DELETE(self):
        if self.token_nesedi() or self.prava_nesedi():
            return None
        if (m := re.match(r'^/ja/klice/(\d+)$', urlparse(self.path).path)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            if KLICE_UCTU.pop(int(m.group(1)), None) is None:
                return self.send_error(404)
            self.send_response(204)
            self.end_headers()
            return None
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)'
                r'/nahravky/([0-9a-f]+)$', urlparse(self.path).path)):
            return self.hlas_smaz(m.group(1), m.group(2))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/trat/prvky/(\d+)$', urlparse(self.path).path)):
            return self.prvek_smaz(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/ukony/(\d+)$', urlparse(self.path).path)):
            return self.ukon_odvolej(m.group(1), int(m.group(2)), int(m.group(3)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/trat/(\d+)/zkraceni$', urlparse(self.path).path)):
            return self.trat_zrus_zkraceni(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/trat/(\d+)/rozjizdka$', urlparse(self.path).path)):
            return self.trat_odvaz(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/trat/(\d+)$', urlparse(self.path).path)):
            return self.trat_zahod(m.group(1), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/lode/posadka/(\d+)$', urlparse(self.path).path)):
            cid = int(m.group(2))
            for z in D["zavody"]:
                for u in z["ucasti"] if z["slug"] == m.group(1) else []:
                    if any(c["id"] == cid for c in u.get("clenove", [])):
                        u["clenove"] = [c for c in u["clenove"] if c["id"] != cid]
                        self.send_response(204)
                        self.end_headers()
                        return None
            return self.send_error(404)
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                          r'/klice/(\d+)$', urlparse(self.path).path)):
            k = klic_regaty(m.group(1), int(m.group(2)))
            if not k:
                return self.send_error(404)
            k["odebran"] = True
            k["sleduje"] = False
            self.send_response(204)
            self.end_headers()
            return None
        if (m := re.match(r'^/ja/lode/(\d+)/klice/(\d+)$', urlparse(self.path).path)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.odeber_klic(int(m.group(1)), int(m.group(2)))
        if (m := re.match(r'^/ja/lode/(\d+)/pripojeni/(\d+)$', urlparse(self.path).path)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.odeber_pripojeni(int(m.group(1)), int(m.group(2)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/prihlasky/(\d+)$',
                          urlparse(self.path).path)):
            return self.vyndej_prihlasku_rocniku(int(m.group(1)))
        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)/vazby/(\d+)$',
                          urlparse(self.path).path)):
            return self.odeber_vazbu(int(m.group(1)), int(m.group(2)))

        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)/fotky/([0-9a-f-]+)$',
                urlparse(self.path).path)):
            return self.odeber_fotku_boje(m.group(1), int(m.group(2)), m.group(3))

        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)$',
                urlparse(self.path).path)):
            return self.zahod_zaznam(m.group(1), int(m.group(2)))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/lode/(\d+)$',
                          urlparse(self.path).path)):
            z = self.zastavka(m.group(1))
            if not z:
                return None
            lod = LOD_PODLE_ID.get(int(m.group(2)))
            u = next((u for u in z["ucasti"] if u["lod"] == lod), None)
            if not u:
                return self.send_error(404)
            if u["stav"] not in ("Pozadavek", "KDoplneni", "Odmitnuta") or ma_vysledky(z, lod):
                return self.chyba(400, "Smazat jde jen požadavek, vrácenou nebo odmítnutou "
                                       "přihlášku bez výsledků. Zapsanou loď odhlas.")
            z["ucasti"].remove(u)
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/konec-dne$',
                          urlparse(self.path).path)):
            return self.vrat_jedeme_do_pristavu(m.group(1))

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                          r'/rozjizdky/(\d+)/papir$', urlparse(self.path).path)):
            z, r = self.rozjizdka(m.group(1), int(m.group(2)))
            if not r:
                return
            if r.get("papir"):
                FOTKY.pop(r.pop("papir")["id"], None)
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if (m := re.match(rf'^/sprava/serie/{D["slug"]}/(clanky|poradatele)/([a-z0-9-]+)/obrazek$',
                          urlparse(self.path).path)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            vlastnik = self.vlastnik_obrazku(m.group(1), m.group(2))
            if not vlastnik:
                return self.send_error(404)
            if vlastnik.get("obrazek"):
                FOTKY.pop(vlastnik.pop("obrazek")["id"], None)
                vlastnik["obrazek"] = None
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if (m := re.match(r'^/sprava/web/opravneni/(\d+)$', urlparse(self.path).path)):
            return self.odeber_z_webu(int(m.group(1)))

        m = re.match(rf'^/sprava/serie/{D["slug"]}/opravneni/(\d+)$', urlparse(self.path).path)
        if not m:
            return self.send_error(404)
        if not self.headers.get("authorization"):
            return self.send_error(401)

        o = next((o for o in OPRAVNENI if o["id"] == int(m.group(1))), None)
        if not o:
            return self.send_error(404)
        # Odebrat smí rozhodčí jen to, co smí i udělit — jinak by jedním
        # klepnutím sundal správce nebo sám sebe (`OdeberAsync`).
        if not smi_ted("Spravce") and not (o["zavod"] and o["role"] in ("Organizator", "Editor")):
            return self.send_error(403)
        if o["role"] == "Spravce" and sum(1 for x in OPRAVNENI if x["role"] == "Spravce") <= 1:
            return self.chyba(409, "Poslední správce ročníku se odebrat nedá. "
                                   "Nejdřív udělte roli někomu jinému.")

        OPRAVNENI.remove(o)
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        if self.token_nesedi() or self.prava_nesedi():
            return None
        rozdelena = urlparse(self.path)
        cesta, dotaz = rozdelena.path, parse_qs(rozdelena.query)

        if (m := re.match(r'^/fake-soubor/(smernice-[0-9a-zA-Z]+\.pdf)$', cesta)):
            # Stažení v API maže soubor z úložiště, takže adresa přestane
            # platit — a právě tohle měří F2. Záznam o verzi zůstává.
            s = next((x for z in SMERNICE.values() for x in z
                      if x["adresa"].endswith("/" + m.group(1))), None)
            if not s or s["stazenoV"]:
                return self.send_error(404)
            # Nahrané PDF se vrací tak, jak přišlo; nasazené verze si mock
            # vyrábí sám, protože v repozitáři žádné nejsou.
            data = SMERNICE_SOUBORY.get(m.group(1)) \
                or _pdf(f"Plachetni smernice v{s['verze']} (mock)")
            self.send_response(200)
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if (m := re.match(r'^/fake-foto/([0-9a-f]+)$', cesta)) and m.group(1) in FOTKY:
            data, typ = FOTKY[m.group(1)]
            self.send_response(200)
            self.send_header("Content-Type", typ)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)'
                r'/nahravky/([0-9a-f]+)$', cesta)):
            return self.hlas_vydej(m.group(1), m.group(2))
        if (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/oponentura/([a-z0-9-]+)$', cesta)):
            return self.sada_vydej(m.group(1))
        if cesta == f'/sprava/serie/{D["slug"]}/oponentura':
            return self.sady_seznam()

        if cesta == "/lode/napoveda":
            # Našeptávač lodí: bez diakritiky, od dvou znaků; vse=true vydá
            # celý seznam pro nabídku prohlížeče. Opsané z Features/Lode.
            q = bez_diakritiky_slug(dotaz.get("q", [""])[0]).replace("-", "")
            vse = dotaz.get("vse", [""])[0] == "true"
            if not vse and len(q) < 2:
                return self.odpoved([])

            polozky = []
            for lod in LODE.values():
                nazev = bez_diakritiky_slug(lod["nazev"]).replace("-", "")
                plachta = bez_diakritiky_slug(lod.get("cisloPlachty") or "").replace("-", "")
                vaha = (0 if nazev.startswith(q) else 1 if q in nazev
                        else 2 if q and q in plachta else None)
                if not vse and vaha is None:
                    continue
                polozky.append((vaha if vaha is not None else 9, lod))

            polozky.sort(key=lambda p: (p[0], nazvy_klic(p[1]["nazev"])))

            # Kormidelník z nejnovější zastávky, kde loď jela — jako
            # `NapovedaEndpoints`. Majitel se nevydává (9. 10. 2026): veřejně
            # je kormidelník, majitel jen pod /sprava/.
            kormidelnici = {}
            for z in sorted(D["zavody"], key=lambda z: z["datum"]):
                for u in z.get("ucasti", []):
                    if u.get("kormidelnik"):
                        kormidelnici[u["lod"]] = u["kormidelnik"]

            return self.odpoved([
                {"lod": lod["nazev"], "cisloPlachty": lod.get("cisloPlachty"), "typ": lod.get("typ"),
                 "kategorie": KAT.get(lod["klic"]),
                 "kormidelnik": jmeno(kormidelnici[lod["klic"]]) if lod["klic"] in kormidelnici else None,
                 "vRocniku": lod["klic"] in KAT, "posledniRok": D["rok"]}
                for _, lod in polozky[:500 if vse else 8]])

        if cesta == "/vodocet/orlik":
            # Vymyšlený, ale věrohodný den: hladina klesá, elektrárna pustila
            # vodu dvakrát. Skutečná čísla sbírá API z Povodí Vltavy.
            from datetime import datetime, timedelta, timezone
            konec = datetime.now(timezone.utc).replace(second=0, microsecond=0)
            konec -= timedelta(minutes=konec.minute % 10)
            body = [{"cas": (konec - timedelta(minutes=10 * i)).isoformat().replace("+00:00", "Z"),
                     "hladina": round(334.66 + 0.08 * i / 144, 2)} for i in range(144, -1, -1)]
            return self.odpoved({
                "cas": body[-1]["cas"], "hladina": 334.66, "objem": 345.4, "pritok": 14.33,
                "odtok": 0.0, "pritokZaDen": 1_231_000.0, "odtokZaDen": 3_016_656.0,
                "zmenaObjemu": -1_780_000.0, "historie": body,
                # Rozsahy grafu (od 15. 10. 2026). Mock drží jen den měření,
                # takže nabízí 24 h — bez tohohle pole padne `VodocetGraf`
                # a s ním celý postranní panel, tedy každá veřejná stránka.
                "dostupneRozsahy": ["24h"],
                "zdroj": "https://www.pvl.cz/portal/nadrze/cz/pc/Mereni.aspx?id=VLOR&oid=2"})

        if cesta == "/vodocet/teplota-hladiny":
            # Snímky Landsatu zhruba po týdnu za dva měsíce, jak je letos
            # dával skutečný Orlík. Čísla počítá úloha jobs/landsat; tvar je stejný.
            from datetime import datetime, timedelta, timezone
            posledni = (datetime.now(timezone.utc) - timedelta(days=3)).replace(
                hour=9, minute=57, second=0, microsecond=0)
            def snimek(kdy, zaklad, chybi=()):
                mista = {"spalenka": -0.2, "trhovky": -0.4, "bukovanska": -0.5, "vystrkov": -0.2,
                         "podskali": -0.1, "radava": 0.0, "velky-vir": 0.0, "marina-orlik": 0.1,
                         "zdakov": 0.0, "husarna": 0.1}
                return {"snimek": f"LC09_L2SP_192026_{kdy:%Y%m%d}_02_T1",
                        "cas": kdy.isoformat().replace("+00:00", "Z"),
                        "mista": [{"misto": m, "teplota": round(zaklad + d, 1), "pixelu": 40}
                                  for m, d in mista.items() if m not in chybi]}
            leto = [(0, 19.8, ("husarna",)), (8, 21.6, ("trhovky", "spalenka")), (16, 22.4, ()),
                    (24, 27.2, ()), (32, 26.2, ("zdakov",)), (40, 28.8, ()), (48, 23.5, ()),
                    (56, 25.0, ("marina-orlik",))]
            return self.odpoved({
                "snimky": [snimek(posledni - timedelta(days=d), t, chybi=ch) for d, t, ch in leto],
                "zdroj": "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2"})

        if cesta in ("/health", "/health/ready"):
            # Skutečné API je má taky; bez nich by zátěžový test hlásil
            # červenou na endpointu, který s aplikací nesouvisí.
            telo = {"status": "Healthy"}
        elif cesta == "/serie":
            telo = [{"slug": D["slug"], "nazev": D["nazev"], "rok": D["rok"],
                     "pocetZavodu": sum(1 for z in D["zavody"] if z["druh"] == "Pohar")}]
        elif cesta == f'/serie/{D["slug"]}':
            telo = {
                "slug": D["slug"], "nazev": D["nazev"], "rok": D["rok"],
                "kategorie": D["kategorie"],
                # Zastávky jen poháru, akce zvlášť — jako v API, kvůli appce.
                "zavody": [{k: z.get(k) for k in
                            ("slug", "nazev", "datum", "datumKonce", "typ", "poradatel",
                             "poradi", "stav", "puvodniDatum")}
                           for z in sorted(D["zavody"], key=lambda z: z["poradi"])
                           if z["druh"] == "Pohar"],
                "akce": [{k: z.get(k) for k in
                          ("slug", "nazev", "datum", "datumKonce", "typ", "poradatel",
                           "poradi", "stav", "puvodniDatum")}
                         for z in sorted(D["zavody"], key=lambda z: z["poradi"])
                         if z["druh"] == "Akce"],
                "prihlasky": [{"lod": LODE[p["lod"]]["nazev"],
                               "cisloPlachty": LODE[p["lod"]]["cisloPlachty"],
                               "typLodi": LODE[p["lod"]]["typ"],
                               "majitel": jmeno(LODE[p["lod"]]["majitel"]),
                               "kategorie": p["kategorie"],
                               "pujcovni": p["lod"] in PUJCOVNI,
                               "jeli": jeli_dto(p["lod"]) if p["lod"] in PUJCOVNI else None}
                              for p in D["prihlasky"]
                              # Jen lodě v poháru, jako `PrihlaskyRocniku.Pocitane`.
                              if p["lod"] not in PRIHLASKA_ID
                              or STAV_PRIHLASEK.get(PRIHLASKA_ID[p["lod"]], {}).get("stav") == "Schvalena"],
                # Podle čeho se ročník boduje — ZPJ 25.1 to chce venku dřív,
                # než se loď přihlásí. Čísla jsou opsaná z `PravidlaBodovani.V1`
                # a ze `Serie.PocetSkrtu`, stejně jako zbytek bodování v mocku:
                # pravda leží v C#, tady jen musí sedět tvar a hodnoty, jinak
                # by se web zkoušel proti jiným číslům, než jaká uvidí.
                "pravidla": {
                    "pocetSkrtu": D.get("pocetSkrtu", 1),
                    "verzePravidel": 1,
                    "bodyZaDiskvalifikaci": 20,
                    "prirazkaZaKod": 1,
                    "prirazkaZaNapravu": 1,
                    "trestZfpProcent": 20,
                },
            }
        elif cesta == f'/serie/{D["slug"]}/poradi':
            telo = poradi_serie()
        elif cesta == "/ja/lode":
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.moje_lode()
        elif cesta == "/ja/pohar":
            return self.odpoved(muj_pohar_dto(self.prihlaseny()["id"]))
        elif (m := re.match(r'^/ja/pohar/lode/(\d+)/oprava$', cesta)):
            lod_id = int(m.group(1))
            mp = muj_pohar_dto(self.prihlaseny()["id"])
            l = next((x for x in mp["lode"] if x["lodId"] == lod_id), None)
            if not l or l["stav"] != "KDoplneni":
                return self.send_error(404)
            return self.odpoved({"prihlaskaId": lod_id, "lodId": lod_id, "lod": l["nazev"],
                                 "cisloPlachty": l.get("cisloPlachty"), "typ": None,
                                 "kategorie": l["kategorie"], "telefon": "777 123 456",
                                 "duvod": STAV_POHARU[lod_id]["duvod"], "smiNazevAPlachtu": True,
                                 "mozneKategorie": [k["nazev"] for k in D["kategorie"]]})
        elif re.match(r'^/ja/serie/[^/]+/obnova$', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Loď z minulých let k obnově (`ObnovaPrihlasky.cs`): jedna,
            # ať je v registraci vidět, jak se přihlašuje klepnutím.
            return self.odpoved([{"lodId": 900, "lod": "Loňská Vlnka", "cisloPlachty": "CZE 77",
                                  "kategorie": D["kategorie"][0]["nazev"], "naposledyRok": 2025}])
        elif re.match(r'^/ja/serie/[^/]+/prihlasky$', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.moje_prihlasky()
        elif re.match(r'^/ja/serie/[^/]+/zavody/[^/]+/prihlaska$', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.lode_kapitana()
        elif (m := re.match(r'^/ja/lode/(\d+)/posadka$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.posadka_lodi(int(m.group(1)))
        elif re.match(r'^/ja/serie/[^/]+/zavody/[^/]+/prihlaska/pujcovni$', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.lode_z_pujcovny()
        elif cesta == "/lod/nejblizsi":
            return self.nejblizsi_regata_lodi()
        elif cesta == "/ja/naroky":
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.moje_naroky()
        elif cesta == "/ja/klice":
            # Telefony napojené na účet (Moje identifikace na profilu).
            # Drží se v paměti procesu jako zbytek mocku.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.odpoved(list(KLICE_UCTU.values()))
        elif cesta == "/klice/sledovani":
            k = klic_pro_sebe(self)
            if not k:
                return self.send_error(401)
            return self.odpoved({"sleduje": bool(k.get("sleduje", True))})
        elif cesta == "/trasy":
            klic = klic_z_hlavicky(self)
            if not klic:
                return self.send_error(401)
            return self.odpoved(sorted(
                (trasa_dto(t) for k, t in TRASY.items() if k[0] == klic),
                key=lambda t: t["zacatek"], reverse=True))
        elif cesta == "/polohy":
            # Posádka na palubě. Mock nemá nastavení trackingu ani okna
            # regaty, takže se chová jako regata s výchozím nastavením
            # (**jen sebe**) a s otevřeným oknem. Skutečné API mimo okno
            # vrací `vidi: false` — to se tu vyzkoušet nedá.
            if not klic_z_hlavicky(self):
                return self.send_error(401)
            k = KLICE.get((self.headers.get("x-klic-lodi") or "").strip())
            z = zavod_zkousky() or {}
            snimek = polohy_zastavky(z.get("slug", ""), z)
            moje = [l for l in snimek["lode"] if l["lodId"] == k["lodId"]]
            return self.odpoved({"vidi": True, "ted": snimek["ted"], "lode": moje})
        elif (m := re.match(r'^/ja/lode/(\d+)/klice$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.klice_lodi(int(m.group(1)))
        elif (m := re.match(r'^/ja/lode/(\d+)/pripojeni$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.pripojeni_lodi(int(m.group(1)))
        elif (m := re.match(r'^/ja/lode/(\d+)/naroky$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.naroky_lodi(int(m.group(1)))
        elif cesta == "/ja":
            # Přihlášený uživatel pro vývoj. Nekontroluje token — na to by
            # tady musel běžet poskytovatel identity, a celý smysl tohohle
            # skriptu je, že běžet nemusí nic. Bez hlavičky se ale tváří
            # jako neznámý, aby šel vyzkoušet i odhlášený stav.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            kdo = self.prihlaseny()
            telo = {
                **kdo,
                # Role se berou z téhož seznamu, který spravuje obrazovka
                # oprávnění — jinak by se odebrání vlastní role neprojevilo
                # v nabídce a stránka by nabízela odkaz, který skončí na 403.
                "opravneni": [{"role": o["role"], "serie": D["slug"], "zavod": o["zavod"]}
                              for o in OPRAVNENI if o["email"] == kdo["email"]],
                # Role na celý web jdou klientovi zvlášť, ne jako právo
                # s prázdnou sérií (`IdentitaEndpoints`, `WebRoleAsync`) —
                # slug ročníku u nich není co vydat.
                "web": [o["role"] for o in OPRAVNENI_WEBU
                        if o["email"] == kdo["email"]],
                # Zastávky, kde je přihlášený zaškrtnutý jako pomocník
                # (17. 11. 2026), viz POMOCNICI.
                "kdePomaha": [{"serie": D["slug"], "zavod": s}
                              for s in sorted(POMOCNICI.get(kdo["email"], ()))],
            }
        elif cesta == f'/sprava/serie/{D["slug"]}/opravneni':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = {
                "serie": D["slug"], "nazev": D["nazev"],
                # I nepublikované zastávky: pořadatele potřebují dřív, než
                # jsou venku.
                "zastavky": [{"slug": z["slug"], "nazev": z["nazev"]} for z in D["zavody"]],
                "opravneni": OPRAVNENI,
                # <b>Na celý ročník a na seznam účtů jen správce.</b> Rozhodčí
                # přiřazuje pořadatele a editora zastávkám, nic víc
                # (`OpravneniEndpoints.PrehledAsync`: `SmiNaRocnik = spravce`,
                # `Ucty = spravce ? … : null`). Natvrdo zapsaná pravda tu
                # rozhodčímu nabízela role Rozhodčí a Správce i tlačítko
                # Odebrat u řádků, které mu API odmítne — obrazovka přitom
                # na tu hodnotu umí reagovat sama (audit obsazení, 26. 10. 2026).
                "smiNaRocnik": smi_ted("Spravce"),
                "ucty": sorted(UCTY.values(), key=lambda u: u["naposledyPrihlasenV"],
                               reverse=True) if smi_ted("Spravce") else None,
            }
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/(\d+)/klony$', cesta)):
            return self.klony_boje(m.group(1), int(m.group(2)))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje$', cesta)):
            if not self.zastavka(m.group(1)):
                return None
            telo = boje_zastavky(m.group(1), dotaz.get("historie", [""])[0] == "true")
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/trat/prvky$', cesta)):
            return self.prvky_seznam(m.group(1))
        elif (m := re.match(
                rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/rozjizdky/(\d+)/zaznam$', cesta)):
            z = next((x for x in D["zavody"] if x["slug"] == m.group(1)), None)
            if not z:
                return self.send_error(404)
            telo = zaznam_rozjizdky(m.group(1), z, int(m.group(2)))
        elif (m := re.match(
                rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/polohy$', cesta)):
            z = next((x for x in D["zavody"] if x["slug"] == m.group(1)), None)
            if not z:
                return self.send_error(404)
            telo = verejne_polohy(m.group(1), z)
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/zpravy$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Správa vidí i stažené — podle nich se dohledává, co na tabuli
            # stálo.
            return self.odpoved(VYVESKA.get(m.group(1), []) + zpravy_regaty(m.group(1))[len(VYVESKA.get(m.group(1), [])):])
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/okna$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.okna_regaty(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/tracker/nastaveni$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.nastaveni_trackeru(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/tracker/nastaveni/zmeny$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.zmeny_nastaveni(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/klice$', cesta)):
            # Skutečné API má celou správu za RequireAuthorization; tahle
            # větev dispatche běží dřív než společná kontrola, takže si
            # o přihlášení musí říct sama.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = klice_regaty(m.group(1))
            if telo is None:
                return self.send_error(404)
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/rozjizdky/(\d+)/ukony$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            return self.ukony_seznam(m.group(1), int(m.group(2)))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/rozjizdky/(\d+)/(tresty|predcasne-starty)$', cesta)):
            # Doklady z vody k projednání protestu (R11). Mock je nemá
            # odkud vzít, takže je vymyslí ze jmen lodí té rozjížďky:
            # jeden trest vykonaný, jeden vzatý zpět, OCS a odčinění.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            z = self.zastavka(m.group(1))
            if not z:
                return None
            cislo = int(m.group(2))
            r = next((x for x in z.get("rozjizdky", []) if x.get("cislo") == cislo), {})
            jmena = [v.get("lod") for v in r.get("vysledky", []) if v.get("lod")][:3] \
                or ["Luna", "Tučňák", "Vlnka"]
            jmena += ["Luna", "Tučňák", "Vlnka"][len(jmena):]
            den = (z.get("datum") or "2026-05-16")[:10]
            t = lambda hms: f"{den}T{hms}+02:00"
            if m.group(3) == "tresty":
                telo = [
                    {"id": 1, "ucastId": 1, "lod": jmena[0], "druh": "Otacka720", "otacek": 2,
                     "ulozenoV": t("11:21:04"), "vykonanoV": t("11:23:40"), "vzatoZpetV": None,
                     "vykonaniVzatoZpetV": None, "vzateVykonaniV": None, "klic": None},
                    {"id": 2, "ucastId": 2, "lod": jmena[1], "druh": "Otacka360", "otacek": 1,
                     "ulozenoV": t("11:58:12"), "vykonanoV": None, "vzatoZpetV": t("11:59:30"),
                     "vykonaniVzatoZpetV": None, "vzateVykonaniV": None, "klic": None},
                ]
            else:
                telo = [
                    {"id": 1, "prihlaskaId": 3, "lod": jmena[2], "druh": "Ocs",
                     "kdyV": t("11:05:00"), "vzatoZpetV": None, "klic": None},
                    {"id": 2, "prihlaskaId": 3, "lod": jmena[2], "druh": "Odcineni",
                     "kdyV": t("11:06:20"), "vzatoZpetV": None, "klic": None},
                ]
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)'
                r'/rozjizdky/(\d+)/zaznam$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            z = self.zastavka(m.group(1))
            if not z:
                return None
            telo = zaznam_rozjizdky(m.group(1), z, int(m.group(2)), pro_spravu=True)
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/polohy$', cesta)):
            z = self.zastavka(m.group(1))
            if not z:
                return None
            telo = polohy_zastavky(m.group(1), z)
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/boje/uklid$', cesta)):
            return self.k_uklizeni(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/trat/seznam$', cesta)):
            return self.trat_seznam(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/trat$', cesta)):
            return self.trat_stav(m.group(1))
        elif (m := re.match(
                rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/smernice$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            if not self.zastavka(m.group(1)):
                return None
            # Správa vidí i stažené — musí být vidět, co se odvolalo a proč.
            telo = sorted(SMERNICE.get(m.group(1), []),
                          key=lambda x: x["verze"], reverse=True)
        elif cesta == f'/sprava/serie/{D["slug"]}/prihlasky':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            lode = sorted((prihlaska_rocniku_dto(i) for i in STAV_PRIHLASEK),
                          key=lambda p: (PORADI_STAVU.index(p["stav"]), p["kategorie"], p["lod"]))
            telo = {"role": "Rozhodci",
                    "ceka": sum(p["stav"] == "Ceka" for p in lode),
                    "kDoplneni": sum(p["stav"] == "KDoplneni" for p in lode),
                    "lode": lode}
        elif cesta == f'/sprava/serie/{D["slug"]}/lode':
            # Lodě ročníku i s vazbami. Ty, které čekají na správce — bez
            # kapitána nebo s kapitánem od kódu — jsou první.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = sorted(
                (lod_sprava_dto(p["lod"]) for p in D["prihlasky"]),
                key=lambda l: (l["maKapitana"], not l["keKontrole"], l["nazev"]))
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/lode/(\d+)$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            klic = LOD_PODLE_ID.get(int(m.group(1)))
            if not klic:
                return self.send_error(404)
            telo = {
                "lod": lod_sprava_dto(klic),
                "zmeny": [zmena_dto(z) for z in reversed(ZMENY_ROLI)
                          if z["lodId"] == PRIHLASKA_ID[klic]],
                "kategorie": kategorie_spravy_dto(),
            }
        elif cesta == f'/sprava/serie/{D["slug"]}':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = rocnik_dto()
        elif cesta == "/sprava/naklady":
            # Co web stojí. Skutečné API to čte ze souboru platformy, který
            # na vývojovém stroji není — tady je snímek.
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = naklady_dto()
        elif cesta == f'/sprava/serie/{D["slug"]}/vysledky':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = [{"zavod": z["slug"], "nazev": z["nazev"], "datum": z["datum"],
                     "stav": z["stav"], "pocetRozjizdek": len(z["rozjizdky"]),
                     # Venku je i dojetá bez publikace (Z2), jako v API.
                     "publikovanych": sum(1 for r in z["rozjizdky"] if venku(z, r)),
                     # <b>Čísla rozjížděk, ne počty</b> — rozcestník z nich
                     # pouští rovnou do té, co čeká, když je jediná.
                     # Vzestupně, ať dlaždice bere nejnižší nedodělanou.
                     "kRevizi": sorted(r["cislo"] for r in z["rozjizdky"]
                                       if r["stavVysledku"] == "KRevizi"),
                     # Na koho se čeká. Podpis rozhodčího je na stavu zápisu,
                     # ne na publikaci: veřejná rozjížďka může čekat zrovna tak.
                     # Schválená sem od 27. 10. 2026 nepatří — podepsaná je.
                     "kPodpisu": sorted(r["cislo"] for r in z["rozjizdky"]
                                        if r["stavVysledku"] == "Navrzeno"),
                     # Ruční publikace skončila (Z2): vždycky prázdné.
                     "kPublikaci": []}
                    for z in sorted((z for z in D["zavody"] if z["druh"] == "Pohar"),
                                    key=lambda z: z["poradi"])]
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            z = next((z for z in D["zavody"] if z["slug"] == m.group(1)), None)
            # Komunitní akce výsledky nemá, stránka pro ni neexistuje.
            if not z or z["druh"] == "Akce":
                return self.send_error(404)
            telo = {"serie": D["slug"], "serieNazev": D["nazev"],
                    "zavod": z["slug"], "zavodNazev": z["nazev"],
                    # Skutečná hodnota, ne natvrdo: API posílá `z.Publikovano`
                    # (`VysledkyEndpoints.cs:195`) a obrazovka na ní staví větu
                    # „regata sama není zveřejněná". Natvrdo zapsaná pravda ji
                    # schovávala u každé nově založené regaty (audit obsazení,
                    # 26. 10. 2026).
                    "stavZavodu": z["stav"], "zavodPublikovan": z["publikovano"],
                    "rozjizdky": [rozjizdka_radek(r, z["slug"])
                                  for r in z["rozjizdky"]],
                    "smiPridatRozjizdku": proc_nejde_na_zavod(z["stav"], z["druh"]) is None
                    and (smi_ted("Organizator", z["slug"]) or smi_ted("Rozhodci")),
                    "protestyZapnute": protesty_zapnute(z)}
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/velitel$', cesta)):
            # Kdo velí startu — telefon se na to ptá při každém připojení
            # (nález R19). Bez toho by se startér, kterému velení někdo
            # převzal, o ztrátě nedozvěděl.
            z = self.zastavka(m.group(1))
            if not z:
                return None
            telo = veleni_dto(z["slug"], self.prihlaseny())
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)/uznani$', cesta)):
            z = self.zastavka(m.group(1))
            if not z:
                return None
            telo = uznani_sprava(z)
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                            r'/rozjizdky/(\d+)/navrhy$', cesta)):
            return self.navrhy(m.group(1), int(m.group(2)))
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                            r'/rozjizdky/(\d+)/cil-z-trasovani$', cesta)):
            # Tracker u cíle (srovnání cíle, bod 6): dvě poslední lodi bez
            # výsledku se střídavě „blíží" — po 20 s nic, jedna, obě — ať
            # jde na webu vidět předřazení po jedné lodi.
            z, r = self.rozjizdka(m.group(1), int(m.group(2)))
            if not r:
                return None
            lode = [l for l in zapis_dto(z, r)["lode"]
                    if l.get("naRegate") and l.get("poradiVCili") is None and not l.get("kod")]
            faze = int(time.time() // 20) % 3
            blizi = [{"prihlaskaId": l["prihlaskaId"], "lod": l["lod"], "vzdalenostM": 120 + 90 * i}
                     for i, l in enumerate(lode[-2:][::-1][:faze])]
            telo = {"procNe": None, "prujezdy": [], "blizi": blizi,
                    "ukonceni": ukonceni_dto(z, r)}
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/vysledky/([a-z0-9-]+)'
                            r'/rozjizdky/(\d+)$', cesta)):
            z, r = self.rozjizdka(m.group(1), int(m.group(2)))
            if not r:
                return None
            telo = zapis_dto(z, r)
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/zastavky/([a-z0-9-]+)/lode$', cesta)):
            z = self.zastavka(m.group(1))
            if not z:
                return None
            telo = prihlasky_dto(z)
        elif cesta == f'/sprava/serie/{D["slug"]}/zastavky':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = {
                "serie": D["slug"], "serieNazev": D["nazev"],
                "smiZalozit": smi_ted("Rozhodci"),
                "zastavky": [zastavka_radek(z) for z in
                             sorted(D["zavody"], key=lambda z: z["poradi"])],
            }
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/poradatele/([a-z0-9-]+)$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            p = PORADATELE.get(m.group(1))
            # Pořadatel, který v ročníku nic nepořádá, v něm neexistuje.
            if not p or not poradatel_sprava(p)["zastavky"]:
                return self.send_error(404)
            telo = poradatel_sprava(p)
        elif cesta == f'/sprava/serie/{D["slug"]}/clanky':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = {
                "serie": D["slug"], "serieNazev": D["nazev"],
                "smiNaRocnik": smi_ted("Editor"),
                "zastavky": [{"slug": z["slug"], "nazev": z["nazev"]} for z in D["zavody"]
                             if smi_ted("Editor", z["slug"])],
                # Smazané taky, se stavem — jako v API; web je dá do koše.
                "clanky": [clanek_radek(c) for c in SPRAVA_CLANKY
                           if smi_ted("Editor", c.get("zavod"))],
            }
        elif (m := re.match(rf'^/sprava/serie/{D["slug"]}/clanky/([a-z0-9-]+)$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            c = next((c for c in SPRAVA_CLANKY if c["slug"] == m.group(1)), None)
            if not c:
                return self.send_error(404)
            telo = {**clanek_radek(c), "telo": c["telo"],
                    "format": c.get("format", "Text")}
        elif cesta == '/sprava/web/opravneni':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # `PrehledWebuDto` — jen udělená oprávnění a účty, kterým jde
            # roli dát. Zastávky ani `smiNaRocnik` tu nejsou: na celý web
            # se uděluje jedna ze dvou rolí a rozsah se nevybírá. Seznam
            # účtů dostává vždycky, protože sem projde jen správce webu.
            telo = {"opravneni": OPRAVNENI_WEBU,
                    "uctyBezLodi": 0,
                    "ucty": sorted(UCTY.values(),
                                   key=lambda u: u["naposledyPrihlasenV"], reverse=True)}
        elif cesta == '/sprava/posta':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Výzva do poháru právě vyčerpala dávku: 34 mailů čeká na další.
            dalsi = _Dt.now(_Tz.utc) + _Td(minutes=52)
            telo = {"zapnuto": True, "ceka": 34, "odeslanoVOkne": 20, "vzdano": 1,
                    "davka": 20, "oknoMinut": 90,
                    "dalsiDavkaV": dalsi.isoformat().replace("+00:00", "Z")}
        elif cesta == '/sprava/web/zaznamy' or re.fullmatch(r'/sprava/serie/[^/]+/zaznamy', cesta):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Kdo co udělal (12. 12. 2026): vyloučení lodi, stažení regaty, role.
            ted = _Dt.now(_Tz.utc)
            def kdy(min): return (ted - _Td(minutes=min)).isoformat().replace("+00:00", "Z")
            if 'zavod' in dotaz:
                telo = [
                    {"id": 3, "kdy": kdy(12), "kdo": "Miloš Rozhodčí", "predmet": "Rozjizdka", "rozjizdka": 2,
                     "co": "kod", "ze": None, "na": "Dsq", "poznamka": "Relax (rozhodnutí protestu)"},
                    {"id": 2, "kdy": kdy(95), "kdo": "Filip Burda", "predmet": "Regata", "rozjizdka": None,
                     "co": "publikace", "ze": "stazeno", "na": "venku", "poznamka": None},
                    {"id": 1, "kdy": kdy(300), "kdo": None, "predmet": "Regata", "rozjizdka": None,
                     "co": "stav", "ze": "Potvrzeny", "na": "Vypsany", "poznamka": None},
                ]
            else:
                telo = [{"id": 4, "kdy": kdy(30), "kdo": "Filip Burda",
                         "predmet": "Web" if 'web' in cesta else "Rocnik", "rozjizdka": None, "co": "role",
                         "ze": None, "na": "Rozhodci", "poznamka": "Miloš Rozhodčí <milos@example.test>"}]
        elif cesta == '/sprava/flotila':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Flotila ve stavu z produkce 7. 12. 2026: jeden živý telefon
            # pozadu, dva čekají na restart, šest mrtvých zápisů bez hlášení.
            telo = MOCK_FLOTILA
        elif cesta == '/sprava/flotila/publikace':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = MOCK_PUBLIKACE
        elif cesta == '/sprava/web/clanky':
            if not self.headers.get("authorization"):
                return self.send_error(401)
            # Obecný článek do ročníku nepatří, takže ani do zastávky:
            # `smiNaRocnik` je False a seznam zastávek prázdný.
            telo = {"serie": "web", "serieNazev": "Web", "smiNaRocnik": False,
                    "zastavky": [],
                    "clanky": [clanek_radek(c) for c in SPRAVA_OBECNE]}
        elif (m := re.match(r'^/sprava/web/clanky/([a-z0-9-]+)$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            c = next((c for c in SPRAVA_OBECNE if c["slug"] == m.group(1)), None)
            if not c:
                return self.send_error(404)
            telo = {**clanek_radek(c), "telo": c["telo"],
                    "format": c.get("format", "Text")}
        elif (m := re.match(
                rf'^(?:/sprava/web|/sprava/serie/{D["slug"]})/clanky/([a-z0-9-]+)/obrazky$', cesta)):
            if not self.headers.get("authorization"):
                return self.send_error(401)
            telo = OBRAZKY_V_TELE.get(m.group(1), [])
        elif cesta == "/prevzate-clanky":
            # Novinky ze svazu. Falešné API je nestahuje — vydává vzorek,
            # aby šlo na webu vidět, jak karta s cizím zdrojem vypadá.
            telo = PREVZATE[:8]

        elif cesta == "/clanky":
            # Obecné články mimo ročník (od 22. 9. 2026). Jeden ukázkový,
            # ať je vidět, jak se vmíchávají mezi novinky ročníku.
            limit = int(dotaz.get("limit", ["0"])[0] or 0)
            telo = OBECNE_CLANKY[:limit] if limit > 0 else OBECNE_CLANKY
            telo = [{k: v for k, v in c.items() if k != "telo"} for c in telo]
        elif (m := re.match(r'^/clanky/([a-z0-9-]+)$', cesta)):
            c = next((c for c in OBECNE_CLANKY if c["slug"] == m.group(1)), None)
            if not c:
                return self.send_error(404)
            telo = c
        elif cesta == f'/serie/{D["slug"]}/clanky':
            vybrane = clanky_verejne()
            if zavod := dotaz.get("zavod", [""])[0]:
                vybrane = [c for c in vybrane if c.get("zavod") == zavod]
            if (limit := int(dotaz.get("limit", ["0"])[0] or 0)) > 0:
                vybrane = vybrane[:limit]
            telo = [clanek_shrnuti(c) for c in vybrane]
        elif (m := re.match(rf'^/serie/{D["slug"]}/clanky/([a-z0-9-]+)$', cesta)):
            c = next((c for c in clanky_verejne() if c["slug"] == m.group(1)), None)
            if not c:
                return self.send_error(404)
            telo = {**clanek_shrnuti(c), "telo": c["telo"],
                    "format": c.get("format", "Text")}
        elif (m := re.match(rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/zpravy$', cesta)):
            # Vývěska regaty — veřejná, čte ji tabule. Vrací jen to, co
            # platí: stažené a prošlé zprávy mezi nimi nejsou.
            if not any(z["slug"] == m.group(1) for z in D["zavody"]):
                return self.send_error(404)
            return self.odpoved(zpravy_regaty(m.group(1)))
        elif (m := re.match(rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/pokyny$', cesta)):
            # Pokyny komise, které platí teď (R41) — tabule je ukazuje mezi
            # zprávami. Mock drží jeden na den a jeden s vlajkou Y na
            # rozjížďku, ať je vidět obojí.
            if not any(z["slug"] == m.group(1) for z in D["zavody"]):
                return self.send_error(404)
            ted = time.time()
            return self.odpoved([
                {"id": 2, "rozjizdka": 2, "text": "Vlajka Y: záchranné vesty na sebe.",
                 "vlajka": "Y", "naCelyDen": False, "vyhlasenoV": cas_iso(ted - 4 * 60)},
                {"id": 1, "rozjizdka": 1, "text": "Zákaz spinakrů po celý den.",
                 "vlajka": None, "naCelyDen": True, "vyhlasenoV": cas_iso(ted - 90 * 60)},
            ])
        elif (m := re.match(rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/vypsani$', cesta)):
            # Vypsání závodu podle Dodatku J1 (nálezy R1 a R8 oponentury
            # rozhodčího, 28. 10. 2026). Veřejné a bez přihlášení: ZPJ 25.1
            # je chtějí dostupné dřív, než se loď přihlásí.
            #
            # <b>Pravda o obsahu je v `Features/Zavody/Vypsani.cs`</b> a
            # hlídají ji `VypsaniTests`. Tohle je zkratka pro obrazovky —
            # stejná struktura, zkrácené texty. Kdo podle mocku soudí, co
            # v dokumentu stojí, soudí podle kopie.
            z = next((z for z in D["zavody"] if z["slug"] == m.group(1)), None)
            if not z or z.get("druh") == "Akce":
                return self.send_error(404)
            return self.odpoved(vypsani_dto(z))
        elif (m := re.match(rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)/trat$', cesta)):
            # Veřejná cesta, takže **ne** `self.zastavka` — ta vymáhá
            # přihlášení, protože je psaná pro správu.
            if not any(z["slug"] == m.group(1) for z in D["zavody"]):
                return self.send_error(404)
            # Nesmyslné číslo odmítnout rovnou, ať se `rozjizdka=0` nechová
            # jako „bez parametru" — stejně jako `TratEndpoints`.
            vybrana = (parse_qs(urlparse(self.path).query).get("rozjizdka") or [""])[0]
            if vybrana and (not vybrana.isdigit() or int(vybrana) <= 0):
                return self.send_error(404)
            v = trat_verejna(m.group(1), int(vybrana) if vybrana else None)
            return self.odpoved(v) if v else self.send_error(404)
        elif (m := re.match(rf'^/serie/{D["slug"]}/zavody/([a-z0-9-]+)$', cesta)):
            z = next((z for z in D["zavody"] if z["slug"] == m.group(1)), None)
            if not z:
                return self.send_error(404)
            kormidelnici = {u["lod"]: u.get("kormidelnik") for u in z["ucasti"]}
            # Uznaná i vzatá zpět ukazuje čísla ze snímku (ZAVER, bod 4).
            pohled = {**z, "rozjizdky": rozjizdky_pro_body(z)}
            telo = {**{k: z.get(k) for k in
                       ("slug", "nazev", "datum", "datumKonce", "typ", "poradatel",
                        "stav", "puvodniDatum", "pocetSkrtu", "vyhodnoceni",
                        "koeficientDoSerie")},
                    # Divák musí vědět, že kouká na nepodepsaná čísla.
                    "procesniDej": bool(z.get("procesniDej")),
                    # Tvrdý konec okna závodního dne — z posledního
                    # otevřeného okna, jako `OknoDoAsync` v API. <b>Mock okna
                    # vede</b> (`OKNA`) od trackingu, jen tahle cesta o nich
                    # nevěděla a vydávala `null`: tabule pak po rozpravě
                    # tvrdila, že se na rozpravu čeká (nalezeno 28. 10. 2026).
                    # Hodnota ze zastávky zůstává jako záloha pro data ze
                    # souboru, kde okno nikdo neotvíral.
                    # Skutečný konec okna: dřívější z uzavření a tvrdého
                    # konce, jako OknoRegaty.Konec v API.
                    "oknoDo": ((min(okna[-1]["tvrdyKonec"], okna[-1]["zavrenoV"],
                                    key=lambda t: _Okamzik.fromisoformat(t.replace("Z", "+00:00")))
                                if okna[-1].get("zavrenoV") else okna[-1]["tvrdyKonec"])
                               if (okna := OKNA.get(z["slug"]))
                               else z.get("oknoDo")),
                    # Jedeme do přístavu — jen když platí, jako v API.
                    # Vydává se i u skrytých výsledků (zkratka níž ho
                    # nechává): je to stav regaty, ne výsledek.
                    "konecDne": konec_dne_verejny(z["slug"]),
                    "druh": z["druh"],
                    "uznani": uznani_verejne(z),
                    "poznamkaUznani": None if uznana(z) else z.get("poznamkaUznani"),
                    # Vede regata protesty? Pruh předběžných o nich bez
                    # nich nemluví (12. 12. 2026), jako `ZavodDetailDto`.
                    "protestyZapnute": protesty_zapnute(z),
                    "medailonek": poradatel_zastavky(z),
                    "rozjizdky": [{
                        "cislo": r["cislo"], "startV": r["startV"],
                        # Stav se u zrušené dopočítá — rozjížďka eliminovaná
                        # dřív nebo přinesená importem má uložený pořád starý.
                        #
                        # <b>Rozhoduje jen eliminace, ne publikace.</b> Stálo
                        # tu `plati()`, které kontroluje obojí, takže se
                        # nepublikovaná rozjížďka tvářila jako zrušená —
                        # API přitom kouká jen na `Workflow.Plati`, tedy na
                        # stav zápisu (nalezeno 17. 10. 2026 v prohlížeči).
                        "stav": ("Zrusena" if r.get("stavVysledku") == "Eliminovano"
                                 else r["stav"]),
                        "doSerie": r["doSerie"],
                        # Nepublikovaná rozjížďka na stránce zůstává, jen
                        # prázdná. Zrušená taky (Filip, 17. 10. 2026) — do
                        # bodů nejde, protože `poradi` níž filtruje
                        # `plati()`, ale z řady zmizet nesmí.
                        "stavVysledku": r.get("stavVysledku", "Navrzeno"),
                        # Visí první opakovač (ZPJ 29.2). Vydává se
                        # i veřejně: vlajka visí na stěžni a posádky ji
                        # vidí, a v tom stavu žádný čas startu není.
                        "opakovacOd": r.get("opakovacOd"),
                        "orientacniStartV": r.get("orientacniStartV")
                        if r["stav"] == "Planovana" and not r.get("startV") else None,
                        "vysledky": [] if not venku(z, r) else [{
                            "lod": nazvy(v["lod"]),
                            "kategorie": KAT[v["lod"]],
                            "kormidelnik": jmeno(kormidelnici[v["lod"]]) if kormidelnici.get(v["lod"]) else None,
                            "poradiVCili": v.get("poradiVCili"),
                            "casSekundy": v.get("casSekundy"),
                            "kod": v.get("kod"),
                        } for v in r["vysledky"]],
                    } for r in pohled["rozjizdky"]],
                    "poradi": [{**v, "lod": nazvy(v["lod"])}
                               for v in vysledky_zavodu(
                                   do_bodovani(pohled), z.get("pocetSkrtu", 0))],
                    "poradiCelkem": [{**v, "lod": nazvy(v["lod"])}
                                     for v in vysledky_zavodu(
                                         do_bodovani(pohled),
                                         z.get("pocetSkrtu", 0), napric=True)],
                    # Zrušená přihláška veřejně neexistuje, nepotvrzená nese
                    # poznámku — jako v API.
                    "lode": [{"lod": nazvy(u["lod"]), "kategorie": KAT[u["lod"]],
                              "kormidelnik": jmeno(u["kormidelnik"]) if u.get("kormidelnik") else None,
                              "potvrzena": u["stav"] != "Prihlasena",
                              "vyloucena": u["stav"] == "Vyloucena",
                              # Kolik telefonů loď sleduje. Mock drží pevné
                              # rozdělení podle jména, ať je na tabuli vidět
                              # obojí: loď bez telefonu i loď se zálohou.
                              "telefonu": telefonu_lodi(u["lod"]),
                              "baterie": baterie_lodi(u["lod"]),
                              "cisloPlachty": LODE.get(u["lod"], {}).get("cisloPlachty")}
                             for u in sorted((u for u in z["ucasti"] if u["stav"] in VEREJNE_UCASTI),
                                             key=lambda u: (KAT_PORADI[KAT[u["lod"]]], nazvy(u["lod"])))],
                    # Vyvěšené směrnice, od nejnovější. Stažené se veřejně
                    # nevydávají vůbec, ne jen bez adresy — jako v API:
                    # starší appka na telefonu o stažení neví a odkaz na
                    # odvolaný dokument je to jediné, co se stát nesmí.
                    "smernice": sorted(
                        (x for x in SMERNICE.get(z["slug"], []) if not x["stazenoV"]),
                        key=lambda x: x["verze"], reverse=True)}

            # Ročník, který výsledky jednotlivých regat veřejně nevydává.
            # Jako v API: zastávka zůstane i se seznamem lodí, rozjížďky
            # a pořadí odejdou prázdné a klient dostane příznak, aby
            # nemlčel bez vysvětlení.
            if not VYSLEDKY_VENKU[0]:
                telo = {**telo, "rozjizdky": [], "poradi": [], "poradiCelkem": [],
                        "vysledkySkryte": True}
        else:
            return self.send_error(404)

        return self.odpoved(telo)

    # --- Otázky k aplikaci -------------------------------------------------

    def sady_seznam(self):
        """Sady ročníku se stavem. Opsané z `OponenturaSprava.SeznamAsync`."""
        kdo = self.prihlaseny()["id"]
        return self.odpoved([sada_shrnuti(s, kdo) for s in SADY])

    def sada_vydej(self, slug):
        if slug not in SADY:
            return self.send_error(404)
        return self.odpoved(sada_detail(slug, self.prihlaseny()["id"]))

    def sada_zaloz(self):
        """Založí sadu, nebo doplní tu stávající — podle slugu a kódu otázky,
        jako `ZalozAsync`. Nic nemaže: otázka, která ve vstupu chybí, zůstává."""
        vstup = self.telo_zadosti()
        slug = (vstup.get("slug") or "").strip()
        if not slug:
            return self.chyba(400, "Sada musí mít slug.")
        if not vstup.get("otazky"):
            return self.chyba(400, "Sada bez otázek nemá co posílat.")

        sada = SADY.setdefault(slug, {"slug": slug, "otazky": []})
        sada["nazev"] = (vstup.get("nazev") or "").strip()
        sada["uvod"] = (vstup.get("uvod") or "").strip()
        sada["poradi"] = vstup.get("poradi") or 0

        pridano = zmeneno = 0
        for o in vstup["otazky"]:
            kod = (o.get("kod") or "").strip()
            stara = next((x for x in sada["otazky"] if x["kod"] == kod), None)
            if stara is None:
                sada["otazky"].append(dict(o, kod=kod))
                pridano += 1
            else:
                stara.update(dict(o, kod=kod))
                zmeneno += 1

        return self.odpoved({"slug": slug, "pridano": pridano, "zmeneno": zmeneno})

    def otazka_odpovez(self, slug, kod):
        """Zápis zaškrtnutí a textu. Nic není povinné; neznámý kód volby se
        odmítá, protože tiše zahodit by znamenalo tvrdit, že je uložený."""
        otazka = otazka_sady(slug, kod)
        if otazka is None:
            return self.chyba(400, "Takovou otázku tahle sada nemá.")

        vstup = self.telo_zadosti()
        volby = [str(v) for v in (vstup.get("volby") or [])]
        text = (vstup.get("text") or "").strip()

        if len(text) > 4000:
            return self.chyba(400, "Odpověď může mít nejvýš 4000 znaků.")
        if len(volby) > 1 and not otazka.get("volbyVice"):
            return self.chyba(400, "U téhle otázky se dá zaškrtnout jen jedna volba.")
        for v in volby:
            if not any(x["kod"] == v for x in (otazka.get("volby") or [])):
                return self.chyba(400, f"Volba \u201e{v}\u201c u téhle otázky není.")

        kdo = self.prihlaseny()["id"]
        ODPOVEDI[(slug, kod, kdo)] = {
            "volby": volby, "text": text or None, "zmenenoV": ted_iso(),
        }
        # Odpověď po uzavření sadu zase otevře — jako v API.
        HOTOVO.pop((slug, kdo), None)
        self.send_response(204)
        self.end_headers()

    def hlas_nahraj(self, slug, kod):
        """Nahrávka hlasem. Formát se pozná z **obsahu**, ne z hlavičky —
        jako `Dotazovani.PoznejZvuk`."""
        if otazka_sady(slug, kod) is None:
            return self.chyba(400, "Takovou otázku tahle sada nemá.")

        delka = int(self.headers.get("Content-Length", "0") or 0)
        zprava = BytesParser(policy=HTTP).parsebytes(
            b"Content-Type: " + self.headers["Content-Type"].encode() + b"\r\n\r\n"
            + self.rfile.read(delka))
        pole = {c.get_param("name", header="content-disposition"): c
                for c in zprava.iter_parts()}

        soubor = pole.get("nahravka")
        data = soubor.get_payload(decode=True) if soubor else b""
        if not data:
            return self.chyba(400, "Nahrávka je prázdná. Zkus to prosím znovu.")
        if len(data) > 20 * 1024 * 1024:
            return self.chyba(400, "Nahrávka může mít nejvýš 20 MB.")

        typ = poznej_zvuk(data)
        if not typ:
            return self.chyba(400, "Nahrávka nemá rozpoznatelný zvukový formát. "
                                   "Nahraj ji znovu, nebo odpověz textem.")

        sekund = 0
        if pole.get("sekund"):
            try:
                sekund = int(pole["sekund"].get_payload(decode=True).decode())
            except ValueError:
                sekund = 0

        kdo = self.prihlaseny()
        nahravka_id = uuid.uuid4().hex
        NAHRAVKY_OBSAH[nahravka_id] = (data, typ)
        zapis = {
            "id": nahravka_id,
            "adresa": f'/sprava/serie/{D["slug"]}/oponentura/{slug}/nahravky/{nahravka_id}',
            "typ": typ, "velikost": len(data),
            "sekund": sekund if sekund > 0 else None,
            "nahranoV": ted_iso(), "kdo": kdo["zobrazovane"],
        }
        NAHRAVKY.setdefault((slug, kod), []).append(zapis)
        HOTOVO.pop((slug, kdo["id"]), None)
        return self.odpoved(zapis, 201)

    def hlas_vydej(self, slug, nahravka_id):
        """Obsah nahrávky. V API se čte z úložiště s tokenem, ne z veřejné
        adresy — hlas k neuzavřenému rozhodnutí není určený ven."""
        if nahravka_id not in NAHRAVKY_OBSAH:
            return self.send_error(404)
        if not any(s == slug for (s, _) in NAHRAVKY):
            return self.send_error(404)

        data, typ = NAHRAVKY_OBSAH[nahravka_id]
        self.send_response(200)
        self.send_header("Content-Type", typ)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Accept-Ranges", "bytes")
        self.end_headers()
        self.wfile.write(data)

    def hlas_smaz(self, slug, nahravka_id):
        for klic, seznam in list(NAHRAVKY.items()):
            if klic[0] != slug:
                continue
            zbyle = [n for n in seznam if n["id"] != nahravka_id]
            if len(zbyle) != len(seznam):
                NAHRAVKY[klic] = zbyle
                NAHRAVKY_OBSAH.pop(nahravka_id, None)
                self.send_response(204)
                return self.end_headers()
        return self.chyba(400, "Takovou nahrávku tahle sada nemá.")

    def sada_dokonci(self, slug):
        if slug not in SADY:
            return self.chyba(400, "Takovou sadu tenhle ročník nemá.")
        kdo = self.prihlaseny()["id"]
        if self.telo_zadosti().get("hotovo"):
            HOTOVO[(slug, kdo)] = ted_iso()
        else:
            HOTOVO.pop((slug, kdo), None)
        self.send_response(204)
        self.end_headers()

    def odpoved(self, telo, kod=200):
        data = json.dumps(telo, ensure_ascii=False).encode()
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        # Appka běží ve vývoji i v prohlížeči, takže potřebuje totéž,
        # co skutečné API — jinak ji CORS zastaví dřív, než se načte.
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):
        """
        Ticho je výchozí, ale <b>jde zapnout</b>: `OP_LOG=1` vypisuje každý
        požadavek na stderr jako `REQ "GET /ja/lode/3/naroky HTTP/1.1" 200`.

        Bez toho se nedá ověřit tvrzení o tom, *kolik* dotazů obrazovka
        posílá — a tichý log takové ověření nejen neumožní, on ho ještě
        předstírá: grep v prázdném logu vrátí nulu stejně, jako kdyby
        dotaz opravdu zmizel. Testovací session na to narazila, když
        ověřovala, že se posádce přestal posílat dotaz na žádosti
        (16. 10. 2026).
        """
        if LOG:
            print("REQ " + (format % args), file=sys.stderr, flush=True)

    def log_error(self, format, *args):
        """
        Chyby jdou v `BaseHTTPRequestHandler` taky přes `log_message`, takže
        by se `send_error` v logu objevil jako `REQ code 404, …` a `grep -c
        REQ` by počítal požadavky, které žádné nejsou. Vlastní předpona je
        drží oddělené: <b>počítat jde jen to, co je stejného druhu.</b>
        """
        if LOG:
            print("CHYBA " + (format % args), file=sys.stderr, flush=True)


# Výchozí port je 8080, tedy tentýž, na kterém by běželo skutečné API.
# Web tak nepotřebuje žádné nastavení navíc a postup z README platí
# i v čerstvém klonu, kde .env.local neexistuje.
PORT = int(os.environ.get("PORT", "8080"))
# Výpis požadavků na stderr. Vypnutý, aby běžný běh nehlučel; zapíná se
# `OP_LOG=1`, když se měří, co obrazovka volá.
LOG = os.environ.get("OP_LOG") not in (None, "", "0")
# Jméno souboru se vypisuje, ne hádá. Hláška dřív říkala 2026-nanecisto
# i tehdy, když se mock pustil s jiným ročníkem — a jediné místo, kde se to
# dá hned poznat, je právě tahle řádka (9. 10. 2026).
print(f"Falešné API z {SOUBOR} ({D['slug']}) na http://127.0.0.1:{PORT}", flush=True)
# <b>Fronta na spojení musí být delší než pět.</b>
#
# Stránka správy bójí volá API osmkrát naráz (`Promise.all` v jejím
# `page.tsx`). `HTTPServer` dědí ze `socketserver` frontu
# `request_queue_size = 5`, takže šesté a další spojení operační systém
# **odmítne** — Node dostane `ECONNREFUSED`, `fetch` spadne do `catch`
# a obrazovka hlásí výpadek: „Tratě regaty se teď nedaří načíst".
#
# **Změřeno 19. 10. 2026:** ztrácel se tak jeden ze paralelních požadavků,
# 4 až 6 načtení z 10, a pokaždé jiný. Hledal jsem to dvakrát v kódu webu
# a chyba byla celou dobu tady; produkční Kestrel má frontu dlouhou
# a chová se správně.
#
# Jednovláknový server zůstává — práva jednoho požadavku nesmí přepsat
# druhý (viz výš). Fronta jen znamená, že spojení **počkají**, místo aby
# je systém odmítl. Odpověď navíc říká, že spojení zavírá: HTTP/1.0
# z `BaseHTTPRequestHandler` to na dotaz HTTP/1.1 sám nenapíše a klient
# by si ho mohl nechat v poolu.
class _Server(HTTPServer):
    request_queue_size = 128


class _ZavirejSpojeni(H):  # type: ignore[valid-type, misc]
    def end_headers(self):
        self.send_header("Connection", "close")
        super().end_headers()


_Server(("127.0.0.1", PORT), _ZavirejSpojeni).serve_forever()

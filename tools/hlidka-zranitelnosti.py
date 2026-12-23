#!/usr/bin/env python3
"""Hlídka odmítnutých zranitelností v appce.

**Proč to existuje:** 23. 10. 2026 byla dvě hlášení Dependabota odmítnuta
jako `tolerable_risk` (`zod` #25, `decode-uri-component` #2), 28. 10. 2026
přibylo třetí (`deepmerge` #26). Odmítnuté
hlášení už GitHub **sám neotevře**, i když mezitím vyjde záplata nebo se
riziko zhorší. Bez hlídky by „přijali jsme riziko" tiše přešlo v „nevíme,
co se s tím stalo".

Odmítnutí stálo na dvou tvrzeních. Každé má podmínku, která se dá změřit:

| Hlášení | Odmítnuto proto, že | Hlídá se |
|---|---|---|
| `zod` | `@expo/cli` chce `^3.25.76`, záplata je až ve 4.6.6 | pustí expo zod 4? |
| `decode-uri-component` | `query-string@7` volá opravenou ESM-only 0.5 přes `require` | odešel expo-router od `query-string@7`? |
| `deepmerge` | **záplata neexistuje** a balíček se tahá jen přes `@expo/config`, tedy stavěcí nástroje | vyšla záplata? je `deepmerge` pořád jen pod `@expo/config`? |

A obě stála na tom, že je to **vyčerpání paměti**, tedy dopad jen na
dostupnost. Proto se hlídá i třetí věc: nepřišlo na tyhle balíčky hlášení,
které sahá i na důvěrnost nebo integritu? Tím by důvod odmítnutí padl.

**Pátá kontrola hlídá něco jiného než ty čtyři** (přidána 10. 11. 2026):
ne odmítnuté hlášení, ale **díru v automatice**. U `react` a `react-dom` tlumí
`.github/dependabot.yml` všechno včetně patche, protože SDK 57 jmenuje jednu
konkrétní verzi (19.2.3). Kdyby v řadě 19.2 vyšla bezpečnostní záplata, PR na
ni nepřijde a nikdo se o ní nedozví ničím — u ostatních čtyř utlumených rodin
je patch povolený, tam díra není. Odtlumit to nejde (PR #350 a #351 z
20. 10. 2026 shodily `npm install`), takže náhradou za ten chybějící PR je
tahle kontrola. Co se tím odkládá, drží `docs/PLAN.md`, oddíl *Tlumené majory
v appce, a co tím odkládáme*.

**Čte se lockfile, neinstaluje se.** `app/package-lock.json` drží u každého
balíčku i rozsahy, které si vyžádal (ověřeno 23. 10. 2026: u `@expo/cli`
je `dependencies.zod` = `^3.25.76`, u `query-string` je
`dependencies['decode-uri-component']` = `^0.2.2`). Instalace by na totéž
spálila minuty Actions, kterých je v hračkárně nejmíň.

**Co neumím přečíst, nahlásím.** Rozsah v neznámém tvaru, nenalezený
balíček ani nedostupné API nesmí vyjít jako „nic se nestalo" — to je přesně
ta kontrola, která měří sebe a ne svět. Konec: 0 = klid, 1 = podívej se.
"""

import fnmatch
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

# Verze, od které je dané hlášení zaplátované. Z advisory, ne z odhadu — a
# **prah je jen tak aktuální jako advisory, ze kterého se přečetl**, takže
# u každého stojí datum. Nové hlášení na týž balíček ho může posunout; přesně
# to se stalo níž.
#
# | Balíček | Prah | Z čeho | Přečteno |
# |---|---|---|---|
# | `zod` | 4.6.6 | GHSA-mrhx-c7xc-m3w5 / CVE-2023-54404, rozsah `< 4.6.6` | 6. 11. 2026 |
# | `decode-uri-component` | 0.5.1 | GHSA-qr28-fpjm-wq7f / CVE-2026-118664, rozsah `<= 0.5.0` | 6. 11. 2026 |
#
# `decode-uri-component` tu bylo do 6. 11. 2026 na (0, 5, 0) a bylo to špatně:
# CVE-2026-118664 (#27) má rozsah `<= 0.5.0`, tedy i tu verzi, která opravila
# CVE-2026-45822. Nad lockem s 0.5.0 proto hlídka tvrdila „zaplátovaný,
# hlášení se dá zavřít jako vyřešené" o verzi, na kterou visí otevřené high.
ZAPLATY = {"zod": (4, 6, 6), "decode-uri-component": (0, 5, 1)}

# Balíčky, jejichž hlášení už GitHub zavřel jako vyřešené (ověřeno
# 9. 11. 2026 přes `gh api …/dependabot/alerts`: #2 i #27 jsou `fixed`,
# protože `app/package.json` má od 7. 11. přepis na `^0.5.1`). Práh tu
# **zůstává**, protože hlídá regrese z 6. 11. 2026, ale rada „h lášení se dá
# zavřít" už by byla o zavřeném hlášení — tedy přesně ten měsíční šum,
# kvůli kterému se hlídky přestávají číst.
ZAVRENE = {"decode-uri-component"}

ADVISORY = "https://api.github.com/advisories?ecosystem=npm&per_page=100&affects="

# Hlášení, kvůli kterému vzniklo #26. Sahá na integritu a přijali jsme to
# i s tím, takže se na něj hlídka dopadu neptá — ptá se, jestli nepřišlo
# něco dalšího.
PRIJATE_DEEPMERGE = "GHSA-gcqx-w48m-w2h4"


# Dopad dál než na dostupnost. CVSS 3.x píše `C:`/`I:`, CVSS 4.0 `VC:`/`VI:`
# pro zranitelný systém a `SC:`/`SI:` pro navazující. Úvodní lomítko drží
# metriky jako `AC:`, `AT:` nebo `VA:H` mimo — ty na dostupnost nebo obtížnost.
SAHA_DAL = re.compile(r"/(?:V|S)?(?:C|I):(?:L|H)")


def vektory_z(advisory):
    """Všechny vektory, které u hlášení jsou — `cvss` i `cvss_severities`.

    Čtení jen z `cvss.vector_string` byla **vada** (opraveno 6. 11. 2026):
    u hlášení ohodnocených jen CVSS 4.0 je to pole `null` a vektor leží
    v `cvss_severities.cvss_v4`. Na CVE-2026-118664 proto hlídka vypsala
    „Klid", přestože to je high. Měřila sebe, ne svět.
    """
    zdroje = [advisory.get("cvss") or {}]
    severity = advisory.get("cvss_severities") or {}
    for klic in ("cvss_v3", "cvss_v4"):
        zdroje.append(severity.get(klic) or {})
    return [v for v in (z.get("vector_string") for z in zdroje) if v]


def verze(text):
    """`1.2.3` → (1, 2, 3). Nic jiného; předverze nás nezajímají."""
    m = re.fullmatch(r"v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?", text.strip())
    return tuple(int(g) for g in m.groups()) if m else None


NEKONECNO = (10**9, 0, 0)
NULA = (0, 0, 0)


def rozsahy(rozsah):
    """Rozsah → seznam intervalů `[od, do)`. `None` = tvar, kterému nerozumím.

    Umí `^x.y.z`, `~x.y.z`, `>=`/`>`/`<=`/`<`/`=`, `*` a sjednocení přes
    `||`; podmínky za sebou (`>=1.0.0 <2.0.0`) se protnou.
    """
    if rozsah is None:
        return None
    casti = []
    for cast in rozsah.split("||"):
        i = _interval(cast.strip())
        if i is None:
            return None
        if i[0] < i[1]:
            casti.append(i)
    return casti


def _interval(cast):
    if cast in ("*", ""):
        return (NULA, NEKONECNO)
    kusy = re.findall(r"(\^|~|>=|<=|>|<|=)?\s*(v?\d+\.\d+\.\d+(?:[-+][\w.]+)?)", cast)
    zbytek = re.sub(r"(\^|~|>=|<=|>|<|=)?\s*v?\d+\.\d+\.\d+(?:[-+][\w.]+)?", "", cast)
    if not kusy or zbytek.strip(" ,"):
        return None  # zbylo něco, co jsem nepřečetl
    od, do = NULA, NEKONECNO
    for znak, text in kusy:
        v = verze(text)
        if v is None:
            return None
        if znak == "^":
            # ^0.2.2 drží nulový major i minor — tím padá přechod na 0.5.
            h = (v[0] + 1, 0, 0) if v[0] else (0, v[1] + 1, 0)
            od, do = max(od, v), min(do, h)
        elif znak == "~":
            od, do = max(od, v), min(do, (v[0], v[1] + 1, 0))
        elif znak == ">=":
            od = max(od, v)
        elif znak == ">":
            od = max(od, (v[0], v[1], v[2] + 1))
        elif znak == "<=":
            do = min(do, (v[0], v[1], v[2] + 1))
        elif znak == "<":
            do = min(do, v)
        else:
            od, do = max(od, v), min(do, (v[0], v[1], v[2] + 1))
    return (od, do)


def pousti(rozsah, cil):
    """Pouští rozsah právě verzi `cil`? `None` = nerozumím mu."""
    r = rozsahy(rozsah)
    if r is None:
        return None
    return any(od <= cil < do for od, do in r)


def pousti_od(rozsah, podlaha):
    """Pouští rozsah **nějakou** verzi od `podlaha` výš? `None` = nerozumím.

    Tohle je ta správná otázka u záplaty: `^0.5.1` zaplátovanou verzi pouští,
    i když přesně `0.5.0` ne. Dřívější znění se ptalo na `0.5.0` a tím by
    zvednutou závislost prohlásilo za pořád blokovanou.
    """
    r = rozsahy(rozsah)
    if r is None:
        return None
    return any(do > podlaha for _, do in r)


def zapis(lock, konec):
    """Záznam z lockfilu, jehož cesta končí na `konec`. Nejkratší cesta
    vyhrává — `node_modules/zod` před `node_modules/a/node_modules/zod`."""
    nalezene = [k for k in lock["packages"] if k == konec or k.endswith("/" + konec)]
    if not nalezene:
        return None
    return lock["packages"][min(nalezene, key=len)]


def kopie(lock, balicek):
    """Verze **všech** nainstalovaných kopií balíčku, od nejnižší.

    `zapis` bere nejkratší cestu, a to je u *verze* špatná otázka:
    nejkratší cesta je ta hoistnutá, ne nutně ta zranitelná. Naměřeno
    9. 11. 2026 nad `app/package-lock.json`: `node_modules/zod` drží 4.6.7
    (kopie pro devDependency), kdežto `node_modules/expo/node_modules/zod`,
    na kterém visí #25, pořád 3.25.76. Hlídka proto vypsala *„zod je už na
    4.6.7, tedy zaplátovaný, hlášení se dá zavřít"* — tedy doporučila
    zavřít hlášení o verzi, která je nainstalovaná.

    Je to ta samá vada, na kterou upozorňuje oddíl *Při jedné instanci
    balíčku se dá říct…* v `docs/PLAN.md`: tvrzení o jednom uzlu stromu
    není tvrzení o stromu.

    Vrací `(serazene, necitelne)` — seznam `(verze, cesta, dev)` od
    nejnižší verze a seznam cest, kde se verze přečíst nepodařilo.
    """
    serazene, necitelne = [], []
    for cesta, z in (lock.get("packages") or {}).items():
        if not (cesta == balicek or cesta.endswith("node_modules/" + balicek)):
            continue
        v = verze(z.get("version", ""))
        if v is None:
            necitelne.append((cesta, z.get("version")))
            continue
        serazene.append((v, cesta, bool(z.get("dev"))))
    serazene.sort()
    return serazene, necitelne


def zaplatovany(lock, balicek):
    """Je balíček zaplátovaný ve **všech** kopiích? `None` = žádná není.

    Rozhoduje nejnižší kopie. Jedna zaplátovaná — obvykle ta hoistnutá —
    neznamená nic, dokud vedle ní visí zranitelná jiná; proč, stojí
    v `kopie`. Oddělené od `main` schválně, aby to šlo zkoušet bez sítě
    a bez skutečného lockfilu.
    """
    serazene, _ = kopie(lock, balicek)
    if not serazene:
        return None
    return serazene[0][0] >= ZAPLATY[balicek]


def _dalsi_stranka(odpoved):
    """URL další stránky z `Link` hlavičky, nebo `None`.

    Advisory API stránkuje kurzorem (`after=…`), ne číslem stránky, takže
    další stránka existuje jen jako odkaz v hlavičce. Nic se nedomýšlí —
    bere se URL tak, jak ji GitHub poslal.
    """
    for cast in (odpoved.headers.get("Link") or "").split(","):
        if 'rel="next"' in cast:
            return cast.split(";")[0].strip().strip("<>")
    return None


def vsechna_hlaseni(balicek, strop=10):
    """Hlášení pro balíček ze **všech** stránek, ne jen z první.

    `per_page=100` není záruka: u balíčku se stovkou hlášení vrátí GitHub
    první stovku a zbytek nechá v `Link` hlavičce. Dokud ji nikdo nečetl,
    posuzovalo všech pět kontrol jen výřez — a tiše, což je u hlídky to
    nejhorší slovo. Přesně tímhle tvarem vady vypsala 6. 11. 2026 „Klid"
    nad otevřeným high.

    Jméno jde přes `quote`: u páté kontroly se bere ze zámku, takže to může
    být scoped balíček (`@types/react`) a `@` ani `/` do dotazu holé nepatří.

    Výjimku nechytá — každá kontrola má svou větu o tom, co jí tím uniklo.
    Vyčerpaný strop je taky selhání načtení, ne hotový výsledek: deset
    stránek je 1000 hlášení a to u jednoho balíčku znamená, že se pokazilo
    něco jinde. Hlásí se jako `URLError`, protože to je přesně ono — úplný
    seznam se načíst nepodařilo.
    """
    adresa = ADVISORY + urllib.parse.quote(balicek, safe="")
    vse = []
    for _ in range(strop):
        with urllib.request.urlopen(adresa, timeout=30) as o:
            vse += json.load(o)
            adresa = _dalsi_stranka(o)
        if not adresa:
            return vse
    raise urllib.error.URLError(
        f"hlášení pro `{balicek}` mají víc než {strop} stránek")


def hlidej_zod(lock):
    cli = zapis(lock, "@expo/cli")
    if cli is None:
        return ["`@expo/cli` v lockfilu není. Buď odešel, nebo se změnilo jméno — podívej se, čím se zod teď tahá."]
    rozsah = cli.get("dependencies", {}).get("zod")
    if rozsah is None:
        return ["`@expo/cli` už na `zod` nezávisí. Důvod odmítnutí padl — zkontroluj, jestli zod v appce vůbec zbyl."]
    pusti = pousti_od(rozsah, ZAPLATY["zod"])
    if pusti is None:
        return [f"Rozsah `zod` u `@expo/cli` je `{rozsah}` a tomu tvaru nerozumím. Přečti ho ručně."]
    if pusti:
        return [f"`@expo/cli` už pouští zod od 4.6.6 výš (`{rozsah}`). **Záplata je dosažitelná** — zvedni zod a otevři hlášení #25."]
    return []


def hlidej_duc(lock):
    router = zapis(lock, "expo-router")
    if router is None:
        return ["`expo-router` v lockfilu není. Podívej se, odkud se `decode-uri-component` tahá teď."]
    if "query-string" not in router.get("dependencies", {}):
        return ["`expo-router` už nezávisí na `query-string`. Důvod odmítnutí padl — zkontroluj `decode-uri-component` a otevři hlášení #2."]
    qs = zapis(lock, "query-string")
    if qs is None:
        return ["`query-string` v lockfilu není, i když ho `expo-router` žádá. Lockfile nesedí — podívej se na něj."]
    rozsah = qs.get("dependencies", {}).get("decode-uri-component")
    if rozsah is None:
        return ["`query-string` už `decode-uri-component` nežádá. Důvod odmítnutí padl — otevři hlášení #2."]
    pusti = pousti_od(rozsah, ZAPLATY["decode-uri-component"])
    if pusti is None:
        return [f"Rozsah `decode-uri-component` u `query-string` je `{rozsah}` a tomu tvaru nerozumím. Přečti ho ručně."]
    if pusti:
        prah = ".".join(str(c) for c in ZAPLATY["decode-uri-component"])
        return [f"`query-string` už pouští `decode-uri-component` od {prah} výš (`{rozsah}`). **Záplata je dosažitelná** — zvedni ji a otevři hlášení #2."]
    return []


def hlidej_deepmerge(lock):
    """`deepmerge` #26: odmítnuto, protože **záplata neexistuje**.

    Tenhle případ je jiný než ty dva starší — tam šlo o to, jestli závislý
    balíček pustí novější verzi. Tady není co pustit, takže se hlídá, jestli
    záplata vůbec vyšla, a jestli balíček pořád visí jen na stavěcích
    nástrojích (`@expo/config`), ne na kódu appky.
    """
    dm = zapis(lock, "deepmerge")
    if dm is None:
        return ["`deepmerge` v lockfilu není. Buď odešel — a pak se dá hlášení #26 zavřít — nebo se přejmenoval."]

    nase = verze(dm.get("version", ""))
    if nase is None:
        return [f"Verzi `deepmerge` z lockfilu nepřečtu (`{dm.get('version')}`)."]

    # Kdo si ho žádá. Odmítnutí stálo na tom, že jen `@expo/config` —
    # kdyby přibyl někdo jiný, může to být kód, který jede v telefonu.
    zadatele = sorted({
        cesta.rsplit("node_modules/", 1)[-1]
        for cesta, zapis_ in (lock.get("packages") or {}).items()
        if "deepmerge" in (zapis_.get("dependencies") or {})
    })
    cizi = [z for z in zadatele if z not in ("@expo/config",)]
    nalezy = []
    if cizi:
        nalezy.append(
            "`deepmerge` si žádá i " + ", ".join(f"`{z}`" for z in cizi)
            + " — odmítnutí stálo na tom, že ho tahá jen `@expo/config` "
            "(stavěcí nástroje). Ověř, jestli se nedostal do běhu appky.")

    # Vyšla záplata? Advisory ji vydává jako `first_patched_version`.
    try:
        data = vsechna_hlaseni("deepmerge")
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        return nalezy + [f"Hlášení pro `deepmerge` se nepodařilo načíst ({e}). Nevím, jestli už nevyšla záplata."]

    for a in data:
        for v in a.get("vulnerabilities") or []:
            if (v.get("package") or {}).get("name") != "deepmerge":
                continue
            if pousti(v.get("vulnerable_version_range"), nase) is False:
                continue
            zaplata = (v.get("first_patched_version") or {}).get("identifier")
            if zaplata:
                nalezy.append(
                    f"`deepmerge` {dm.get('version')}: {a.get('ghsa_id')} už má záplatu "
                    f"`{zaplata}`. **Důvod odmítnutí padl** — zvedni ji a otevři hlášení #26.")

    # To jedno hlášení, kvůli kterému #26 vzniklo, sahá na integritu
    # (`I:L`) — a přijali jsme ho i s tím. Hlídá se proto, jestli nepřijde
    # něco dalšího a těžšího, ne tohle pořád dokola.
    return nalezy + hlidej_dopad("deepmerge", nase, krome=(PRIJATE_DEEPMERGE,))


def hlidej_dopad(balicek, nase, krome=()):
    """Nepřišlo hlášení, které sahá dál než na dostupnost?

    Odmítli jsme `zod` i `decode-uri-component` s tím, že je to vyčerpání
    paměti. Jakmile se objeví hlášení s dopadem na důvěrnost nebo integritu,
    ten důvod neplatí.

    `krome` jsou hlášení, u kterých **už víme**, že dál sahají, a přijali
    jsme to vědomě — u `deepmerge` je to zrovna to jedno. Bez téhle výjimky
    by hlídka hlásila pokaždé totéž a za měsíc by si jí nikdo nevšímal.
    """
    try:
        data = vsechna_hlaseni(balicek)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        return [f"Hlášení pro `{balicek}` se nepodařilo načíst ({e}). Nevím, jestli se riziko nezhoršilo."]

    nalezy = []
    for a in data:
        if a.get("ghsa_id") in krome:
            continue
        vektory = vektory_z(a)
        tezke = a.get("severity") == "critical"
        siri = any(SAHA_DAL.search(v) for v in vektory)
        if not (tezke or siri):
            continue
        # Dotýká se verze, kterou máme? Co nepřečtu, beru jako „ano".
        rozsahy = [
            v.get("vulnerable_version_range")
            for v in a.get("vulnerabilities") or []
            if (v.get("package") or {}).get("name") == balicek
        ]
        nasich = [pousti(r, nase) for r in rozsahy] or [None]
        if all(v is False for v in nasich):
            continue
        nalezy.append(
            f"`{balicek}` {nase[0]}.{nase[1]}.{nase[2]}: **{a.get('severity')}** "
            f"{a.get('ghsa_id')} sahá dál než na dostupnost "
            f"(`{' '.join(vektory) or 'bez vektoru'}`) — "
            f"důvod odmítnutí padl. {a.get('html_url')}"
        )
    return nalezy



# --- Pátá kontrola: rodiny, u kterých je utlumený i patch ---------------
#
# **Proč je jiná než ty čtyři výš.** Ty hlídají *odmítnutá hlášení* — stav,
# který někdo vědomě zavřel. Tahle hlídá **díru v automatice**: u `react`
# a `react-dom` tlumí `.github/dependabot.yml` všechno včetně patche (SDK 57
# jmenuje jednu konkrétní verzi, 19.2.3), takže kdyby v řadě 19.2 vyšla
# bezpečnostní záplata, **PR na ni nepřijde**. U ostatních čtyř rodin je
# patch povolený, tam díra není.
#
# Odtlumit to nejde: PR #350 a #351 z 20. 10. 2026 shodily `npm install`,
# protože `react-dom` chce `react` téže verze a Dependabot je posílá zvlášť.
# Náhradou za ten chybějící PR je tedy tahle kontrola.
#
# **Měří výsledek, ne vstup.** `dependabot.yml` se čte jen proto, aby se
# vědělo, *na co se ptát* — a aby kontrola nezestarala, když někdo rodinu
# přidá nebo tlumení zvolní. Závěr se skládá ze dvou měřených věcí: z verze
# v zámku a z advisory API. Že je někde zapsané tlumení nebo stopa k němu,
# neznamená nic; proto se na to hlídka neptá.

# Co ještě nevidí: pozn. v `docs/PLAN.md`, oddíl *Tlumené majory v appce*.
# Lookahead, ne obyčejný `split`: ten by separátor odřízl a v bloku by pak
# `package-ecosystem: npm` nebylo, takže by hlídka nenašla ani jednu sekci.
# Změřeno sabotáží 10. 11. 2026 — první běh vypsal „našel jsem 0 sekcí".
VZOR_EKOSYSTEM = re.compile(r"(?=^  - package-ecosystem:)", re.M)
VZOR_JMENO = re.compile(r"^\s*- dependency-name:\s*[\"']?([^\"'\s]+)[\"']?\s*$")
VZOR_UPDATE_TYPES = re.compile(r"^\s*update-types:")


def utlumene_rodiny(text):
    """Rodiny ze sekce npm `/app`, u kterých je utlumený **i patch**.

    Vrací `(rodiny, nálezy)`. Položka `ignore` bez `update-types` tlumí
    všechno — major, minor i patch; s `update-types` tlumí jen vypsané.
    Zajímají nás tedy ty bez něj.

    Co nepřečtu, nahlásím: nenalezená sekce ani prázdný `ignore` nesmí vyjít
    jako „není co hlídat". To je ta past, kde kontrola měří sebe.
    """
    bloky = VZOR_EKOSYSTEM.split(text)
    nas = [b for b in bloky if "package-ecosystem: npm" in b and 'directory: "/app"' in b]
    if len(nas) != 1:
        return [], [
            f"V `.github/dependabot.yml` jsem našel {len(nas)} sekcí npm `/app`, "
            "čekám jednu. Přečti ji ručně — nevím, co je utlumené."
        ]

    radky = nas[0].split("\n")
    zacatek = next((i for i, r in enumerate(radky) if r.strip() == "ignore:"), None)
    if zacatek is None:
        return [], [
            "Sekce npm `/app` v `.github/dependabot.yml` už nemá `ignore:`. "
            "Buď se přestalo tlumit — a pak je tahle kontrola zbytečná — nebo "
            "se změnil tvar souboru."
        ]

    polozky = []  # [(jméno, má update-types)]
    for radek in radky[zacatek + 1:]:
        m = VZOR_JMENO.match(radek)
        if m:
            polozky.append([m.group(1), False])
        elif polozky and VZOR_UPDATE_TYPES.match(radek):
            polozky[-1][1] = True
    if not polozky:
        return [], [
            "V `ignore` sekce npm `/app` jsem nepřečetl ani jednu položku "
            "`dependency-name`. Tvar souboru se změnil — přečti ho ručně."
        ]
    return [jmeno for jmeno, ma_typy in polozky if not ma_typy], []


def rodiny_v_locku(lock, vzory):
    """Jména z lockfilu, na která sedí některý ze vzorů `ignore`.

    Bere jen balíčky nahoře (`node_modules/x`), ne zanořené kopie — řeší se
    to, co v appce doopravdy jede. Vzor je glob, takže `expo*` sedí i na
    `exponential-backoff`; to je vlastnost `dependabot.yml`, ne chyba tady.
    """
    jmena = set()
    for cesta in lock.get("packages") or {}:
        if not cesta.startswith("node_modules/") or cesta.count("node_modules/") > 1:
            continue
        jmeno = cesta[len("node_modules/"):]
        if any(fnmatch.fnmatch(jmeno, vzor) for vzor in vzory):
            jmena.add(jmeno)
    return sorted(jmena)


def posudek_tlumene(balicek, nase, data):
    """Úsudek páté kontroly nad už načtenými hlášeními. Bez sítě, ať se dá
    sabotovat.

    `nase` je verze ze zámku. Hlásí se **jen** hlášení, jehož rozsah tu verzi
    doopravdy obsahuje — vydaný patch sám o sobě nález není. Kdyby se hlásil
    každý novější patch, hlídka by u Reactu mluvila každý měsíc a za čtvrt
    roku by ji nikdo nečetl.

    Kde záplata leží, rozhoduje o tom, komu to patří:
    * **v téže řadě** — zvednout ji může člověk hned, PR jen nepřijde;
    * **mimo řadu** — to je bod S13 bezpečnostního plánu, tedy rozhodnutí
      o přechodu na další SDK, ne úkol;
    * **žádná** — není kam jít a ví se to.
    """
    nalezy = []
    cislo = ".".join(str(c) for c in nase)
    for a in data:
        for v in a.get("vulnerabilities") or []:
            if (v.get("package") or {}).get("name") != balicek:
                continue
            rozsah = v.get("vulnerable_version_range")
            dotyka = pousti(rozsah, nase)
            if dotyka is False:
                continue
            tezkost = a.get("severity") or "?"
            ghsa = a.get("ghsa_id") or "?"
            if dotyka is None:
                nalezy.append(
                    f"`{balicek}` {cislo}: rozsah `{rozsah}` u {ghsa} nepřečtu, "
                    "takže nevím, jestli se nás dotýká. Přečti ho ručně.")
                continue
            zaplata = (v.get("first_patched_version") or {}).get("identifier")
            uvod = (f"`{balicek}` {cislo} je **{tezkost}** {ghsa} (`{rozsah}`), "
                    "a u téhle rodiny je utlumený i patch, takže **PR nepřijde**")
            if not zaplata:
                nalezy.append(f"{uvod} — a záplata neexistuje. Zatím není kam jít. {a.get('html_url')}")
                continue
            z = verze(zaplata)
            if z is None:
                nalezy.append(
                    f"{uvod}. Záplatu `{zaplata}` nepřečtu — podívej se, jestli je v řadě {nase[0]}.{nase[1]}. {a.get('html_url')}")
            elif z[:2] == nase[:2]:
                nalezy.append(
                    f"{uvod}. **Záplata `{zaplata}` je v držené řadě {nase[0]}.{nase[1]}**, "
                    f"takže ji zvedni ručně v `app/package.json` — tlumení nech být. {a.get('html_url')}")
            else:
                nalezy.append(
                    f"{uvod}. Záplata `{zaplata}` je **mimo drženou řadu** {nase[0]}.{nase[1]} — "
                    "to je bod S13: oprava vede jedině přes přechod na další SDK. "
                    f"Rozhodnutí, ne úkol. {a.get('html_url')}")
    return nalezy


def hlidej_tlumene_patche(lock, koren):
    cesta = os.path.join(koren, ".github", "dependabot.yml")
    try:
        with open(cesta, encoding="utf-8") as f:
            text = f.read()
    except OSError as e:
        return [f"`.github/dependabot.yml` nepřečtu ({e}). Nevím, co je utlumené."]

    vzory, nalezy = utlumene_rodiny(text)
    if nalezy:
        return nalezy
    if not vzory:
        # Všechny položky `ignore` mají `update-types`, tedy patch je všude
        # povolený a Dependabot záplatu v řadě ohlásí sám.
        return []

    balicky = rodiny_v_locku(lock, vzory)
    if not balicky:
        return [
            "Tlumí se " + ", ".join(f"`{v}`" for v in vzory)
            + ", ale v zámku appky na ty vzory nesedí ani jeden balíček. "
            "Buď odešly, nebo se přejmenovaly — tlumení pak hlídá prázdno."
        ]

    for balicek in balicky:
        z = zapis(lock, balicek)
        nase = verze((z or {}).get("version", ""))
        if nase is None:
            nalezy.append(f"Verzi `{balicek}` ze zámku nepřečtu (`{(z or {}).get('version')}`).")
            continue
        try:
            data = vsechna_hlaseni(balicek)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            nalezy.append(
                f"Hlášení pro `{balicek}` se nepodařilo načíst ({e}). U téhle rodiny "
                "je utlumený i patch, takže tohle je jediná cesta, jak o záplatě vědět.")
            continue
        nalezy += posudek_tlumene(balicek, nase, data)
    return nalezy


def pro_issue(nalezy):
    """Nálezy pro `.github/nahlas.py`. Klíč je balíček, o kterém věta mluví:
    termín se tak neposune, když se v textu změní jen verze."""
    vysledek, pocet = [], {}
    for text in nalezy:
        m = re.search(r"`([^`]+)`", text)
        jmeno = m.group(1) if m else "hlídka"
        pocet[jmeno] = pocet.get(jmeno, 0) + 1
        klic = jmeno if pocet[jmeno] == 1 else f"{jmeno} {pocet[jmeno]}"
        vysledek.append({"klic": klic, "zavaznost": "neznámá", "text": text})
    return vysledek


def main():
    koren = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cesta = os.path.join(koren, "app", "package-lock.json")
    with open(cesta, encoding="utf-8") as f:
        lock = json.load(f)

    nalezy = (hlidej_zod(lock) + hlidej_duc(lock) + hlidej_deepmerge(lock)
              + hlidej_tlumene_patche(lock, koren))

    for balicek in ZAPLATY:
        # Rozhoduje **nejnižší** nainstalovaná kopie, ne ta hoistnutá: viz
        # `kopie`. Jedna zaplátovaná kopie nikam nestáčí, dokud vísí
        # zranitelná jiná.
        serazene, necitelne = kopie(lock, balicek)
        for cesta, surova in necitelne:
            nalezy.append(f"Verzi `{balicek}` v `{cesta}` z lockfilu nepřečtu (`{surova}`).")
        if not serazene:
            if not necitelne:
                nalezy.append(f"`{balicek}` v lockfilu není. Buď odešel — a pak se dá hlášení zavřít — nebo se přejmenoval.")
            continue
        v, cesta, _ = serazene[0]
        if zaplatovany(lock, balicek):
            if balicek not in ZAVRENE:
                kde = ", ".join(f"`{c}` {'.'.join(str(x) for x in ver)}" for ver, c, _ in serazene)
                nalezy.append(
                    f"`{balicek}` je zaplátovaný ve **všech** kopiích ({kde}). "
                    "Hlášení se dá zavřít jako vyřešené.")
            continue
        nalezy += hlidej_dopad(balicek, v)

    if os.environ.get("NALEZY_SOUBOR"):
        with open(os.environ["NALEZY_SOUBOR"], "w", encoding="utf-8") as f:
            json.dump({"nalezy": pro_issue(nalezy), "chyby": []}, f, ensure_ascii=False)

    if not nalezy:
        print("Klid: všechny důvody odmítnutí pořád platí a nic těžšího nepřišlo.")
        return 0
    print("Podívej se na odmítnutá hlášení, něco se změnilo:\n")
    for n in nalezy:
        print(f"- {n}")
    return 1


if __name__ == "__main__":
    sys.exit(main())

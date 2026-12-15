#!/usr/bin/env python3
"""Znění souhlasu závodníka drží dvě místa. Tahle kontrola hlídá, že se
nerozešla.

Pravda o znění je `src/OrlickyPohar.Api/Features/Zavody/Souhlas.cs`: ukládá
se k přihlášce i s číslem verze, aby šlo dohledat, s čím kdo souhlasil.
Jenže **vidět** ho musí závodník na webu, a tam stojí v JSX — jako text
s `<b>` a odkazy, ne jako řetězec z API. Dvě kopie téhož právního textu jsou
přesně ta věc, která se rozejde potichu: kdo přidá větu do `Souhlas.cs`,
nezmění tím, co má člověk před očima, když přihlášku odešle.

Kontroluje se dvojí:

  1. PŘIHLÁŠKA Z ÚČTU — `Souhlas.Zneni` proti prohlášení nad tlačítkem
     v `prihlaska/page.tsx` (zaškrtávátko tam bylo do 6. 12. 2026; souhlas
     dává odeslání a skryté pole `souhlas`). Web smí na konci přidat odkazy (vypsání,
     osobní údaje), takže se porovnává začátek: co je v C#, musí na webu
     stát slovo za slovem a ve stejném pořadí.
     Totéž v appce: konstanta `SOUHLAS` v `app/src/lib/souhlas.ts`.
  2. ZÁPIS POŘADATELEM — `Souhlas.ZaKapitana` proti popiskům
     v `sprava/[serie]/prihlasky/[zavod]/page.tsx`. Tam pořadatel
     zaznamenává, co mu kapitán potvrdil; jiné znění než ve formuláři je
     schválně, ale taky se nesmí rozejít.
  3. SOUHLAS U ZAPSANÉ LODI — krok Souhlas v ose lodi (`karta.tsx`,
     prezence 12. 12. 2026). Tlačítko „Kapitán souhlasí" nese plné znění
     v `title` z vlastnosti `souhlasZneni`, a tu stránka plní konstantou
     `SOUHLAS` — tou, kterou měří bod 2. Měří se obojí: tlačítko bez
     znění i stránka, která do karty pošle jiný text, je rozchod.

    python3 tools/kontrola-souhlasu.py

Návratový kód 0 = projde, 1 = rozchod, 2 = kontrola nemá co měřit
(přejmenovaný soubor, zmizelé prohlášení). Ten třetí je tu proto, aby se
kontrola nedala utišit smazáním vstupu.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
SOUHLAS_CS = KOREN / "src/OrlickyPohar.Api/Features/Zavody/Souhlas.cs"
FORMULAR = KOREN / "web/app/serie/[slug]/zavody/[zavod]/prihlaska/page.tsx"
SPRAVA = KOREN / "web/app/sprava/[serie]/prihlasky/[zavod]/page.tsx"
KARTA = KOREN / "web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx"
APPKA = KOREN / "app/src/lib/souhlas.ts"


def konstanty(zdroj: str) -> dict[str, str]:
    """Řetězcové konstanty z C#, včetně těch slepených z jiných konstant.

    Tvar `public const string X = Y + "…" + "…";` se vyhodnotí v pořadí, jak
    stojí: identifikátor se vezme z už přečtených, řetězec doslova. Nic se
    tu neinterpretuje — žádné `string.Format`, žádná interpolace.
    """
    hodnoty: dict[str, str] = {}
    # Středník uvnitř řetězce konstantu nekončí. Do 15. 12. 2026 končil
    # a poslední věta znění („odpovídám já; pořadatel mě…“) se neměřila.
    for jmeno, telo in re.findall(
        r'public const string (\w+)\s*=\s*((?:"(?:[^"\\]|\\.)*"|[^";])*);', zdroj
    ):
        kusy: list[str] = []
        for kus in re.findall(r'"((?:[^"\\]|\\.)*)"|\b([A-Za-z_]\w*)\b', telo):
            if kus[0]:
                kusy.append(kus[0].replace('\\"', '"'))
            elif kus[1] in hodnoty:
                kusy.append(hodnoty[kus[1]])
        hodnoty[jmeno] = "".join(kusy)
    return hodnoty


def z_jsx(text: str) -> str:
    """Čitelný text z kusu JSX: bez komentářů, značek a oddělovačů."""
    text = re.sub(r"\{/\*.*?\*/\}", " ", text, flags=re.DOTALL)
    text = re.sub(r'\{"\s*"\}', " ", text)
    text = re.sub(r"</?[A-Za-z][^>]*>", "", text)
    text = text.replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", text).strip()


def vysek(zdroj: str, od: str, do: str) -> str | None:
    i = zdroj.find(od)
    if i == -1:
        return None
    j = zdroj.find(do, i)
    return None if j == -1 else zdroj[i + len(od) : j]


def main() -> int:
    chybi = [p for p in (SOUHLAS_CS, FORMULAR, SPRAVA, KARTA, APPKA) if not p.exists()]
    if chybi:
        for p in chybi:
            print(f"  ! nenalezeno: {p.relative_to(KOREN)}")
        return 2

    hodnoty = konstanty(SOUHLAS_CS.read_text(encoding="utf-8"))
    zneni = hodnoty.get("Zneni")
    za_kapitana = hodnoty.get("ZaKapitana")
    if not zneni or not za_kapitana:
        print("  ! v Souhlas.cs se nenašlo Zneni nebo ZaKapitana")
        return 2

    spadlo = False
    print("Znění souhlasu: C# proti webu")

    # 1. Přihláška z účtu kapitána.
    # Skryté pole `souhlas` posílá souhlas s odesláním; text, se kterým se
    # souhlasí, je v `<blockquote>` za ním. Bez pole by API přihlášku
    # odmítlo, bez textu by se souhlasilo s ničím — chybí-li jedno, není
    # co měřit.
    formular = FORMULAR.read_text(encoding="utf-8")
    if 'type="hidden" name="souhlas" value="on"' not in formular:
        print("  ! ve formuláři přihlášky nenalezeno skryté pole souhlasu")
        return 2
    blok = vysek(formular, "<blockquote>", "</blockquote>")
    if blok is None:
        print("  ! ve formuláři přihlášky nenalezeno prohlášení")
        return 2
    # Odkazy na konci jsou navíc — porovnává se, co má C#.
    na_webu = z_jsx(blok.split("<Link")[0])
    if na_webu.startswith(zneni):
        print(f"  ✓ formulář nese celé znění ({len(zneni)} znaků)")
    else:
        spadlo = True
        print("  ✗ formulář se rozešel se Souhlas.Zneni")
        print(f"    C#:  {zneni}")
        print(f"    web: {na_webu}")

    # 1b. Nativní formulář appky: jedna konstanta, celá a nic navíc.
    m_appka = re.search(r"export const SOUHLAS\s*=\s*(.*?);\n", APPKA.read_text(encoding="utf-8"), re.DOTALL)
    v_appce = "".join(re.findall(r"'([^']*)'", m_appka.group(1))) if m_appka else None
    if not v_appce:
        print("  ! v appce nenalezena konstanta SOUHLAS")
        return 2
    if v_appce == zneni:
        print("  ✓ appka nese celé znění")
    else:
        spadlo = True
        print("  ✗ appka se rozešla se Souhlas.Zneni")
        print(f"    C#:    {zneni}")
        print(f"    appka: {v_appce}")

    # 2. Zápis pořadatelem. Popisek je bez tečky na konci, text v C# s ní.
    #
    # Od karty přihlášek (7. 12. 2026) je viditelný popisek krátký a plné
    # znění nese zaškrtávátko v `aria-label={SOUHLAS}` — konstanta stojí
    # ve stejném souboru. Měří se proto každé zaškrtávátko `souhlas`:
    # buď nese tu konstantu, nebo má znění přímo v `<label>` jako dřív.
    # Zaškrtávátko bez jednoho i druhého je rozchod, ne „nic k měření".
    zdroj_spravy = SPRAVA.read_text(encoding="utf-8")
    m = re.search(r'const SOUHLAS\s*=\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+);', zdroj_spravy)
    konstanta = "".join(re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))) if m else None
    popisky = []
    for zaskrtavatko in re.finditer(r'<input type="checkbox" name="souhlas" value="ano"([^>]*)/>', zdroj_spravy):
        if "aria-label={SOUHLAS}" in zaskrtavatko.group(1):
            popisky.append((konstanta or "(konstanta SOUHLAS nenalezena)").rstrip("."))
            continue
        # `(?!</?label)` drží hledání v jednom popisku — bez toho se
        # nenalezená `</label>` dohledá o pět obrazovek dál.
        za = re.match(r'((?:(?!</?label).)*?)</label>', zdroj_spravy[zaskrtavatko.end():], re.DOTALL)
        popisky.append(z_jsx(za.group(1)).rstrip(".") if za else "(zaškrtávátko bez popisku)")
    if not popisky:
        print("  ! ve správě přihlášek nenalezen popisek souhlasu")
        return 2
    ocekavane = za_kapitana.rstrip(".")
    rozchody = [p for p in popisky if p != ocekavane]
    if rozchody:
        spadlo = True
        print(f"  ✗ popisek pořadatele se rozešel se Souhlas.ZaKapitana ({len(rozchody)} z {len(popisky)})")
        print(f"    C#:  {ocekavane}")
        for p in rozchody:
            print(f"    web: {p}")
    else:
        print(f"  ✓ popisky pořadatele ({len(popisky)}) nesou ZaKapitana")

    # 3. Souhlas u zapsané lodi: formulář `souhlasAkce` v kartě.
    karta = KARTA.read_text(encoding="utf-8")
    formulare = re.findall(r"<form action=\{souhlasAkce\}>(.*?)</form>", karta, re.DOTALL)
    if not formulare:
        print("  ! v kartě přihlášek nenalezen formulář souhlasu (souhlasAkce)")
        return 2
    bez_zneni = [f for f in formulare if "title={s.souhlasZneni}" not in f]
    predava = re.search(r"souhlasZneni:\s*SOUHLAS\b", zdroj_spravy)
    if bez_zneni or not predava or not m:
        spadlo = True
        if bez_zneni:
            print(f"  ✗ tlačítko souhlasu v kartě bez plného znění ({len(bez_zneni)} z {len(formulare)})")
        if not predava:
            print("  ✗ stránka nepředává kartě znění konstantou SOUHLAS (souhlasZneni: SOUHLAS)")
    else:
        print(f"  ✓ souhlas u zapsané lodi ({len(formulare)}) nese SOUHLAS, tedy ZaKapitana")

    print(
        "\n  Mez téhle kontroly: hlídá shodu dvou textů, ne jejich správnost.\n"
        "  Že znění odpovídá tomu, co vypsání žádá, nepozná — to je úsudek,\n"
        "  ne porovnání."
    )
    return 1 if spadlo else 0


if __name__ == "__main__":
    sys.exit(main())

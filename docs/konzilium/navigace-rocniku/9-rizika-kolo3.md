# 9-rizika — kolo 3

## Rozhodnutí

- **H1: (b) pata okna regaty.**
  - (a) by nechala úpravu jedno rozbalení od ruky. Změna data u odjeté
    regaty přitom rozešle push všem sledujícím a ten se vzít zpátky nedá
    (`KalendarSprava.cs:440–467`).
  - (c) by vzala funkci, kterou je občas nutné použít (překlep v datu), a to
    porušuje pravidlo 3 zadání.
  - Formulář změny data u každé neplánované regaty má nad tlačítkem nést
    větu „Pošle upozornění všem, kdo ročník sledují".
- **H2: (a) obrysové tlačítko na řádku.**
  - Potvrzení termínu se vrací jedním krokem zpět (`Kalendar.cs`, sousední
    stav).
  - Nic nerozesílá, protože push vyvolá jen změna data (`JdeOPresun`).
  - Jednoklepový úkon na řádku tedy riziko nenese.
- **H3: (a) dlaždice Vypsání, model beze změny.**
  - Zveřejnění dokumentu a stav `Vypsany` zůstanou na serveru dvě volání se
    dvěma kontrolami práv.
  - Svázání podle (b) mění chování serveru uprostřed úklidu navigace.
- **H4: (a) poslední krok Dne regaty.**
  - Jakmile má regata rozjížďky v poháru, Odjeto se nevrátí
    (`Kalendar.cs:135–139`).
  - Jen v Dni regaty člověk zároveň vidí, že dojezdy jsou zapsané.
  - V patě „Stav regaty" by stálo vedle „Zrušit" a kroků zpět. Pata pak
    nese jen to, co o ní říká `AGENTS.md`.
  - Automat po dvou dnech na tom nic nemění: řeší zapomenutí, ne předčasné
    klepnutí.
- **H5: zdržuji se.** Jméno je věc 4-jazyka. Za můj obor platí jen to, že
  nadpis nesmí slibovat stav, který loď nemá.
- **H6: (b) Regaty.**
  - Regaty jsou cíl, který není nikdy prázdný: seznam regat ročníku je tam
    vždycky.
  - Co teď vydá úkol jen podle dne a stavu. Mimo závodní den by přesměrování
    přistálo v „Teď nic nečeká" a cesta, kterou měla záložka, by tiše zmizela.
  - Pořadatel celého ročníku tam navíc nemusí frontu revizí vidět (otázka
    6-byznysu z kola 1).

## Co nesmí spadnout pod stůl

1. Přesměrování staré adresy i návrat po zápisu musí nést celý dotaz a kotvu
   (`chyba`, `kde`, `zpet=akce`, `#termin-…`, `#lod-…`). Hlídat to má zkouška
   v `web/testy/`, která odmítnutý zápis pošle starou i novou cestou
   a čeká hlášku.
2. Detail lodi stojí na API přihlášek a o každém tlačítku rozhoduje pole
   z odpovědi API, ne `smi()` ve webu. Jinak rozhodčí potichu přijde
   o deaktivaci.

# Průchody a use casy — po schůzce s Milošem (14. 12. 2026)

Filip s Milošem prošli celý pohár i appku. Z výhrad plyne: **teď se dotahují
základní věci, nic nového navíc.** Tenhle dokument drží priority a use casy,
podle kterých se budou ladit průchody a testovat. Je to **úvodní verze**,
Filip ji bude upřesňovat; kroky a kritéria se doplní až s ním.

Starší scénáře zkoušek ovládání po rolích jsou v
[SCENARE-OVLADANI.md](SCENARE-OVLADANI.md). Tenhle soubor je nepřepisuje,
staví nad nimi seznam toho, co musí projít.

## Co do toho vstupuje

Dvě konzilia ze zadání z 9. 12. 2026 platí a ještě neproběhla. Jejich
závěry budou rozhodnutí pro Filipa a use casy na ně navážou:

- **navigace webu a appky po rolích** → `docs/konzilium/navigace/` (hlavní
  menu, menu účtu, drobečky, okno regaty, nabídka appky);
- **průchody správy pro rozhodčího** → `docs/konzilium/pruchody-spravy/`
  (kam Miloš přistane po přihlášení, minulé ročníky, klepnutí k prezenci,
  výsledkům, startu a trati).

Taby správy ročníku už vyřešilo konzilium `docs/konzilium/navigace-rocniku/`
(10. 12., postaveno). Use casy kapitána jsou v
`docs/konzilium/vstup-kapitana/USE-CASES-KAPITAN.md`, průchody rozhodčího
v `docs/konzilium/rozhodci-2/REVIZE-PRUCHODU.md`.

## Priority

| # | Kde | Co | Stav po schůzce |
|---|---|---|---|
| P1 | appka | **Řízení regaty:** start, cíl a chytání lodí v cíli. Vyčistit. | výhrady, upřesní Filip |
| P2 | appka | **Stavitel trati:** na schůzce nefungoval, šly z appky mazat věci, které neměly, a byly tam další vady. | **vada**, upřesní Filip |
| P3 | appka | **Appka závodníka:** vidět, co se na regatě děje; přihláška na regatu a správa posádky. | přihláška a posádka **nejsou hotové** |
| P4 | web | **Jedna přihláška:** přihláška na regatu a přihláška do poháru je totéž. Loď, která v poháru ještě není, se první přihláškou na regatu přihlásí i do poháru. | nové pravidlo |
| P5 | web | **Den regaty, stavitel trati, přihlašování a sestavování posádek** | k průchodu |
| P6 | web | **Neergonomické věci v přihlášce** | upřesní Filip |
| P7 | appka | drobné úpravy | upřesní Filip |

**Pravidlo 7 platí i teď** (AGENTS.md): stavitel trati, start a cíl jsou
laděné obrazovky. Oprava vady se dělá rovnou. Cokoliv, co mění rozvržení,
pořadí nebo chování, jde nejdřív jako srovnání *teď × návrh*.

## Kde jsou use casy

**Seznam use casů je v [USE-CASES.md](USE-CASES.md).** Spojuje tuto schůzku
se závěry všech konzilií. Tenhle soubor drží jen záznam schůzky a priority
z ní. Jsou to hypotézy z nočního přepisu a Filip je potvrdí nebo opraví.

Původní body W1–W11, A1–A4 a Z1–Z4 jsou v USE-CASES.md sloučené takto:

| Bylo | Je |
|---|---|
| W1 | PL1 |
| W2 | PL2 |
| W3 | PL6 |
| W4 | PO1, PO3 |
| W5 | DR2 |
| W6 | VR1 |
| W7 | UR1 |
| W8 | TR1 |
| W9 | DR1 |
| W10 | VY1 |
| W11 | VY7 |
| A1 | TR2, TR3 |
| A2 | ST1 |
| A3 | CI1 |
| A4 | CI2, VY1 |
| Z1 | ZA1 |
| Z2 | ZA2 |
| Z3 | ZA3 |
| Z4 | ZA4 |

## Co upřesní Filip

- konkrétní vady stavitele trati a co se dalo smazat (P2);
- výhrady k řízení startu a cíle (P1);
- neergonomické věci v přihlášce (P6);
- drobné úpravy appky (P7);
- otevřené otázky v USE-CASES.md.

# Společné zadání pro konzilium nad rolí (živé)

Verze 2 — po kapitánovi a rozhodčím (5. 12. 2026). Doplňuje se po každé roli
(viz `README.md`); co se změnilo, je v `RETROSPEKTIVY.md`.

## Měřítka každého průchodu (Filip, 5. 12. 2026)
1. **Přehlednost** — vím, kde jsem, v jakém stavu je moje věc a co dál.
2. **Jednoduchost** — málo pojmů, málo rozhodování.
3. **Efektivita** — málo kroků, žádné návraty „jestli už“.
4. **Polidštění** — mluví se mnou jako člověk, ne jako databáze.

Řešení, které přidává pojmy, rozhodování nebo kroky, je proti zadání,
leda by bez něj průchod nešel projít. Doménu nepřestavujeme.

## Otázka na každou obrazovku
Je uspořádaná podle **úkolů uživatele**, nebo podle **entit modelu**?
Stav z modelu (Ceka, KDoplneni, Pozadavek, nárok, vazba, klíč) nemá na
obrazovce co dělat, pokud ho uživatel nepozná ze svého světa.

## Co musí zadání role obsahovat (od verze 1)
- **Kde a pod jakým tlakem role pracuje:** místo, čas, jedna/dvě ruce,
  síť, fronta. Měřítko rychlosti, je-li (klubovna: čas u stolu na jednoho).
- **Protějšky:** kdo na roli čeká a na koho čeká ona; úkon se posuzuje
  z obou stran (kapitán čeká na rozhodčího → co rozhodčí vidí a kolik
  mu to dá práce).
- **Web i appka** u každého use casu, i když appka dnes nic neumí.
- **Skutečný nositel role** (jméno, co už rozhodl — např. `OTAZKY-MILOS.md`)
  a otázky, které mu jdou poslat.
- **Co je už rozhodnuté** v předchozích rolích (odkaz na závěry), aby se
  znovu neotevíralo — a co z nich se týká této role.

## Výstup konzilia
Use case po use casu s přesným průchodem (start → kroky → konec), změřeno
na šířce telefonu (390 pt), s místem v kódu. Kdo nese úkon na druhé straně.

## Vzory, které se už ukázaly (z kapitána)
1. **Stav na jednom místě.** Každá role má jedno místo, kde vidí, v jakém
   stavu je její věc — ne druhou stránku „Moje …“.
2. **„Co teď“ nahoře.** Jen když má role něco udělat: jedna věta, jeden
   plný úkon. Jinak se nezobrazuje.
3. **Štítek stavu = jeden komponent**, vždy se slovem, nikdy jen barva;
   stav slovy uživatele, ne enumem (Ceka, KDoplneni …).
4. **Od kdy, kdo rozhoduje a jeho kontakt** u každé čekající věci.
   Žádné „ozvi se“ bez jména a kontaktu.
5. **Žádná slepá cesta:** co úkon slibuje druhé straně („kapitán uvidí
   důvod a opraví“), musí na druhé straně existovat. Úkon se nabízí
   podle téhož pravidla, jako ho pustí server.
6. **Nejvýš jedno plné tlačítko na kartu** a je to hlavní úkon; výjimky
   (odebrat, smazat) v rozbalení, červená až ve druhém klepnutí.
7. **Slovník v jedné konstantě hlídaný testem** (`slovnik.test.ts`);
   slova z modelu (nárok, vazba, klíč, požadavek) z obrazovky pryč.
8. **Pod tlakem přesunout práci k tomu, kdo čeká.** U stolu jen to, co bez
   úředníka nejde; zbytek na telefon člověka ve frontě (QR, lístek).
9. **Nevratné úkony** (předání, mazání, zneplatnění) v jedné transakci
   s tím, co je s nimi spojené, a se zápisem, kdo a kdy.
10. **Měřit cesty stejnými jednotkami** (K = klepnutí, P = psaní) před
    stavbou i po ní.
11. **Nepravda na obrazovce je krok 0.** Věta, která slibuje něco, co se
    na druhé straně nestane, se opraví hned, nezávisle na pořadí stavby.
12. **Úkol podle příznaku serveru, ne podle role.** Karta v Co teď se
    ukáže, jen když úkon projde (`jdeUznat`, `smiUznat` …); výpadek
    zdroje se ohlásí, nesmí vypadat jako „nic nečeká“.
13. **Jedna mapa stavů napříč rolemi** — kapitán, rozhodčí i veřejnost
    vidí pro týž stav totéž slovo a barvu (pět významů barev).
14. **Hledání a kotva** na každém seznamu, kde se pracuje dávkou nebo ve
    frontě: pole „loď, plachta nebo kapitán“, po úkonu na další čekající.

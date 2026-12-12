# Plátno proti kódu — co z návrhu tabule stojí a co ne

Porovnáno 12. 12. 2026 na Filipovu žádost („ukaž mi plátno s designem
sportovního přenosu" → „porovnej"). Důvod byl ten, že se v soupisu otázek
objevila otázka na podobu mezi startem a dojezdem a vypadalo to jako regrese.

**Není to regrese.** V historii tabule není žádný revert a dávky 1–4 ze
závěru konzilia jsou postavené (`9a60afc7`, `87090dc8`, `6925eb25`,
`b6affaa5`). Rozdíl je jinde: **plátno je o kus dál než kód**, a to na
místech, která si závěr sám označil za nedokončená.

## Jak to vzniklo

- Desky: artefakt [Režie tabule — návrh podob](https://claude.ai/artifact/SkU337ZtyHzLLaGjVGj8H4),
  vyrenderováno z živé verze, 1920 × 1080, Chromium.
- Běžící tabule: `web` proti `fake-api-den-regaty`, stránka
  `/serie/2026-nanecisto/zavody/izolepa/tabule`, podoby přepnuté
  demo menu, tmavé schéma, stejné rozlišení.
- **Dvě desky se nevyrenderovaly celé.** `Rank` a `Konec` mají
  v opakovaných řádcích nevyplněné šablony (`{{ l.nazev }}`,
  `{{ r.poradi }}`) — mimo plátno se nevykreslí. Čte se z nich jen
  kostra; totéž platilo pro snímky z 10. 12.

## Deska po desce

### `Main` — podoba startu

Deska kreslí **hotovou startovní proceduru**: název signálu s vlajkou
(*Přípravný signál*), velké hodiny `3:48`, osa tří signálů s časy
(Výzva 11:55 · Přípravný 11:56 · Start 12:00), věta *„Na startu 22 lodí ·
v ročníku je přihlášeno 37"*, vpravo panel **NA STARTU** po třídách
v pořadí poháru, dole tři karty rozjížděk a pás *„O co se jede"*.

V kódu je to rozdělené a chudší:

| stav | co kód ukáže |
|---|---|
| procedura před **první** rozjížďkou | `listina` — 22 lodí se jmény kormidelníků a stavem telefonu; odpočet jen jako panýlek |
| procedura před **další** rozjížďkou | `pauza` — velké hodiny ano (`pauza.tsx:75` přepne popisek na „do startu"), pod nimi pohár po zastávkách |

Chybí: vlajka a jméno signálu, osa tří signálů, počet na startu proti
přihlášeným, panel NA STARTU v pořadí poháru, pás „o co se jede".

**Důsledek pro soupis otázek:** otázka „jakou podobu má mít start" byla
položená zbytečně — konzilium ji nakreslilo. Otázka zní, jestli tu desku
postavit.

### `Zavod-mapa` — jede se a polohy chodí

Největší rozdíl, a není kosmetický.

| | deska | kód |
|---|---|---|
| podklad | tmavé plátno s trajektoriemi | **skutečná mapa se světlými dlaždicemi** |
| souboj | karta `POHÁR · SOUBOJ` s větou, proč ten souboj něco znamená | karta souboje stojí (vybírá se podle dopadu do poháru), ale bez věty o poháru |
| vpravo nahoře | `KDO VEDE NA IZOLEPĚ` — vítěz každé třídy | není |
| seznam | `NA VODĚ` se sloupci **Z** (regata) a **P** (pohár) | `CELÉ POLE — POŘADÍ` se stavem signálu |
| dole | tři karty rozjížděk + pás `POHÁR PO DVOU ZASTÁVKÁCH` | pás pořadí po třídách + proužek sponzorů |

Světlá mapa na tmavé tabuli je velká svítící plocha, se kterou deska
nepočítá vůbec. Sloupce Z/P a karta o poháru čekají na pořadí série před
dnešní zastávkou v API (otevřená otázka 2 v závěru).

### `Zavod-bez-poloh` — jede se, polohy nechodí

Deska: nadpis *„Jede se 3. rozjížďka"*, `OD STARTU 24:10`, věta *„Z vody
nehlásí nikdo polohy. Tahle rozjížďka do poháru nejde; dole je dojezd té
druhé, která jediná ano."*, pod tím **dojezd** po třídách s údaji
*„x. v poli"* a *„P n."*.

Kód tuhle situaci řeší podobou `pauza`, která ukazuje **body**, ne dojezd
a ne pořadí v poli. Nadpis o běžící rozjížďce kód má (dávka 3), zbytek ne.

### `Rank` — pořadí celého pole

Kostra sedí s tím, co kód kreslí vpravo v podobě `mapa`. Deska navíc nese
pás `CO MĚNÍ CO` s větou o dopadu prohození do poháru a panel
`CO TABULE HLÍDÁ`. Obsah řádků se mimo plátno nevykreslil.

### `Pauza` — mezi rozjížďkami

Deska: `DALŠÍ START 14:00 · za 38 minut`, pod tím *„O co se jede"* po
třídách — a u každé třídy **napsaná věta** (*„Šest lodí a mezi prvními
dvěma jeden bod. SOCKA je třetí se stejným součtem jako ČERVENÉ CAFE."*),
dole *„Příště FxCK Cancer, 11. července"*.

Kód: velké hodiny ano, pod nimi `POHÁR PO DOSAVADNÍCH ZASTÁVKÁCH` se
šipkami posunu. Věty u tříd ani „příště" ne.

### `Po-dojeti` — minuta po dojetí

Deska: přehrávka *„2. rozjížďka od startu do cíle · 28 minut ve třiceti
sekundách"*, karta *„Dojelo 22 lodí · pořadí se zapisuje"*, vpravo časy
dojezdu, pás `CO TO UDĚLÁ S POHÁREM` s propočtem (*„FAMILY LADY by
v Nad7m šla z 16. na 2. místo · dokud rozhodčí nepotvrdí, je to jen
propočet"*).

Kód: přehrávka záznamu po dojetí stojí (dávka 3), ale běží na mapě.
Propočet dopadu do poháru chybí — zase to pořadí série.

### `Konec` — po regatě

Deska: nadpis *„Izolepa 2026 má tři vítěze"*, karta vítěze, *„Co se dnes
změnilo v poháru"* a pás `PŘÍŠTĚ`.

Kód: panel *„Co se dnes změnilo v poháru"* stojí a vypadá dobře. Nadpis
o vítězích, karta vítěze ani „příště" ne; podoba `konec` jinak ukazuje
body po třídách.

## Co kód má a deska s tím nepočítá

Pruh upozornění, logo s názvem regaty, pás průběžného pořadí série
a **proužek sponzorů**. Není to rozpor — deska kreslí obsah, ne celé
šasi — ale pás série a sponzoři zaberou spodních zhruba 20 % obrazovky.
Při stavbě kterékoliv desky to narazí jako první.

## Co se z toho postavilo hned (12. 12. 2026)

Filip rozhodl pořadí — *„nejdřív tmavá mapa"*, pak `Main` — a obojí je
v kódu:

1. **Tmavý podklad mapy.** Dlaždice se na tabuli filtrují
   (`invert` + `hue-rotate`, `globals.css` u `.nacrt-na-tv`), takže voda
   zůstane modrá a les zelený, jen ztmavlé. Druhý zdroj dlaždic se
   nepřidával: tmavé podklady chtějí účet nebo uvedení dalšího
   poskytovatele. **Platí jen na tabuli** — tracker ve správě
   i projednání kreslí tatáž komponenta a tam je podklad dál světlý.
2. **Podoba `start`** podle desky `Main`: fáze procedury, odpočet přes
   půl obrazovky, osa tří signálů s časy a pole po třídách v pořadí
   poháru. Pravidlo stojí v `startNaRade` (`lib/rozjizdky-tabule.ts`)
   a hlídá ho `web/testy/start.test.ts`.

**Tři vědomé odchylky od desky**, všechny směrem k ubrání:

- **Vlajky se nekreslí.** Deska má u fáze vlajku; tabule nemá odkud
  vědět, který hadr vyletí — může jet P, I, Z, U i černá, a řídí to
  rozhodčí. Fázi lze pojmenovat podle času, vlajku tvrdit ne. Stejný
  důvod už stál u `PROCEDURA_S`.
- **Čtyři lodě ve třídě místo šesti, a třídy ve dvou sloupcích.** Deska
  počítá s panelem přes celou výšku, jenže tabuli ukrajuje pás pořadí
  série a proužek sponzorů: na pole zbylo 518 px proti 795, které tři
  třídy pod sebou potřebují. Ve dvou sloupcích se vejdou celé.
- **Chybí „v ročníku je přihlášeno 37".** Počet přihlášek do ročníku
  snímek nenese a dopočítat ho z průběžného pořadí by znamenalo tvrdit
  číslo, které z něj neplyne.

**Procedura přebíjí i mapu** a nepodléhá hysterezi podob: pět minut je
daných hodinami, ne hlásícími se loděmi, takže nemá čím blikat — a
držet „do startu 0:00" minutu a půl nad rozjetým polem by byla lež.

## Shrnutí

Rozdíly jsou dvojího druhu a nemíchat je:

1. **Čeká na data.** Sloupce Z/P, karta o poháru u souboje, propočet
   dopadu po dojetí, věty u tříd v pauze. Všechno stojí na pořadí série
   před dnešní zastávkou, které API nevydává (otevřená otázka 2).
2. **Čeká na stavbu a na rozhodnutí.** Podoba startu (`Main`), tmavý
   podklad mapy místo světlých dlaždic, nadpis a karta vítěze v `konec`,
   dojezd místo bodů v `Zavod-bez-poloh`.

A jedna věc, která nečeká na nic: **v ročníku 2026 nenastala podoba
`mapa` ani jednou**, protože se neposílaly polohy. Dokud se nepotvrdí,
že tracking z telefonu chodí, zůstane nejhezčí část plátna nepoužitá.

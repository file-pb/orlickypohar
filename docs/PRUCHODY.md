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

## Jak se use case zapisuje

Každý use case má: **kdo** · **cíl** · **kde** (appka / web, obrazovka) ·
**hotovo, když** (co se dá na konci ověřit) · **stav**. Kroky průchodu se
doplní s Filipem a pak se z nich stane test. Bez kroků to zatím je jen
seznam toho, co musí projít.

Stav: `vada` = nefunguje · `chybí` = není postavené · `k průchodu` = je
postavené, ale nikdo to celé neprošel · `prošlo` = prošlo s Filipem nebo
Milošem.

## Web — správa ročníku a regaty

### Lodě a přihlášky

- **W1 · Kapitán přihlásí loď, která v poháru ještě není, na regatu.**
  Kdo: kapitán. Hotovo, když: jednou přihláškou vznikne loď, přihláška na
  regatu i přihláška do poháru a kapitán nic nevyplňuje dvakrát.
  Stav: `chybí` (P4).
- **W2 · Kapitán přihlásí na regatu loď, která už v poháru je.**
  Hotovo, když: vyplní jen to, co se pro regatu liší, a loď se objeví
  v prezenci. Stav: `k průchodu`.
- **W3 · Správce ročníku přijme loď do poháru a opraví jí údaje** (kategorie,
  plachta, jméno). Hotovo, když: změna se propíše do výsledků a prezence.
  Stav: `k průchodu`.
- **W4 · Kapitán sestaví posádku:** přidá a odebere člena, pozve ho
  k účtu. Hotovo, když: posádka je vidět u lodi na webu i v appce.
  Stav: `k průchodu`, upřesní Filip.
- **W5 · Prezence v den regaty:** startovné, kapitán, telefony, souhlas,
  příjezd. Hotovo, když: každý krok jde udělat, změnit i vrátit.
  Stav: `k průchodu` (osa prezence opravena 13. 12.).

### Závody a účty

- **W6 · Pořadatel vypíše regatu:** termín, místo, údaje, zveřejnění.
  Hotovo, když: regata je vidět veřejně a jde se na ni přihlásit.
  Stav: `k průchodu`.
- **W7 · Správce spravuje účty:** role, kdo je kapitán lodi, odebrání
  práv. Hotovo, když: změna platí hned a nic se nedá udělat bez práva.
  Stav: `k průchodu`.

### Trať, den regaty a výsledky

- **W8 · Rozhodčí naplánuje trať na webu.** Hotovo, když: trať z webu je
  v appce stejná a appka ji může přijmout. Stav: `k průchodu` (P5).
- **W9 · Den regaty projde celým jízdním řádem**, od prezence po uznání.
  Hotovo, když: na každém kroku je jasné, na koho se čeká, a nic se nemusí
  hledat jinde. Stav: `k průchodu`.
- **W10 · Rozhodčí uzavře výsledky rozjížďky:** porovná zápisy, vyřeší
  protesty a uzná výsledky. Hotovo, když: uznané výsledky jsou veřejně
  a jde je vrátit k opravě. Stav: `k průchodu`.
- **W11 · Výpočet výsledků:** body regaty, škrty, pořadí seriálu.
  Hotovo, když: sedí se sešitem rozhodčího (`SerieTests`). Stav: `prošlo`
  v testech, s Milošem neprošlo.

## Appka — řízení regaty (rozhodčí)

- **A1 · Postavit trať v appce a přijmout ji.** Hotovo, když: trať jde
  postavit od nuly, opravit a přijmout, a nic se nedá smazat omylem.
  Stav: `vada` (P2).
- **A2 · Odstartovat rozjížďku:** odpočet, signály, odklad, předčasný
  start, všeobecné odvolání. Hotovo, když: start jde provést jednou rukou
  a druhý telefon ukazuje totéž. Stav: `k průchodu` (P1).
- **A3 · Chytat lodě v cíli:** klepnutí, poznávací znak, dva
  zapisovatelé. Hotovo, když: žádná loď se neztratí a zápisy obou
  zapisovatelů jdou porovnat. Stav: `k průchodu` (P1).
- **A4 · Ukončit rozjížďku a předat ji k uznání.** Hotovo, když: na webu
  je rozjížďka hned v kroku uznání. Stav: `k průchodu`.

## Appka — závodník

- **Z1 · Vidět, co se na regatě děje:** kdy je start, odklad, trať,
  kdo dojel, výsledky. Hotovo, když: závodník se nemusí nikoho ptát.
  Stav: `k průchodu` (P3).
- **Z2 · Přihlásit loď na regatu z appky** (podle pravidla jedné přihlášky,
  W1). Stav: `chybí`.
- **Z3 · Spravovat posádku z appky.** Stav: `chybí`.
- **Z4 · Trasování během rozjížďky:** zapne se a vydrží celou rozjížďku.
  Stav: `k průchodu`.

## Co upřesní Filip

- konkrétní vady stavitele trati a co se dalo smazat (P2);
- výhrady k řízení startu a cíle (P1);
- neergonomické věci v přihlášce (P6);
- drobné úpravy appky (P7);
- kroky průchodu u každého use casu.

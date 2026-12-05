# Vizuální design — kolo 2

Ověřeno na běžícím webu (`curl -b op_token=filip`, ročník `2026-nanecisto`):
HTML Co teď a Přihlášek ročníku; rozvržení na 390 pt dál z CSS, nevykreslené.

## Kde ustupuju
- **C — rozprava.** Přijímám 5-jachting: rozprava není pravidlový okamžik
  a druhý den se nekoná. V kole 1 (bod 7) jsem ji tak nazval podle scénáře.
  Z mého bodu zůstává jen váha, ne jméno: úkon, kterým začíná den (jak ho
  pojmenuje 4-jazyk, např. *Otevřít závodní den*), je **jediné plné
  tlačítko** na stránce Živé polohy; *Uložit* obrysově. Spuštění prvním
  vyzývacím znamením z appky beru — ubírá úkon, nic nepřidává. Karta
  v Co teď (1, 3) mi nevadí, viz Shoda 3.
- **H — potvrzení v cíli.** Přijímám 1-ergonomie a 9-rizika: čtyři vzácné
  úkony (`cil.tsx:345,388,422,484`), nic se neztratí a web je záloha appky.
  Nedávám to do závěru. Trvám jen na tom, že **další** `window.confirm`
  na vodní obrazovky nepřibude (stejně to chce 1-ergonomie).
- **A — výjimky u stolu.** Věcně nehlasuju. Pokud vyhraje varianta
  5-jachting (pořadatel zapíše hosta, rozhodčí schválí večer), z designu
  jedna podmínka: host má v seznamu regaty **štítek se slovem** (*host*),
  ne jen chybějící kategorii, aby ho rozhodčí večer našel na první pohled.

## Kde držím
- **B — předání lodi.** Plné tlačítko nesmí nést *Předat* samo
  (`prihlasky/page.tsx:291`, dnes jediné plné `.tlacitko` na kartě).
  Ergonomie (druhé klepnutí, 2 K) a rizika (jedna transakce, věta se jmény)
  si neodporují a já mezi ně nic nepřidávám: plný je jen celý úkon
  *Předat a schválit*, a to až uvnitř druhého klepnutí; *Zamítnout* je
  obrysově a **ne ve stejné řadě** `.stavy` (omyl palcem, 1-ergonomie 7).
  Pořadateli ročníku tlačítko nekreslit (závěr kapitána; serverová brána
  je věc 9-rizika). Přesvědčilo by mě jen měření, že plná výplň u předání
  nevede k omylům — žádné nemáme.
- **D — zástup.** Držím viditelnost na **obou stranách**: jeden řádek
  *Zapisuje: … · uznává: …* (3-ux) v hlavičce regaty, který vidí rozhodčí
  i pořadatel, a jen když se odchyluje od výchozího stavu, aby nebyl šum.
  K tomu podporuju jeden úkon místo dvou `<select>` (1-ergonomie: 2 K
  místo ≈7 K + S) — ubírá rozhodování, ne přidává. Jestli se úkon jmenuje
  *Zastoupit na této regatě* (5), nechám 4-jazyku; kdo přepne v posteli,
  9-rizikům.
- **E — slovník stavů.** Navrhuju slovo a **k němu barvu**, protože bez
  pevné dvojice slovo–barva se rozjede znovu (kolo 1, bod 3):

  | Stav | Slovo (návrh) | Barva / tvar | Proč |
  |---|---|---|---|
  | `Pozadavek` | *nová přihláška* (4) | obrys `--pozor-pismo` #a05d00 (5,17:1) | čeká **na tebe** — jediná oranžová v seznamu |
  | `KDoplneni` | *u kapitána* / *vráceno* | `--tlumeny`, čárkovaný | čeká **na druhého**, dnes stejné pravidlo jako požadavek (`globals.css:2219-2220`) |
  | `Prihlasena` | *zapsaná* (slovník kapitána) | `--tlumeny` | rozhodnuto v závěru kapitána |
  | `Potvrzena` | *na místě* (4) | `--stav-vypsany` | kratší než *po prezenci* — na 390 pt se vejde do štítku na jeden řádek vedle jména |
  | `Zrusena` | *odřekla* (4) | `--tlumeny` | dnes červená jako vyloučená (`2216`) — hlásí problém, který není |
  | `Vyloucena` | *vyloučená* | `--stav-zruseny` | jediný opravdu negativní stav |
  | výsledky | *předběžné* / *uznané* (4) | `--tlumeny` čárkovaně / `--voda` | modrá = „je to venku a platí", jak tvrdí tokeny (`globals.css:58-62`) |

  Pět významů barev a nic víc: čeká na tebe · čeká na druhého · v pořádku ·
  platí venku · mimo hru. Tatáž mapa pro přihlášku ročníku (dnes bez barvy),
  regatu a výsledky.
- **G — hromadné schválení obnov.** Podporuju 1-ergonomie, s vizuální
  podmínkou proti slepému razítku: každá obnova má na kartě štítek
  *obnova*, tlačítko *Schválit všechny obnovy (N)* stojí **nad** skupinou
  a výčet jmen je viditelný bez rozbalení. Jedno plné tlačítko pro skupinu,
  karty pod ním bez vlastního plného *Schválit*.

## Kde jsme se shodli
- **1** — ano; vizuálně: karta *K doplnění* nesmí v Co teď vypadat jako úkol.
- **2** — ano. Odpověď 1-ergonomii (vejde se nad ohyb?): viz Nové 1 —
  vejde, jen pokud pruh ročníku nezabere čtyři řádky.
- **3** — ano; doplňuju jen hierarchii z kola 1 (bod 5): úkol, na který
  čeká protějšek, má levou hranu `--pozor`, fakt nevypadá jako úkol.
- **4** — ano, to je můj bod 7 z kola 1.
- **5, 6, 7** — ano, mimo můj obor, nenamítám.
- **F** — vyloučenou neukazovat (8-pr) a řádek o deaktivaci v pruhu
  uznání: z designu jen, že řádek má tvar `radekOpravy`, žádný nový prvek.
- **I** — mimo obor, nenamítám.

## Nové, co vylezlo z cizích posudků
1. **Na 390 pt je navigace těžší než úkoly (k Shodě 2 a 3).** Co teď
   vykresluje nad úkoly `ul.seznam.dlazdice-sekci` s 8 dlaždicemi (Co teď,
   Regaty, Kalendář, Zápis výsledků, Přihlášky, Lodě a kapitáni, Novinky,
   Oprávnění — ověřeno v HTML). Na dotyku je to mřížka `minmax(10rem,1fr)`
   (`globals.css:6819-6822`) = 2 sloupce → **4 řádky** po ≥44 px, každá
   dlaždice s 5px barevnou hranou a tónovaným podkladem (`2395-2398`).
   Úkoly pod tím jsou holé bílé `.karta` (`716`). Odhad z CSS: hlavička
   67 px + drobečky + 4 řádky dlaždic ≈ 220 px + nadpis → první úkol začíná
   kolem 400 px, pole hledání (Shoda 2) by stálo pod tím. Na iPhonu SE
   (667 pt) je první úkol na hraně ohybu. **Návrh:** na `max-width: 48rem`
   pruh ročníku sbalit do jedné řady (posuvné taby nebo „Další…") — 3-ux
   a 1-ergonomie ať řeknou, jestli to nevadí hledání.
2. **Červená jako tapeta (k bodu B a k R2).** Na přihláškách ročníku je
   37× `details.druhe-klepnuti.nebezpecne`, z toho **34× „Deaktivovat…"**
   na každé lodi *v poháru* (HTML, `summary` v `--stav-zruseny`,
   `globals.css:3608`). Červená, která má varovat, stojí na každé kartě;
   jediná čekající loď a její *Odmítnout…* v ní zanikne. **Návrh:** summary
   druhého klepnutí v `--tlumeny`, červené až rozbalené tlačítko
   (`3617`) — ladí s mým bodem 1 z kola 1, nic se nepřidává.
3. **Živý doklad k bodu 2 z kola 1.** Stejné HTML: 34× `<span
   class="stitek">v poháru</span>` a 25× `<span class="stitek">Nad7m</span>`
   — stav a kategorie jsou tentýž šedý prvek. Potvrzeno na datech, ne jen
   v kódu.

## Podmínka
Jeden komponent štítku stavu se slovem a **jednou mapou barev** (pět
významů z bodu E) pro přihlášky ročníku, regaty i výsledky, hlídaný testem
vedle `slovnik.test.ts`. Bez něj každý další obor dál maluje stav vlastní
barvou a pravidlo „barva znamená pořád totéž" neplatí.

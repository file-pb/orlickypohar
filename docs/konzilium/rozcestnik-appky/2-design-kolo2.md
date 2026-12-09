# Vizuální design — kolo 2

Oprava kola 1: horní okraj na 390 × 844 je 59 pt, ne 47 (`1-ergonomie`);
výšky panelu jsou o 12 pt vyšší, závěry beze změny.

## Kde ustupuju

- **Řádek s verzí (zápis bod 2): od „zrušit" ustupuji k „sloučit do popisu
  *Účet a nastavení*"** (`9-rizika`, `1-ergonomie`). Vadila mi skrytá
  afordance: 12 pt `tlumeny`, který vypadá jako poznámka a je to terč
  (`kebab.tsx:276–285`). Důvod, proč řádek vznikl (`ROZCESTNIK.md:297`,
  vidět bez hledání, na čem appka jede), popis *Účtu* splní: šedá druhá
  řádka 13 pt pod položkou, na kterou se stejně klepe, s textem z
  `verzeKratce`. Jeden terč místo dvou na tentýž cíl.
- **Web: od patičky ustupuji ke „zrušit z teček"** (`1`, `3`): leží
  v Účtu (`ucet.tsx:146`) a patička byla přeskupení, ne zkrácení.
- **Členění mezerou 12 pt (B2): ustupuji.** Po zeštíhlení na 3–5 položek
  je celek čitelný jedním pohledem a mezera by jen přidala výšku.
- **Záznam trasy: od „na rozcestník" ustupuji** — je to cesta k vypnutí
  polohy (`9-rizika`). V tečkách nejvýš tomu, kdo polohu vysílá (B1).

## Kde držím

- **A5 — žádný štítek režimu v `HlavickaVelitele`.** Zápis bod 4 to uzavírá
  formálně; věcně: **přítomný znak už existuje.** Hlavička velitele má jméno
  regaty 17/800 a pilulku s textem „velíš ty" (`index.tsx:1356–1412`) —
  to je doslova psychologovo „Řídíš: {regata}", jen tišší. Chybělo mu, že
  ho vidí i ten, kdo neřídí; to spraví `ridim`. **Nabízím `7-psycholog`
  kompromis bez nového prvku:** text pilulky při „velíš ty" z `tlumeny`
  na `text` (5,84:1 → asi 16:1 světle, 6,48:1 → asi 13:1 tmavě), nic
  jiného. Je to „drobně stylovat" podle pravidla 7; rozvržení, velikost
  ani pořadí se nemění. Jestli i tohle Filip nechce, štítek padá celý.
- **A4 — z řízení do čtení nic nového.** Cesta je *Sledování* v tečkách
  → regata, která se po dohodě otevře ve čtení. Řádek „Výsledky a pořadí"
  v řízení (`5-jachting`) je prvek v kotvě a žádné rozhodnutí ho nekryje;
  *Jen sledovat* v tečkách (`9-rizika`) je řádek navíc v nabídce, kterou
  zkracujeme. Obojí proti zápisu bodů 3 a 4.
- **B2 — *Zavřít* zůstává, ale ztlumené** z 16/700 `voda` na 16/400
  `tlumeny` (`kebab.tsx:337`). Nikdo neoponoval tomu, že je to dnes
  nejtěžší prvek nabídky; všichni (`1`, `3`, `5`, `9`) jen chtějí, aby
  zůstal — souhlas, poloha i 48 pt zůstávají, pro čtečku i rukavice.
- ***Ukončit ukázku* jako první řádek, když ukázka běží**, s hodnotou
  „běží" ve `voda`. Únik má být nahoře, ne mezi účtem a webem.

## Kde jsme se shodli

Jedna hodnota `ridim` pro hlavičku i funkce panelu, Sledování vždy čtení,
*Mám kód* a vstupy do ukázky z teček pryč.

## A3 — vstup ze čtení do řízení: **jinak**

Je to přidání do čtenářské podoby, ne do panelu, tedy v zadání. Musí ale
splnit zápis bod 3: veliteli se do čtení **vrací** nadpis, datum, uznání
a výsledky, takže jedna řádka je ve srovnání s dneškem stále úbytek ovládání.
Ze tří tvarů:

- **pruh nahoře** (`5-jachting`) — přebije nadpis a při každém otevření
  vlastní regaty zevšední (habituace, `7-psycholog`). Proti.
- **plovoucí tlačítko 48 pt dole** (`1-ergonomie`) — nejlíp na palec, ale
  na čtenářské obrazovce by bylo nejtěžším prvkem a zakrývalo konec
  výsledků. Čtení by zase vypadalo jako pult — přesně to, co Filipovi vadí.
  Proti.
- **řádka pod datem** (`3-ux`, `7-psycholog`, `8-pr`) — **pro.** Tvar
  `Radek` 44 pt, text ve `voda` 16/600 (5,67:1), šipka vpravo, bez výplně.
  Vypadá jako odkaz, ne jako ovladač, a stojí tam, kde se čte „kde jsem".
  Jen pro `veliTady` a jen v okně z A1. Jméno nechám `4-jazyk`.

Hlavní vstup zůstává dlaždice *Velím regatě*; řádka je vedlejší cesta.

**A1, A2** — pro okno, ne „kdykoliv": hlavička velitele je znak režimu,
jen když se neukazuje zbytečně. Šířku okna nechám `5-jachting` a `9-rizika`.

## A8 — drobnosti

- (a) dlaždice dolů — **pro**, pokud nahoře zůstane otázka rozcestníku jako
  nadpis; jinak horní polovina zeje prázdnotou bez kotvy pro oko.
- (b) *Výsledky dnešní regaty* na `/zavodnik` — **pro**, jako `Radek`, ne
  plné tlačítko (na obrazovce posádky nesmí soupeřit s vysíláním polohy).
- (c) *Poslat* — **pro**, ale jako ikona 44 pt v řádce nadpisu, ne tlačítko
  pod ním; jinak čtení přibere víc, než ubírá (zápis bod 3).
- (e) — **pro**: nadpis obrazovky = jméno, které na ni vedlo (`4-jazyk`).

## B. Tři tečky — výsledná tabulka

| Řádek | Přihlášený | Nepřihlášený |
|---|---|---|
| Nová verze appky | když je, nahoře | když je, nahoře |
| Ukončit ukázku | když běží, první | když běží, první |
| Domů | ano | ano |
| Sledování | ano | ano |
| Moje lodě a posádka (klíč uvnitř) | ano | — |
| Klíč k lodi | — (pod Moje lodě) | ano (`3-ux`: posádka s QR bývá bez účtu) |
| Účet a nastavení, popis = verze | ano | ano |
| Zavřít, ztlumené | ano | ano |

Typicky **4 položky + Zavřít**: 59 + 8 + 4 × 45 + 48 + 8 = **303 pt, 36 %
výšky** (dnes ~617 pt, 73 %). Nikdy víc než šest položek.

- **B1 — pro stav, proti roli.** Přihlášen a ukázka běží; role řeší
  rozcestník (`9-rizika` bod 5).
- **B4 — potvrzuji:** přepínač světa vypadá jako navigace (`Radek`,
  `kebab.tsx:216`); nic neříká, že zahodí zásobník. Zámky řeší `9-rizika`.

## Nové, co vylezlo z cizích posudků

- **Proužek ukázky už existuje** (`kebab.tsx:192` komentář,
  `lib/tracker/prouzek.ts`) — psycholog bod B4 žádá pás *Ukázka* na každé
  obrazovce. Ověřit, že ho po zeštíhlení neztratíme; nové kreslit netřeba.
- ***Přihlásit* plnou výplní `voda` je na každé obrazovce nejtěžší prvek
  hlavičky** (`kebab.tsx:106–120`, `8-pr` bod 5). Rámec 3 určuje místo, ne
  váhu. Návrh: obrysové — okraj a text `voda` na `papir` (5,67:1), 44 pt
  i poloha beze změny. Od teček (kruh 34 pt v `papir`) se pořád liší tvarem
  i barvou. Riziko: Filip ho v hospodě hledal; ať rozhodne on.

## Podmínka

Hlavičku velitele a obslužné funkce panelu řídí **jedna** hodnota `ridim`,
a do `HlavickaVelitele`, panelu startu ani cíle nepřibude žádný prvek. Bez
toho design závěr nepodepíše: obrazovka, která vypadá jako čtení
a startuje, je horší než dnešní stav.

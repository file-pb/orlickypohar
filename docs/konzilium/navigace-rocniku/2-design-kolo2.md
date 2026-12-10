# 2-design — kolo 2

**Pod kým jsem měřil.** Kolo 2: vlastní tab, `document.cookie` přečtené před
měřením i v každém výstupu = `op_token=filip`, 390 × 844, světlý režim.
Pruh pěti tabů a „aktuální nahoře" jsem simuloval jen v DOM
(`javascript_tool`), soubory jsem neměnil. Kolo 1: cookie jsem nastavil na
začátku a mezi navigacemi znovu nečetl. Lodě a kapitáni ukázaly
„posádka a kapitán →", tedy obsah jen pro správce, takže tam to byl `filip`.
U Přihlášek ročníku jistotu nemám (mock tam pouští i `milos`). Ten nález
(červené „Deaktivovat…" na každém řádku) ale nezávisí na tom, kdo se dívá.

## Kde ustupuju

- **A, úprava odjeté regaty v patě okna regaty (můj návrh z kola 1) —
  ustupuji, ať v tom nikdo nemusí vybírat.** Byla by to druhá cesta
  k úpravě termínu, tedy právě to zdvojení, kvůli kterému konzilium
  vzniklo. Úprava termínu bude mít jedno místo: řádek regaty v tabu
  *Regaty*. U odjeté regaty je ten řádek uvnitř zavřeného oddílu „Odjeté
  a zrušené". „Schované, ale možné" tím splňuje sbalení (shoda 2), ne
  stěhování na druhou obrazovku.
- **A, krok vpřed jako plné tlačítko na řádku Regat — ustupuji 5-jachtingu
  a 6-byznysu.** Okno regaty už kroky stavu nese (`stav-regaty.tsx`,
  `sVpred`). Tlačítko i na řádku by znamenalo dvě místa pro „Odjeto".
  Princip z kola 1 držím, jen se stěhuje: **jediné plné tlačítko na
  obrazovce je krok, který je zrovna na tahu**, a to v okně regaty, ne
  v seznamu.
- **D, štítek „bez kapitána" jen tam, kde jde o menšinu — beru zpět.**
  35 z 37 jsou data mocku (KOLO2). Pravidlo, které zůstává: vizuální váhu
  nese osa stavu přihlášky (jedna osa, jak chce 7-psycholog), kapitán je
  podružný údaj řádku v `--tlumeny`.

## Kde držím

### A. Jedno místo pro každý úkon (odpovídám, jak se ptá moderátor)

| Úkon | Jediné místo | Váha |
|---|---|---|
| založit regatu / akci | *Regaty*, sbalené „Nová regata" nad seznamem | `summary` 44 px |
| upravit termín a údaje | *Regaty*, sbalené `<details>` na řádku regaty | `summary` |
| potvrdit termín | *Regaty*, obrysové tlačítko na řádku, vedle termínu | obrys |
| vypsat | okno regaty, dlaždice *Vypsání závodu* (5-jachting) | plné |
| odjeto | okno regaty, poslední krok Dne regaty | plné |
| zrušit | okno regaty, oddíl „Stav regaty" (už tam je) | druhé klepnutí |

Důvod z mého oboru, který v kole 1 nezazněl: **v seznamu Regat pak není
žádné plné tlačítko.** Seznam má jedinou otázku: „ve kterém stavu je která
regata". Plné tlačítko má jedinou úlohu: „tohle teď udělej". Kdyby se
potkaly na jedné ploše, plné tlačítko na řádku jedné regaty přetáhne
pozornost od řádku, na kterém se čeká. „Potvrdit termín" zůstává na řádku
jako obrysové, protože patří k termínu a dělá se v předsezóně u osmi regat
za sebou. Z paty okna regaty se odebere, aby měl jedno místo.

Platí pro všechna obrysová tlačítka, která zbudou: obrys `--hranice-pole`
#878c93 (3,25 : 1), ne `--linka` (1,26 : 1, pod WCAG 1.4.11). Tenhle nález
z kola 1 nikdo nenapadl.

**Podmínka pro „Odjeto":** dnes je v patě okna na y 2 820 (1-ergonomie).
Na konec Dne regaty ho stěhovat jen jako plné tlačítko u kroku, ne jako
další položku paty. Jinak by ustoupení z řádku Regat zdražilo běžnou
práci, a to je proti zadání.

### D. Jeden řádek na loď — proti 6-byznysu (dvě části pod sebou)

Nový důvod: dvě části pod sebou mají **dvě výšky řádku pro tutéž loď**.
Dnes má Přihlášky 106–376 px a Lodě 51/77 px. Oko čte rozdílnou výšku
a hustotu jako dva druhy věcí, takže by sloučený tab opticky zůstal dvěma
taby pod jedním jménem. Navíc by nesl dvě počítadla (nález 5 u
7-psychologa).

Tvar: řádek 51 px postavený z řádku Lodí, **celý řádek jako odkaz
≥ 44 px** (dnes odkaz „posádka a kapitán →" 149 × 18 px). Detail lodi
otevřený na kotvě `#lod-{id}` (1-ergonomie, bod 4). V detailu dole patka
„Co se nedá vrátit" (9-rizika). Červená jen uvnitř, u druhého klepnutí.
Lodě, na které se čeká, nahoře, a jedině ty s plným tlačítkem „Schválit".

Nouzová varianta 6-byznysu (jen přejmenovat, ~1 h) je přijatelná jako
první etapa. Musí ale změnit i barvu tabu (viz *Nové*). Jinak slovo zmizí
a barva „Přihlášek" na Lodích zůstane.

### F. Pět tabů — změřeno

| Pruh (390 px, mřížka `auto-fit, minmax(7.25rem, 1fr)`, mezera 6,4 px) | Výška | h1 od |
|---|---|---|
| dnes, 8 tabů, 2 × 4 | 195 px | y 314 |
| **5 tabů** (Co teď · Regaty · Lodě · Novinky · Oprávnění), 3 řady | **145 px** | y 263 |
| 4 taby (rozhodčí bez Novinek), 2 řady | 94 px | — |
| 3 taby (pořadatel jedné regaty), 2 řady | 94 px | — |

Tři sloupce se nevejdou: 3 × 116 + 2 × 6,4 = 360,8 px > 350 px obsahu.
U lichého počtu proto zůstane poslední dlaždice sama v levém sloupci
(172 px, pravá půlka prázdná). Pátá je *Oprávnění*, jen pro správce
a nejméně častá. Tam ta osamělost nevadí a nic s ní nedělat. Roztažení
přes oba sloupce by z nejméně důležitého tabu udělalo nejširší dlaždici.

**Pět tabů samo nestačí.** Aktuální (Zkušební) regata se posune jen
z y 1 009 na 959, tedy pořád pod ohyb 844. Zachrání to teprve shoda 2.
Simulace „aktuální nahoře + zbytek v zavřeném `<details>`" při pěti
tabech: řádek aktuální regaty y 384–500, oddíl „Odjeté a zrušené (8)"
y 516–560, **celý tab 844 px, tedy jeden displej**. Pod oddílem zbývá
~280 px. Obrysové „Potvrdit termín" a sbalené „Upravit termín" (2 × 44 px)
se na řádek aktuální regaty vejdou bez posunu. To je odpověď na otázku
1-ergonomie z kola 1.

## Kde jsme se shodli

Podepisuji shody 1–6 beze změny. Navíc:
- 9-rizika, bod 6: „Pustit ročník ven" do patky Regat s druhým klepnutím.
  Vizuálně správně: pruh stavu ročníku má 120 px a v hlavě by stál nad
  aktuální regatou a vytlačil ji pod ohyb.
- 1-ergonomie, bod 7: „medailonek →" (93 × 17) a „v pravidlech" (73 × 15)
  na řádek regaty nepřenášet.
- 3-ux, bod 2: věta průběhu s adresátem z `mozneStavy`. To je text, ale
  graficky je to právě „na koho se čeká", které řádek nese.

## Nové, co vylezlo z cizích posudků

**Barva tabu Lodě říká „Přihlášky".** `globals.css` ř. 2621 a 6765:
`li[data-polozka="lode"]` má `--ukon: var(--ukon-prihlasky)` (#6a70a8),
stejně jako tab Přihlášky ročníku (ř. 2453) i dlaždice *Přihlášky* v okně
regaty. Tři místa, ΔE 0. Shoda 3 bere slovo „Přihlášky" jen do okna
regaty, jenže barva by ten dvojí význam nesla dál. Vybraný tab ji nese
plně (ř. 6795–6798).

**Návrh:** zrušením Kalendáře se uvolní `--ukon-kalendar` (#5a7a4a, tmavý
#708b62). Přejmenovat ho na `--ukon-lode` a hex nechat. Je vůči
`--ukon-prihlasky` vzdálený ΔE 62,7 a hrana má na papíru 4,86 : 1 (≥ 3 : 1).
Kontrola tokenů tmavý režim už jednou prošla (ř. 6741–6748), takže nový hex
ani nové měření nejsou potřeba. Výhrada: od `--stav-vypsany` je ΔE 18,6.
Nese ho ale jen hrana vybraného tabu, nevybrané se míchají do `--tlumeny`
(ř. 6791), takže se nikdy neobjeví na řádku vedle stavu.

## Podmínka

**Seznam Regat bez jediného plného tlačítka a odjeté regaty pod zavřeným
oddílem.** Jen tak se běžná práce (aktuální regata) vejde při pěti tabech
na jeden displej 390 × 844 (změřeno: 844 px) a výjimka je o jedno
rozbalení dál. Bez toho se navigace zkrátí o 50 px a hierarchie zůstane
otočená.

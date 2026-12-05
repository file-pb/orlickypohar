# Vizuální design — kolo 1

Web na :3005 neběžel — rozvržení odvozené z CSS; kontrasty spočítané (WCAG 2.2) z hexů tokenů.

## Co je dobře
1. **Text tokeny obstojí ve slunci i v šeru.** `--text` na `--papir` 16,9:1,
   `--tlumeny` #5d666f 5,84:1 (tmavý #9aa3ac na #1b1f23 6,48:1), `--voda`
   5,67 / 7,06, `--stav-zruseny` 5,95 / 5,41, `--stav-vypsany` 5,13 / 8,01,
   `--pozor-pismo` 5,17. Všechno nad AA 4,5:1 v obou režimech.
2. **Plné tlačítko má psaný důvod a jednu roli.** `.tlacitko` s `--papir`
   písmem (globals.css:1031) a `.karta .krok-vpred > button` (2084) jako
   „jediné barevné tlačítko na kartě" — přesně vzor 6. Ve výsledcích (R11)
   to drží: krok vpřed plný, *Zapsat rozhodnutí protestu* obrysový
   (7017), *Chyba v zápisu* v rozbalovači.
3. **Druhé klepnutí je jednotné** (`druhe-klepnuti.tsx`): obrys
   `--stav-zruseny`, věta následku, tlačítko s předmětem — základ pro R3.
4. **Stupnice písma pět kroků, tři poloměry** (globals.css:128-140).
5. **Appka na vodě se sluncem počítá:** věty v barvě textu a min. 15 pt
   (`odpocet.tsx:1972`), `lib/kontrast.ts` volí písmo podle jasu výplně.

## Co je špatně

### 1. Na přihláškách ročníku je hlavní úkon nejslabší věc na kartě (R2, R3)
- **Nález** — *Schválit X* je `.stavy button` (globals.css:2008): pilulka
  `--r-stitek`, písmo `--pismo-popisek` 0,8 rem, barva `--tlumeny`, podklad
  `--pozadi`. Hned vedle *Odmítnout…* / *Vrátit k doplnění…* jako
  `summary` druhého klepnutí v `--pismo-drobne` 0,9 rem a červeně
  (3604-3608). Odmítnutí je tedy **větší a barevnější** než schválení.
  A naopak *Předat loď žadateli* (`prihlasky/page.tsx:291`) je jediné
  **plné** `.tlacitko` na kartě — nevratný úkon nese nejtěžší váhu.
- **Proč to vadí** — při dávce 12 lodí oko najde nejdřív červenou a plnou
  modrou; schválení se hledá v šedi. U předání je nejtěžší prvek úkon, který
  bere loď majiteli — proti vzoru 6. Pilulka je podle vlastního pravidla
  „tvar štítku, na který se neklepe" (globals.css:137) — *Schválit*
  vypadá jako další štítek.
- **Návrh** — *Schválit* (resp. *Předat a schválit* ze závěru kapitána)
  jako `.tlacitko` s poloměrem `--r`; vrátit/odmítnout zůstanou v druhém
  klepnutí, ale `summary` v `--tlumeny`, červeně až rozbalené tlačítko.
  *Předat* nikdy plně samo — jen jako součást jednoho plného úkonu.
  Úkony v `.stavy` nejmíň `--pismo-drobne` (dnes 0,8 rem pod mezí
  „nejmenší písmo, podle kterého se rozhoduje", globals.css:121-124).

### 2. Tři různé štítky pro „stav lodi", ročník bez barvy (R2, R4, R6)
- **Nález** — přihláška ročníku: `<span className="stitek">` bez třídy stavu
  (`prihlasky/page.tsx:259`) → *čeká na schválení*, *v poháru*,
  *odmítnutá* jsou všechny šedé `--tlumeny` pilulky, k nerozeznání od
  štítku kategorie hned vedle (258) a od *rozhodl rozhodčí* (263).
  Regata má vlastní sadu `ucast-*` (2214-2236), výsledky `vysledek-*`
  (2018-2023). Tři komponenty, tři barevné logiky.
- **Proč to vadí** — R4 (telefonát, 30 s): v řádku `Loď 1234 [Race]
  [čeká na schválení] [rozhodl rozhodčí] majitel…` je stav na ~350 px
  jednou ze tří stejných pilulek — přečíst, ne najít. Proti vzoru 3.
- **Návrh** — jeden komponent `Stitek stav=…` s jednou mapou barev pro
  všechny tři obrazovky; stav lodi první za jménem, kategorie bez rámečku
  jako `.detail`.

### 3. Barva neznamená pořád totéž (R6, R11, R12)
Stanovená řeč (globals.css:9-12, 58-62): zelená = vypsaná/dá se hlásit,
modrá = „je to venku / má výsledky", červená = zrušená, oranžová = teď.
- **Nález** —
  - `.stitek.venku` *venku předběžně* je **zelený** (2024), *uznáno* a
    *potvrzeno* modré (7015, 2018) — „venku" má dvě barvy.
  - `ucast-zrusena` *odhlášená* (kapitán sám odřekl, nic špatného) je
    červená stejně jako *vyloučená* a *odmítnutá* (2216-2218, 2236).
  - `ucast-pozadavek` a `ucast-kdoplneni` mají **totéž pravidlo** (2219-2220):
    modrá čárkovaná. Jedna čeká na rozhodčího, druhá na kapitána.
  - `ucast-potvrzena` modrá = „venku", přitom jen „prezence proběhla".
- **Proč to vadí** — rozhodčí nerozliší, co musí udělat on (požadavek)
  od toho, co čeká na kapitána (k doplnění); červená u odhlášení hlásí
  problém, který není — čte se jako „vyloučen".
- **Návrh** — závazná tabulka „barva → význam" (čeká na mě / čeká na
  druhého / hotovo-venku / mimo hru / teď) v komentáři u tokenů a
  `kontrola-tokenu.py` hlídá, že `.stitek.*` používá jen tyhle; odhlášená
  → `--tlumeny`, požadavek → plný obrys `--pozor-pismo` („čeká na tebe").

### 4. Hranice tlačítek a karet pod 3:1 — na slunci mizí (R2, R5, R7)
- **Nález** — `--linka` #e2e0dc na `--papir` **1,32:1**, na `--pozadi`
  1,26:1 (tmavě #2c3238: 1,28 / 1,39). Tou linkou je ohraničené každé
  vedlejší tlačítko (`.stavy button` 2008, `druhe-klepnuti button` 3612,
  `.jinak`), karta (714) i `.formular`. `--pozadi` vs `--papir` je 1,04:1,
  takže výplň tlačítka hranici nepřidá.
- **Proč to vadí** — WCAG 1.4.11 chce pro hranici ovládacího prvku 3:1.
  Proti oknu klubovny nebo venku vidí rozhodčí šedé slovo, ne tlačítko;
  text (5,6:1) projde, „je to ovládací prvek" ne.
- **Návrh** — pro ovládací prvky zvláštní token hrany (např. `--tlumeny`
  nebo `--voda` v obrysu, 5,6:1+), `--linka` jen pro dělicí čáry a karty,
  které se neklepou.

### 5. „Co teď" nemá hierarchii; fakt vypadá jako úkol (R5, R12, R2)
- **Nález** — všechny karty `.karta` stejné (`[serie]/page.tsx:142-144`):
  *Uznat výsledky — X* (kapitáni čekají na pořadí) váží stejně jako
  *Odpovědět na otázky k aplikaci*. `.karta.fakt` *Nejbližší regata* má
  `background: var(--papir)` (6866) — tedy totéž co obyčejná karta (716).
  Úkol od faktu odlišuje jen drobný řádek `.cim` v `--pismo-popisek`.
  Počet čekajících je zahrabaný v textu názvu.
- **Proč to vadí** — večer po regatě se nevidí, co blokuje druhé (uznání)
  a co počká týden (otázky); vzor 2 se neprojeví — nic není nejtěžší.
- **Návrh** — první úkol, na který čeká protějšek, dostane levou hranu
  `--pozor` a číslo ve štítku; ostatní karty beze změny; fakt bez rámečku
  (`.detail` na pozadí), aby nevypadal jako úkol.

### 6. Den regaty: kdo smí co, není vidět (R1, R14) — ⚠️ ověřeno
- **Nález** — přepínače *Dojezdy smí zapisovat* / *Výsledky smí uznat*
  existují jen jako `<select>` ve formuláři kalendáře
  (`kalendar/page.tsx:393-420`); na kartě regaty, v pruhu regaty ani na
  obrazovce výsledků se nezobrazují.
- **Proč to vadí** — v R14 pořadatel ani rozhodčí z postele nevidí, co
  je nastavené; zjistí se to až odmítnutím.
- **Návrh** — štítek *uznává i pořadatel* v nadpisu regaty, jen když zapnuto.

### 7. Rozprava a Uzavřít den mají stejnou váhu jako běžné uložení (R8) — ⚠️ ověřeno
- **Nález** — *Rozprava — otevřít den* i *Uzavřít závodní den* jsou
  `.formular > button` (tracker `page.tsx:203,229`, CSS 1938-1943): plná
  `--voda`, stejně jako *Uložit* o 120 řádků níž (345). Uzavření nemá
  druhé klepnutí ani odlišnou váhu.
- **Proč to vadí** — pravidlový okamžik i zaklapnutí vypadají jako uložení;
  na stránce dvě až tři plná tlačítka.
- **Návrh** — *Rozprava* jediné plné tlačítko stránky; *Uzavřít den*
  přes `DruheKlepnuti` (obrys `--stav-zruseny`), *Uložit* obrysově.

### 8. Cílová obrazovka potvrzuje systémovým dialogem (R10) — ⚠️ ověřeno
- **Nález** — `window.confirm` na `cil.tsx:345,388,422,484`.
- **Proč to vadí** — mimo tokeny, drobné písmo, „OK" bez předmětu.
- **Návrh** — potvrzení ve stylu `DruheKlepnuti` v obrazovce (předmět na
  tlačítku, min. `--pismo`). Klepnutí nechám ergonomii.

### 9. Odpočet v appce jde za systémovým tmavým režimem (R9) — dojem s podkladem
- **Nález** — `odpocet.tsx:204` bere `useTheme()` = `useColorScheme()`;
  telefon s „vždy tmavý" ukáže tmavý odpočet i na poledním slunci.
- **Proč to vadí** — tmavá plocha na lesklém displeji odráží okolí
  (dojem, neměřeno na Orlíku); `kontrast.ts` řeší písmo, ne odlesk.
- **Návrh** — odpočet a cíl výchozí světle; ověří Filip venku.

## Co bych potřeboval vědět
- **4-jazyk:** jak se jmenuje stav „požadavek" po přejmenování — barvu
  „čeká na tebe" chci navázat na slovo, ne na enum.
- **1-ergonomie:** potvrzení na cíli (bod 8) — rozbalovač v obrazovce vs.
  podržení; já hlídám jen čitelnost a předmět na tlačítku.
- **9-rizika:** souhlasíte, že *Předat* nesmí nikdy stát samo jako plné
  tlačítko (bod 1)?
- **Filip:** smím chtít tmavý režim na vodních obrazovkách vypnout
  výchozím nastavením (bod 9)?
- **Moderátor:** pustit web na :3005 pro kolo 2 (vykreslení na 390 pt
  jsem neviděl).

## Čeho se nedotýkám
- Kroky, hromadné schválení, umístění *Pomoci* (R5) a *Rozpravy* (R8) v navigaci — ergonomie a UX.
- Znění štítků a tlačítek (jazyk) — navrhuji jen barvu a váhu.
- Věcnost: co znamená vyloučení, protest, uznání (jachting, Rámec bod 2-3).
- Odpočet a pyramidu autority na vodě neotevírám (Rámec bod 3).

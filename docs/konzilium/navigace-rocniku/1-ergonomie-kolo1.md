# 1-ergonomie — kolo 1

Měřeno 10. 12. 2026 na náhledu `localhost:3086`, ročník `2026-nanecisto`,
šířka 390 × 844 px, cookie `op_token=filip` (správce). Klepnutí počítám od
*Co teď* (vstup do ročníku), posun stránky v obrazovkách po 844 px. Polohy
jsou `getBoundingClientRect().y + scrollY`.

| Stránka | Výška | Formuláře / `<details>` | Aktuální regata (Zkušební, 10. 12.) |
|---|---|---|---|
| Co teď | 1 100 px | — | karty na y 465–659, **první obrazovka** |
| Regaty | 1 240 px | 3 / 2 | 9. řádek ze 9, y 1 009, **pod ohybem** |
| Kalendář | 2 706 px | 15 / 23 | 9. karta ze 9, y 2 391, **3. obrazovka** |
| Zápis výsledků | 1 336 px | 3 / 2 | 9. řádek ze 9, y 1 187, **pod ohybem** |
| Přihlášky ročníku | 6 207 px | 84 / 79 | — |
| Lodě a kapitáni | 2 873 px | 3 / 2 | — |
| Okno regaty (Den) | 2 880 px | — | *Odjeto* až v patě, y 2 820 |

Pruh tabů ročníku: 8 dlaždic 172 × 44 ve dvou sloupcích, čtyři řady,
y 114–309 (195 px); h1 začíná na y 314.

## Co je dobře

1. **Co teď dává aktuální regatu na jedno klepnutí.** „Zapsat dojezdy",
   „Vyřídit přihlášky", „Uznat výsledky" leží na první obrazovce (y 465–659)
   a vedou rovnou na cíl. Doplnění zadavatele („jenom tu aktuální") tím už
   splňuje *Co teď*, ne seznamy ročníku.
2. **Krok vpřed rovnou ze seznamu** (`kalendar/page.tsx:546–547`): *Odjeto*
   a *Potvrdit termín* jsou jedno klepnutí bez otevírání regaty. Tenhle tvar
   (úkon na řádku) se musí sloučením přenést, ne ztratit.
3. **Druhé klepnutí jen u nevratného.** *Odjeto* je jedno klepnutí, *Zrušit
   regatu* a *Deaktivovat…* dvě. Cena odpovídá riziku.
4. **Dotykové cíle v tabech a tlačítkách drží 44 px.** Přihlášky ročníku:
   158 ovládacích prvků, 0 pod 44 px na výšku.
5. **Dvousloupcový pruh** — osm tabů se vejde bez vodorovného posunu,
   každý cíl 172 × 44, jednou rukou dosažitelný palcem.

## Co je špatně

### 1. Aktuální regata je ve všech třech seznamech poslední
- **Nález** — Regaty, Kalendář i Zápis výsledků řadí regaty vzestupně podle
  data. Dnešní regata je devátá z devíti: Regaty y 1 009, Zápis y 1 187,
  Kalendář y 2 391. Osm uzavřených regat leží nad ní, s plnými úkony
  (Kalendář: 9× „Upravit termín a údaje", 9× „Otevřít regatu").
- **Proč to vadí** — běžná práce (zadavatel: „jenom tu aktuální") stojí
  posun o 1–3 obrazovky a hledání v seznamu, kdežto výjimka (zásah do
  uzavřené regaty) je „na ráně" hned pod pruhem — přesný opak doplnění.
- **Návrh** — ve sloučeném tabu *Regaty* nahoře jen regaty, které nejsou
  uznané (aktuální a budoucí), uznané pod jedním zavřeným
  `<details>` „Uzavřené regaty (8)". Bez JS, bez nové obrazovky; oprava
  uzavřené regaty stojí +1 klepnutí a zůstane možná.

### 2. Sloučení Kalendáře do Regat nesmí z řádku udělat kartu Kalendáře
- **Nález** — řádek Regat má 68 px (rozjížďka k revizi 93, otevřený zápis
  116). Karta Kalendáře 195–251 px. Devět karet = Kalendář 2 706 px.
- **Proč to vadí** — prosté přenesení dá *Regatám* výšku Kalendáře a vrátí
  bod 1 v horší podobě. Dnešní cesta *Odjeto*: Kalendář (1) → posun
  ~2,6 obrazovky → *Odjeto* (1) = **2 klepnutí + 3 obrazovky**; přes Regaty
  a okno regaty dnes **3 klepnutí + ~4 obrazovky** (řádek y 1 009, *Odjeto*
  v patě okna y 2 820).
- **Návrh** — na řádek regaty přidat jen krok vpřed (jedno tlačítko
  z `kroky-regaty.ts`, jako dnes Kalendář), úpravu termínu a údajů nechat
  ve sbaleném `<details id="termin-…">` na téže kartě. S bodem 1 pak
  *Odjeto* = **2 klepnutí, 0 posunu** (aktuální regata je první).

### 3. Zápis výsledků je dražší cesta k aktuální regatě než Co teď
- **Nález** — tab vede na `/vysledky/{regata}` (`vysledky/page.tsx:90`),
  tedy na tutéž stránku jako dlaždice *Rozjížďky* v okně regaty i karta
  „Zapsat dojezdy" v *Co teď*. Cena k zápisu dnešní regaty: *Co teď*
  **1 klepnutí**; tab Zápis výsledků **2 klepnutí + posun** (y 1 187);
  Regaty → okno → *Rozjížďky* **3 klepnutí + posun**.
- **Proč to vadí** — jediné, co tab nabízí navíc, je seznam minulých regat
  s otevřenou cestou k jejich rozjížďkám — tedy právě to, co má být
  schované. Osmá dlaždice v pruhu stojí každou stránku 50 px výšky.
- **Návrh** — tab zrušit, `/sprava/{rocnik}/vysledky` přesměrovat na
  *Regaty*, `/vysledky/{regata}` nechat. Fronta rozhodčího („k revizi",
  „otevřený zápis") už v *Co teď* je. Oprava uzavřené regaty:
  Regaty → rozbalit „Uzavřené" → regata → *Rozjížďky* = 4 klepnutí, úmyslně.

### 4. Detail lodi se otevře tři obrazovky pod místem klepnutí
- **Nález** — „posádka a kapitán →" (`lode/page.tsx:217`) vede na
  `?lod=23` **bez kotvy**. Stránka se načte se `scrollY 0`, výška 3 953 px,
  „AVENIR: kdo k lodi patří" na y 2 823, „Určit kapitána" na y 3 129.
  Odkaz sám měří 149 × 18 px, všech 37 v seznamu je pod 44 px.
- **Proč to vadí** — po každém klepnutí 3,3 obrazovky posunu a hledání,
  kde detail vůbec je; 18px cíl palcem při 63px rozestupu řádků trefí
  vedlejší loď. Dnešní cesta „schválit novou loď a určit jí kapitána":
  Přihlášky (1) → *Schválit* (1, y 871) → Lodě a kapitáni (1) → najít loď
  v 37 → odkaz 18 px (1) → posun 3,3 obrazovky → kapitán + uložit (2)
  = **6 klepnutí, 2 přechody mezi taby, ~5 obrazovek posunu**.
- **Návrh** — ve sloučeném tabu *Lodě v poháru* je detail lodi `<details>`
  na její kartě (schválit, kapitán, kategorie pohromadě) a odkaz má kotvu
  `#lod-{id}`; řádek celý jako cíl ≥ 44 px. Táž cesta pak **4 klepnutí,
  0 přechodů, 0 hledání**.

### 5. Sloučené Lodě v poháru nesmí sečíst dvě dnešní stránky
- **Nález** — Přihlášky ročníku 6 207 px (7,4 obrazovky), 84 formulářů,
  79 `<details>`; Lodě a kapitáni 2 873 px. Prosté spojení ≈ 9 000 px.
- **Proč to vadí** — nález 4 by se změnil z „tři obrazovky" na „deset".
- **Návrh** — jedna karta na loď: nahoře lodě, na které se čeká (ke
  schválení, vrácené, bez kapitána), schválené s kapitánem sbalené pod
  jedno `<details>`. Úkony karty zavřené, otevírá se jedna loď.

### 6. Odkazy „do kalendáře" posílají člověka z kontextu
- **Nález** — na `/kalendar` míří `vypsani/[zavod]/page.tsx:79` („Termín…
  je v kalendáři"), `vysledky/page.tsx:83`, `lode/page.tsx:158` a
  `lode/page.tsx:253` s textem „přihláškách zastávky" — přihlášky na
  zastávku ale jsou v `prihlasky/[zavod]`, ne v kalendáři.
- **Proč to vadí** — z okna regaty je dnes úprava termínu Vypsání (1) →
  odkaz (1) → Kalendář od vršku → posun 3 obrazovky → *Upravit termín* (1)
  → *Uložit* (1). Přesměrování `/kalendar` → `/regaty` bez kotvy by člověka
  hodilo na vršek seznamu a hledání by zůstalo.
- **Návrh** — při sloučení přepsat tyto odkazy na
  `/regaty#termin-{regata}` (otevřené `<details>`), `lode:253` na
  `/prihlasky/{regata}`. Přesměrování starých adres jen pro záložky.

### 7. Drobné cíle pod 44 px na kartách regat
- **Nález** — Kalendář: „medailonek →" 93 × 17, „v pravidlech" 73 × 15,
  9× každý. Drobečky „Domů" 39 × 44.
- **Proč to vadí** — přenesou se na kartu regaty v *Regatách* a budou
  vedle tlačítka kroku vpřed, kde je chybné klepnutí nejdražší.
- **Návrh** — na kartu regaty je nepřenášet; medailonek patří do okna
  regaty, „v pravidlech" do sbaleného `<details>` s údaji.

## Co bych potřeboval vědět

- **Filip:** je „aktuální regata" *nejbližší neuznaná*, nebo *dnešní*?
  Mezi dvěma regatami (14 dní) to rozhoduje, co je nahoře v bodě 1.
- **3-ux:** pořadatel jedné regaty vidí v *Regatách* jen svou (`jenSve`).
  Potřebuje pak tab vůbec, nebo ho rovnou pustit do okna regaty?
- **9-rizika:** krok vpřed na řádku vedle sbaleného *Zrušit*/*Skrýt* —
  stačí druhé klepnutí, nebo chcete nevratné úkony jen v okně regaty?
- **2-design:** vejde se krok vpřed na řádek 68 px bez zdvojnásobení výšky?
- **5-jachting:** opravuje rozhodčí po uznání výsledky z telefonu, nebo
  výhradně u stolu? Mění to, jak hluboko smí oprava ležet.

## Čeho se nedotýkám

Jmen tabů a slova „Přihlášky" (4-jazyk), vzhledu karty a piktogramů
(2-design), toho, kterou roli co server pustí (3-ux, 9-rizika), pořadí
prací (6-byznys). Okno regaty a jeho dlaždice jsem měřil jen jako cíl cest.

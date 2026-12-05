# ergonomie ovládání — kolo 1

Počty úkonů jsou spočítané z kódu pro typický den: tři rozjížďky, rozhodčí
startuje i zapisuje cíl, v klubovně telefon v ruce. „Úkon" = klepnutí nebo
vyplněné pole, které rozhodčí musí udělat vědomě.

| Kde | Dnes (3 rozjížďky) | Návrh, jak je napsaný |
|---|---|---|
| Voda: konec rozjížďky | 3 × 2 (tlačítko + „Ukončit", `cil.tsx:597`, `:816`) | 3 × 2, **+3 až +6**, má-li uzavření vlastní klepnutí (ot. 2) |
| Voda: konec dne | 2 (plachta + důvod, `index.tsx:1002-1044`, fronta offline) | 2 |
| Klubovna: podpis | 3 × 1, každý až po své lhůtě (`page.tsx:583-590`) | 0 |
| Klubovna: zkrácení lhůty | 3 × 4 (rozbalit, čas, důvod psaný, odeslat; `page.tsx:528-560`) | 1 × 4 |
| Klubovna: publikace | 3 × 2 (rozbalit „Další úkony" + tlačítko, `page.tsx:659-675`) | 3 × 2 předběžně, jsou-li dál ruční (ot. 6) |
| Klubovna: uznání | — | 1 (+ potvrzení, viz níž) |
| Protest s DSQ | revize (rozbalit, důvod, odeslat) + oprava zápisu + nový podpis ≈ 6 | totéž ≈ 6 |

Dnes v klubovně při zkracování lhůty **≈ 21 úkonů**, návrh **≈ 11**, bez ruční
předběžné publikace **≈ 5**. Rozdíl dělá hlavně to, že lhůta a zkrácení jsou
jednou za regatu, ne třikrát. Na vodě návrh neubírá nic a podle odpovědi na
otázku 2 může přidat.

## Co je dobře

1. **Lhůta a její zkrácení jednou za regatu.** Zkrácení je dnes nejdražší úkon
   v klubovně: psaný důvod v `textarea` na telefonu (`page.tsx:540-548`),
   opakovaný pro každou rozjížďku stejnou větou. Přesun na regatu ho stáhne
   ze tří psaní na jedno.
2. **Podpis přestane čekat na hodiny.** Dnes je tlačítko podpisu dvě hodiny
   `disabled` (`page.tsx:584-586`) a rozhodčí se k telefonu musí vracet třikrát
   v různých časech podle dojezdu každé rozjížďky. Jedna lhůta = jeden návrat.
3. **Jeden push místo tří.** Neubírá úkon rozhodčímu, ale ubírá dotazy
   závodníků „jsou to už ty konečné?", které rozhodčí v klubovně vyřizuje ústně.
4. **Konec dne z vody se nemění.** Je to dnes nejlepší kus ovládání: dvě
   klepnutí, důvody ve stálých buňkách, fronta bez signálu (`index.tsx:446-450`).
   Návrh na něj nesahá a je to správně.
5. **Server vrací větu, proč uznat nejde** (vzor `ProcNejdePodepsat`). Na
   telefonu v klubovně je to jediná nápověda, kterou člověk pod tlakem přečte.

## Co je špatně

### 1. Uzavření rozjížďky jako klepnutí v cílovce přidává úkon na vodě
- **Nález** — Návrh nechává otevřené, zda je uzavření samostatné klepnutí,
  nebo součást „Ukončit rozjížďku" (bod 2, otázka 2). Obojí je špatně.
  Samostatné klepnutí jsou +1 až +2 úkony na rozjížďku přesně v chvíli mezi
  rozjížďkami, kterou zadání chrání. Sloučení s „Ukončit" je horší: „Ukončit"
  dnes zápis **nezamyká** a mít ho otevřený je záměr — „dojezdy ani kód se
  dopisují dál, zápis zůstává otevřený" (`VysledkyEndpoints.cs:164-171`).
  Po ukončení se dopisuje papír, porovnání dvou zapisovatelů (`…/porovnani`),
  opravy času z trasování. Zámek v tu chvíli by z každé takové opravy udělal
  revizi s důvodem (≈ 3 úkony navíc) na houpající se lodi.
- **Proč to vadí** — Buď úkon mezi rozjížďkami (proti zadání), nebo dražší
  oprava hned po dojezdu, kdy je oprav nejvíc.
- **Návrh** — Uzavření nedávat do cílovky vůbec. **Zamknout všechny dojeté
  rozjížďky dne tím, co rozhodčí už dělá: „Jedeme do přístavu".** To je přesně
  okamžik z Filipovy věty („všichni se seberou, jedou do přístavu") a stojí
  nula klepnutí navíc. Do té doby zápis otevřený jako dnes.

### 2. Zkrácení lhůty bude běžná cesta, ne výjimka — a chce psaní
- **Nález** — Filipův popis: protesty se vyřeší cestou a v klubovně „a pak
  dojde k uzavření". To je typicky dřív než 2 h od posledního dojezdu, takže
  uznání půjde skoro vždy přes zkrácení lhůty s povinným psaným důvodem
  (`page.tsx:540-548`, `required`, 400 znaků). Návrh ho přebírá „o patro výš"
  beze změny.
- **Proč to vadí** — Nejčastější cesta k uznání = psaní věty na telefonu
  v hlučné klubovně, s lidmi kolem. Psaní je nejpomalejší a nejchybovější úkon
  na mobilu; navíc se bude psát pokaždé ta samá věta.
- **Návrh** — Při uznání před koncem lhůty nabídnout **jednu předvyplněnou
  volbu** „Protesty vyřízené, nikdo další neprotestuje" (klepnutí), volné pole
  jen jako druhou možnost. Tím se zároveň odpovídá na otázku 7: zaškrtnutí
  „protesty vyřízené" a důvod zkrácení je **jeden** úkon, ne dva.

### 3. Ruční předběžná publikace zachovává úkon mezi rozjížďkami
- **Nález** — Bod 3: uzavřenou rozjížďku „jde dál pustit ven po jedné" ručně.
  Dnes je to rozbalit „Další úkony" + tlačítko (`page.tsx:603-675`), schované
  právě proto, že se „za sezónu použije párkrát" (komentář `page.tsx:599-602`).
- **Proč to vadí** — Buď se předběžné výsledky nebudou pouštět (závodníci se
  chodí ptát rozhodčího — ústní úkon místo klepnutí), nebo rozhodčí
  přidá 2 úkony na rozjížďku mezi rozjížďkami.
- **Návrh** — Předběžné výsledky ven **automaticky**, jakmile má rozjížďka
  dojezd (po „Ukončit rozjížďku"), s označením „předběžné". Ruční je jen
  stažení z webu. Push po rozjížďce nedávat — jeden push až při uznání.

### 4. Oprava po protestu stojí ≈ 6 úkonů a návrh ji nezlevňuje
- **Nález** — Bod 2: DSQ/RDG jde přes revizi rozjížďky (rozbalit, důvod,
  odeslat; `page.tsx:685-706`), opravu zápisu a nové uzavření. Při dvou
  protestech ve dvou rozjížďkách ≈ 12 úkonů ve dvou kartách.
- **Proč to vadí** — Přesně tohle se děje v klubovně pod tlakem, s komisí
  a protestujícími u stolu. Každý další krok je místo, kde se zapomene znovu
  uzavřít — a uznání pak skončí větou „rozjížďka 2 má otevřený zápis".
- **Návrh** — Uznání nemá odmítat otevřené zápisy, má je **na jednom
  potvrzovacím kroku vyjmenovat a zamknout spolu s uznáním** („Zamknou se
  rozjížďky 2 a 3, které jsi opravoval. Uznat?"). Opětovné uzavření po revizi
  tím odpadá jako samostatný úkon.

### 5. Kde tlačítko „Uznat" stojí na 390 pt, návrh neříká
- **Nález** — Správa regaty je karta na rozjížďku (`page.tsx`, 968 řádků;
  na kartě až čtyři úkony a dva rozbalovače). Úkon za regatu nad kartami
  rozjížděk zatím nemá místo.
- **Proč to vadí** — Na telefonu jsou tři karty pod sebou několik obrazovek;
  tlačítko na konci znamená hledat skrolováním, tlačítko v kartě poslední
  rozjížďky svádí k omylu „uznávám jen tuhle".
- **Návrh** — **Nahoře nad kartami**, jako jediný hlavní krok stránky, dokud
  regata není uznaná: buď tlačítko, nebo věta proč ještě ne (lhůta do 17:40,
  rozjížďka 2 v revizi). Karty rozjížděk pod ním bez podpisového tlačítka.

## Co bych potřeboval vědět

- **Jachting:** Jak dlouho v praxi trvá od dojezdu poslední lodi do vyhlášení?
  Je-li to běžně pod 2 h, je zkrácení lhůty hlavní cesta a bod 2 je nutnost.
- **Jachting / Filip:** U vícedenní regaty (ot. 1) — zamyká se rozjížďka koncem
  každého dne a uznává až po posledním? To můj bod 1 předpokládá.
- **Rizika:** Stačí zámek při „Jedeme do přístavu" proti přepsání z cílovky, nebo
  vidíte cestu, kudy se do zápisu dostane druhý zapisovatel i potom?
- **Rizika:** Regata, kde nikdo neklepne „Jedeme do přístavu" (pořadatel bez
  rozhodčího, ot. 5) — zamkne to uznání samo (můj bod 4), nebo je potřeba zámek
  i v automatu po dvou dnech?
- **UX:** Souhlasíte, že karta rozjížďky po přestavbě nemá mít žádný hlavní
  krok, jen opravy?

## Čeho se nedotýkám

- Slova „uzavření" / „uznání" a jejich střet se třemi existujícími uzavřeními
  (ot. 4) — jazyk.
- Jak vizuálně odlišit předběžné od uznaných na webu, tabuli a v appce — design.
- Zda seriál při zrušeném uznání počítá ze staré podoby (ot. 3) — rizika a jachting.
- Pravidlová správnost lhůty u vícedenní regaty a ZPJ 60.3(b) — jachting.
- Důvěra závodníků v předběžná čísla — psycholog.

# Návrh: uznání výsledků za celou regatu

4. 12. 2026. Podklad pro konzilium. Nic z toho zatím není postavené.

## Čím to začalo

Filip, 4. 12. 2026, odpověď na otázku pro Miloše:

> *„Až když se odjedou všechny rozjížďky a nejsou tam žádný protesty, tak se
> teprve uznají výsledky. Nedokážu si představit, proč by mi mělo dávat
> smysl mezi rozjížďkama dělat nějaký uznání výsledků. […] V praxi je to
> tak, že se odjedou 2, 3 rozjížďky, všichni se seberou, jedou do přístavu,
> cestou se vyřeší protesty v klubovně, potom jestli ještě někdo
> neprotestuje další. Pak dojde k uzavření výsledků, k oficiálnímu
> prohlášení."*
>
> *„Můžeme udělat možnost, že by šla ta rozjížďka uzavřít, ale nevím, co to
> znamená, co se tím změní."*

Tohle je měřítko. Řešení, které rozhodčímu mezi rozjížďkami **přidá**
úkon, jde proti zadání.

## Jak to je dnes

Ověřeno v kódu 4. 12., cesty jsou pod `src/OrlickyPohar.Api/Features/`.

- **Všechno je po rozjížďkách.** Stav výsledků (`Rozjizdka.StavVysledku`,
  `Zavody/Zavod.cs:152`), protestní lhůta (`Rozjizdka.ProtestniLhutaDo`)
  i publikace (`Rozjizdka.Publikovano`) visí na rozjížďce. Regata žádný
  stav „výsledky uznané" nemá.
- **Podpis rozhodčího** je přechod `Navrzeno → Schvaleno`
  (`Zavody/Workflow.cs:108-116`). Dělá dvě věci naráz:
  - **zamkne zápis** (`Zavody/Zapis.cs:39-40`, otevřené jsou jen `Navrzeno`
    a `KRevizi`);
  - **čeká na protestní lhůtu**, tedy 2 h od dojezdu poslední lodi té
    rozjížďky (`Zavody/VysledkySprava.cs:232-235`, `Zavody/Protesty.cs:55`).
  - Kdo podepsal a kdy, se neukládá (`VysledkySprava.cs:255-256`).
- **Publikace** je samostatný úkon rozhodčího po rozjížďkách. Stav
  nekontroluje: jde pustit ven i nepodepsaná čísla
  (`VysledkySprava.cs:343-388`). Pokaždé jde push „Výsledky N. rozjížďky
  jsou venku".
- **Do seriálu rozhoduje publikace, ne podpis**
  (`Bodovani/PoradiEndpoints.cs:98-111`; kopie téže podmínky je
  v `Zavody/KalendarSprava.cs:218-223`). Komentář tam mluví o „potvrzených
  číslech", ale kód čte jen `Publikovano`.
- **Potvrzeno** dává správce. Je to archivní zámek, na který nic neupomíná,
  a tak to má zůstat (rozhodnutí z 28. 10. 2026, `docs/PLAN.md:492-497`).
  Veřejná tabule ale „Konečné pořadí" ukáže až tehdy, když jsou Potvrzeno
  všechny rozjížďky (`web/app/serie/[slug]/zavody/[zavod]/tabule/vysledky.tsx:53-146`).
- **Procesní děj** u regaty (u *Jarního větru* zapnutý) pouští ven
  i nepodepsaná čísla a skládá z nich body regaty
  (`Zavody/ZavodEndpoints.cs:357-361`). Web je od podepsaných nijak
  neodlišuje, appka stav nečte vůbec.
- **Protesty samotné aplikace neeviduje**, jen čas (`Zavody/Protesty.cs:8-33`).
  Rozhodnutí protestu se do výsledků dostane jedině přepsáním zápisu,
  tedy vrácením rozjížďky k revizi.

## Návrh

### 1. Nový úkon: **Uznat výsledky regaty**

Jeden úkon nad celou regatou. Dělá ho **rozhodčí ročníku**, stejně jako
dnes publikaci (O3: správce k vodě nejezdí). Na webu ve správě regaty,
která jde otevřít i na telefonu v klubovně.

**Smí se, až když platí všechno tohle:**

- žádná rozjížďka regaty se zrovna nejede a žádná nemá otevřený zápis
  (`Navrzeno`, `KRevizi`). Každá je uzavřená (viz bod 2), zrušená, nebo
  koncem dne vyřazená jako nejetá;
- **uplynula protestní lhůta regaty**, tedy 2 h od dojezdu poslední lodi
  **v poslední dojeté rozjížďce** (`MAX(DojezdV)` přes celou regatu místo
  jedné rozjížďky; `Protesty.Limit` se použije beze změny, ZPJ 60.3(b)).
  Zkrátit ji jde stejně jako dnes, s povinným důvodem, jen o patro výš;
- regata je vypsaná nebo odjetá.

Server u každé podmínky, která nesedí, vrátí větu, proč to nejde (vzor
`Protesty.ProcNejdePodepsat`).

**Co úkon udělá, v jedné transakci:**

- zapíše `Zavod.VysledkyUznanoV` a `UznalId`. Uznání je doklad, o který se
  opírá protest, takže autor a čas se ukládají (u podpisu dnes ne);
- pustí ven všechny rozjížďky regaty, které se počítají, pokud ještě venku
  nejsou;
- regatu přepne na `Odjety`, pokud ještě není;
- pošle **jeden** push: „Výsledky regaty X jsou uznané";
- od té chvíle se regata počítá do průběžného pořadí seriálu.

### 2. Podpis rozjížďky se mění na **uzavření rozjížďky**

Odpověď na Filipovu otázku „co se tím změní":

- **Uzavření rozjížďky** říká: *dojezdy jsou zapsané a sedí, zápis z vody je
  zamčený.* Je to dnešní přechod `Navrzeno → Schvaleno`, jen **bez čekání
  na lhůtu**: lhůta se přesouvá na regatu (bod 1).
- **K čemu je:** zamkne zápis, než se jede do přístavu. V klubovně se pak
  jedná nad čísly, která nikdo z vody mezitím nepřepíše. Dnes tohle dělá
  podpis, a bez něj by mezi dojetím a uznáním nezamykalo nic.
- **Kdo:** rozhodčí. Dá se klepnout v cílovce hned po dojetí (cílovka má
  dnes „Ukončit rozjížďku", `docs/PLAN.md:3219-3220`); jestli to má být
  jedno klepnutí, nebo dvě, je otázka pro konzilium.
- Rozhodnutí protestu (DSQ, RDG…) se dál zapisuje přes revizi: rozjížďka
  se vrátí k opravě s důvodem a znovu uzavře. Regata se pak dá uznat.

### 3. Mezi rozjížďkami: **předběžné výsledky**

- Uzavřenou rozjížďku jde dál pustit ven po jedné, ale veřejně se označí
  jako **předběžná**: web, tabule i appka u ní napíšou, že čísla se ještě
  mohou změnit. Push po rozjížďce zůstává jako „předběžné výsledky".
- Do seriálu jde regata **až uznáním**. Předběžná čísla pořadí poháru
  nehýbou.
- Procesní děj zůstává, jak je, jen jeho čísla dostanou stejné označení.

### 4. Oprava po uznání

- Kdyby se po uznání měnila rozjížďka (pozdní protest, chyba v čísle),
  vrácením rozjížďky k revizi se **uznání regaty zruší**, s povinným
  důvodem, a regata je zase předběžná. Kdo, kdy a proč, se uchová
  v historii uznání.
- Otevřené: má mezitím seriál počítat z naposled uznané podoby, nebo
  regatu z pořadí vyndat? Viz otázky.

### 5. Co zůstává

- **Potvrzeno** od správce zůstává archivním zámkem bez upomínky
  (rozhodnutí z 28. 10. platí). Veřejná tabule ale „Konečné pořadí" ukáže
  už po **uznání**, ne až po Potvrzeno.
- **Automat po dvou dnech** regatu dál zavírá, a dál neuznává. Neuznaná
  regata zůstane předběžná a mimo seriál, dokud ji rozhodčí neuzná.
- **Konec dne z vody** se nemění. Uznání je úkon z klubovny, ne z lodi.

### 6. Technika

- **Jen aditivně.** Nové sloupce na regatě (`VysledkyUznanoV`, `UznalId`,
  lhůta regaty a její zkrácení) a tabulka historie uznání. Enum
  `StavVysledku` se nepřejmenovává: je v OpenAPI, ve webu, na tabuli
  i v importu a telefony mají starý JS.
- **Seriál** (`PoradiEndpoints` a kopie v `KalendarSprava.VPoharu`) se
  přepne z `Rozjizdka.Publikovano` na „regata uznaná". Pro regaty z importu
  a z doby před přestavbou platí uznání jako výchozí, jinak by z pořadí
  zmizely.
- **Import** dostane výchozí „uznáno" a uznání vstoupí do otisku ročníku,
  jinak režim `bezpecny` přepis uznané regaty nepozná.
- **Souběh:** uznání zamkne regatu (`FOR UPDATE`) a zkontroluje, že žádná
  rozjížďka nemá otevřený zápis, aby se neuznala sada, kterou cílovka
  zrovna přepisuje.
- Push s ochranou proti dvojímu odeslání (outbox jako dnes).
- Integrační testy: `VysledkySpravaTests`, `PoradiTests`,
  `KalendarSpravaTests`, `ImportTests`.

## Otázky pro konzilium

1. **Regata přes víc dní** (24hodinovka, dvoudenní regaty). Uznává se až po
   posledním dni, nebo po každém dni zvlášť? Lhůta od „poslední rozjížďky"
   by se jinak spustila už v sobotu večer.
2. **Uzavření rozjížďky v cílovce:** samostatné klepnutí, nebo součást
   „Ukončit rozjížďku"? Kolik úkonů tím rozhodčímu na vodě přibude nebo
   ubude proti dnešku?
3. **Oprava po uznání:** má seriál mezitím počítat z naposled uznané podoby,
   nebo regatu z pořadí vyndat, dokud se znovu neuzná?
4. **Jména.** Projekt už má tři „uzavření" (Odjetý v kalendáři, automat,
   konec dne). Přibude „uzavření rozjížďky" a „uznání výsledků". Unese to
   rozhodčí, nebo je potřeba jiné slovo?
5. **Regata, kterou startuje pořadatel bez rozhodčího** (Izolepa, Vánoční).
   Uzná ji rozhodčí ročníku dodatečně z webu. Stačí to?
6. **Předběžné výsledky:** pouštět ven automaticky po uzavření rozjížďky,
   nebo dál ručně? Dnešní ruční publikace po rozjížďkách je úkon navíc
   mezi rozjížďkami, tedy proti zadání.
7. **Evidence protestů.** Aplikace protesty nezná (K2: celek se nestaví).
   Stačí podmínka „lhůta uplynula a rozhodčí uznal", nebo je potřeba aspoň
   zaškrtnutí „protesty vyřízené" u uznání?

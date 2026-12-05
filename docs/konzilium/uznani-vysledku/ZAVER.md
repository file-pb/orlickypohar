# Závěr konzilia nad uznáním výsledků za celou regatu (4. 12. 2026)

Sedm oborů, tři kola, přes 2 000 řádků posudků. Tohle z toho platí.
**Všechna čtyři hlasování kola 3 dopadla 7 : 0** (respektive všemi hlasy
oborů, které hlasovaly). Moderátor nemusel rozsekávat nic, jen jeden
kruhový ústup dal k hlasování (bod 4).

**Podklady:** `navrh/NAVRH.md`, `ZADANI.md`, posudky
`<obor>-kolo{1,2,3}.md`, zadání kol `KOLO2.md` a `KOLO3.md`.

**Zadání, proti kterému se měřilo:** Filip, 4. 12. 2026: *„Až když se
odjedou všechny rozjížďky a nejsou tam žádný protesty, tak se teprve
uznají výsledky."* Žádné z rozhodnutí níž nepřidává rozhodčímu úkon na
vodě. Podle 1-ergonomie z kódu: den se třemi rozjížďkami a jedním
protestem znamená **na vodě 8 klepnutí jako dnes, v klubovně ≈ 30 → ≈ 7**.

## Co se v návrhu mění

### 1. Uznání je jeden úkon rozhodčího nad regatou, až regata skončí

- **Kdo:** rozhodčí ročníku. Ve správě regaty je nad kartami rozjížděk
  blok **„Uznání"** s jediným plným tlačítkem stránky **„Uznat výsledky
  regaty"**.
- **Kdy:** až regata skončila: konec dne s `KonecDneRegataKonci`, poslední
  den regaty, nebo stav `Odjety`. Vícedenní regata se **neuznává po
  dnech**.
- **Podmínky:** aspoň jedna počítaná rozjížďka s dojezdem, nic se nejede
  a protestní lhůta uplynula nebo je zkrácená (bod 5). Blok ukazuje
  **všechny nesplněné podmínky najednou**, každou s odkazem na rozjížďku,
  které se týká. Server tytéž věty vrací jako pojistku.
- **Druhé klepnutí se souhrnem**, který jde přečíst nahlas po řádcích:
  regata, počet počítaných a zrušených rozjížděk, konec lhůty a jestli
  byla zkrácená, rozjížďky změněné po vyvěšení předběžných. U regaty bez
  rozhodčího k tomu, kdo ji vedl.
- **Otisk:** druhé klepnutí pošle revize sad všech rozjížděk ze souhrnu.
  Server pod zámkem odmítne, když se kterákoliv mezitím posunula, a řekne
  větou, která.
- **Co uznání udělá v jedné transakci:**
  - zamkne, co zůstalo otevřené;
  - přepne rozjížďky na `Schvaleno`;
  - uloží `VysledkyUznanoV`, `UznalId` a historii;
  - zapíše snímek bodů (bod 4);
  - pošle **jeden** push.
- **Žádné zaškrtávátko „protesty vyřízené".** Co uznání prohlašuje,
  říká souhrn.

**Shoda všech sedmi** (shody kola 2 a body 1, 4 a 5 v KOLO2). Z návrhu
padlo uznání po dnech (3-ux 2, 5-jachting 1) a zaškrtávátko (všichni).

### 2. Zápis zamyká „Jedeme do přístavu" od rozhodčího, zbytek zamkne uznání

Samostatný úkon „uzavřít rozjížďku" z návrhu **padá**. Zámek přijde
s úkonem, který rozhodčí dělá tak jako tak, takže **na vodě je to nula
klepnutí navíc**.

- Konec dne, který klepne **rozhodčí**, zamkne dojeté rozjížďky dne.
- **Pořadatelův konec dne nezamyká** (podmínka 3-ux): pořadatel by jinak
  přišel o zápis, který vrátit neumí.
- Co zůstane otevřené (revize po protestu, regata bez konce dne), zamkne
  uznání.
- Plachta *Jedeme do přístavu* dostane v rozhodčího podobě větu
  *„Dojeté rozjížďky dne se zamknou. Opravy pak dělá rozhodčí."* a zůstane
  **dvě klepnutí s frontou bez signálu** (1-ergonomie).

**Hlasování kola 3, 7 : 0** (1, 3, 4, 5, 7, 9; 2 se nevyjádřil). Rozhodl
doložený fakt, ne názor. 9-rizika ověřila, že cílovka po odpovědi 409
převezme revizi ze serveru a **pošle svou sadu znovu**
(`cil.tsx:313-321`). Pozdní telefon pomocníka tak přepíše DSQ zapsané
v klubovně. Zastaví ho jedině zámek: `Zapis.cs:188-195` vrátí 400
a cílovka přestane posílat (`cil.tsx:326-330`). 3-ux, 4-jazyk
a 1-ergonomie, kteří v kole 2 hájili variantu bez zámku, ustoupili právě
kvůli tomu. Jachting doplnil, že „Jedeme do přístavu" je v praxi okamžik,
kdy závodní komise odevzdává cílové archy.

### 3. Rozhodnutí protestu zapíše rozhodčí sám, jedním tokem

- Tlačítko **„Zapsat rozhodnutí protestu"** na kartě rozjížďky otevře zápis
  (`KRevizi`) s **předvyplněným důvodem** „Rozhodnutí protestu: <loď>,
  <kód>, <pravidlo>". Následuje loď, kód a uložit, tedy **nejvýš 4
  klepnutí bez psaní**.
- Zamkne až uznání: přechod `KRevizi → Schvaleno` jde jen uznáním. Pořadatel
  k tomu potřeba **není**.
- Na téhle cestě **nikde nestojí „Co je špatně" ani „revize"**
  (`page.tsx:693`; podmínka 7-psychologa). Ta slova zůstávají pro
  skutečnou chybu v zápisu z vody.
- Řádek výsledku dostane v téže transakci **příznak „po protestu"**
  s krátkou poznámkou. Z něj 2-design ukáže značku u lodi. **Body se
  počítají jen ze zápisu.** Uznání odmítne, když kód v poznámce nesedí
  s kódem v zápisu (9-rizika).

**Hlasování kola 3: 1, 3, 5, 7, 9 pro tuhle variantu**, 1-ergonomie
s podmínkou čtyř klepnutí. Samostatný záznam rozhodnutí vedle zápisu
(5-jachting, 7-psycholog v kole 1–2) padl: byl by to druhý zdroj pravdy
o bodech. Jachting a psycholog ho sami stáhli, když se rozlišení
„rozhodnutí komise" zachovalo jako příznak na řádku.

### 4. Uznaná regata je zmrazená a seriál čte snímek

Tohle byl **kruhový ústup**. V kole 1 chtěl 5-jachting naposled uznanou
podobu a 9-rizika chtěla regatu vyndat. V kole 2 si pozice vyměnili.
V kole 3 hlasovali všichni sedm : nula pro snímek.

- **Uznaná regata je zmrazená.** Cokoliv, co by změnilo její čísla
  (revize, zápis, eliminace, `DoSerie`, stažení publikace, ohlášení
  rozjížďky, zkrácení lhůty, koeficient, import bez `oprava`), server
  **odmítne** větou *„Regata je uznaná. Nejdřív vezmi uznání zpět."*
  Jediná výjimka je deaktivace lodi: projde, přepočte snímek a zapíše
  řádek do historie uznání. Tabulka je v `9-rizika-kolo2.md`, oddíl D.
- **„Vzít uznání zpět"** je samostatný úkon nad regatou. V bloku
  „Uznání" je to obrysový rozbalovač, nikdy plné tlačítko, s povinným
  důvodem a druhým klepnutím s předmětem *„Vzít zpět uznání regaty Jarní
  vítr"*. Karta uznané rozjížďky má místo revize tlumenou větu s odkazem
  na blok. Nikdy se neříká „zrušit": zrušená je regata, která se nekonala
  (4-jazyk).
- **Seriál čte jen snímek bodů**, který zapíše uznání. Je to výstup
  bodování (body po rozjížďkách a po lodích), spočítaný stejnou funkcí
  jako dnešní pořadí, ne druhá kopie výsledků (9-rizika). Po dobu opravy
  ukazují pořadí poháru **i veřejná stránka regaty** naposled uznanou
  podobu a obě to přiznají stejnými slovy. Rozpracovaná čísla vidí jen
  správa (podmínka 2-designu a 3-ux).
- **Vyndat regatu z pořadí** padlo na měření 9-rizik nad
  `data/2026-poradi-rozhodci.json`: pořadí by se změnilo **15 až 24 lodím
  ze 37** a body by se pohnuly až o 12 (37 lodí, 7 zastávek, 2 škrty;
  vzorec sedí na sešit u 34 z 37 lodí). **Oprava bez vzetí zpět** padla
  na tom, že by se „uznané" měnilo pod nálepkou.

### 5. Lhůta regaty a její zkrácení

- **Základ** je `max(MAX(DojezdV počítaných rozjížděk), KonecDneV)`, tedy
  dojezd poslední lodi, nebo signál „dnes se už nezávodí", podle toho,
  co je později (5-jachting).
- **Před prvním uznáním** si zkrácení pamatuje základ, nad kterým bylo
  vydané. Když se základ posune (pozdější dojezd, nedělní konec dne),
  zkrácení přestane platit (9-rizika). Blok to musí napsat větou, proč
  (1-ergonomie).
- **Po uznání** se lhůta fixuje a oprava ji znovu nespouští (5-jachting).
  Fixace se zahodí, jakmile dojede rozjížďka, která při prvním uznání
  neexistovala (9-rizika).
- **Uznání během běžící lhůty je jeden tok**: „Uznat" → souhrn s lhůtou
  a předvyplněným důvodem → „Uznat a zkrátit lhůtu". Nejvýš tři klepnutí
  bez psaní, volné pole jen jako druhá možnost. Předvyplněný důvod
  (4-jazyk, přijali 5 a 7):

  > *Protesty projednané. V 16:40 po výzvě v klubovně se nikdo další
  > nepřihlásil.*

  Čas je okamžik klepnutí a tak se i uloží.

### 6. Předběžné výsledky jdou ven samy, bez pushe

- Jakmile je rozjížďka `Dokoncena`, její čísla jdou veřejně ven jako
  **předběžná**. Ruční publikace po rozjížďkách mizí, ručně jde jen
  „stáhnout z webu". **Push po rozjížďce není.** Push je jeden, při
  uznání.
- Čas vyvěšení předběžných se ukládá po rozjížďkách: od něj si směrnice
  obvykle počítají lhůtu žádosti o nápravu (5-jachting).
- Předběžná čísla **se do seriálu nepočítají**.
- Pozor: dokud zápis není zamčený, předběžná čísla se mění i bez protestu,
  třeba dopsáním z papíru (1-ergonomie).

**Shoda všech** (KOLO2, shoda 2).

### 7. Veřejně dva stavy: předběžné / uznané

- **„předběžné"** (provisional, znají ho závodníci) a **„uznané"**. Ne
  „oficiální" (z předběžných by dělalo neoficiální) a ne „konečné"
  (uznání jde vzít zpět). „Konečné" zůstává jen archivnímu Potvrzeno
  a konečnému pořadí ročníku.
- **Podmínka:** slovo „průběžné" zmizí ze všeho, co patří jedné regatě.
  Nadpis tabule (`tabule/vysledky.tsx:119`) nahradí stav regaty, procesní
  děj (`kalendar/page.tsx:370`) dostane slovo „předběžné". U seriálu
  „průběžné" zůstává, tam sedí. Bez téhle podmínky by „Průběžné pořadí
  · předběžné" bylo z dálky nečitelné (2-design, 4-jazyk).
- **Tvar:** jeden stavový pruh, jeden zdroj, tři místa (web nad taby tříd,
  tabule, appka). Předběžné má přerušovaný obrys, uznané plný tenký pruh
  v `--voda`, oprava je řádek pod ním. Rozlišení nestojí jen na barvě.
  Pruh patří **nad** tabulku: věta pod tabulkou se na 390 pt nepřečte.
- „N z M potvrzeno" z tabule zmizí. Veřejně se neukazuje, jak dlouho
  regata čeká na uznání. To je jen ve správě ročníku (7-psycholog).
- Texty pruhů a pushů jsou v tabulce `4-jazyk-kolo2.md`, oddíl E. Push
  po uznání: *„Výsledky jsou uznané. Počítají se do poháru."*

**Shoda 2, 4, 5, 7** v kole 2, ostatní bez námitky. 4-jazyk ustoupil od
dvojice „průběžné / uznané" pod podmínkou výše.

### 8. Technika, kterou nikdo nezpochybnil

- **Zámky:** každá cesta, která mění sadu regaty, zamkne nejdřív `Zavody`,
  potom `Rozjizdky`, vždy podle `Id` vzestupně. Seznam cest je
  v `9-rizika-kolo2.md`, *Kde jsme se shodli*. Přidá se test se dvěma
  souběžnými požadavky.
- **Přechod:** sloupec uznání je bez výchozí hodnoty. Migrace doplní
  uznání a snímky přesně tam, kam dnes sahá pořadí. **Seriál se přepne
  na snímky až po zeleném testu, že pořadí nad sešitem rozhodčího vychází
  před migrací i po ní stejně**, a to v `PoradiEndpoints`
  i `KalendarSprava.VPoharu` zároveň. Ta kopie se dnes od originálu liší,
  chybí jí `Stav == Odjety`.
- **Import:** zachová stav uznání existující regaty, v režimu `bezpecny`
  hlásí kolizi a uznání vstoupí do otisku ročníku.
- **Push:** posílá se jen při přechodu na „uznáno", pod zámkem. Opakované
  uznání má text *„Opravené výsledky jsou znovu uznané."*
- **Práva** se kontrolují na serveru, s testem, že pořadatel i rozhodčí
  jiného ročníku dostanou 403.
- **API jen aditivně.** Staré telefony pruh neuvidí. Přijímá se to
  vědomě, protože předběžná čísla do seriálu nejdou (2-design).

## Co se nemění

- Konec dne z vody, jeho dvě klepnutí a fronta bez signálu. Přibude jen
  zámek a věta.
- Automat po dvou dnech zavírá a neuznává.
- Potvrzeno od správce zůstává archivním zámkem bez upomínky.
- Hodnoty `StavVysledku` se nepřejmenovávají.
- Protesty jako celek se nestaví (K2).

## Dvě vady dnešního kódu — opravit bez ohledu na přestavbu

1. **Cílovka po 409 přepíše cizí opravu** (`cil.tsx:313-321`). Může se to
   stát už dnes, protože `KRevizi` je otevřený zápis. U rozjížďky, která je
   `Dokoncena`, má cílovka na 409 ukázat konflikt, ne poslat znovu. 3-ux:
   je to **předpoklad i pro bod 3**, protože i zápis přes „Zapsat
   rozhodnutí protestu" je otevřený.
2. **Rozhodčí bez role pořadatele opravu po revizi nedokončí.** Přechod
   `KRevizi → Navrzeno` smí jen pořadatel (`Workflow.cs:111-113`,
   `:193-197`; `Prava.cs:82-88`). Ověřily to čtyři obory nezávisle. Bod 3
   to po přestavbě obchází. Do té doby platí, že **každou opravu má
   dokončit jeden člověk s rolí rozhodčího**.

## Co rozhodl Filip (4. 12. 2026, po konziliu)

1. **Protestní lhůta je výchozí 60.3(b): 2 h od dojezdu poslední lodi.**
   Pohár vlastní lhůtu nevypisuje. Základ lhůty regaty je proto
   `MAX(DojezdV počítaných rozjížděk)` bez `KonecDneV`. Bod 5 v tom
   smyslu platí, zbytek pravidla (paměť zkrácení, fixace po uznání)
   zůstává. Zkrácení po ohlášení v klubovně Filip přijímá vědomě
   (pohár není pod svazem). Patří do vzoru směrnic poháru jako věta.
2. **V klubovně se vyhlašuje dřív, než lhůta uplyne:** *„když budou chtít
   to vyhlásit, že už je to v pohodě, tak to prostě vyhlásí."* Uznání se
   zkrácením je běžná cesta. Bod 5 s tím počítá.
3. **Uznat smí i správce**, jako výchozí záloha. **Pořadatel jen tam, kde
   se to u regaty povolí:** *„Miloš nad tím má rád přehled, takže ne
   defaultně."* Je to přepínač u regaty s výchozím stavem vypnuto, stejně
   jako zápis dojezdů pořadatelem (R38). U Izolepy se to podle Filipa
   párkrát stalo.
4. **Procesní děj nese totéž označení „předběžné"** jako hotové
   rozjížďky. Veřejně platí dva stavy.
5. **Uznává se na webu.** Maketa (`navrh/Uznani.html`) je webová správa:
   v klubovně se všechno sejde na webu a rozhodčí tam výsledky uzná.
   Uznání v appce je *nice to have* a nestaví se.

## Co se při stavbě zapomene první

- **1-ergonomie:** „Jedeme do přístavu" musí po přidání zámku zůstat dvě
  klepnutí s frontou bez signálu, bez potvrzení zámku a bez čekání na
  server.
- **2-design:** předběžné a uznané se nesmí lišit jen barvou a pruh
  i legenda patří nad tabulku, ne pod ni.
- **3-ux:** oprava cílovky na 409 je předpoklad stavby, ne položka ve
  frontě. A snímek musí nést to, co ukazuje veřejná stránka regaty, ne
  jen body seriálu.
- **4-jazyk:** věta v cílovce (`cil.tsx:770`, dnes nepravda) a slovník
  zastaralých slov (podepsat, ověření, „správce je pustí") jsou součást
  stavby. Pořadatelova plachta konce dne nesmí dostat větu o zámku.
- **5-jachting:** vzor směrnic musí vypsat lhůtu se stejným základem jako
  server a u každé rozjížďky se ukládá čas vyvěšení předběžných.
- **7-psycholog:** každé odmítnutí po zámku nebo po uznání musí člověku
  říct, že jeho práce nezmizela a komu ji má ukázat (*„zůstává
  v telefonu, ukaž ho rozhodčímu"*).
- **9-rizika:** zamykací pořadí `Zavody` → `Rozjizdky` podle `Id`, hlavně
  u `PrepniStavAsync`, které dnes nezamyká nic, a u deaktivace lodi
  a importu kvůli deadlocku.

## Před stavbou

**Maketa bloku „Uznání" a stavového pruhu na 390 pt**, ve čtyřech
stavech: nejde uznat (seznam podmínek), jde uznat, uznáno, v opravě.
Návrh je text a každý obor si tyhle stavy představoval jinak (2-design,
podmínka; 3-ux: rozhodnout A dřív, než se kreslí, a A je rozhodnuté).

## Zapsané nesouhlasy

- **2-design k bodu 4:** hlasuje pro snímek. Kdyby se ale při stavbě
  ukázalo, že tabulka pořadí poháru na 390 pt nemá kam dát řádek
  o opravě, nesmí být snímek tichý. Pak dává přednost vyndání regaty
  s nápisem „opravuje se". Přijato jako podmínka stavby: řádek o opravě
  v pořadí poháru je povinný.

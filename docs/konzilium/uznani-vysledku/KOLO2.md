# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si šest cizích posudků**
(`docs/konzilium/uznani-vysledku/*-kolo1.md`) a teprve potom tohle.

Otázky na Filipa jsem sebral a předal mu je. Do tohoto kola ale odpovědi
nedorazí. Kde na nich něco visí, **rozhodni podmíněně** („je-li A, pak B,
jinak C") a napiš, kterou podmínku považuješ za nutnou předtím, než se
začne stavět.

## Co k tomu říká moderátor (autor návrhu)

Návrh je text, ne maketa, takže vady podkladu jsou tři a všechny jsou moje:

- **„Tři uzavření" jich je pět** (4-jazyk, nález 1). Měl jsem chybu
  v počítání. Nález, že „uzavření rozjížďky" už v cílovce znamená opak
  (časomíra stojí, zápis zůstává otevřený, `cil.tsx:770`,
  `ZapisSprava.cs:858`), je ale nález o **živém kódu**, ne o návrhu. Platí,
  ať dopadne cokoliv.
- **„Uznání zamkne regatu `FOR UPDATE`" nestačí** (9-rizika, nález 1). Zápis
  zamyká řádek rozjížďky a přechod stavu nezamyká vůbec nic. Tohle beru jako
  opravu návrhu, viz bod G.
- **„Uznání jako výchozí pro staré regaty"** jsem napsal tak, že by uznávalo
  i každou nově založenou regatu (9-rizika, nález 3). Je to oprava, viz G.
- **Čím návrh začal:** *„Nedokážu si představit, proč by mi mělo dávat smysl
  mezi rozjížďkama dělat nějaký uznání výsledků."* Řešení, které rozhodčímu
  mezi rozjížďkami **přidá** úkon, je proti zadání. Řešení, které přidá úkon
  **v klubovně**, proti zadání není, ale musí se obhájit.

## Co beru za shodnuté — neotvírejte

Tohle napsali aspoň dva obory a nikdo neoponoval. V kole 2 to jen potvrď,
nebo napiš „držím proti", pokud s tím doopravdy nesouhlasíš.

1. **Vícedenní regata se uznává až po konci regaty, ne po dnech.** Podmínka:
   konec dne s `KonecDneRegataKonci`, poslední den regaty, nebo regata už
   `Odjety`. Ohlášení další rozjížďky u uznané regaty server odmítne
   (3-ux 2, 5-jachting 1).
2. **Předběžné výsledky jdou ven samy, jakmile je rozjížďka `Dokoncena`,
   a bez pushe.** Push jde jeden, až při uznání. Ručně se dá jen stáhnout
   z webu. Čas vyvěšení se ukládá (1-ergonomie 3, 3-ux 7, 5-jachting).
3. **Žádné zaškrtávátko „protesty vyřízené"**, rozhodují všichni, kdo se
   k tomu vyjádřili. Co uznání prohlašuje, řekne věta nebo souhrn ve druhém
   klepnutí.
4. **Ve správě regaty je nad kartami rozjížděk blok „Uznání"**: stav,
   lhůta, všechny nesplněné podmínky najednou (každá s odkazem na svou
   rozjížďku) a jediné plné tlačítko stránky. Žádné šedé tlačítko
   s `title` (1-ergonomie 5, 3-ux 6, 2-design 3).
5. **Uznání chce druhé klepnutí se souhrnem**, který jde přečíst nahlas:
   regata, počet rozjížděk, lhůta. U regaty bez rozhodčího k tomu, kdo ji
   vedl a zapisoval (7-psycholog 6, 8; 2-design 4; 5-jachting 6).
6. **Regatu bez dojezdu uznat nejde** (3-ux 4, 9-rizika 5a).
7. **Regata bez rozhodčího:** uznává ji rozhodčí ročníku dodatečně, uloží
   se, kdo regatu vedl, a v přehledu ročníku je řádek „Čeká na uznání" se
   stářím. Není to upomínka do telefonu (3-ux 5, 5-jachting 6, 9-rizika 7).
8. **Práva se kontrolují na serveru**, s testem, že pořadatel i rozhodčí
   jiného ročníku dostanou 403 (9-rizika 8).

## Sporné body

V posudku kola 2 projdi **ty, u kterých jsi jmenovaný**, a u každého napiš
**držím / ustupuji / jinak** a proč.

### A. Co zamyká zápis mezi dojetím a uznáním

Na tom visí, kolik úkonů rozhodčí udělá na vodě i v klubovně a jestli se
v klubovně jedná nad čísly, která mezitím nikdo nepřepíše.

- **Návrh:** samostatný úkon „uzavřít rozjížďku" (dnešní `Navrzeno →
  Schvaleno`, jen bez lhůty).
- **4-jazyk (1):** pokud zůstane, jmenovat ho „Zamknout zápis" a slovo
  „uzavřít" z cílovky vyndat.
- **1-ergonomie (1):** v cílovce nic. Všechny dojeté rozjížďky dne se
  zamknou koncem dne, tedy tím, co rozhodčí dělá tak jako tak („Jedeme do
  přístavu"). Klepnutí navíc: nula.
- **3-ux (1):** zamčení jako úkon pro člověka vypustit úplně. Zápis zůstane
  otevřený až do uznání a uznání v téže transakci přepne rozjížďky na
  `Schvaleno`. Proti přepsání podle UX stačí revize sady, odmítnutý start
  po konci dne a zámek při uznání.
- **1-ergonomie (4):** co je v okamžiku uznání otevřené, uznání vyjmenuje
  v souhrnu a zamkne spolu s ním.

**Kdo odpovídá:** 1, 3, 4, 9. **Přizván:** 5 — zamyká v praxi závodní
komise záznam dojezdů v nějakém okamžiku před protesty, nebo ne?
**9-rizika**, jedna otázka: stačí podle tebe bez lidského zámku revize sady
a `FOR UPDATE` i proti frontě, která z telefonu pomocníka dorazí se
zpožděním? Vycházej z `Zapis.cs` a `outbox.ts`, ne z návrhu.

Vyberte **jednu** z variant (návrh / konec dne / žádný zámek do uznání).
Kombinace „konec dne i uznání zamyká, co zbylo" se počítá jako jedna
varianta.

### B. Jak se zapíše rozhodnutí protestu

Podle 7-psychologa (1) je to běžný den, ne výjimka.

- **Návrh:** přes revizi rozjížďky s důvodem, pak opravit zápis a znovu
  uzavřít. Podle 1-ergonomie to je ≈ 6 úkonů na protest.
- **7-psycholog (1):** zvláštní úkon rozhodčího **„Zapsat rozhodnutí
  protestu"** (loď, kód, věta) nad zamčenou rozjížďkou, bez vracení zápisu
  a bez slova „špatně". Revize zůstane jen pro skutečnou chybu v zápisu
  z vody. Ze stejných dat se veřejně ukáže původ změny (7-psycholog 4).
- **3-ux (1):** když je zápis otevřený až do uznání, zapíše rozhodčí DSQ
  přímo do zápisu (`Pomocnik.cs:158-159` mu to dovoluje). Žádný nový úkon.

Pozor, je tu i fakt, ne jen názor: 7-psycholog tvrdí, že návrat
z `KRevizi` na `Navrzeno` patří pořadateli (`Workflow.cs:108-116`), takže
oprava po protestu potřebuje druhého člověka. **Ověřte to v kódu, než
o tom začnete hlasovat.** Pokud to platí, je to vada dnešního kódu bez
ohledu na přestavbu.

**Kdo odpovídá:** 1, 3, 7, 9. **Přizván:** 5 — jak často se v pohárové
praxi po protestu mění pořadí? A ohlašuje se v klubovně nahlas konec
protestů?

Odpověď na B závisí na A. Napište ji tak, aby seděla k variantě, kterou
v A hájíte.

### C. Co dělá seriál, když se uznaná regata opravuje

- **5-jachting (3), 7-psycholog (5):** počítá z naposled uznané podoby
  a regata se označí „výsledky se opravují". Výsledky platí, dokud se
  nezmění (90.3(c)). Vyndat je znamená vzít body všem kvůli jedné lodi.
- **9-rizika (7):** regatu vyndat. Snímek uznané podoby je druhá kopie
  výsledků, tedy druhý zdroj pravdy. Vyndání ale nikdy potichu: veřejné
  pořadí ukáže „regata X se opravuje".

Řešitelná je i třetí cesta, kterou nikdo nenapsal: **oprava neruší uznání,
dokud se neuzná znovu.** Seriál tak počítá z živých dat uznané regaty
a snímek odpadá. Cena: po dobu opravy se do seriálu propíše i rozpracovaná
změna.

**Kdo odpovídá:** 5, 7, 9. **Přizván:** 3 a 2 — co přesně se po dobu
opravy ukáže na veřejné stránce regaty a v pořadí seriálu.

Vyberte jednu ze tří variant. **9-rizika:** pokud trváš na „vyndat", řekni,
kolik bodů se pohne v `data/2026-poradi-rozhodci.json`, když z ročníku
vypadne jedna regata. Škrty se přepočtou, to je ten důsledek.

### D. Jak se uznání bere zpět

- **3-ux (3), 7-psycholog (2):** samostatný úkon nad regatou, „Zrušit
  uznání", s povinným důvodem a druhým klepnutím. U uznané regaty se
  „Vrátit k revizi" v kartě rozjížďky schová a místo něj stojí věta
  „Nejdřív zruš uznání regaty."
- **2-design (4):** žádné samostatné tlačítko nahoře. Jediná cesta je ta,
  která něco opravuje: rozbalovač „Vrátit k revizi" v kartě, s větou
  následku pro celou regatu.
- **4-jazyk (5):** úkon se jmenuje „Vzít uznání zpět", nikdy „zrušit".
  „Zrušená" je v projektu rozjížďka, která se nejela.
- **9-rizika (2):** zpět uznání neberou jen revize. Mění ho i `DoSerie`,
  eliminace, stažení publikace a deaktivace lodi. Jedna funkce ve
  `Workflow` má o každém úkonu nad uznanou regatou říct, jestli ho
  **odmítne**, nebo **uznání zruší**.

**Kdo odpovídá:** 2, 3, 4, 7, 9. Tvar (samostatný úkon, nebo cesta přes
opravu) rozhodněte mezi sebou. Jméno dává 4-jazyk. **9-rizika** dodá
tabulku úkonů: odmítne / zruší uznání.

### E. Veřejná slova pro dva stavy regaty

Že veřejně budou **jen dva stavy**, je shoda (2-design 2, 4-jazyk 2).
Spor je o to, jak se budou jmenovat.

- **Návrh, 2-design, 5-jachting:** „předběžné". Podle jachtingu to slovo
  závodníci znají (provisional).
- **4-jazyk (2):** „předběžné" nezavádět, protože se srazí s „průběžným",
  které už visí na tabuli i u seriálu. Pár slov: **„průběžné" / „uznané"**.
- Druhý stav: **„uznané"** (4-jazyk 3, 2-design), **„oficiální"** (návrh
  jachtingu a jazyka, „jak se říká v klubovně"), **„konečné"** (návrh
  bod 5 — 4-jazyk ho vyvrací: konečné to není, dá se vzít zpět).

**Kdo odpovídá:** 2, 4, 5, 7. Jedna dvojice slov, platná pro web, tabuli,
appku i push. 4-jazyk napiše texty pruhu a pushů pro vybranou dvojici.

### F. Lhůta regaty

Návrhy se doplňují, ale ve dvou místech si odporují:

- **5-jachting (2):** lhůta běží od `max(MAX(DojezdV), KonecDneV)`, tedy
  i od signálu „dnes se už nezávodí".
- **5-jachting (4):** při prvním uznání lhůtu **zafixovat**. Oprava po
  uznání ji znovu nespouští.
- **9-rizika (5b):** zkrácení si pamatuje, nad jakým dojezdem bylo
  vydané, a když se `MAX(DojezdV)` posune, přestane platit.
- **1-ergonomie (2), 7-psycholog (3):** zkrácení bude běžná cesta. U uznání
  proto **předvyplněný důvod** jedním klepnutím, volné pole až jako druhá
  možnost.
- **5-jachting (5):** zkrácení je v pořádku jen tehdy, když ho dovoluje
  vyvěšená směrnice. Proto věta do vzoru směrnic poháru.

Já v tom čtu jedno pravidlo: **před prvním uznáním platí 9-rizika 5b, po
něm 5-jachting 4.** Potvrďte to, nebo napište, kde to nesedí.
**5-jachting, 1-ergonomie:** napište jednu větu předvyplněného důvodu, kterou
unese pravidlo i klubovna.

**Kdo odpovídá:** 1, 5, 7, 9.

### G. Opravy návrhu — tohle není spor

- **Zámek (9-rizika 1):** každý úkon, který mění sadu regaty, nejdřív
  zamkne řádek `Zavody` a teprve pak rozjížďky, vždy ve stejném pořadí.
  Přidá se test se dvěma souběžnými požadavky. **9-rizika:** vyjmenuj
  všechny cesty, kterých se to týká, ať se na žádnou při stavbě
  nezapomene.
- **Přechod a import (9-rizika 3, 4):** sloupec bez výchozí hodnoty.
  Migrace doplní uznání přesně tam, kam dnes sahá pořadí. Seriál čte
  „uznáno a zároveň `Publikovano`". Import zachová stav existující regaty
  a kolize hlásí změnu uznání. Test: pořadí ročníku je před migrací i po ní
  stejné do posledního bodu.
- **Push (9-rizika 6):** posílá se jen při přechodu na „uznáno" a pod
  zámkem. Při opakovaném uznání jde jiný text.
- **Texty, které zastarají (4-jazyk 6):** součástí stavby je slovník
  a test na zbylé „podeps"/„ověřen" ve `web/` a `app/src`.

K G nic nepiš, pokud nesouhlasíš. Kdo vidí, že se oprava s něčím pere,
napíše to do „Nové".

## Co napsat

Do `docs/konzilium/uznani-vysledku/<tvoje-session>-kolo2.md`, do
**120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
Bod, komu, proč. Krátce.

## Kde držím
Bod, protiargument, a co se stane, když se rozhodne proti mně.

## Kde jsme se shodli
Jen to, co máš za uzavřené a co může moderátor zapsat jako rozhodnuté.

## Nové, co vylezlo z cizích posudků
Jen když je to doloženo a nikdo to nenapsal. Nepřepisuj kolo 1.

## Podmínka
Nejvýš dvě věci, bez kterých se podle tebe stavět nemá.
```

Pravidla z kola 1 platí dál: podkládej, nepřepisuj kód, necommituj, nesahej
na cizí soubory.

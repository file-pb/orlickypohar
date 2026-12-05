# jachting a ČSJ — kolo 2

## Kde ustupuju

- **C, snímek uznané podoby — 9-rizikům.** Druhá kopie výsledků je druhý
  zdroj pravdy, to beru. Vyndání ale dál odmítám (viz *Kde držím*, C)
  a volím **třetí cestu moderátora**: oprava uznání neruší. To navíc sedí
  na pravidla líp než můj původní návrh: závodní komise chybu opraví
  a vyvěsí opravené výsledky (90.3(c), zpaměti) a ty platí hned. Mezitím
  není žádné období, kdy by regata „nebyla oficiální".
- **E, druhé slovo — 4-jazyku.** „Uznané" místo „oficiální". „Oficiální"
  se v klubovně říká, ale čte se jako „definitivní", a uznání jde vzít
  zpět. „Uznané" je pravdivé a je to jméno úkonu, takže web, push
  i rozhodčí mluví stejně.

## Kde držím

### A. Co zamyká zápis — varianta „konec dne, a uznání zamkne, co zbylo"
Na otázku moderátora: **ano, v praxi se záznam dojezdů uzavírá před
protesty, a to při návratu na břeh.** Závodní komise odevzdá cílové
archy v kanceláři regaty, z nich se počítají předběžné výsledky a nad
nimi jedná protestní komise. Pak se záznam komise už nepřepisuje.
Výsledek se mění jen třemi cestami: komise sama opraví chybu podle svých
záznamů (90.3(c)), protestní komise rozhodne protest nebo žádost
o nápravu, nebo se projednání znovu otevře. „Jedeme do přístavu" je
přesně okamžik, kdy se archy odevzdávají. Proto se stavím za 1-ergonomii
(1 a 4): zamyká konec dne a uznání zamkne, co zbylo (regata bez
rozhodčího, kde konec dne nikdo neklepl). Na vodě je to nula klepnutí
navíc.
**Proti 3-ux (žádný zámek do uznání):** v klubovně by se jednalo nad
čísly, která může přepsat zpožděná fronta z telefonu pomocníka. Je-li
podkladem protestu záznam komise, nesmí se během projednání hýbat. Zda
technicky stačí revize sady, posoudí 9-rizika. Z pravidel jde o to, aby
se podklad, nad kterým komise jedná, neměnil.
**Když se rozhodne proti mně:** chci aspoň, aby revize sady pozdní frontu
po konci dne odmítla s větou, ne tiše sloučila.

### B. Rozhodnutí protestu — samostatný úkon, jak navrhuje 7-psycholog
- **Fakt ověřený v kódu:** platí. `KRevizi` vede jen na `Navrzeno`
  (`Workflow.cs:193-197`) a přechod na `Navrzeno` patří pořadateli
  (`Workflow.cs:111-113`). `Rozhodci` přitom `Organizator` nepokrývá
  (komentář `Workflow.cs:122-124`). Rozhodčí bez role pořadatele tedy
  zápis vrátí, opravit ho smí (`Pomocnik.cs:158-159`), ale revizi sám
  neuzavře. **Je to vada dnešního kódu**, ať přestavba dopadne jakkoli.
- **Proč samostatný úkon i z pravidel:** záznam dojezdů je záznam závodní
  komise, kdežto DSQ po protestu je **rozhodnutí protestní komise**. Ve
  výsledkové listině se u lodi uvádí, že jde o rozhodnutí po protestu
  (a podle kterého pravidla). Rozhodnutí protestu tedy do záznamu
  dojezdů nepatří. Patří vedle něj jako vlastní položka: loď, rozjížďka,
  kód, věta. Revize zůstane pro skutečnou chybu v záznamu.
- **Na otázku, jak často:** změřené to nemám, a proto to píšu jako dojem.
  Na klubových regatách bez jury jsou protesty řídké, spíš jednotky za
  sezónu. Častější jsou dotazy na pořadí v cíli a OCS, tedy oprava záznamu
  komise (90.3(c)), ne protest. Psychologova „běžný den" je podle mě
  přehnaná co do protestů, ale sedí na opravy po dojetí obecně.
- **Konec protestů se ohlašuje:** v praxi ano. Komise vyvěsí nebo ohlásí
  rozhodnutí a před vyhlášením zazní „protesty jsou projednané". Tahle
  výzva je přesně to, o co se dá opřít zkrácení lhůty (F).

### C. Seriál při opravě — oprava neruší uznání
Každá oprava po uznání je **jeden atomický úkon** (rozhodnutí protestu
z B, nebo oprava výsledku jedné lodi) se zápisem do historie uznání.
Seriál počítá z živých dat a regata nese štítek „opraveno 6. 12.,
důvod". Námitka moderátora, že se propíše rozpracovaná změna, padá,
protože rozpracovaná změna neexistuje: oprava je jedna transakce, ne
otevřený zápis. Vrácení celé rozjížďky k revizi u uznané regaty server
odmítne. Kdo potřebuje přepsat celý záznam, musí uznání vzít zpět (D).
**Když se rozhodne pro vyndání:** škrty se přepočtou všem lodím (9-rizika
7 to sami píšou) kvůli jedné lodi. Podle pravidel by to bylo prohlášení
neplatnosti výsledků, které nikdo nevydal.

### E. „Předběžné" pro platnost, „průběžné" pro úplnost
4-jazyk má pravdu, že se ta slova srazí. Jenže v jachtingu znamenají dvě
různé osy. **Průběžné** je pořadí „po N rozjížďkách/regatách", tedy ještě
neúplné. **Předběžné** (provisional) jsou výsledky „před protesty", tedy
ještě neověřené. Závodník, který čte „průběžné výsledky", rozumí „ještě
se pojede", ne „ještě se může protestovat", a přesně tahle informace se
ztratí. Pár proto **„předběžné / uznané"**. Kolizi bych řešil tak, že se
přejmenuje nadpis na tabuli: „Průběžné pořadí" regaty (`tabule/vysledky.tsx:119`)
→ „Pořadí po 2 rozjížďkách". Pořadí seriálu zůstane „průběžné", protože
tam to slovo sedí.
**Když se rozhodne pro „průběžné / uznané":** z textu zmizí, že se čísla
mohou změnit po protestu. Pak to musí nést věta pruhu, ne slovo.

### F. Lhůta regaty — potvrzuji pravidlo moderátora, s jedním doplněním
Před prvním uznáním platí 9-rizika 5b a po něm můj nález 4. Doplnění: **základ
lhůty je `max(MAX(DojezdV počítaných), KonecDneV)`** a zkrácení si
pamatuje tento základ, ne jen dojezd. Tím 5b zároveň řeší vícedenní
regatu: sobotní zkrácení v neděli samo přestane platit, protože se posune
konec dne. Pro 1-ergonomii: od dojezdu poslední lodi k vyhlášení to bývá
pod dvě hodiny, takže zkrácení bude hlavní cesta (dojem z praxe, ne
měření). Předvyplněný důvod:

> **„Protesty jsou projednané a po výzvě v klubovně se nikdo další
> s protestem nepřihlásil."**

Věta nese to podstatné: výzvu. Bez ní je zkrácení jen „nikdo nic
neřekl". Čas výzvy doplní server časem úkonu, rozhodčí ho nepíše.

## Kde jsme se shodli

Potvrzuji body 1–8 ze shodnutých. K bodu 5 dodávám, že souhrn uznání má
ukázat **konec lhůty a jestli byla zkrácená**. Je to první věc, na kterou
se závodník v protestu proti uznání zeptá. K bodu 2: čas vyvěšení
předběžných se ukládá po rozjížďkách, protože od něj si směrnice obvykle
počítají lhůtu žádostí o nápravu kvůli chybě ve výsledcích.

## Nové, co vylezlo z cizích posudků

- **Revizi rozhodčí sám neuzavře** (viz B, `Workflow.cs:111-113`
  a `:193-197`). U regat, které Miloš startuje bez role pořadatele, dnes
  oprava po protestu potřebuje druhého člověka. Zatím to nikoho
  nezastavilo jen proto, že Miloš obvykle má obě role (Filip, 3. 12.,
  citováno v `Workflow.cs:117-121`).
- **„Konečné pořadí" po uznání (4-jazyk 3) i z pravidel ne:** výsledky
  jsou po uznání ještě otevřené znovuotevření a nápravě. „Konečné" ať
  zůstane jen archivnímu Potvrzeno.

## Podmínka

1. **Filipova odpověď na plachetní směrnice, než se staví lhůta.** Pokud
   směrnice vypisuje lhůtu od posledního dne nebo od konce dne, platí
   základ z F. Pokud platí výchozí 60.3(b), je základ `MAX(DojezdV)`, jak
   má návrh. V obou případech má zkrácení oporu jen tehdy, když ho
   směrnice dovoluje. Jinak je to odchylka od pravidel, kterou musí Filip
   přijmout vědomě (pohár není pod svazem, takže to smí).
2. **Rozhodnutí protestu musí jít zapsat jedním člověkem, rozhodčím.**
   Buď samostatným úkonem z B, nebo opravou `KdoSmi` pro `KRevizi →
   Navrzeno`. Bez toho uznání v klubovně narazí hned na první protest.

# PR a marketing — kolo 2

Ověřeno curlem proti :3005/:8084 (ročník `2026-nanecisto`). Regata
`izolepa` je v opravě. API veřejně vydává
`"duvodVzetiZpet": "Protest Rybák proti Kotvě, rozhodnuto v neděli."`,
ale web nad tabulkou ukáže jen „Uznání vzato zpět ne 21. 6. · opravuje
se 2. rozjížďka · v poháru zatím platí uznané ze so 20. 6.“ Důvod chybí.

## Kde ustupuju

- **F, vyloučení: od 5-jachtingu.** Vyloučení podle ZPJ 69 se oznamuje,
  takže tvrzení „veřejně neukazovat“ beru zpět. Trvám ale na tom, že cejch
  bez důvodu je ze tří možností nejhorší. Veřejně tedy jen s jednou větou,
  co se stalo a podle kterého pravidla („Vyloučena podle ZPJ 69, rozhodnutí
  protestní komise“), a ne pod nadpisem „Přihlášené, ještě ne na listině“
  (`sekce-lode.tsx:107`). Ten nadpis lže. Kapitán musí důvod vidět u sebe
  dřív než veřejnost, nebo aspoň současně. Jinak se o vyloučení dozví od
  kamaráda.
- **F, push při vzetí uznání zpět: ustupuju od vlastní otázky (9-rizika).**
  Samostatný push „výsledky se opravují“ nechci. Jeden push za regatu
  (ZAVER uznání) má cenu: lidé ho nevypnou. Stačí, když `PushZnovu`
  (`Uznani.cs:121`) řekne co a proč, třeba „Opravena 2. rozjížďka: protest
  Rybák proti Kotvě.“

## Kde držím

- **F, důvod vzetí uznání zpět je veřejný (proti 7-psychologovi
  „jen dotčeným“).** Za prvé, je veřejný už dnes. `GET /serie/…/zavody/izolepa`
  ho vydá komukoli (curl výše), web ho jen nevykreslí. „Jen dotčeným“ by
  znamenalo změnit API a zavést přihlášenou stránku, tedy pojem a úkon navíc.
  Za druhé, dotčení jsou všichni v kategorii: oprava pohne pořadím poháru
  i lodím, které v protestu nebyly (ZAVER uznání, bod 4: 15–24 lodí ze 37
  u vyndání regaty). Za třetí, oprava bez důvodu vyvolá spekulace o
  protekci, kdežto oprava s důvodem ukáže rozhodčího, který chybu přizná.
  Podmínka pro 7-psychologa: u pole důvodu musí stát „Tohle uvidí všichni“,
  aby ho rozhodčí psal s tím vědomím.
  *Přesvědčilo by mě:* případ, kdy důvod nutně obsahuje něco osobního
  (zdraví, spor mimo vodu). Pak navrhuji věcnou větu, ne skrytí.
- **F, deaktivace nad uznanou regatou jen s řádkem v pruhu.** Na závěru
  uznání nic neměním, chci jen, aby jediná výjimka z „uznaná = zmrazená“
  byla venku vidět. Zdroj existuje (`UdalostUznani.DeaktivaceLodi`,
  `PrihlaskyRocnikuSprava.cs:131-142`). Rozhodčímu to nepřidá žádný úkon.
  *Přesvědčilo by mě:* měření, že deaktivace po uznání v praxi nenastává.
  Kód ji ale výslovně pouští.
- **A, nová loď u stolu: podporuji variantu 5-jachtingu (host teď,
  do poháru večer). Z mého pohledu je to i lepší veřejně:** kapitán se
  nedohaduje před soupeři (souhlasím se 7-psychologem). **Ovšem s
  podmínkou:** schválit do poháru **před uznáním té regaty**. Schválení
  po uznání je aktivace nad uznanou regatou: body se přepočtou, ostatním
  lodím se potichu posune pořadí pod nálepkou „Uznané“ (stejná cesta,
  `PrihlaskyRocnikuSprava.cs:116`). Blok Uznání by měl hosta bez
  rozhodnutí o poháru uvést mezi podmínkami. Do zpětné revize kapitána
  ano: bod „nová loď u stolu jen rozhodčím“.

## Kde jsme se shodli

- **1** (kapitánská strana dřív než slib), **6** (push na `zavod:`
  opravit) a **3, 4, 7** bez námitky.
- **Pustit ven / push po rozjížďce:** beru, že jde o stavbu podle ZAVER,
  bod 6, ne o hlasování.
- **B:** kdo ztratí přístup, ať změří 3-ux a 9-rizika. Z mého pohledu
  jen jedno: dosavadní majitel se o předání nesmí dozvědět od kupce.
  Věta mu, nebo aspoň jméno a telefon rozhodčího u lodi, která mu zmizela.
- **C:** „Otevřít závodní den“ (5-jachting). Veřejnost slovo „rozprava“
  nevidí, takže z mé strany bez námitky.
- **D:** 3-ux, tedy řádek „Zapisuje: …, uznává: …“. Veřejně se nic
  nemění, pruh už dnes píše skutečné jméno toho, kdo uznal
  (`uznani-pruh.ts:92-100`), takže zastupující pořadatel bude podepsaný
  sám za sebe. To je správně.
- **E**, můj návrh pro hlasování:
  - `Prihlasena` *zapsaná*, `Potvrzena` *na místě* (4-jazyk). Fanoušek
    „na místě“ pochopí bez výkladu, „prezentovaná“ ne. Veřejná listina
    ať čte tutéž mapu, ne vlastní „čeká na potvrzení“ (`sekce-lode.tsx:122`).
  - `Pozadavek` *nová přihláška*.
  - `Zrusena` *odřekla*, tlačítko *Loď odřekla*.
  - Výsledky veřejně jen *předběžné / uznané*. Na otázku 4-jazyka:
    *u rozhodčího* na tabuli divákovi nepomáhá. Zní jako „někde to vázne“
    a láká k otázce „proč tak dlouho“, což ZAVER uznání bod 7 výslovně
    nechtěl ukazovat.
- **G:** z pohledu PR úleva bez ztráty, pokud je u tlačítka výčet jmen.
  Kapitán dostane totéž co při jednotlivém schválení.
- **I:** lhůta pro den do zpětné revize, ano. Kapitán dnes vidí u
  rozjížďky protestní čas, který na Orlíku neplatí, a to podkopává věrohodnost
  všech ostatních časů na stránce. **Lhůtu pro změny bodování**
  (5-jachting, bod 4) podporuji silně: veřejnost potřebuje vědět, kdy jsou
  výsledky konečné. Bez ní je „uznané“ jen „zatím uznané“.

## Nové, co vylezlo z cizích posudků

1. **Správce rozhoduje pod jménem rozhodčího** (9-rizika, `Prava.cs:81`,
   štítek „rozhodl rozhodčí“ v `prihlasky/page.tsx:260-264`). Kapitán pak
   volá Milošovi kvůli rozhodnutí, které Miloš neudělal, a Miloš ho musí
   buď hájit, nebo se od něj distancovat. Obojí poškodí jeho autoritu
   navenek. Štítek ať říká, kdo skutečně rozhodl.
2. **Host schválený po uznání** (viz A). Druhá cesta ke stejnému tichému
   pohybu uznaného pořadí jako u deaktivace. Řádek v pruhu ať platí pro
   obě.
3. **Zamítnutý žadatel o loď dostane „rozhodčí zamítl“ bez důvodu
   a rozhodčí o tom neví** (9-rizika, `PrevzetiLodi.cs:50,216-221`).
   Navenek je to rozhodnutí, které nikdo nepodepsal. Zamítnutí jen s
   důvodem a jen tomu, o kom rozhodčí ví.

## Podmínka

Žádná veřejná změna stavu (vyloučení, oprava uznaných výsledků,
deaktivace nebo aktivace nad uznanou regatou, zrušení regaty) nesmí jít
ven bez jedné věty proč. Kapitán, kterého se týká, ji musí vidět
nejpozději ve chvíli, kdy ji vidí veřejnost.

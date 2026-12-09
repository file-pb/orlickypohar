# 4-jazyk — kolo 2

## Kde ustupuju

- **A — „mlčí" pro loď: ustupuji (jinak).** 5-jachting má pravdu, že
  podmětem nesmí být loď. Jenže „mlčí" je stejně slovo o lodi jako
  „nehlásí se", jen kratší. Navrhuji **dvě rodiny slov s různým podmětem**:
  - **o telefonu** (klidné stavy): *telefon zatím nic* · *telefon mlčí 4 min* ·
    *telefon odepnutý* · *bez telefonu*. Podmět „telefon" a ne „tracker",
    protože obrazovka i appka říkají telefon (*Telefony na palubě*, *Telefon
    je odepnutý*, *bez telefonu*). „Tracker" je třetí slovo pro tutéž věc.
  - **o lodi** (jediný výstražný stav, nález 9-rizika 2): **„přestala se
    hlásit · 6 min"**. Dokonavé sloveso v minulém čase popisuje přesně
    definici 9-rizika: hlásila se, a teď ne. Netvrdí víc, než data vědí.
    Proto ne „ztratila se": to je závěr o lodi (pátrání), kdežto data znají
    jen ticho po polohách.
  - Výstražný je tedy **jeden** stav a jako jediný má za podmět loď. Kdo čte,
    pozná poplach podle mluvnice, ještě než uvidí barvu.
  - Podmínka: příznak „v okně už hlásila" ze serveru (bod C). Dokud nebude,
    zůstane jen „telefon mlčí" a výstražné slovo se nekreslí.
- **D — „Kde": ustupuji 5-jachting.** „u 2", „mezi 2 a 3", „u cíle" je jazyk
  rozhodčího, kdežto „1,2 km JZ od startu" mluví jazykem mapy. Prvky trati
  ať se jmenují stejně jako na kartě trati a ve znaku boje (`znak-boje.tsx`),
  ne nově. Vzdálenost v metrech, kde zůstane („300 m od 3"), a kilometry
  vždy s desetinnou čárkou. Na řádku lodi **Kde zůstává** a je krátké,
  protože mapu na slunci nepřečteš a text ano. Před startem „u startu" /
  „300 m od startu".
- **Rozprava: ustupuji 5-jachting (jeho nález 6).** Tlačítko **„Otevřít
  den"**, pod ním poznámka *„obvykle při rozpravě"*. Rozprava se nemusí
  konat, takže úkon se nesmí jmenovat podle porady. Můj tvar „Otevřít den
  rozpravou" padá. Protějšek je „Uzavřít den".
- **„Vzdala" → „odstoupila".** 5-jachting používá *odstoupila* a je to
  ustálený výraz pro RET. Kód zůstává vedle slova: „odstoupila · RET",
  „nedokončila · DNF". Rod ženský drží.
- **Druh zprávy.** V kole 1 jsem chtěl sjednotit na „změna programu".
  Podle 5-jachting to zní úředně, a úřední zpráva to není. Proto obojí
  **„program"**, s poznámkou 5-jachting u volby.

## Kde držím

- **G — jméno obrazovky: držím „Lodě na vodě".**
  - Proti *Lodě živě*: příslovce za podstatným jménem je telegram (jako
    „Potrvá hodin"), nedá se skloňovat ani zapojit do věty („přejdi na Lodě
    živě"). A obrazovka nově nese i záznam, který živě není.
  - Proti *Pole na vodě*: jachtaři „pole“ rozumějí, ale pořadatel z oddílu
    a nápověda pro veřejnost (`napoveda/page.tsx` ř. 266) ne. Navíc „pole"
    na formulářové obrazovce znamená i vstupní pole.
  - Pro *Lodě na vodě*: odpovídá otázce dne, vejde se do úzké dlaždice bez
    zkratky a skloňuje se („na Lodích na vodě").
  - Jedno jméno platí všude: titulek, nadpis, dlaždice a odkaz z karty
    přihlášek (`karta.tsx` ř. 211, dnes „Lodě živě ›"). Hlavní karta uvnitř
    ať se nejmenuje jinak (2-design navrhl „Pole na vodě"). Druhé jméno
    v nadpisu karty by vrátilo dnešní stav se čtyřmi jmény.
- **Slovník „den běží / den uzavřený", bez „okna"** (kolo 1). Nikdo
  neodporoval. Shoda 6 (*„data jsou N min stará"*) a 3-ux (*„načteno
  9:12"*) přinesly další dvě slova pro čas. Sjednotit na jedno: **„stav
  z 10:42 · před 6 min"**. Absolutní čas je kvůli zápisu do protokolu,
  relativní kvůli rozhodnutí. Stejný tvar pro snímek, telefony i den.

## Kde jsme se shodli

- Bod 1 (verdikt nahoře) a bod 9 (*Zprávy na tabuli*): to jsou moje návrhy
  z kola 1. Bod 10 (bez telefonu ≠ nehlásí se) řeší rodiny slov v bodě A.
- B (pořadí skupin) jedna věta: názvy skupin jako přívlastky ve stejném
  tvaru (*u startu · na trati · v cíli · odstoupila*), a **„v přístavu"
  jen tehdy, když regata přístav zná**. Jinak je to slovo, které tvrdí
  „všichni jsou doma“ bez dat.
- C jedna věta: „v cíli" a „odstoupila" jen z dat rozjížďky, nikdy
  z polohy. Slovo „v cíli" je výrok rozhodčího a obrazovka ho nesmí vyslovit
  za něj.
- E jedna věta: jestli bude druhé klepnutí, věta následku vyjmenuje uložené
  nastavení slovy z formuláře: *„Zamkne se: posádky vidí jen sebe, ven nic."*
- F jedna věta: když odepnutí platí i pro další regaty (9-rizika 5), musí to
  říct tlačítko nebo věta u něj. Viz níž.

## Nové, co vylezlo z cizích posudků

- **Moje věta po odepnutí je nepravdivá.** *„Telefon je odepnutý. Posádka
  v lodi zůstává."* (`page.tsx` ř. 175) navozuje dojem, že jde o úkon na
  tuhle regatu. Podle 9-rizika (`KliceSprava.cs` ř. 262–270) platí napořád
  a telefon se může sám připnout zpátky. Věta po zásahu proto musí říct
  rozsah: **„Telefon odepnutý — i pro další regaty, dokud ho někdo
  nepřipne."** Moje zkrácení tlačítka na „Odepnout" v kole 1 platí jen
  s touhle větou.
- **Souhrn s čísly potřebuje tvar, který se neskloňuje.** Shoda 1 a návrhy
  2-design, 3-ux a 7-psycholog píšou souhrn jako věty („2 lodě nehlásí
  polohu", „14 hlásí"). Číslovka s podstatným jménem má tři tvary (*1 loď /
  2 lodě / 5 lodí*). Slovesa se podle čísla mění buď vůbec („hlásí se"
  zůstává stejné pro 1 i 5), nebo trojím způsobem (*přestala / přestaly /
  přestalo*). Bez pravidla vznikne „1 lodí", jako se to stávalo jinde. Návrh:
  - **v souhrnu tvar „štítek číslo"**: *hlásí se 12 · telefon mlčí 1 · bez
    telefonu 2 · přestala se hlásit 1*. Číslo stojí za štítkem, takže nic
    neskloňuje a v pruhu se čte jako stupnice.
  - **věty jen v řádku jedné lodi** („Vlna se přestala hlásit · 6 min")
    a ve větě následku, kde ji skládá funkce s tvary 1 / 2–4 / 5+ („Na vodě
    jsou ještě 3 lodě: …", „Na vodě je ještě 1 loď: …").
- **Číslo „X z Y" musí počítat to, co říká** (9-rizika 7). V kole 1 jsem
  chválil, že je ta věta mluvnicky správně. Obsahově ale lže: počítá i
  odepnuté. Věta „má spárovaný telefon" proto ať se změní na **„má
  připnutý telefon"**, nebo ať se odepnuté nepočítají.
- **Prázdné stavy podle příčiny** (3-ux): beru jeho tvary a sjednocuji je
  slovníkem. *„Den ještě neběží — telefony posílají polohu až po otevření
  dne."* · *„Záznam se nepodařilo načíst."* · *„V téhle rozjížďce se
  nehlásila žádná loď."*
- **Záznam (shoda 7):** nadpis režimu **„Záznam 2. rozjížďky · 11:32–12:18"**,
  tlačítko **„Zpět na živě"**. Dovětek „není to živě" (7-psycholog) nepřidávat.
  Slovo „záznam" to říká samo, pokud ho nikde jinde nepoužijeme pro den
  (bod „bez okna" výš).

## Podmínka

Revize neobstojí bez jednoho slovníku stavů, sdíleného s kartou přihlášek.
Stav telefonu se v něm jmenuje podle telefonu a stav lodi podle lodi,
a jediný výstražný stav je zároveň jediný, který má za podmět loď.

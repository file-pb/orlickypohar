# vizuální design — kolo 1

## Co je dobře

1. **Jeden stav regaty místo „nejslabšího ze všech".** Tabule dnes skládá
   jistotu z nejméně hotové rozjížďky (`tabule/vysledky.tsx:59-81`)
   a hlásí ji slovy dvou různých slovníků. Uznání dává jeden binární fakt
   za celou regatu — přesně to, co se dá ukázat jednou značkou čitelnou
   z druhého konce klubovny.
2. **„Konečné pořadí" se odpojí od Potvrzeno** (bod 5). Dnes tabule
   v režimu „po" píše v nadpisu *Konečné pořadí* a hned pod ním
   *„Pořadí ještě není potvrzené"* (`vysledky.tsx:125` proti `:141-145`,
   režim `po` podle `obrazovka.tsx:303-311` stačí `Odjety`). Dvě věty, které
   si protiřečí, vedle sebe. Uznání jako jediný spouštěč „Konečné" to
   srovná.
3. **Jeden push místo N** (bod 1). Upozornění je taky vizuální kanál; jedna
   zpráva „uznané" má váhu, kterou pátá „venku" mít nemůže.
4. **Předběžná čísla zůstávají vidět** (bod 3). Souhlasím s tezí na
   `vysledky.tsx:29-36`: poctivá cedulka je lepší než prázdno. Návrh ji
   nepřepisuje, jen jí dává pevný zdroj pravdy.
5. **Zrušení uznání s důvodem a historií** (bod 4) — dává podklad pro
   viditelnou stopu „uznáno znovu" na veřejné straně, viz nález 5.

## Co je špatně

1. **Web ani appka dnes předběžnost neukazují vůbec, a návrh neříká jak.**
   - **Nález** — Veřejná stránka výsledků (`web/…/[zavod]/vysledky/page.tsx:79-101`)
     stav zápisu nečte; jediná podobná věta („nepočítá se do pořadí") je
     `poznamka` **pod** tabulkou. Appka totéž: pod pořadím je jen šedá
     13pt poznámka o bodech (`app/…/[zavod]/index.tsx:753-758`), stav
     nečte. Na 390 pt je tabulka delší než obrazovka, takže věta pod ní
     se k čtenáři nedostane nikdy.
   - **Proč to vadí** — Bod 3 slibuje „web, tabule i appka napíšou, že se
     čísla mohou změnit". Bez určeného místa to skončí jako další poznámka
     pod tabulkou a předběžná čísla budou vypadat hotově — přesně to, co
     `vysledky.tsx:138-139` označuje za horší než žádné pořadí.
   - **Návrh** — Stav regaty jako **pruh nad tabulkou, pod nadpisem
     „Výsledky", před taby tříd**, stejný tvar na webu i v appce:
     předběžné = obrysový pruh s přerušovaným okrajem (navazuje na
     `vysledek-navrzeno`, `globals.css:1835`) a věta *„Předběžné výsledky —
     po protestech se mohou změnit."*; uznané = plný tenký pruh v barvě
     `--voda` (navazuje na `vysledek-potvrzeno`, `:1832`) a *„Uznáno
     rozhodčím · so 14. 6. 18:40"*. Čas uznání nese i datum, protože je to
     doklad. Rozlišení nesmí stát jen na barvě: přerušovaný vs. plný okraj
     a jiné slovo, aby to přežilo černobílý tisk i barvoslepost.

2. **Tabule má tři slovníky jistoty a návrh přidává čtvrtý stav.**
   - **Nález** — `JAK_JISTE` (*zapisuje se / zapsáno / potvrzeno*,
     `vysledky.tsx:19-25`), `ZAPIS` (*čerstvé z vody / u rozhodčího /
     potvrzeno*, `obrazovka.tsx:845-851`) a k tomu „N z M potvrzeno"
     (`vysledky.tsx:134-136`). Návrh přidá „předběžné" a „uznané".
   - **Proč to vadí** — Divák u tabule čte stav jednou větou z dálky. Pět
     slov pro tři stupně jistoty, z toho „potvrzeno" ve významu, který po
     přestavbě veřejnost už nezajímá (archivní zámek správce), je šum.
   - **Návrh** — Veřejně (tabule, web, appka) **jen dva stavy regaty:
     Předběžné / Uznané**. Per-rozjížďkové „čerstvé z vody / uzavřeno" může
     zůstat v pásu rozjížděk na tabuli, ale stav nad pořadím bere jen
     `VysledkyUznanoV`. Slovo „potvrzeno" z veřejných obrazovek zmizí.
     Konkrétní slova nechávám jazyku; trvám na počtu dvou.

3. **Úkon uznání nemá místo v hierarchii správy.**
   - **Nález** — Správa výsledků je dnes sloupec karet po rozjížďkách
     (`sprava/…/vysledky/[zavod]/page.tsx:380-400`), každá s 3–5 štítky
     a vlastními hlavními tlačítky (*Podepsat*, *Pustit ven a oznámit*,
     `:583-590`, `:659-674`). Úkon nad regatou nemá kam přijít a nejbližší
     instinkt je přidat ho jako další tlačítko na konec stránky.
   - **Proč to vadí** — Na 390 pt je pět karet několik obrazovek dolů. Úkon,
     kvůli kterému rozhodčí stránku v klubovně otevírá, by byl pod nimi;
     a podle pravidla „plné tlačítko patří jedinému hlavnímu úkonu"
     (`druhe-klepnuti.tsx:17-19`) by soupeřil s pěti plnými v kartách.
   - **Návrh** — **Blok „Uznání výsledků" hned pod `<h1>`**, nad kartami,
     jako jediné plné tlačítko stránky, když jde uznat. Obsah bloku shora:
     stav regaty (stejný pruh jako veřejně, ať rozhodčí vidí, co uvidí
     závodníci), lhůta *„protesty do 18:40 · zbývá 22 min"*, pak buď
     tlačítko *„Uznat výsledky regaty"*, nebo seznam důvodů, proč nejde
     (věty ze serveru, každá jako řádek s odkazem na kartu, které se týká,
     např. *„2. rozjížďka má otevřený zápis →"*). Šedé neaktivní tlačítko
     s `title` nedělat — `title` se na dotyku neukáže (`druhe-klepnuti.tsx:12-13`),
     a dnešní *Podepsat* to tak má (`:586`). Karty po uznání sbalit na jeden
     řádek s číslem a štítkem; rozbalit jde, ale nekřičí.

4. **Uznání potřebuje druhé klepnutí, zrušení ještě zřetelnější tvar.**
   - **Nález** — Uznání pošle push všem (bod 1) a to vrátit nejde. Zrušení
     je dle bodu 4 vedlejší účinek „Vrátit k revizi" (`page.tsx:701`) —
     tlačítko v kartě rozjížďky, které dnes nic přes regatu nehlásí.
   - **Proč to vadí** — Zrušení uznání mění veřejný stav celé regaty a
     pořadí seriálu, a spustí se tlačítkem, které vizuálně patří jedné
     rozjížďce. Kdo ho zmáčkne, nevidí následek.
   - **Návrh** — Uznání přes `DruheKlepnuti` s větou následku *„Výsledky
     všech N rozjížděk půjdou ven a do pořadí poháru, závodníkům přijde
     upozornění."* a tlačítkem s předmětem *„Uznat výsledky regaty
     Jarní vítr"* (plné, výjimka z obrysového pravidla — je to hlavní
     úkon, ne nebezpečný). U uznané regaty dostane „Vrátit k revizi"
     v kartě rozbalovač s větou *„Tím se zruší uznání celé regaty;
     výsledky budou zase předběžné."*, obrysově v barvě zrušeného, povinný
     důvod uvnitř. Žádné samostatné tlačítko „Zrušit uznání" v bloku
     nahoře — jediná cesta má být ta, která něco opravuje.

5. **Zrušené a znovu udělené uznání nesmí na veřejnosti zmizet beze stopy.**
   - **Nález** — Bod 4 vrací regatu do předběžné podoby. Veřejně by pruh
     přeskočil z „Uznáno" zpět na „Předběžné" bez vysvětlení.
   - **Proč to vadí** — Závodník, který viděl uznané pořadí a teď vidí
     předběžné, nepozná, jestli jde o chybu webu, nebo o opravu.
   - **Návrh** — V pruhu předběžné regaty, která už jednou uznaná byla,
     druhý řádek *„Uznání zrušeno 15. 6. — opravuje se 3. rozjížďka."*
     Po novém uznání *„Uznáno znovu · …"*. Důvod sám je interní; veřejně
     stačí číslo rozjížďky.

6. **Štítky v kartě správy se po přestavbě posunou významem, ne barvou.**
   - **Nález** — `vysledek-schvaleno` a `venku` mají stejnou barvu
     `--stav-vypsany` (`globals.css:1833`, `:1838`); karta na 390 pt
     už teď zalamuje číslo + 3–5 štítků (`page.tsx:387-405`).
   - **Proč to vadí** — Po přestavbě „Schváleno" znamená uzavřeno a „venku"
     znamená předběžně venku; dva štítky téže barvy pro dvě nesouvisející
     otázky se plést budou víc než dnes.
   - **Návrh** — Štítek „venku" u neuznané regaty přejmenovat na
     *„venku předběžně"* v obrysové variantě a u uznané ho vynechat úplně
     (venku je pak všechno, informaci nese blok nahoře). Ubude jeden štítek
     na kartu.

## Co bych potřeboval vědět

- **Jazyk:** jak se jmenuje veřejný protějšek „uznáno" — „Uznané výsledky",
  „Oficiální výsledky", „Konečné"? Na tabuli dnes stojí „Konečné pořadí";
  chci jedno slovo pro pruh, nadpis tabule i push.
- **UX:** otázka 6 — pustí-li se předběžné automaticky po uzavření,
  zmizí „nezveřejněno" ze správy úplně a karta je o štítek lehčí. Rozhoduje
  to o tom, kolik stavů karta musí umět ukázat.
- **Jachting:** u vícedenní regaty (otázka 1) — uznává se po dnech? Pokud
  ano, pruh musí umět „Sobota uznána · neděle předběžně" a to je jiný tvar
  než binární.
- **Rizika:** má veřejná strana vědět o zrušení uznání (nález 5), nebo je to
  informace, která by měla zůstat ve správě?
- **Filip:** procesní děj (bod 3) — mají jeho nepodepsaná čísla stejnou
  značku „předběžné" jako uzavřená, nebo slabší? Vizuálně umím dvě úrovně,
  tři na veřejnosti už ne.

## Čeho se nedotýkám

- Počtu klepnutí v cílovce a podoby „Ukončit rozjížďku" (otázka 2) —
  ergonomie.
- Konkrétních slov „uzavření" a „uznání" (otázka 4) — jazyk; já hájím jen
  počet stavů a jejich vizuální rozlišení.
- Lhůty, vícedenních regat a evidence protestů věcně (otázky 1, 7) —
  jachting.
- Seriálu po zrušení uznání (otázka 3) a souběhu s cílovkou — rizika.
- Toku pro regatu bez rozhodčího (otázka 5) — UX.

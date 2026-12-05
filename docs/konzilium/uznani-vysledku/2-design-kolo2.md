# vizuální design — kolo 2

## Kde ustupuju

**D. Tvar zpětvzetí: ustupuji 3-ux (3) a 7-psychologovi (2), jméno
„Vzít uznání zpět" od 4-jazyka (5).**
Můj argument z kola 1 („jediná cesta má být ta, která něco opravuje") stál
na tom, že uznání ruší jen revize. 9-rizika (2) ukázal pět dalších úkonů,
které čísla uznané regaty mění (`DoSerie`, eliminace, stažení publikace,
koeficient, deaktivace lodi). Při mém tvaru by věta „tím se vezme zpět
uznání celé regaty" musela viset u každého z nich, rozsypaná po kartách
i po správě ročníku. Jedno místo, jeden následek, je čitelnější. Trvám ale
na tom, jak to vypadá, aby se z výjimky nestal druhý hlavní úkon:

- **V bloku „Uznání", pod stavem, jako `DruheKlepnuti` obrysově v barvě
  zrušeného** (`druhe-klepnuti.tsx:17-19`), nikdy plné tlačítko. Plné
  tlačítko na stránce uznané regaty není žádné: hotová věc nemá vybízet
  k úkonu.
- Uvnitř rozbalovače povinný důvod, věta následku a tlačítko s předmětem:
  *„Vzít zpět uznání regaty Jarní vítr"*.
- V kartě rozjížďky na místě *Vrátit k revizi* (`page.tsx:683-707`) jedna
  tlumená věta s odkazem na kotvu bloku: *„Regata je uznaná. Opravit jde
  až po vzetí uznání zpět ↑"*. Ne šedé tlačítko, ne `title`.

## Kde držím

**E. Druhé slovo: „uznané". Držím** s 4-jazykem (3), proti „oficiální"
i „konečné". „Konečné" vyvrátil jazyk; já k tomu, že na tabuli dnes stojí
„Konečné pořadí" nad varováním „není potvrzené" (`tabule/vysledky.tsx:125`
proti `:141-145`) — přesně tahle dvojice vět je důvod přestavby.
„Oficiální" nenese, kdo za čísla ručí, a k pruhu „Uznal rozhodčí ·
čas" se nehodí gramaticky. Rozhodne-li se proti mně pro „oficiální",
vizuálně se nic nezmění, jen pruh ztratí sloveso s autorem.

**E. První slovo: rozhoduji podmíněně, a tou podmínkou je tvar, ne slovník.**
4-jazyk (2) má z hlediska čitelnosti pravdu víc, než sám napsal:
*průběžné* a *předběžné* mají stejnou délku, stejné místo háčků a stejný
konec. Z dálky tabule je rozlišuje jen tvar slova a ten je téměř shodný.
Vedle sebe („Průběžné pořadí · předběžné") jsou nečitelné. Proto:

- **Je-li „Průběžné pořadí" z obrazovek regaty vyndáno** (tabule `:125`
  nahradit „Pořadí po 3 rozjížďkách", procesní děj v kalendáři
  `kalendar/page.tsx:370` přejmenovat), pak **„předběžné / uznané"**:
  závodníci ho znají (5-jachting 3) a nikde nestojí vedle „průběžného".
- **Zůstane-li „průběžné" na tabuli regaty, pak „průběžné / uznané"**
  podle jazyka. Dvě podobná slova na jedné ploše nepustím.

Za nutné před stavbou považuju jen to, aby se vybrala jedna z větví — ne
kterou. Doporučuji první: „průběžné" pak zbude jedině u seriálu, kde
znamená něco jiného a na jedné obrazovce s regatou nestojí.

**C. Co se ukáže během opravy (přizván). Držím jedno pravidlo, z něj
vychází varianta.** Pravidlo čitelnosti: **čísla, ze kterých počítá seriál,
musí být tatáž čísla, která stránka regaty ukazuje pod pruhem „Uznané"**.
Kde se to rozejde, čtenář vidí v seriálu body, které na regatě nenajde,
a usoudí, že web je rozbitý. Proti tomu:

- **Varianta 3 (oprava neruší uznání)** — pruh „Uznané" nad čísly, která se
  pod ním mění. Vizuálně nejhorší: značka jistoty lže právě ve chvíli, kdy
  se něco děje. Odmítám ji z oboru.
- **Varianta 2 (vyndat)** — pravidlo drží, ale v seriálu vznikne díra. Jde
  ukázat poctivě: sloupec regaty v pořadí seriálu tlumený s textem
  „opravuje se" místo bodů. Čitelné, ale pořadí se přeskládá.
- **Varianta 1 (naposled uznaná podoba)** — pravidlo drží **jen tehdy,
  když stránka regaty veřejně ukazuje taky naposled uznanou podobu**, ne
  rozpracovanou. Pak veřejně: tabulka beze změny, pruh v uznané barvě
  s druhým řádkem *„Uznání vzato zpět 15. 6. · opravuje se 3. rozjížďka"*
  (navazuje na můj nález 5 z kola 1). Rozpracovaná čísla vidí jen správa.

Doporučuji variantu 1 v tomto tvaru; 2 unesu. Odpověď na otázku 3-ux
z kola 1 („jak se odliší opravuje se od předběžné"): ne třetí barvou.
Předběžná regata, která uznaná nikdy nebyla, má jen přerušovaný pruh.
Regata v opravě má pruh uznaný a pod ním řádek o opravě. Veřejně tedy
zůstávají **dva stavy**, oprava je poznámka u toho druhého. Kdyby se
rozhodlo pro 2, pak pruh předběžný + tentýž řádek o opravě.

## Kde jsme se shodli

- **Shoda 4 (blok „Uznání" nad kartami)** a **5 (druhé klepnutí se
  souhrnem)** — potvrzuji, jsou to moje nálezy 3 a 4 z kola 1. Souhrn do
  druhého klepnutí jako krátký definiční seznam (regata, rozjížďky N
  počítané / M zrušené, lhůta do, u regaty bez rozhodčího kdo vedl), ne
  odstavec: čte se nahlas po řádcích.
- **Shoda 2 (předběžné ven samy, bez pushe)** — potvrzuji. Důsledek pro
  kartu ve správě: štítek „nezveřejněno"/„venku" (`page.tsx:391-395`)
  z běžného stavu zmizí, zůstane jen u ručně staženého („staženo z webu").
  To řeší můj nález 6 z kola 1 o shodné barvě `schvaleno`/`venku`
  (`globals.css:1833`, `:1838`) — beru ho za vyřízený touto shodou.
- **Dva veřejné stavy regaty, jeden zdroj** — jazyk i já. Stav nad pořadím
  se čte z uznání regaty, ne skládá z nejslabší rozjížďky
  (`tabule/vysledky.tsx:59-81`). „N z M potvrzeno" (`:134-136`) z tabule
  pryč — shoda s 4-jazykem (4).
- Ostatní shodné body (1, 3, 6, 7, 8) — bez námitky z oboru.

## Nové, co vylezlo z cizích posudků

1. **Poznámka původu změny u lodi (7-psycholog 4) se na 390 pt vejde,
   ale ne jako text u každé lodi.** Webová tabulka už v buňce rozjížďky
   nese kód (`DSQ`) a přeškrtnutí škrtu (`sekce-vysledky.tsx:79-91`).
   Původ „po protestu" jako drobná značka v téže buňce (např. horní index
   „P") a jedna legenda pod nadpisem tříd, ne pod tabulkou — pod tabulkou
   se na telefonu nepřečte, viz můj nález 1 z kola 1. Vypsaná věta u
   každé změněné lodi by z výsledků udělala seznam výjimek. Platí jen,
   pokud B dopadne tak, že rozhodnutí protestu je rozlišitelný záznam
   (varianta 7-psychologa); při zápisu DSQ přímo do zápisu (3-ux) data
   pro značku nejsou a poznámka odpadá.
2. **Appka nemá na stav regaty žádné pole a nic nečte** (`stavVysledku`
   je v `app/src` jen ve schématu a ukázce — 7-psycholog 4, ověřeno
   v kole 1 na `index.tsx:723-758`). Pruh v appce tedy potřebuje nové
   pole v odpovědi regaty (aditivně). Staré telefony pruh neuvidí vůbec —
   ukážou uznaná i předběžná čísla stejně jako dnes. To je přijatelné
   jen proto, že předběžná čísla do seriálu nejdou; nikdo to ale zatím
   nenapsal jako vědomé rozhodnutí.

## Podmínka

1. **Jeden stavový pruh, jeden zdroj, tři místa.** Web (nad taby tříd),
   tabule (místo dnešní věty `:121-146`) a appka (nad `Sekce`) čtou tutéž
   hodnotu z API a kreslí tentýž tvar: přerušovaný obrys = předběžné /
   průběžné, plný tenký pruh v `--voda` = uznané, řádek o opravě pod ním.
   Rozlišení nestojí jen na barvě.
2. **Maketa bloku „Uznání" a pruhu na 390 pt před stavbou**, ve všech
   stavech: nejde uznat (seznam podmínek), jde uznat, uznáno, v opravě.
   Návrh je text a všechny čtyři stavy si teď každý obor představuje jinak.

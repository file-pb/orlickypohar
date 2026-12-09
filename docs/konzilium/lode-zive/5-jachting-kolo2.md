# 5-jachting — kolo 2

## Kde ustupuju

- **B (seskupení pole): sedm skupin do první obrazovky neprosazuju.**
  „U startu", „na trati" a hlavně „v přístavu" chtějí geometrii, kterou data
  dnes neumějí (přístav regata nezná, start se po startu přesouvá), a sedm
  čísel v jednom pruhu není verdikt, ale zase soupis. Minimum, ze kterého
  komise jedná, jsou **tři skupiny**: *jede* · *dojela nebo je mimo závod* ·
  *čeká se na ni* (mlčí na vodě, bez telefonu, odepnutá). Pod tím jménem jen
  ty, na které se čeká (7-psycholog má pravdu, zdravé lodě se nevypisují).
  „U startu X z Y" jen ve fázi před startem a jen když trať má start — pro
  třídu, která startuje příště, protože starty jdou po třídách a komise se před
  výstražným signálem ptá na **tuhle** třídu, ne na celé pole.
  Řazení (otázka 2-design): podle stavu napříč třídami, třída jako štítek;
  výjimka je právě ten předstartovní počet.
- **D (Kde): u zdravých lodí ho na řádku nepotřebuju.** Mapa to nese líp
  a řádek má mít stav první (shoda bod 5). „1,2 km JZ od startu" (4-jazyk)
  beru jako záložní tvar bez trati nebo před startem — s čárkou.
- **Opravuju sám sebe z kola 1, bod 2.** Psal jsem „pole minus dojeté minus
  odstoupivší". To je **špatně**: kód neznamená, že je loď mimo vodu. DNS loď
  přijela do startovního prostoru a nestartovala, OCS/BFD/DSQ může pořád
  plachtit, RET může jet domů hodinu. Kód říká **mimo závod**, ne **v bezpečí**.
  Bezpečné je jen „v přístavu", a to neumíme. Důsledek níž u A a C.

## Kde držím

- **A (jméno stavu) — jinak, s 9-rizika.** Výstražný stav je **jeden**: loď,
  která v tomto dni už polohu poslala, teď mlčí a **nemá ani dojezd** (s kódem,
  nebo bez, viz oprava výš — kód ji neodškrtává). To odpovídá praxi: komise
  volá vysílačkou a posílá člun právě na loď, o které ví, že vyplula, a teď
  o ní neví nic. Jméno ale ne „ztratila se": to je v bezpečnostním slovníku
  *nezvěstná* a spouští pátrání (pravidlo 37 vzoru SI) — po pěti minutách tichého
  telefonu by obrazovka křičela poplach, který komise nevyhlásila. Navrhuju
  **„mlčí na vodě · 7 min · naposled u 3"**: místo + doba + poslední poloha.
  Klidné stavy: „mlčí" (4-jazyk, beru — v kontextu skupiny „tracker" už
  nemate), „bez telefonu", „odepnutá". Práh (otázka 9-rizika): pravidla žádný
  neznají, rozhoduje komise. Ze zkušenosti malých regat je pět minut
  (dnešní `Nedostupna`) rozumný práh pro *výstrahu na obrazovce*, ne pro
  *pátrání* — to zůstává na veliteli. Dojem z praxe, ne předpis.
- **C (co do první stavby) — držím a moderátorova poznámka to uvolňuje.**
  Když webová `/snimek` složí polohy + dojezdy a kódy rozjížďky + klíče do
  pětisekundového snímku bez změny kontraktu API, padá jediná námitka 3-ux
  (zamrzlé); pak „dojela / kód" patří do první stavby. Bez něj nejde postavit
  ani výstražný stav z A — loď, která dojela a pluje domů s vypnutým
  telefonem, by byla v poplachu. Dvě podmínky: (1) „v cíli" **jen ze zápisu
  dojezdu, nikdy z GPS** (3-ux má pravdu, poloha u cíle není dojezd);
  (2) když se dojezdy zapisují až po rozjížďce, souhrn to řekne („dojezdy
  zatím nezapsané"), místo aby všechny lodě vedl jako „jede".
- **D — „Kde" zůstává u lodí, na které se čeká,** a vůči trati: „naposled
  u 3, před 7 min". To je přesně informace, se kterou se posílá člun — světová
  strana od startovní lodi, která už kotví jinde, nikam nevede.
- **F (telefony) — odepnutí za jízdy s větou, a teď ještě tvrdší.** 9-rizika
  ukázala, že odepnutí platí **napořád** (`KliceSprava.cs` ř. 262–270). Věta
  u tlačítka tedy dvojí: „Z téhle rozjížďky nebude stopa. Platí i pro další
  regaty, dokud ho někdo nepřipne." Odepnutá loď je v souhrnu ve skupině
  „čeká se na ni", ne mezi zdravými. **Odebrání klíče z obrazovky dne
  vypustit** (souhlas s 9-rizika): v praxi ho pořadatel na vodě nepotřebuje
  nikdy — telefon v autě nebo v cizí lodi se řeší odepnutím. Z oddílu Telefony
  zůstane sbalený řádek („2 lodě bez telefonu · 1 odepnutá") a u telefonu jen
  Odepnout / Připnout.

## Kde jsme se shodli

Všech deset bodů moderátora podepisuju. Za jachting zvlášť bod 8 (uzavření
s lodí na vodě ve větě) a bod 9 (vývěska zůstává směrnicím).

- **E (rozprava, nejmenovaný):** stačí věta s tím, co se zamyká, u tlačítka;
  druhé klepnutí ne — rozprava se dělá na břehu v klidu, a kdyby ji komise
  s nejistotou odkládala, nezaznamenává se nic (kolo 1, bod 6).
- **G (jméno):** hlasuju **„Lodě na vodě"**. Odpovídá otázce komise *„kdo je
  na vodě"*; „Pole na vodě" je správný žargon, ale pořadatel-nerozhodčí
  „pole" nečte jako flotilu. „Lodě živě" říká jen, že se to hýbe.

## Nové, co vylezlo z cizích posudků

- **Odpovědi na otázky, které mi položili.**
  - *4-jazyk:* RET = **odstoupila**, DNF = **nedokončila** — dva kódy, dvě slova,
    v českém překladu Pravidel taky. „Vzdala" by je slilo. Na lodičce kód,
    ve skupině „mimo závod". „Rozprava" je v ČSJ rozpisech běžná (vedle „porada
    kormidelníků"); tlačítko ale podle účinku: „Otevřít den".
  - *7-psycholog:* za „všichni jsou z vody" ručí **závodní komise** (velitel)
    kontrolní listinou nebo vysílačkou, ne aplikace. Uzavření dne je
    administrativní úkon. Věta následku proto smí říct jen „**podle trackeru**
    jsou na vodě ještě 2 lodě", nikdy „všichni jsou v přístavu".
  - *1-ergonomie:* zprávy na tabuli se píšou z břehu (kancelář regaty); na
    vodě se odklad dává vlajkou AP. Oddíl pod čáru je správně.
- **Pole `zbylo` při uzavření (9-rizika, nález 4) je pro rozhodčí podstatné.**
  Rozjížďka, která pořád „běží", znamená nezapsané dojezdy a ze záznamu se
  pak dokládají protesty; lhůta na protest se v rozpisech odvíjí od dojezdu
  poslední lodi. Do věty následku uzavření patří i „2. rozjížďka nemá
  uzavřené dojezdy".
- **Podvržená poloha (9-rizika, nález 8)** — souhlas; u projednání protestu
  (pravidlo 63.6) je bod z budoucnosti horší než žádný.
- **Posuvník záznamu po 10 s (1-ergonomie)** — u incidentu na bóji se
  rozhoduje o vteřiny a délky lodi; při 5 uzlech je 10 s ~25 m. Jestli záznam
  hustší body vůbec má, nevím — otázka na Filipa, ne nález.

## Podmínka

Bez toho, aby souhrn pole rozlišoval „dojela / mimo závod" (ze zápisu
rozjížďky) od „mlčí na vodě" a netvrdil o nikom, že je v bezpečí, revize
obrazovku pro závodní komisi nezprůhlední — jen přeskládá.

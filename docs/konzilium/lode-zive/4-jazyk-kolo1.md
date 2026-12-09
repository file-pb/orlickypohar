# 4-jazyk — kolo 1

## Co je dobře

- **Stavy lodí jsou slovesa, ne kódy.** `NAZVY_STAVU` (`zive.tsx` ř. 55–59):
  *hlásí se / stárne / nehlásí se*. Čte se to jako věta o lodi, ne o systému.
- **Věty po zásahu říkají následek, ne jen „uloženo".** `hotovo()` v `page.tsx`
  ř. 162–183: *„Telefon je odepnutý. Posádka v lodi zůstává."*, *„Klíč odebraný.
  Telefon se bude muset spárovat znovu."* Přesně vzor *věty následku* z karet.
- **Rozlišení „stáhnout" a „smazat".** Zpráva se *stahuje* a v historii zůstává
  (ř. 482–483, 509, 173) — slovo nese, že doklad nezmizí. Stejné sloveso jako
  u směrnic, takže se nemusí učit dvakrát.
- **Nevratné má vlastní sloveso.** *Odepnout* (vratné) proti *Odebrat
  natrvalo* (ř. 438–449): „natrvalo" dělá práci, kterou by jinak dělala barva.
- **Číslovka u telefonů sedí.** *„1 z 1 lodi má" / „3 z 5 lodí má"*
  (ř. 411–412), genitiv po „z" v obou číslech.

## Co je špatně

Nejdřív srozumitelnost (*Hlavní problém* v zadání) — dva nálezy nad ostatními.

- **Nález** — **Žádná věta neříká, co z obrazovky plyne.** Při 390 pt je pod
  nadpisem první text stavový řádek *„Okno běží."* nebo *„Okno regaty neběží.
  Na mapě je poslední, co došlo."* (`zive.tsx` ř. 227–239). Popisuje stav
  systému. Na otázku dne („hlásí se celé pole? na koho se čeká?“) neodpoví
  nic, dokud člověk neprojde tabulku řádek po řádku a sám nespočítá.
- **Proč to vadí** — závěr si musí složit čtenář, a to je to „nedá se
  pochopit, o co jde“. Karty rozjížďky a přihlášek mají nahoře právě tohle:
  *na koho se čeká* (`karta-rozjizdky.ts`), *„Na trackeru 9 z 12“* (`karta.tsx`
  ř. 187).
- **Návrh** — první řádek pod nadpisem je **verdikt s čísly**, ze stejného
  slovníku jako stavy lodí: **„Hlásí se 12 ze 14 lodí · mlčí 2: Ťapka, Vlna“**,
  a když je všechno v pořádku, **„Hlásí se všech 14 lodí.“** Stav dne až za
  něj, jako jedno slovo: **„Den běží do 23:00“** nebo **„Den neběží, polohy
  jsou z 9:42“**.

- **Nález** — **Nadpisy oddílů jsou témata, ne odpovědi.** *Co je vidět*,
  *Závodní den*, *Vývěska regaty*, *Telefony na palubě* (`page.tsx` ř. 303,
  215, 497, 398). Nadpis *„Co je vidět“* hned pod mapou se čte jako „co je
  vidět na mapě“. Přitom znamená **„komu jsou polohy vidět“** (posádkám,
  webu, tabuli). Je to nastavení. Popis toho, co je na obrazovce, to není.
- **Proč to vadí** — nadpis je jediné, co člověk při rolování přečte. Když
  zavádí, přečte pod ním formulář jako přehled a obrazovka „nedává smysl“.
- **Návrh** — nadpisy jako odpovědi na otázky dne: **„Kdo polohy uvidí“**,
  **„Den na vodě“**, **„Zprávy na tabuli“**, **„Telefony v lodích“**. Nastavení,
  které se dělá jednou, ať má v nadpisu i to slovo: **„Před rozpravou: kdo
  polohy uvidí“**.

- **Nález** — Obrazovka má **čtyři jména**: `metadata.title` *„Tracker regaty —
  správa"* (`page.tsx` ř. 42), nadpis a dlaždice *„Živé polohy lodí"*
  (`co-smim.ts` ř. 572), úzká dlaždice a odkaz z karty přihlášek *„Lodě živě ›"*
  (`prihlasky/…/karta.tsx` ř. 211), ve větě *„polohy"* (`kratky`). K tomu adresa
  `/tracker` a v kartě přihlášek *„na trackeru"*.
- **Proč to vadí** — záložka v prohlížeči (*Tracker*) neodpovídá nadpisu, na
  který člověk klepl (*Lodě živě*); kdo hledá v historii nebo mezi panely, hledá
  jiné slovo. „Tracker" je navíc anglicismus, kterým se na Orlíku označuje
  *zařízení* (telefon s appkou), ne obrazovka.
- **Návrh** — po revizi obsahuje obrazovka víc než polohy (pole, telefony,
  den, vývěska), takže jméno *Živé polohy lodí* lže o rozsahu. Jedno jméno
  **„Lodě na vodě"** pro nadpis, title i dlaždici (krátké, vejde se do úzké
  dlaždice bez zkratky, odpovídá otázce dne „kdo je venku"). Adresa `/tracker`
  může zůstat — je to identifikátor, ne text.

- **Nález** — **Jeden úkon, tři slovesa a tři podstatná jména.** Totéž okno se
  jmenuje *okno* (`zive.tsx` ř. 232, 236: „Okno regaty neběží", „Okno běží"),
  *závodní den* (`page.tsx` ř. 215, 245) a *záznam* („Zaznamenává se", ř. 220).
  Činnost telefonu je *zaznamenávat* (ř. 165, 177), *sledovat* (ř. 167
  „Mezi dny se nesleduje", štítek „nesleduje se" ř. 425, „Odepnout ze
  sledování"), *vysílat* (ř. 349 „Vysílá se jen za jízdy") a *hlásit se*
  (stavy lodí). Na kartě přihlášek *„na trackeru"*.
- **Proč to vadí** — pod tlakem čte člověk „Okno běží" nahoře a „Zatím se
  nezaznamenává" o 600 px níž a nemá jak poznat, že je to tatáž věc —
  nebo že není. A *„záznam rozjížďky"* v přepínači mapy je **jiná** věc
  (přehrávka) se stejným slovem.
- **Návrh** — slovník na jedno sloveso: **den** běží / je uzavřený; telefon
  **se hlásí** (živý stav) a **posílá polohu**; *záznam* jen pro přehrávku
  rozjížďky. Vyhodit „okno" a „sledovat" z textů. Štítek „nesleduje se" →
  „odepnutý", tlačítko „Odepnout ze sledování" → „Odepnout" (předmět dává
  řádek s telefonem), „Připnout zpátky" → „Připnout".

- **Nález** — **Stavy lodi se na dvou obrazovkách jmenují jinak.** Tracker:
  *hlásí se / stárne / nehlásí se*; karta přihlášek (`karta.tsx` ř. 334–360):
  *na trackeru / poloha stárne / na trackeru ji nevidíme*.
- **Proč to vadí** — revize má z obou udělat jeden jazyk a z tabulky flotilu
  „jako na kartě přihlášek". Převezme-li se kostička, převezme se i druhé
  slovo, a pak na téže lodi bude jednou „nehlásí se" a podruhé „nevidíme".
- **Návrh** — jeden slovník pro obě karty, slovesný: **hlásí se · stárne ·
  mlčí · v cíli · vzdala · bez telefonu**. „Mlčí" místo „nehlásí se" je kratší
  (lodička, popisek pod piktogramem) a není to zápor téhož slova jako „hlásí
  se", takže se při rychlém čtení nesplete. Rod: loď je ženského rodu —
  *vzdala*, ne *vzdal*. U kódu z rozjížďky ponechat zkratku vedle slova
  („vzdala · DNF"), kódy se nepřekládají (`AGENTS.md`, *Pojmenování*).

- **Nález** — **Vzdálenost s desetinnou tečkou a směrem pohybu.** `kdeJe()`
  (`zive.tsx` ř. 51) dělá `(m / 1000).toFixed(1)` → *„1.2 km na jihozápad"*.
  Komentář nad funkcí (ř. 33) přitom slibuje *„1,2 km na jihozápad od startu"*.
- **Proč to vadí** — tečka je anglický zápis; „na jihozápad" je kam loď
  *míří*, ne kde *je*, a bez „od startu" chybí vztažný bod.
- **Návrh** — český zápis čísla a tvar **„1,2 km JZ od startu"** (zkratka
  světové strany se v jachtingu čte běžně).

- **Nález** — **„Vývěska" znamená v repu dvě věci.** Tady *Vývěska regaty*
  = krátké zprávy na **tabuli** (`page.tsx` ř. 497, hotovo „Zpráva visí na
  tabuli" ř. 171); u směrnic platí *„appka je vývěska"* (`AGENTS.md`, řez
  `Smernice`). Oddíl k tomu sám píše „Co napíšeš, uvidí tabule" (ř. 509).
- **Proč to vadí** — pořadatel nepozná, jestli zprávu uvidí posádky v appce,
  nebo hospoda na televizi. Je to otázka adresáta, ne stylu.
- **Návrh** — oddíl přejmenovat na **„Zprávy na tabuli"**; „vývěska" nechat
  směrnicím. Druh zprávy sjednotit: select říká *„změna programu"* (ř. 529),
  štítek *„program"* (ř. 597). Obojí **„změna programu"**.

- **Nález** — **Popisky jako telegram**: *„Potrvá hodin"* (ř. 251), *„Platí
  hodin"* (ř. 534), *„mapa"* jako popisek selectu (`zive.tsx` ř. 246),
  *„Telefon #12"* (ř. 424). Čtenář si musí domyslet, co potrvá; „#“ je
  anglická konvence.
- **Návrh** — **„Délka dne (h)"**, **„Platí (h)"**, **„Telefon 12"**;
  přepínač mapy jako dvě záložky **Živě · Záznam**.

- **Nález** — **Tlačítko rozpravy míchá událost a úkon**: *„Rozprava — otevřít
  den"* (ř. 261); hotovo říká *„Rozprava zapsaná"* (ř. 165).
- **Proč to vadí** — tlačítko má mít sloveso v čele; „zapsaná" zní jako
  zápis do protokolu, ne otevření dne.
- **Návrh** — tlačítko **„Otevřít den rozpravou"** (sloveso + předmět, vzor
  `druhe-klepnuti.tsx`), hotovo **„Den otevřený. Telefony od teď posílají
  polohu."** Protějšek **„Uzavřít den"** — „závodní" je v nadpisu oddílu.

- **Nález** — **Žargon**: *„tvrdý konec"* (ř. 225) je jméno konstanty;
  *„jízdy po regatě veřejně"* (ř. 359) — „jízdy" jinde na webu nejsou.
- **Návrh** — **„nejpozději do 23:00"**; **„stopy po regatě vidí každý"**.

## Co bych potřeboval vědět

- **5-jachting**: říká se na Orlíku „vzdala", „odstoupila", nebo jen „DNF"?
  A je „mlčí" pro loď bez signálu přirozené, nebo se říká „nemá signál"?
- **5-jachting**: je „rozprava" ustálené jméno pro ranní briefing u vás, nebo
  „porada kormidelníků"? Na tom stojí jméno hlavního tlačítka.
- **3-ux / Filip**: zůstane na obrazovce vývěska a nastavení viditelnosti?
  Když odejdou jinam, „Lodě na vodě" sedí ještě líp; když zůstanou, potřebuje
  obrazovka nadpis dne, ne polohy.
- **Filip**: smím navrhnout přejmenování dlaždice v rozcestníku (Filipovy tvary
  z 29. 10., `co-smim.ts` ř. 122–125)? Bez toho zůstanou dvě jména.

## Čeho se nedotýkám

- Rozvržení, pořadí oddílů a osa dne — 3-ux a 1-ergonomie.
- Piktogramy a jejich čitelnost, barvy stavů a kontrast — 2-design.
- Prahy stáří (2 min, 5 min) a co z dat obrazovka smí tvrdit — 9-rizika a 3-ux;
  já řeším jen slovo, kterým se stav pojmenuje.
- Jestli rozhodčí potřebuje „v cíli / vzdala" vůbec — 5-jachting.
- Tabule a appka — mimo rozsah, jen jako zdroj slovníku.

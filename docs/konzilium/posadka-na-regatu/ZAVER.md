# Závěr konzilia: posádka na regatu a trasa za správnou loď (8. 12. 2026)

Šest oborů (ergonomie, design, UX, jachting a ČSJ, psycholog, rizika), tři
kola, přes 1 900 řádků posudků. Tohle z toho platí. Ve třetím kole nikdo
nevznesl výhradu. Kde shoda nevyšla, rozhodl moderátor a je to u bodu
napsané.

**Podklady:** `ZADANI.md`, posudky `<obor>-kolo{1,2,3}.md`, zadání kol
`KOLO2.md` a `KOLO3.md`, Filipovy odpovědi z 8. 12. (v `KOLO2.md`).

**Čím to začalo** (Filip): *„jakmile se přihlásí na prezenci se svou lodí,
tak ho nesmíš trekovat v posádce, kde je“*. Jádro zadání je **trasa za
správnou loď**. Seznam osob je jen prostředek.

## Co se v návrhu mění

### 1. Trasu řídí klíč, nikdy seznam posádky ani prezence

Původní pravidlo 4 („telefon posílá za loď, u které je člověk zapsaný“)
**padá**. **Shoda všech šesti** (kolo 1): server neví, kdo telefon drží.
`KlicLodi` nese loď, volné jméno a toho, kdo klíč vydal
(`KlicLodi.cs` ř. 33–55), a trasa se zakládá podle `klic.LodId`
(`TrasySprava.cs` ř. 119–130). Dnes tedy trasa padá za loď posledního
párování telefonu, bez ohledu na přihlášku. 9-rizika k tomu přidává, že
kdyby trasu řídil seznam osob, zápis do cizí posádky by přesměroval cizí
telefon.

### 2. Host dostane regatový klíč, jeden sken, žádné párování zpátky

**Shoda všech šesti** (kolo 2). Klíč s účtem držitele (3-ux) padl, protože
host účet mít nemusí (Filip). Zásada psychologa „telefon nikdy nemění loď
sám“ zůstává splněná, protože loď změní jen sken, tedy úkon člověka.

- `KlicLodi` dostane volitelné `ZavodId`. Appka má **dva sloty**: stálý
  klíč a regatový klíč. Regatový klíč má v okně té regaty přednost
  a v tu dobu stálý klíč mlčí.
- **Kdo ho vydá:** majitel nebo kapitán lodi B, případně pořadatel nebo
  rozhodčí té regaty. U pořadatele a rozhodčího je to **nové právo**, ale
  jen k lodi v `NaZavode`, jen regatový klíč a jen do konce okna. Role
  `Posadka` a držitel klíče bez účtu ho nevydají.
- **Jeden sken udělá tři věci:** zapíše hosta jménem do přihlášky B, uloží
  regatový klíč do druhého slotu a u osoby s účtem slouží zároveň jako
  potvrzení. Zpátky se nic nedělá. Klíč po okně zanikne a telefon se sám
  vrátí na stálý klíč.
- **Na kartě prezence** QR regatového klíče **nahradí** dnešní *Kód do
  posádky* (`karta.tsx` ř. 663–681), nepřibude vedle něj. *Kód do posádky*
  se stěhuje do správy lodi pro stálou posádku.
- **Na kartě závodníka** je velké jméno lodi **aktivního klíče**, tedy té,
  za kterou server trasu opravdu zakládá. Pod ním je tlumená řádka
  „Stálý klíč: A, po regatě se vrátí“. Když telefon neposílá, karta ukáže
  viditelný stav, ne prázdno ani staré jméno. 2-design v kole 2 ustoupil od
  „velké jméno z přihlášky“.
- **Přestup mezi rozjížďkami** řeší nový regatový klíč, který jde vydat
  kdykoli v okně regaty na břehu a přepíše slot. Den lodi B (start,
  svolání) host vidí sám, protože `GET /lod/dnes` jde podle klíče
  (`ZavodnikEndpoints.cs` ř. 21–23).

### 3. Prezence lodi projde vždy, osobu přesouvá pořadatel

Původní pravidlo 5 („prezence druhé lodi to zastaví“) **padá**. **Shoda
všech šesti.** Jachting: odmítnout loď na startu smí jen pořadatel a jen
s důvodem (ZPJ 76). Rizika: zablokovat soupeře by šlo zapsáním do vlastní
posádky. Psycholog a UX: trestala by se loď, která to má správně.

Osobu zapsanou u dvou lodí přesune pořadatel jedním klepnutím. U druhé lodi
zůstane poznámka, kdo a kdy přesunul (`Zaznamenej`). Když u té lodi
naposledy rozhodl rozhodčí, přesouvá rozhodčí (`RozhodlRozhodci`). Osoba
s účtem zápis uvidí v appce a může se odhlásit. **Potvrzení osobou předem
odpadá.** 9-rizika ustoupil, jakmile trasu řídí jen klíč. Jachting
potvrzuje, že v praxi skipper zapisuje lidi, kteří o tom nevědí.

### 4. Pravidlo 1 je pravidlo zápisu, ne sportu

Původní věta „na regatě nejvýš k jedné lodi“ **padá jako zákaz**. **Shoda
3, 5, 7, 9** (kolo 2): ZPJ zakazují jen dvě lodě v **jedné rozjížďce**
a propozice poháru k výměnám nic neříkají (Filip). Platí znění *„na regatě
je člověk zapsaný u jedné lodi“*. Systém přestup **nezapisuje a nesmí ho
blokovat**. `Ucast` se na rozjížďky nedělí. **Žádný text v appce ani
v nápovědě nesmí tvrdit, že se na dvou lodích jet nesmí.**

### 5. Přihláška na regatu nese počet osob a jménem jen hosty

**Shoda 1, 3, 5, 7** (kolo 2). 1-ergonomie ustoupil od předvyplnění celé
posádky, protože opsaný háček je přesně ten mechanismus, který vyrábí
falešný konflikt. U prezence se podle Filipa zapisuje kormidelník a počet
osob na palubě, jména ne. Přihláška tedy nese:

- **kormidelníka** (jako dnes). Pole znamená „kdo převážně kormidloval“,
  ne „kdo kormidloval celou regatu“;
- **počet osob na palubě**, nové pole. Jde o bezpečnostní údaj, podle
  kterého se při převržení počítají lidé. Smí se předvyplnit z minula;
- **jménem jen hosty**, tedy ty, kdo nejsou stálá posádka. Stálá posádka
  se nevypisuje.

Nezapsaná posádka je normální stav. Neukazuje se a nic nemění: telefon jede
za loď svého klíče jako dnes.

### 6. Dvojí poloha: obě trasy se uloží zvlášť a nikdy se nesloučí

Tohle bylo **hlasování kola 3, 5 : 0** (1, 3, 7, 9 pro možnost 3,
2 a 5 nehlasovali). Nastal tu kruhový ústup: 9-rizika v kole 1 navrhl
odmítnout druhý telefon, 1, 3 a 7 ukázali, že pořadí může odmítnout
správný telefon, a 9-rizika vlastní návrh obrátil. Záznam trasy je podle
Filipa podklad k protestu, takže odmítnutá dávka by ho zničila.

- Dvě trasy téže lodi ve sporu se **přijmou obě**. Každá nese svůj klíč
  a nikdy se nesloučí. Dnes je slévá `PolohySprava.cs` ř. 526
  (`MaxBy(CasGps)`).
- Veřejně a na tabuli se loď ukáže jako „nedostupná“ ve viditelném stavu,
  místo aby skákala.
- Pořadatel uvidí „dva telefony, dvě místa“ se jménem klíče a špatný klíč
  odepne **jedním klepnutím přímo z toho řádku**.
- O sporu se dozvědí **oba telefony**, a to větou, která nikoho neobviňuje.
  Návrh psychologa: *„Za loď A teď posílá polohu i jiný telefon, asi 2 km
  odsud. Pořadatel to vidí. Jedeš-li dnes na jiné lodi, řekni si jejímu
  kapitánovi o klíč na regatu.“*

### 7. Mez sporu je 200 m, jako parametr regaty (rozhodl moderátor, ne shoda)

9-rizika navrhl 150 m: tři po sobě jdoucí páry bodů do 15 s od sebe.
Počítal s rychlostí do 5 m/s a nepřesností GPS 2 × 20 m. Obojí sám označil
jako odhad. 5-jachting v kole 3 namítl, že v ročníku jedou i skluzové lodě
(Fireball). Při 8 m/s je to 120 m pohybu plus 40 m chyby GPS, tedy 160 m,
a mez 150 m by dávala falešný spor. Typy lodí ale neověřoval.
9-rizika číslo od jachtingu ve svém kole 3 neviděl a nechal 150 m.

**Moderátor bere 200 m, tři páry do 15 s**, a to jako **parametr regaty,
ne konstantu v kódu**. Falešný spor skryje správnou loď z mapy. Promeškaný
spor ve 150–200 m znamená chybu menší než šířka regatní dráhy. Z prvních
ostrých dat se mez ověří vzdáleností dvou telefonů na téže lodi
(`TrasaBod.PresnostM`). To navrhl 9-rizika a v kole 3 to nikdo nerozporoval.

### 8. Jediný špatný telefon: věta hned, heuristika až z dat

Tohle bylo **hlasování kola 3, 4 : 0** (1, 3, 7, 9 pro možnost 3). Případ
přinesl 3-ux a je to přesně Filipova otázka: majitel loď A půjčil, posádka
A telefon nemá a on sedí na B se stálým klíčem A. Bod 6 na tohle nezabere,
protože za A posílá jediný telefon.

- **Hned:** v den regaty karta závodníka ukáže „Dnes posíláš za A“. Kdo
  sedí jinde, to uvidí dřív, než to ukáže mapa.
- **Až z ostrých dat:** heuristika blízkosti. Klíč A, který jede trvale
  v řádu desítek metrů od klíče B, je nejspíš na téže lodi. Heuristika
  nejdřív jen **upozorní pořadatele**. Loď smí nanejvýš skrýt, nikdy
  nezahodí trasu a sama se veřejně neskryje (3-ux, 7-psycholog).

**Zbytkové riziko:** dokud heuristika není, majitel, který nenaskenoval
a nepodívá se na telefon, dál pošle za A trasu lodi B.

### 9. Pořadí stavby

**Shoda všech šesti** (kolo 3), s doplňkem 9-rizika a 7-psychologa:

1. **Appka ukazuje důvod ze serveru.** Dnes převede každou odpověď 409 na
   „čeká na rozpravu“ a body zkouší posílat donekonečna (`api.ts`
   ř. 945–947, `nahravani.ts` ř. 120). Každý stav neposílání dostane
   **vlastní stav i vlastní větu**: nemám klíč, loď dnes nejede, spor dvou
   telefonů, propadlý regatový klíč. **Žádné nové odmítnutí na serveru
   se nestaví dřív než tohle** (podmínka 3-ux).
2. **Dvojí poloha se nesloučí** (body 6 a 7), včetně veřejného stavu
   „nedostupná“ a řádku pro pořadatele.
3. **Regatový klíč** (bod 2), včetně nového práva pořadatele a věty „Dnes
   posíláš za A“ (bod 8).
4. **Přihláška:** počet osob a hosté jménem (bod 5). Na kartě prezence
   kormidelník, počet a hosté. Spolu s tím **osoby bez účtu se neslévají
   podle jména** a **jména hostů jsou neveřejná** (viz „Co se nemění“).
5. **Odloženo:** kontrola konfliktu osob s účtem, přesun osoby a odhlášení
   (bod 3). Trasu neovlivní a na telefonu by zvětšila řádky prezence
   laděné na 56 px.

## Co se nemění a platí jako rozhodnuté

Opravy z kola 2, nikdo je nerozporoval:

- **Okamžik platnosti není prezence**, ale zápis v okně regaty (stavy
  `NaZavode`). Trasa běží už od `Prihlasena` (`OknaSprava.cs` ř. 75–76).
- **Kontrola konfliktu jen u osob s účtem.** Osoba bez účtu je nová `Osoba`
  vázaná na tu účast a **nesmí se slít podle jména**. Dnes to tak dělá
  kormidelník (`PrihlaskySprava.cs` ř. 470–472) a „Jan Novák“ na dvou
  lodích by byl jeden člověk. Rozhraní to přizná štítkem bez barvy.
- **Kód *Přidat se do posádky* dál zakládá stálou posádku.** Host jde přes
  regatový klíč. Host z jedné jízdy už nedostane trvalé právo vydávat klíče.
- **Na kartě prezence je kormidelník a osoby přihlášky**, kapitán účtu až za
  nimi. Kormidelník tam dnes chybí úplně (`karta.tsx` ř. 565–639). Osoby
  jsou svislý seznam přes oba sloupce. Konflikt se ukazuje jako `.rp-duvod`
  (plný text s červeným pruhem, 5,95 : 1), nikdy jen jako piktogram. Host
  se v souhrnu řádku neznačí.
- **Jména hostů bez účtu vidí jen pořadatel a rozhodčí té regaty**, veřejně
  ne. Souhlas dal jen ten, kdo přihlášku podal (`SouhlasV`).
- **Odladěné obrazovky appky** (stavitel trati, start, cíl s dojezdy,
  `AGENTS.md` pravidlo 7) se nemění. Žádný z bodů je nepotřebuje.

## Co čeká na Filipa

1. **Souhlas s pořadím stavby** (bod 9) a s tím, že kontrola konfliktu osob
   se odkládá.
2. **Mez sporu 200 m** (bod 7) je moderátorské rozhodnutí z odhadů. Chceš
   ji nechat jako parametr, nebo pevnou?
3. **Zbytkové riziko z bodu 8**: přijímáš, že do heuristiky blízkosti
   vyřeší Filipův úvodní případ jen věta na telefonu?

### Rozhodl Filip 9. 12. 2026 (otázky 2 a 3)

**Spor nerozhoduje automatika ani mez v metrech. Rozhoduje člověk a pořadatel
ho musí vidět.** Filip: *„když bude kapitán v posádce jiné lodi a ta jeho loď
pojede zároveň, … musí to svítit, že ten člověk jede na dvou lodích. Na jedné
že je kapitán a na druhé že je v posádce. A musí dojít ke korekci ze strany
rozhodčího nebo pořadatele."*

- **Znak je přihláška, ne GPS.** Kapitán, který jde do posádky jiné lodi,
  svou loď na regatu nepřihlásí a u prezence ji nezapíše — pak se neděje nic.
  Konflikt vzniká, jen když je **jeho loď na regatu přihlášená nebo zapsaná
  na prezenci** a on je zároveň v posádce jiné lodi téže regaty (dohoda
  u piva: startovné zaplacené, a sedne jinam).
- **Výsledek je upozornění pořadateli a rozhodčímu**, ne automatický zásah:
  nic se neodmítne, nic se nepřesune, nic nesloučí. Opravu dělá člověk.
- **Odložení z bodu 9.5 tím padá**: kontrola konfliktu osob se staví, ale jako
  upozornění, ne jako zákaz. Potřebuje posádku na regatu jako seznam osob
  (bod 5, krok 4 v `posadky-ergonomie/ZAVER.md`), protože dnes je posádka
  volný text a konflikt v něm nejde poznat.
- **Mez 200 m (bod 7) nerozhoduje.** Dvě trasy téže lodi se dál ukládají
  zvlášť a nikdy se nesloučí (bod 6); vzdálenost telefonů smí pořadateli
  nanejvýš napovědět, ne vyhlásit spor sama.
- **Zbytkové riziko z bodu 8** tím Filip přijímá jinak, než se ptal: případ
  „neřekl to" chytí upozornění z přihlášky, ne heuristika z polohy.

### Upřesnil Filip 9. 12. 2026 odpoledne: na regatě jedna role, volí se na přihlášce

Předchozí oddíl říkal „upozornění pořadateli". Filip to zpřesnil na
**pravidlo s jasnou volbou** — konflikt se nemá jen ukázat, má se rozhodnout:

- **Na přihlášce člověk řekne, jak jede:** buď *jako kapitán své lodi*
  (a loď přihlašuje), nebo *v posádce lodi X*. Jedno, ne obojí.
- **Kapitán přihlásil svou loď na regatu** → do posádky jiné lodi téže regaty
  ho přidat **nejde** (přidání skončí srozumitelnou větou), a kde v posádce
  na tuhle regatu už figuroval, **z té posádky vypadne** — staví si vlastní.
- **Svou loď nepřihlásil** → do posádky se může přidat kdykoliv, i QR,
  bez prezence a bez rozhodčího.
- **V posádce, a pak chce přihlásit svou loď** (prezence, rozhodčí) → je to
  konflikt a **rozhodne rozhodčí nebo pořadatel**: buď jede jako kapitán
  a z posádky vypadne, nebo loď nepřihlásí, protože už jede jinde. Systém tu
  volbu nabídne, sám nevolí.
- **Dočasný kapitán** (majitel půjčí loď kamarádovi a sám jede jinde) je
  **výjimka**: jde to, ale jen pod rozbalovačem dole nebo stranou, nikdy
  jako volba v hlavní nabídce přihlášky ani na kartě prezence. Filip:
  *„nechci ho nabízet jako alternativu, která bude svítit na rozhodčího jako
  standardní volba… zamotali bychom formulář tak, že by ho Miloš nechtěl
  používat."*
- **Měřítko přihlášky a prezence je Milošova rychlost:** jasné, intuitivní,
  co nejméně psaní, naklikat, pozdravit se s lidmi, hotovo. Každá výjimka
  (dočasný kapitán, konflikt role) se ukáže jen tomu řádku, kterého se týká,
  a hlavní tok nezdržuje.

Platí dál: GPS ani mez v metrech o ničem nerozhodují; trasy téže lodi se
nesloučí. Stavba patří ke kroku 4 (`posadky-ergonomie/ZAVER.md`): bez
posádky na regatu jako seznamu osob nejde pravidlo uplatnit.

### Rozhodl Filip 9. 12. 2026 večer: který telefon má pravdu (krok 2b)

> **Změněno 14. 12. 2026 (O8, `docs/PRUCHODY.md`; use case PO7):** pravdu
> nemá kapitán, ale **telefon kormidelníka**, tak jak je to postavené
> v kódu. Na „kapitán“ v pravidlech níž se tedy dívej jako na
> „kormidelník“. Pořadatel dál vidí „dva telefony, dvě místa“ a vadný
> telefon odepne jedním klepnutím.

Otázka zněla, co ukáže veřejná mapa a tabule, když dva telefony jedné lodi
hlásí různá místa. Filip nechce „nedostupná“, chce **logickou úvahu, která
vadný telefon vyřadí**:

- **Dva telefony:** pravdu má **kapitán**. Telefon člena posádky se z mapy
  vyřadí a ten člověk si může vysílání vypnout.
- **Tři a víc:** pravdu mají ty, které **ukazují totéž místo**. Telefon,
  který jako jediný ukazuje jinde, se vyřadí — **pokud to není kapitán**.
- **Vybočuje kapitán** a ostatní se shodnou: nic se samo nepřepne. Jde
  **upozornění rozhodčímu**, že kapitánův telefon má asi potíž a polohu by
  měl vést někdo z posádky; přepnutí **schválí rozhodčí**.
- **Telefon na břehu** v době, kdy se jede, je ten vadný.
- Kde se dějí nesmysly, postupuje se jinak, případ od případu — automatika
  jen snižuje pravděpodobnost omylu, poslední slovo má člověk.

Co z toho plyne pro stavbu, a co zůstává:

- **Trasy se dál ukládají všechny a nikdy se nesloučí** (bod 6). Pravidlo
  vybírá jen to, **kterou polohu ukáže** veřejná mapa a tabule; vyřazený
  telefon nepřijde o trasu, podklad k protestu zůstane.
- Tím se zužuje věta z odpoledne „GPS ani mez v metrech o ničem
  nerozhodují“: o **osobách a rolích** dál nerozhodují (to je přihláška),
  o **zobrazené poloze** ano. Kdy telefony „ukazují jiné místo“, určuje mez
  sporu z bodu 7 (200 m, parametr regaty).
- **Předpoklad, který dnes chybí: klíč neví, čí telefon je.** `KlicLodi`
  zná loď, jméno a kdo ho vydal, ne osobu ani roli. Pravidlo „kapitán má
  přednost“ proto potřebuje vazbu klíče na osobu na regatě — tedy posádku
  jako seznam osob z kroku 4. Krok 2b se tím staví **po kroku 4**, nebo
  s ním.
- **Břeh nemá v kódu tvar.** Obrys nádrže v API není; náhradou je
  vzdálenost od tratě regaty (boje) během rozjížďky. Přesný obrys Orlíku
  až tehdy, kdyby náhrada dávala falešné poplachy.

## Co se při stavbě zapomene první

- **1-ergonomie:** QR regatového klíče *nahradí* *Kód do posádky* na kartě
  prezence. *Na místě* zůstane jedním klepnutím mimo rozbalovač
  (`karta.tsx` ř. 466–469, 515–528) a nic se mezi něj a pořadatele nevloží.
- **2-design:** kostičky baterie mají napevno zelenou (`globals.css`
  ř. 7884). Telefon ve sporu nebo odmítnutý musí dostat `--stav-zruseny`,
  jinak s plnou baterií vypadá jako fungující. „Dva telefony, dvě místa“
  se na telefonu nesmí nést jen piktogramem.
- **3-ux:** každý stav neposílání potřebuje vlastní stav v `nahravani.ts`,
  ne jen větu (dnešní `mimo-okno` drží body ve frontě donekonečna).
  Po zániku regatového klíče se telefon musí sám a viditelně vrátit na
  stálý klíč, jinak se host druhý den začne párovat znovu.
- **5-jachting:** počet osob na palubě je bezpečnostní údaj a musí být ten
  den vidět na kartě prezence, ne jen uložený. Žádný text netvrdí zákaz
  dvou lodí.
- **7-psycholog:** o dvojí poloze se dozvědí oba telefony neobviňující
  větou. Tři stavy neposílání mají tři různé věty, jinak člověk spáruje
  telefon znovu a přepíše si stálý klíč.
- **9-rizika:** regatový klíč po `TvrdyKonec` a mimo `NaZavode` odmítá
  **server**, nespoléhá na přepnutí slotu v appce. Nové právo pořadatele
  končí na serveru u regatových klíčů (`KliceEndpoints.cs` ř. 145–148,
  `NaRegateAsync` ř. 318–322).

## Zapsané nesouhlasy

Ve třetím kole nikdo výhradu nevznesl. Jediné číslo, na kterém se obory
nesešly, je mez sporu (bod 7). Rozhodl ho moderátor a u bodu stojí obě
strany.

### Rozhodl Filip 11. 12. 2026 večer

- **Pořadí stavby z bodu 9 schváleno celé**, včetně toho, že kontrola
  konfliktu osob, přesun osoby a odhlášení (krok 5) zůstávají odložené.
  Žádný krok se nezastavuje a nepředbíhá se; klíč pro hosta jde až za
  dvojí polohou, aby se spor dvou telefonů neřešil špatně dřív, než
  začnou vysílat hosté.
- **Mez sporu dvou telefonů je parametr regaty, ne pevné číslo.** Na
  široké vodě u hráze platí jiná vzdálenost než v úžině a doladit se to
  musí bez nové verze appky. Výchozí hodnota zůstává 200 m.

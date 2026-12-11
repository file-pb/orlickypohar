# Závěr konzilia — rozhodčí, druhý běh (5. 12. 2026)

Konzilium mělo osm oborů a tři kola. Posudky mají dohromady 2 455 řádků.
Tento závěr shrnuje, co z nich platí. Nesouhlas je zapsaný, ne
zahlazený. Kde shoda nevyšla, rozhodl moderátor, a u bodu to stojí.
Závěr prvního běhu (`../rozhodci/ZAVER.md`) platí dál. Tento běh ho
doplňuje a v jednom bodě upřesňuje (bod 9 → S7).

**Podklady:**
- `ZADANI.md`, `KOLO2.md`, `KOLO3.md`;
- posudky `<obor>-kolo{1,2,3}.md`;
- `navrh/SCENARE.md` (35 scénářů), 84 maket v `navrh/makety/`,
  `navrh/OTAZKY-Z-MAKET.md`;
- inventura `pokryti/{api,web,appka}.md`.

## Podmínky stavby — ne doporučení

Na tomhle podpis stojí u 3, 7, 8 a 9. Bez těchto podmínek se nestaví nic
z toho, co je na vodě nakreslené.

**P1 — Server kryje, co obrazovka slibuje** (pravidlo 5, shoda všech).
- Trest, OCS, odčinění a jejich vzetí zpět server přijme **podle času
  klepnutí**, i po ukončení rozjížďky, do konce dne. Dnes trest smaže
  a bere ho jen při `Probiha` (`TrestyZaJizdySprava.cs:60,100,103`).
- Vzetí zpět je **záznam**, ne smazání.
- R11 dostane sloupec stavu trestu: *uložen · vykonán · přepsán · vzat
  zpět*, s časem. Postaví ho **tatáž fáze** jako opravu v R25
  (výhrada 7).
- Pomocník na den smí jen dojezdy a kódy v cíli. Velení, proceduru, start
  a konec dne smí jen rozhodčí a pořadatel. `DoV` vynutí server a ověřuje
  ho podle času klepnutí. Dnes pomocník projde `SmiUVodyAsync`
  (`VysledkyEndpoints.cs:848-869`).
- Ovládání velitele se řídí právy k **té** regatě. Dnes stačí oprávnění
  kdekoli (`role.ts:48-51`).
- Odebrání pořadatele ho **v téže transakci** odškrtne jako pomocníka
  (ověřil 9, `PomocniciSprava.cs:62-65`). Druhé klepnutí vypíše „pomáhá
  u X“.
- Předání a odebrání role se zapíšou (kdo, kdy). Dokud zápis neexistuje,
  věta „Zapíše se“ na obrazovku nejde (výhrada 9,
  `OpravneniSprava.cs:261`).

**P2 — Fronta jako jeden druh na rozjížďku** (9, doloženo v kódu).
- Odklad s novým časem jde jako **jedno tělo**. Dnes čas dorazí první
  a odklad ho smaže (`index.tsx:391-395`, `Procedura.cs:190`). Rozjížďka
  pak zůstane bez startu.
- Nová loď s dojezdem je také jeden úkon (R28). Převod dojezdu a smazání
  lodi je jeden endpoint, který projde celý, nebo vůbec.
- `cekajici-start.ts` s jediným místem zmizí **dřív**, než do fronty
  přibudou zrušení a tresty.
- Co jde do fronty: čas startu s odkladem, OCS a odčinění, tresty
  a vykonání, zrušení, C a M, ukončení, zkrácení a převzetí velení.
- Co jde přímo, s viditelným „neodesláno“: trať (hotovo, přijmout,
  vrátit, odemknout), ohlášení rozjížďky a vrácení konce dne.
- Odmítnutý úkon **zůstane vidět s větou proč** a telefon zavibruje.
  Dnes se zahodí potichu (`index.tsx:304-312`).
- Fronta rozliší „vypršelo přihlášení“ od „není signál“. Dnes vypadá 401
  jako výpadek (`odesilani.ts:46`).

**P3 — Jedna tabulka zpráv navenek, hlídaná testem** (pravidlo 4; 3, 4,
8).
- Sloupce: událost · komu · kanál · text · věta proč.
- Žádná maketa ani obrazovka nesmí slíbit zprávu mimo tabulku. *Pokyn
  v appce posádky* není push.
- Staví se **spolu s kanálem regaty `zavod:`**. Appka se k němu přihlásí
  sama, když má uživatel na regatě loď nebo ji sleduje. Kanál dnes
  neexistuje (`Zarizeni.cs:48`).
- Výchozí znění dal 4-jazyk v kole 2. Den bez komplikací pošle jeden push,
  při uznání (8).
- Pravidla textu: titulek je název regaty, první věta říká, co se stalo
  a proč, čas je vždy absolutní. Nikdy nepsat „závodní komise“ a nikdy
  neslibovat další zprávu.

**P4 — Jedna mapa stavů, hlídaná testem** (2, 4).
- Tři řady: pohár, regata, výsledky. Pět společných barev.
- Ke každé barvě světlá i tmavá hodnota s kontrastem ≥ 4,5:1, měřeným
  na pilulce.
- Žádný literál stavu mimo mapu. Test stojí vedle `slovnik.test.ts`.

**P5 — Krok 0: nepravdy na obrazovce opravit před stavbou** (4, 8, 9).
- Nepravdy z dnešní appky a webu:
  - dialog *Ukončit rozjížďku* (`cil.tsx:770` proti `lib/cil.ts:364-366`);
  - trest bez fronty (`api.ts:347-349`);
  - OCS „Opravit se to dá v zápisu výsledků“ (`index.tsx:809`).
- Nepravdy z maket, které se nesmí postavit:
  - R24 „nedá se obnovit“;
  - R31 „Zprávy neodešly“ (platí až po bodu 6 uznání,
    `VysledkySprava.cs:410-433`);
  - obrácený zástup v R14;
  - R03 „má nového majitele“. Do doby, než bude historie vazeb, platí:
    „Dosavadní posádce se loď z Mých lodí ztratí hned. Řekni jim to.“

## Co se v návrhu mění

### 1. Převzetí velení bez signálu: troubí jen startovní člun, a až po potvrzení serverem

Hlasování v kole 3: **A2 8 : 0**. 3-ux v kole 3 ustoupil od výjimky,
že startovní člun troubí hned. Platné znamení dávají vlajky a Rámec 3
(`OPONENTURA-ROZHODCI.md:600-604`) kvůli tomu otevírat nestojí.
- Převzetí jde do fronty s časem klepnutí. Server ho seřadí a úkony
  starého velitele s pozdějším časem odmítne. Odmítnutý úkon zůstane
  v záznamu (5).
- Starý telefon zavibruje a ukáže větu. Do potvrzení serverem platí
  vysílačka a nový telefon velí tiše.
- *Převzít zpět* je schované v rozbalení s větou „jen po domluvě
  vysílačkou“ (7).
- Stav velení ukazuje pilulka se jménem nahoře na obou telefonech:
  *velíš ty* · *velí Tomáš Dvořák* · *předává se — čeká na potvrzení* (2).

### 2. Konec dne jsou dva úkony — rozhodnuto měřením

3-ux a 9-rizika změřili nezávisle a shodně:
- *Jedeme do přístavu* okno **nezavře**. Zkrátí ho na teď + 90 min
  a sledování poloh běží dál (`KonecDneSprava.cs:141-151`,
  `KonecDne.cs:101,261`).
- *Uzavřít závodní den* okno zavře hned (`OknaSprava.cs:122-130`).

3-ux uznal, že jde o dva úkony. Druhý je druhotný a nabídne se hned po
prvním na témže místě (1). *AP nad A* a *Jedeme do přístavu* jsou jeden
úkon (1, 5).

> **Změněno 6. 12. 2026 (revize průchodů, Z3):** doplněk „druhý úkon se
> nabídne hned po prvním“ neplatí. Pro rozhodčího je konec dne jediný
> úkon, *Jedeme do přístavu*; záznam poloh skončí sám po 90 minutách.
> *Uzavřít závodní den* zůstává jen pořadateli na webu.

### 3. Odklad před startem, zrušení po startu, vlajka se nepředvybírá

Shoda všech v kole 2 (S8):
- Před startem je *Odložit* (AP · AP nad H · AP nad A). Po startu je
  *Zrušit* (N · N nad H · N nad A). U obou je čas stažení vlajky,
  vyzývací znamení a skupina (5).
- Vlajka **není předvybraná**. Výběr je dole a vlajka se jmenuje na
  červeném tlačítku: *Ano, zrušit — N nad A* (1). Nápis nese vlajku i její
  smysl slovy, takže přepínač konce dne odpadá (4).
- *Odložit* není červené. *Odložit* a *Zrušit* stojí na stejném místě (2).
  *Zrušit rozjížďku* je v panelu neutrální dlaždice (1, 2).
- Zpráva z fronty nese čas klepnutí. Odklad, který dorazí po novém startu,
  do telefonů nejde (5, 7, 8).

### 4. DNF se při ukončení nezapíše automaticky

Hlasování v kole 3: **B1 8 : 0**. 5-jachting ustoupil, protože DNF bez
projednání obstojí jen s časovým oknem v plachetních směrnicích (ZPJ 35,
A5.1) a to okno dnes v PS není.
- Lodě bez dojezdu zůstanou **bez kódu**. Dialog je jmenuje.
- Uznat výsledky nejde, dokud mají lodě bez kódu. Rozhodčí kód zvolí večer
  (DNF · DNS · DNC).
- Až Miloš okno potvrdí, vrátí se DNF jmenovitě s možností změny (původní
  návrh 5).
- Znění dialogu dal 4-jazyk v `4-jazyk-kolo2.md`.

### 5. Výsledek protestu: teď upozornění a otevřený zápis, formulář až se záznamem protestu

Hlasování v kole 3: **C1 7 : 1** (1-ergonomie hlasoval C2).
- Upozornění „soudíš vlastní rozhodnutí“ má oporu v datech:
  `OkolnostRozhodnuti.cs:14-42,92-103` (`KdoId`, `KdyRozhodl`),
  `TrestZaJizdy.UlozilId`, `Trat.ZkratilId` a řada `Velitel` (3, 9).
- Upozorňuje se, nezakazuje se, a zapíše se to otevřeně (7). Stejně se
  řeší rozhodčí, který závodí nebo soudí loď svého klubu.
- Protest dnes **nemá vlastní záznam** (3, 9). Formulář *Trest / Náprava
  (RDG) / Zamítnut / Neplatný* proto přijde jako **jmenovaný další krok
  stavby**, ne „někdy“ (podmínka 9).
- Do té doby musí jít zapsat i zamítnutí bez změny pořadí (podmínka 5).

### 6. Zrušenou rozjížďku jde vrátit jen ze dvou důvodů

Hlasování v kole 3: **D1 8 : 0** (návrh 5-jachting).
- Zrušená rozjížďka nemá výsledky. Vrátit ji jde jen s volbou jednoho
  z důvodů *V zápisu je omyl — N nevisela* · *Rozhodla komise o nápravě*
  (ZPJ 64.2).
- Pravidlo 6 z kola 2 se **přepisuje** (podmínka 4) na znění: „Výsledky
  mít nebude. Na vodě to zpět nevezmeš; večer ji vrátit jde, jen když
  N nevisela, nebo o tom rozhodne komise.“

### 7. Přijetí trati po vyzývacím znamení obrazovka odmítne

Hlasování v kole 3: **E1 8 : 0**.
- Po znamení se trať pro rozjížďku měnit nesmí (ZPJ 27.1). Obrazovka to
  řekne větou, například „Po vyzývacím znamení (12:25) se trať pro
  2. rozjížďku měnit nesmí.“
- Přijetí trati nejde frontou, protože pozdě doručené přijetí by z platné
  trati udělalo důvod k nápravě (9).

### 8. Odklad u lodi, která se nehlásí, je týž odklad velitele — moderátorské rozhodnutí, ne shoda

Kruhový ústup: 3-ux ustoupil k „ano, z řádku lodi“ a 5-jachting k „ne,
jen z panelu velitele“. 1-ergonomie změřil, že `R29-A-Polohy` má
*Odložit 2. rozjížďku…* na y 571 v oddílu *Posádkám*, pod seznamem, a ne
na řádku lodi. **Rozhodnutí:**
- vstup zůstává pod seznamem lodí, ne na řádku lodi;
- otevře **týž** panel odkladu se stejným druhem fronty a stejným druhým
  klepnutím (podmínka 3).

### 9. Slova a barvy stavů — moderátorské rozhodnutí, syntéza

S7 je upřesnění bodu 9 prvního běhu, ne jeho otevření.
- **Slova poháru** podle 4-jazyk: *čeká na schválení · v poháru · vrácená
  k doplnění · odmítnutá · deaktivovaná*. Pro regatu platí bod 9: *čeká na
  zapsání · zapsaná*.
- **Slova výsledků:** *opravuje se* je stav, hotová oprava je řádek
  s časem (2, 4).
- **Barva patří stavu, ne tomu, kdo se dívá** (výhrada 2, moderátor). Mezi
  2 a 4 to zůstalo nerozhodnuté, protože 4 v kole 2 navrhl barvu podle
  diváka. Rozhodlo to, že rozhodčí a kapitán spolu telefonují (R4) a musí
  vidět jednu věc stejnou barvou. „Je to na tobě“ řekne počítadlo *Co
  teď* a jméno toho, kdo rozhoduje.
- Stav má pilulku vždy, i *deaktivovaná* v R06 (2).

### 10. Další rozhodnutí bez sporu

- **Push po novém uznání** dostanou všichni odběratelé poháru a začíná
  „Opraveno: {důvod}“ (S3, 7 ustoupil).
- **Otázky k aplikaci** jsou tlumený oddíl *Mimo pohár* pod úkoly
  a nepočítají se do počítadla (S4, 2 ustoupil).
- **Historie trati:** doklad tvoří trasy lodí a polohy bóje mezi přijetím
  trati a koncem odjeté rozjížďky. Zbytek jde zahodit kdykoli a výčet dodá
  server (`UklidDto`) (S5, 5 a 9).
- **Role na e-mail** se zapne až s ověřenou adresou (`EmailOvereno`). Do té
  doby je „čeká na potvrzení adresy“ a udělení se zapíše (S10).
- **Potvrzení nevratného úkonu** nesmí ležet v ploše prvního klepnutí. Na
  to místo patří *Zpět, nechat …* (pravidlo 1, 1).
- **Slova *Zpět, nechat …* a *Vzít zpět*:** první jen v dialozích, druhé jen
  pro vrácení úkonu (1, 4).
- **Kontakt u čekající věci** je na telefonu tlačítko *Zavolat {jméno}*
  ≥ 44 px, řádkový odkaz jen na monitoru (pravidlo 2).
- **Červená** je jen ve druhém klepnutí, plná výplň jen u prvního úkolu
  (pravidlo 3).
- **Cílová obrazovka pomocníka** nemá žádný vstup k panelu velitele (1, 9).
- **Obrazovky, jejichž úkon vidí posádky**, mají nakreslený i stav bez
  signálu.

## Vady maket — opraví moderátor před stavbou

Moderátorský zápis kola 2 nikdo nerozporoval. Patří sem:
- kontrast (#c98a12 jako písmo, šeď, obrysy, 10 px);
- paleta appky na `theme.ts`;
- **závazná kostra M = levý sloupec autorů 1 a 2**, hlavička telefonu
  podle autora 1;
- cíl R10/R26 s dlaždicemi *Na trati* nahoře na pevném místě;
- spodní přepínač *Start · Cíl* 56 px místo *‹ panel* 18 px;
- pruh uznání s podpisem, vzorový důvod bez jména;
- texty ze zápisu.

Navíc z kol 2 a 3:
- R14 volba a potvrzení nad ohybem;
- R21 *Vrátit…* hned pod *Přijmout*;
- R29 potvrzení mimo první klepnutí;
- R22 přesah 8 px.

**Doplní se 18 scénářů:**
- vícedenní regata;
- regata zrušená ráno;
- konec sezóny a předání správci;
- střet zájmů;
- náprava proti rozhodčímu;
- „uznám zítra“;
- ztracený telefon rozhodčího;
- dva velitelé bez signálu;
- odškrtnutý pomocník s frontou;
- přípravná vlajka P/I/Z/U/černá;
- OCS loď se vrátila;
- protest komise a RDG;
- Y;
- vyloučení z regaty;
- co uvidí kapitán po zamítnutí;
- kapitán bez appky;
- porovnání zápisů dvou zapisovatelů;
- start a cíl na jednom telefonu.

**Doplní se zařízení:**
- světlý web T, tmavá appka A;
- R7 M, R11/R12/R13 T, R29 T, odškrtnutí pomocníka T;
- R21/R22 T;
- stav bez signálu u R21, R22 a R09-A-Zkratit (výhrada 3).

## Co čeká na Filipa

1. **Opravit dvě nepravdy v appce teď?** Jde o dialog *Ukončit rozjížďku*,
   který tvrdí DNF, a o trest bez signálu, který se ztratí. Oprava
   potřebuje nové vydání appky. Konzilium doporučuje ano, jako krok 0.
2. **Push při změně prvního vyzývacího znamení:** 4-jazyk ho v tabulce
   zpráv nechal na tvém rozhodnutí. Doporučení: ano, jen přihlášeným lodím
   regaty.

### Rozhodl Filip 5. 12. 2026

- **Odškrtnout pomocníka** smí i pořadatel, jen u své regaty (R38). Dnes to
  smí jen rozhodčí (`PomocniciEndpoints.cs:80`).
- **Push při přesunu termínu regaty** zůstává. V tabulce zpráv bude
  řádek „Regata {název} se přesouvá na {datum}: {důvod}.“ (R46)
- **Způsob nápravy podle ZPJ A9** je otázka na Miloše (č. 4 níže).

### Rozhodl moderátor při skládání maket

- Přípravná vlajka (R39) smí být předvybraná P. Pravidlo „nepředvybírat“
  platí jen pro AP a N, které ruší.
- Do tabulky zpráv přibude řádek „Y · pokyn v appce“ (R41).
- ~~Řádek „Uznání odloženo na {datum}“ se po tom datu změní na „Uznání se
  zpozdilo · rozhodčí {jméno}“ (R44).~~ *Neplatí od 6. 12. 2026 (Z4):*
  odklad uznání je jen nepovinná věta v pruhu *předběžné*.
- Pilulky *zrušená · odmítnutá · vyloučená · zamítnutá* dostanou šedou
  „mimo hru“, ne červenou.
- Vyloučení lodi jde vrátit (`Prihlasky.cs:120`). Potvrzení je proto
  tlumené jako u uznání, ne červené. Kód DNE se zapíše do všech
  rozjížděk jedním úkonem.
- Projednávaná žádost o nápravu blokuje uznání.
- Ročník po potvrzení správcem je *uzavřený* a žádost o převzetí lodi
  *zamítnutá*. Obě slova jdou do slovníku.

### Rozhodl Filip 6. 12. 2026 (revize průchodů)

Podklad je `REVIZE-PRUCHODU.md`, zadání `ZADANI-ZJEDNODUSENI.md`. Koncept
tohoto závěru platí dál, zjednodušení jen ubírá.

- **Z1 — procedura za jízdy jen v appce.** Web startovní proceduru,
  převzetí velení, vlajky C a M ani zkrácení neovládá; stav jen ukazuje
  i se stářím údaje a dál zapisuje dojezdy. Velitelský čas je jeden.
- **Z2 — *Pustit ven* a *Skrýt* pryč.** Rozjížďka je po dojezdu veřejná
  jako *předběžná* bez úkonu rozhodčího; push odchází až při uznání.
- **Z3 — konec dne je jeden úkon** (*Jedeme do přístavu*), viz bod 2.
  Telefon bez signálu od *Jedeme do přístavu* se o zkráceném okně
  nedozví a záznam poloh mu skončí až s původním oknem. Filip to přijal
  jako mezní stav: kapitán vidí, že do přístavu jede sám, a zjistí si
  proč. Proti tomu stojí víc evidovaných telefonů na lodi; technicky se
  to dál neřeší.
- **Z4 — „Uznám zítra“ jen jako poznámka** v bloku uznání, bez panelu
  s termínem a bez řádku „Uznání se zpozdilo“ (R44).
- **Z5 — jeden způsob opravy.** Na vodě *Vzít zpět* u trestu, OCS,
  přípravné vlajky a *Jedeme do přístavu* (záznam s časem, ne smazání);
  po regatě oprava přímo do uznání, po uznání *Vzít uznání zpět…*.
- **Z6 — úklid historie trati dělá server** 30 dní po uznání, doklad
  (bod 10) zůstává; konec sezóny potvrzuje správce.
- Scénáře jiných rolí (R14, R33, R35, R37, R52, R53) zůstávají na plátně
  a jsou označené rolí, která je dělá. Zúžení plátna Filip zamítl.

### Rozhodl Filip 11. 12. 2026

- **R38 se rozšiřuje: pořadatel pomocníky spravuje, ne jen odškrtává.**
  5. 12. tu stálo jen *odškrtnout*. Filip 11. 12. popsal, proč to nestačí:
  *„Miloš tohleto třeba svěřuje Hance Kohoutové, která dělá pořadatele
  u Izolepy zcela běžně … pořadatelský tým Izolepy dělá starty i cíl …
  Pořadatel potom si může dál definovat pomocníka na té trati, aby mu
  pomohl zachytávat lodě."* Totéž u Fuckcanceru. Takže **zaškrtnout
  i odškrtnout**, jen u své regaty, a visí to na **přepínači u regaty
  z 21. 11.** (`Zavod.PoradatelZapisujeVysledky`): Miloš ho zapne u týmu,
  kterému věří, výchozí stav zůstává ne. Komentář pod
  `PomocniciEndpoints.JeRozhodciAsync`, který tvrdí, že by pořadatel
  zaškrtnutím *„obešel to, co rozhodčí právě uzamkl"*, platil pro svět
  bez toho přepínače.
- **R46 potvrzen.** Push při přesunu termínu zůstává, věta do tabulky
  zpráv taky.
- **R41: „pokyn" je potřeba a posádka ho musí vidět v appce.** Filip:
  *„Zákaz spinnakerů je prostě věc, kterou potřebuji rozeslat na všechny
  lodě … Určitě ten pokyn musí vidět posádka v apce na lodi."* Pokyn tedy
  **přikazuje i zakazuje** — vlajka Y (vesty) a zákaz spinakrů ve vysokém
  větru jsou dva případy téhož. Appka pokyny komise už kreslí
  (`app/src/app/zavodnik.tsx`, `PokynDto`), takže to není nový druh
  zprávy, ale **třetí druh `DruhUkonu`** vedle změny úseku (C) a chybějící
  značky (M). **Otevřené zůstává, k čemu pokyn visí:** `UkonZaJizdy` patří
  k rozjížďce, kdežto Y a zákaz spinakrů platí pro den nebo celou regatu.
- **Pilulky „mimo hru" schváleny** po srovnání obrazem (plná šedá,
  `--tlumeny` jako podklad, kontrast 5,6 : 1).
- **Jméno poháru se teď nerozhoduje.** *„Uživatelé tomu říkají Orlický
  pohár, na Facebooku Orlický pohár, Miloš tomu říká Orlická série … na
  logu chce mít Orlická série … udělal by nám to v tom řešení guláš.
  Teď to máme nějak pojmenovaný, teď se to nějak prezentuje, tak to zatím
  rozhodovat nebudem."* Filip to s Milošem domluví sám. **Krok 6 tím
  zůstává stát vědomě**, ne čekáním na odpověď: `openGraph`, nápis na
  úvodu a věta pro cizího nesou jméno natrvalo, takže se nestaví.
- **Doba doručení pushe se měřit nebude** (zavírá R18). *„To záleží na
  tom, jakou máme konektivitu … Jestliže se vyhlásí v praxi zákaz
  spinakrů, tak potřebuju vědět, jakmile to ta posádka načte ze
  serveru."* Podmínka je tedy **dojde, ne za jak dlouho**: pokyn musí být
  v appce hned, jak si ji posádka vyzvedne ze serveru.
- **Přeložený termín i mailem — ano**, kapitánům lodí, kterých se to týká
  (K5 dokončen). Dřív „může být, není must"; teď *„je to fajn, že jim to
  napíše mail, že byla regata přeložená na jindy."*
- **iPhone se zatím nezprovozňuje**, *„možná po zimě"* (Apple Developer
  Program odložen).
- **Nic se nezveřejňuje navenek.** V Play se testuje: tester Miloš, Filip
  na Androidu, *„možná tam přidáme ještě nějaký testery z ochotných
  závodníků"*. Veřejný záznam v Play ani APK na `/appka` tedy nejsou ve
  frontě.
- **Pruh stavu lodi patří pod hodiny, ne na konec obrazovky.** Filip našel
  na zkušebním buildu: *„když je loď v trestu, ten pruh s tím trestem se
  zobrazuje až dole, musí se za něj odscrollovat … klidně jako součást
  hodin dole pruh, jako že má trest a co tam musí udělat dál."* Postaveno
  11. 12.: pruh je spodní pás barevné hlavičky a věta říká úkon
  (*„Trest 720° — odkružit, pak jet dál"*, po vykonání *„odčiněno"*).

## Co čeká na Miloše

Text k odeslání je v `OTAZKY-MILOS.md`.

5-jachting to označil jako podmínku. Bez těchto tří vět nemá kód o co se
opřít:
1. **Časové okno pro dokončení** (ZPJ 35). Na něm stojí návrat DNF bez
   projednání (bod 4).
2. **Protestní lhůta pro závodní den.** Je to text pro posádku
   u poznámky z cíle.
3. **Otáčky ukládané rozhodčím** (ZPJ 86.1(b)). Na nich stojí R9 a R25.
4. **Způsob nápravy (ZPJ A9).** Rozhodčí volí jeden ze způsobů, nebo jen
   zadá body? Na tom stojí R50.

## Co se při stavbě zapomene první

- **1-ergonomie:** potvrzení mimo plochu prvního klepnutí a pevné dlaždice
  v cíli. Na maketě nejsou vidět, proto je má hlídat skript nad
  souřadnicemi, ne oko recenzenta.
- **2-design:** mapa stavů nakreslená i ve světlém webu a v tmavé appce.
  Dnešních 84 maket ukazuje každý z nich jen v jednom režimu.
- **3-ux:** server bere frontu podle času klepnutí a odmítnutý úkon zůstane
  vidět. Jinak se „neztratí se“ stane další nepravdou na obrazovce.
- **4-jazyk:** nepravdivé věty jdou jako krok 0 před stavbou, ne s ní.
- **5-jachting:** 720° je „porušení přednosti · část 2“ a vlajky sedí na
  stav rozjížďky. Co appka naučí na maketě, udělá rozhodčí na vodě.
- **7-psycholog:** druhá strana slibu, totiž komise, posádka a starý
  velitel. Na obrazovce rozhodčího chybět není vidět.
- **8-pr:** kanál `zavod:`. Bez něj tabulka zpráv slibuje zprávy, které
  nedojdou nikomu.
- **9-rizika:** `cekajici-start.ts` s jedním místem musí zmizet dřív, než
  do fronty přibudou zrušení a tresty.

## Zapsané nesouhlasy a výhrady

- **1-ergonomie k bodu 5:** hlasoval pro záznam protestu a formulář hned
  (C2). Přijato C1, protože záznam protestu dnes chybí a staví se jako
  jmenovaný další krok.
- **1-ergonomie, výhrada:** po stavbě se na skutečných obrazovkách změří:
  - páry *první klepnutí → potvrzení*;
  - cíle (appka ≥ 48 px, telefon ≥ 44 px);
  - průchody R2, R7, R10, R14 a R24 proti tabulce z kola 1.

  Kde číslo bez rozhodnutí vzroste, změna se nestaví.
- **4-jazyk k bodu 9:** navrhl barvu podle diváka. Moderátor to nepřijal
  kvůli výhradě 2 a telefonátu v R4. Slova i barva jsou pro obě strany
  stejné.
- **4-jazyk, výhrada:** podepisuje jen s přepsanou větou 6. Ta je v bodu 6
  přepsaná.

### Rozhodl Filip 11. 12. 2026 večer (zprávy, pokyny, protesty)

- **Posun prvního vyzývacího znamení jde pushem**, jen lodím přihlášeným
  na tu regatu: „První vyzývací znamení v 10:30 místo 10:00." Kdo už jede
  k vodě, se to dnes nedozví odnikud.
- **Pokyn komise dostane rozsah: rozjížďka, nebo celý den.** Vlajka Y
  a zákaz spinakrů platí na den, dnešní pokyny (změna úseku, chybějící
  značka) na jednu rozjížďku; po dojezdu rozjížďky pokyn na den nesmí
  zmizet. Je to třetí `DruhUkonu`, ne nový druh zprávy — appka pokyny
  kreslí už dnes.
- **Tabulka zpráv: posílá se všechno.** Odklad s časem i bez, „dnes už se
  nejede", zrušená rozjížďka, uznání výsledků, nová verze směrnice,
  zrušená i přesunutá regata, pokyn komise.
- **Všeobecné odvolání a zkrácení dráhy jdou pushem taky**, ne jen do
  appky: *„ať to ví celé pole"*. Rozhoduje dál vlajka a houkačka — push
  je pojistka pro toho, kdo si jich nevšiml, ne pramen pravdy.
- **Zbytek protestů z R13 se postaví**: protest vytlačené lodi, náprava
  podle 61.4(c) a zproštění viny podle 43.1(a). Loď, kterou někdo
  vytlačil, dnes nemá v systému jak to říct, a u stolu to zůstat nemá.
- **Vypsání závodu zůstává osnovou.** Plný dokument podle ZPJ potřebuje
  dva body od Miloše a vedené místo konání; dokud to nikdo nevyžaduje,
  není proč ho do toho tahat.

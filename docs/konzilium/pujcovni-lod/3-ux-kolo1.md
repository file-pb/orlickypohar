# UX — kolo 1

Posuzuji tok po čtyřech rolích: **půjčovna** (majitel), **pořadatel
u prezence**, **kapitán na jednu regatu** a **předchozí posádka**. Měřím
proti kódu, co server dovolí, a proti tomu, co rozhraní nabídne.

## Co je dobře

1. **Body na loď drží tok jednoduchý.** Přihláška lodi do ročníku je jedna
   po celý rok. Pořadatel tak u prezence nezakládá nic nového a nemusí se
   rozhodovat, „čí“ ta loď dnes je. Model výsledků se nemění.
2. **Kapitán u stolu už existuje a jde správným směrem.** Je to jeden úkon:
   e-mail, „Založit a ukázat QR“ (`karta.tsx` ř. 1100–1160). Posádce pak
   QR vydává kapitán sám. Pro posádku, která loď jede jednou, je to
   správný tvar: nikdo nečeká na správce ročníku.
3. **Klíč na regatu už má konec** (`KlicLodi.cs` ř. 43, 58–65)
   a stálý klíč se pozná podle `PlatiDo == null` (`KliceSprava.cs` ř. 572).
   Tvar pro „platí jen dnes“ tedy existuje. Nový pojem netřeba, jen
   použít ten, který tu je.
4. **Značku nastavuje správce jednou, ne pořadatel u stolu.** Pořadatel tak
   u prezence nic nevolí. Výjimka je známá dopředu, a proto se nemusí
   schovávat pod rozbalovač (viz níž, bod 5).
5. **Výsledky regaty zůstávají normální.** `Ucast.KormidelnikId` už nese
   člověka pro ten závod. Kormidelník půjčené lodi tak má svůj výsledek
   pod svým jménem bez nové struktury.

## Co je špatně

### 1. Na druhé regatě je tok mrtvý: kapitán z první regaty loď drží dál
- **Nález** — *Kapitán u stolu* zakládá `VazbaKLodi` s rolí `Kapitan`
  bez konce platnosti (`KapitanUStolu.cs` ř. 91–101, `VazbaKLodi.cs`
  ř. 68–105, pole konce tam není). Na příští regatě je proto
  `BezKapitana = false` (`PrihlaskySprava.cs` ř. 842–843). Tlačítko
  *Do appky* se nenabídne (`karta.tsx` ř. 280–281) a API by stejně vrátilo
  „Loď už kapitána má. Změnit ho smí jen správce ročníku.“
  (`KapitanUStolu.cs` ř. 43–44, 72–74).
- **Proč to vadí** — návrh slibuje „po regatě sám vyprší“, ale nic takového
  v kódu není. U lodi, která jede pět regat s pěti kapitány, uvízne
  pořadatel u stolu už na druhé regatě. Pořadatel přitom nic neudělal
  špatně. Řádek mu pak nenabízí žádný úkon, jen tichý stav. Jediná cesta
  vede ke správci, který u stolu nesedí.
- **Návrh** — kapitánství půjčovní lodi dostane `ZavodId` a `PlatiDo`,
  stejně jako klíč na regatu (konec okna regaty). `BezKapitana` pak počítá
  jen platné vazby. Pro pořadatele je loď na každé regatě znovu „bez
  kapitána“ a *Do appky* se nabídne samo.

### 2. Opakovaný nájemce s účtem narazí u stolu na zeď
- **Nález** — účet, který aplikace zná, *Kapitán u stolu* odmítne
  (`KapitanUStolu.cs` ř. 40–41, 76–77). Web to přeloží na „Na tenhle e-mail
  už účet je … kapitánem ho udělá správce ročníku“ (`akce.ts` ř. 295–300).
- **Proč to vadí** — půjčovní loď si typicky půjčí lidé z okolí Orlíku.
  Část z nich už jela, tu jako posádka, tu s vlastní lodí, a účet má.
  Právě ti nejvěrnější tak u prezence dostanou odmítnutí a odkaz na
  někoho, kdo u stolu není. Zákaz je u běžné lodi oprávněný (pořadatel
  nesmí dostat QR k cizímu účtu). Tady ale vede k tomu, že posádka pojede
  bez appky a bez trasy.
- **Návrh** — u půjčovní lodi nabídne stůl místo zakládání účtu **QR
  „kapitán na tuhle regatu“**. Načte ho appka přihlášeného člověka a
  kapitánství na regatu vznikne skenem jeho účtu, ne tím, že pořadatel
  zadá cizí `sub`. Bezpečnostní důvod zákazu tím zůstává splněný.
  Žádám 9-rizika o potvrzení.

### 3. Půjčovna jako majitel zavře stůl, nebo se kapitán založí na její jméno
- **Nález** — dvě cesty, obě špatně:
  (a) Majitel lodi je `Osoba` s povinným jménem a příjmením
  (`Lod.cs` ř. 70–71, `Osoba` ř. 12–13). Má-li půjčovna účet se shodným
  e-mailem, párování jí dá roli `Majitel` (`Parovani.cs` ř. 75–89).
  `BezKapitana` je pak trvale `false` a stůl je zavřený (bod 4 rámce).
  (b) Nemá-li účet, panel *Kapitán do appky* vezme jméno
  `kdo = l.kapitan ?? l.majitel` (`karta.tsx` ř. 1102) a pošle ho skrytě
  jako jméno nového účtu (ř. 1131). E-mail předvyplní z přihlášky, a není-li
  tam, z posledního kontaktu kormidelníka (`PrihlaskySprava.cs` ř. 861–863).
  Když pořadatel na prezenci nezapsal kormidelníka, vznikne kapitánův
  účet se jménem půjčovny.
- **Proč to vadí** — (a) je přesně ten častý případ, který návrh řeší, a
  stůl pro něj nefunguje. (b) je tichá chyba: účet se jménem „Půjčovna
  Orlík“ dostane kapitána a appka ho tak pozdraví.
- **Návrh** — u půjčovní lodi se **majitelská vazba do testu „má
  odpovědného“ nepočítá** (počítá se jen platný kapitán na regatu, bod 1).
  Panel *Do appky* u ní jméno ani e-mail **z majitele nepředvyplní**:
  povinně se vyplní kormidelník té účasti a jméno se vezme odtud.

### 4. Předchozí posádka posílá a vydává klíče dál
- **Nález** — stálý klíč platí k lodi trvale (`KlicLodi.cs` ř. 17–20).
  Posádka s vazbou `Posadka` smí vydávat další klíče
  (`KliceSprava.cs` ř. 196–200). Kapitán z první regaty vydá posádce QR
  z appky (panel slibuje „posádce vydá QR sám“, `karta.tsx` ř. 1112). Pokud
  vydá stálý klíč, a ne klíč na regatu, telefon jeho kamaráda pošle trasu
  za tuhle loď i na příští regatě, kdy loď jede někdo jiný. Je to přesně
  scénář ze ZAVER posádky na regatu, bod 8: jediný špatný telefon.
- **Proč to vadí** — nová posádka nemá jak to poznat. Trasa jejich lodi
  je smíchaná s cizí a předchozí posádka o ničem neví. Návrh tvrdí
  „předchozí k lodi nemá přístup“, ale server to dnes nezajistí.
- **Návrh** — u půjčovní lodi **neexistuje stálý klíč ani vazba
  `Posadka` mimo regatu**. Každý klíč, který vydá kapitán na regatu, je
  klíč na regatu (`ZavodId`, `PlatiDo` = jeho kapitánství). Rozhraní pro
  kapitána tak nemá volbu „stálý/regatový“: rozhoduje značka lodi.

### 5. Výjimka pod rozbalovačem tu nesedí, protože je častá
- **Nález** — ZAVER posádky na regatu (ř. 243–252) dává dočasného kapitána
  pod rozbalovač, aby nezdržoval Miloše. Půjčovní loď je ale podle Filipa
  „poměrně častý jev“. *Do appky* dnes stojí v hlavním úkonu řádku
  (`karta.tsx` ř. 601–609), kde je to správně.
- **Proč to vadí** — kdyby se kapitán půjčovní lodi schoval do
  rozbalovače, pořadatel by na každé takové lodi otvíral rozbalovač.
  Měřítko je přitom rychlost.
- **Návrh** — závěr se **nemění, jen se nevztahuje** na půjčovní loď.
  Ta je známá předem (značka), nikdo ji nevolí, a proto *Do appky* /
  *Kapitán na regatu* zůstane hlavním úkonem jejího řádku. Pod
  rozbalovačem zůstane jen dočasný kapitán vlastní lodi.

### 6. Prázdné stavy po konci regaty nikdo nenavrhl
- **Nález** — návrh říká „sám vyprší“, ale neříká, co vidí kapitán druhý
  den. `MojeLodDto` (`VazbaKLodi.cs` ř. 144) nese jen loď a roli, tedy
  žádný konec. ZAVER posádky (ř. 302–305) už jednou zjistil, že tichý zánik
  regatového klíče vede k tomu, že se člověk začne párovat znovu.
- **Proč to vadí** — loď zmizí z „Moje lodě“ bez vysvětlení. Bývalý
  kapitán si to vyloží jako chybu nebo krádež přístupu a volá
  pořadatele.
- **Návrh** — v appce i v *Můj účet* zůstane řádek bez úkonů: „Regatu X jsi
  jel jako kapitán lodi Y (půjčovna). Výsledky najdeš tady.“ Odkaz vede
  na jeho výsledek. Totéž platí pro telefon s propadlým klíčem.

### 7. Půjčovna jako majitel nemá kam se dívat
- **Nález** — návrh neříká, co půjčovna vidí. Role `Majitel` dnes „smí
  všechno, co kapitán“ (`VazbaKLodi.cs` ř. 8–9). To je u lodi s cizí
  posádkou na každé regatě příliš mnoho (start, posádka, odepínání klíčů,
  `KliceSprava.cs` ř. 216–219).
- **Proč to vadí** — buď půjčovna účet nedostane, a pak nemá přehled o
  své lodi, nebo ho dostane a zasahuje cizí posádce do regaty.
- **Návrh** — majitel půjčovní lodi vidí loď, kalendář jízd a výsledky
  („kdo ji jel kdy“), ale nemá práva kapitána na regatě, kde kapitána na
  regatu někdo má.

### 8. Náhradní loď je jiný problém
- **Nález** — posádka s vlastní lodí v ročníku chce body pro **svou**
  přihlášku. Půjčovní loď je ale přihláška sama pro sebe, a když jede
  náhradou, body by šly jí.
- **Proč to vadí** — kdyby se oba toky slily do jednoho tlačítka u stolu,
  pořadatel by musel volit, „komu body“. To je přesně ta volba, kterou
  Miloš nemá dělat u prezence.
- **Návrh** — náhradní loď se odloží jako samostatná věc. Pro dnešek
  stačí, že tok půjčovní lodi nesmí obsahovat volbu „za koho body“.

## Co bych potřeboval vědět

- **Filip:** jezdí půjčovní loď pod jedním jménem a plachtou celý ročník,
  nebo půjčovna podle potřeby nasadí „nějakou ze tří“? Rozhoduje to, jestli
  značka patří k lodi, nebo k přihlášce.
- **Filip:** chce půjčovna vůbec účet? Pokud ne, bod 7 odpadá.
- **9-rizika:** stačí na kapitánství na regatu sken QR přihlášeným účtem
  (bod 2), nebo chceš ještě potvrzení e-mailem?
- **1-ergonomie:** vejde se *Kapitán na regatu* jako hlavní úkon do řádku
  56 px vedle *Na místě*, aniž by *Na místě* přestalo být jedním klepnutím?
- **5-jachting:** je ve sešitu rozhodčího nějaká loď vedená jako půjčená?
  V `data/2026-poradi-rozhodci.json` jsem slovo půjčovna ani charter
  nenašel. Jestli se pozná jinak (třeba majitel = firma), chci vědět jak.
- **4-jazyk:** jak se má jmenovat úkon u stolu: „Kapitán na regatu“, nebo
  „Kapitán na dnešek“? A jak řádek po zániku (bod 6)?

## Čeho se nedotýkám

- Jak se půjčovní loď vizuálně pozná v listině, výsledcích a seriálu,
  a co stojí u jejího řádku v seriálu (2-design, 5-jachting).
- Počet klepnutí a rozměry řádku prezence (1-ergonomie).
- Texty a slovník (4-jazyk). Mé formulace jsou pracovní.
- Bezpečnostní posouzení skenu a zániku vazeb do hloubky (9-rizika).
- Důvěra posádky a půjčovny (7-psycholog).
- Bodování na loď: rozhodnuto, neotvírám.

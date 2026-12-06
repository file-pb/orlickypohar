# psycholog — kolo 2

Produkce `a5de9cbc`, přihlášení změřené na 390 × 844 pt: tlačítko formuláře
y 384–429, poznámka o heslu 470–539, nadpis *Ještě nemáš účet?* **580–611
(v prvním okně)**, tlačítko bloku **768–813**. Lišta partnerů začíná na 780,
nad ní je pevné *nahoru* (724–768). **Z tlačítka bloku je vidět 12 pt ze 45.**

## Kde ustupuju

**C, přihlašovací stránka: pořadí podle 2-design.** V kole 1 jsem chtěl
blok **nad** formulářem. Měření ukazuje, že to není nutné. Rozhoduje to, aby
člověk bez účtu v prvním okně poznal, že stránka počítá i s ním, a jeho
nadpis už v prvním okně je (y 580). Chybí jen jeho tlačítko. Když blok
přesuneme nad poznámku o heslu, posune se o ~110 pt: nadpis na ~470,
tlačítko na ~660–705, celé nad *nahoru* i nad lištou. Plné *Přihlásit se*
zůstane nejtěžší a kdo účet má, nic neztratí. **Ustupuji: formulář →
blok → poznámka o heslu.** Jedno ale z kola 1 držím: když člověk přijde
s `?kam=` (z `/pripojeni`, z *Moje lodě*, z regaty), stojí **nad**
formulářem jedna věta o tom, proč tu je. Například „Přihlas se a připojíme
tě k lodi — kód máme schovaný.“ Bez ní člověk zapomene, co dělal, a vezme
přihlašovací stránku jako začátek cesty, ne jako její půlku.

**C, úvod: dvě cesty (8-pr), ne tři (3-ux).** Posádka na úvod nepřichází,
přistává rovnou na `/pripojeni` z QR (souhlasím s 2-design, otázka na 3-ux).
Třetí volba na úvodu by stála pracovní paměť všech fanoušků kvůli lidem,
kteří tam skoro nejsou.

## Kde držím

### A. Snese člověk pod časem tři pole navíc? Ano — s jednou podmínkou
Pole nejsou problém. Jméno, e-mail a heslo napíše člověk na molu za minutu
až dvě, a čas kódu je 15 min (`PripojovaciKod.cs:71`). Problém je, **kdy
běží hodiny**. Kdyby se kód ověřil až po založení účtu, mohl by mezitím
vypršet. Člověk by pak měl účet bez lodi, to je přesně Filipova obava,
a chybu by si dal sám sobě („byl jsem pomalý“). Je to nejhorší možné
selhání, protože se nedá napravit zevnitř a je trapné jít za kapitánem
podruhé.

**Návrh:** kód se ověří **před** poli (9-rizika bod 6) a obrazovka to řekne:
„Kód platí. Loď {jméno} na tebe počká, dokud formulář nedopíšeš.“ Kód musí
být po ověření **zamluvený**, ne jen zkontrolovaný. Pravidla hesla stojí
u pole předem, ne až v chybě. Ověřovací e-mail nesmí ležet mezi
formulářem a připojením.

**Kdo z posádky se rozhoduje.** Na typ „přibraný × stálé jádro“ (5-jachting)
se nemá ptát člověka s telefonem. Ten je na lodi nový a na otázku „pojedeš
jen dnes?“ neumí odpovědět pravdivě. Podle závěru *vstup-kapitana* bodu 8
už rozhoduje **kapitán**, jedním ze dvou tlačítek. Kód tedy už sám znamená
„stálé jádro“ a pozvánka telefonu znamená „přibraný“. První obrazovka
posádky se proto **nedělí**, dělí se to, co člověk dostal do ruky. Zbývá
papír od pořadatele u prezence: ten má vést na pozvánku telefonu
(5-jachting), protože pořadatel neví, kdo je čí jádro.
**Pokud Filip účet posádky nepovolí**, pak `/pripojeni` nepřihlášenému
s kódem musí poctivě říct „Tenhle kód potřebuje účet. Požádej kapitána
o pozvánku telefonu.“ A nesmí ho poslat na přihlášku lodi.

### B. Slovo v hlavičce: *Účet*, ne *Přihlásit se*
- **Protiargument (4-jazyk):** *se* dvojznačnost gramaticky odstraní.
- **Proč držím:** kdo hledá, čte očima, ne gramatikou. Kapitán, který
  v lednu hledá „přihlásit loď“, projíždí stránku pohledem a hledá kořen
  *přihl-*. Zvratné *se* ho nezastaví, Filip 7. 12. klepl přesně takhle.
  *Účet* slibuje přesně to, co je za ním. Kdo účet nemá, ví, že tam nepatří,
  a hledá jiné dveře. To je ten filtr, který Filip chce.
- **Podmínka:** *Účet* funguje jen tehdy, když jiné dveře existují, tedy
  když v hero a v *Závodím* je *Přihlásit loď do poháru 2027* (G 2).
  Bez nich nepomůže ani jedno slovo.

### C. Kolik identit: nejvýš tři na přihlášení, dvě na úvodu
Na přihlašovací stránce tři: *Fandíš* · *Máš loď* · *Máš kód od kapitána*.
Čtvrtou volbu člověk v nejistotě už nečte, jen hledá tu nejbližší. **Host
(5-jachting bod 4) mezi identity nepatří.** Je to odpověď na strach ze
závazku, a ten má nováček u přihlášky, ne u účtu. Patří tedy do věty před
přihláškou (G 11): „Chceš to jednou zkusit? Přijeď na prezenci, pořadatel
tě zapíše jako hosta.“

### E. „Účet už existuje“: jedna věta, která platí v obou případech
Jdu **jinak**. Výčet účtů (9-rizika) beru vážně. Obrazovka ale nesmí lhát
ani v jedné větvi a musí říct, co bude dál. Obojí se dá splnit stejnou
větou pro novou i existující adresu:

> „Na {e-mail} jsme poslali zprávu. Jestli s ním účet už máš, najdeš v ní
> cestu k přihlášení a loď {jméno} na tebe počká. Jestli ne, potvrď
> adresu odkazem.“ + tlačítko *Mám účet — přihlásit se*.

Platí to pro oba případy, nic to neprozradí a loňský kapitán, který si
vzpomene, má tlačítko hned. **Podmínka:** zpráva majiteli existující adresy
opravdu odchází (9-rizika bod 4). Jinak je věta lež a vracím se k té
dnešní (`prihlaseni-heslem.ts:292`).

## Kde jsme se shodli

- `pozadejOLod` nelže „Přihlášení vypršelo“ a *Kód nemáš?* se nepřihlášenému
  nenabízí (G 4, 3-ux a já nezávisle).
- Na posádku nesmí žádná cesta vést na přihlášku lodi (1, 3, 5, 9, 7).
- Žádná obecná registrace bez lodi nebo kódu (9-rizika bod 6, rámec).
- G 1–10 potvrzuji bez námitky. G 11 držím jen s pravdou od 5-jachting.
  5-jachting v kole 1 na peníze a závazek neodpověděl. Odpoví-li
  „startovné se platí na každé regatě zvlášť“, napíše se právě tohle.
  Uklidnění, které není pravda, je horší než žádné.

## Nové, co vylezlo z cizích posudků

**Nejčastější „účet už existuje“ nevyrobí zapomnětlivý kapitán, ale
přerušená přihláška.** 9-rizika bod 1 ukazuje, že účet vzniká dřív než loď
a přerušení nechá účet bez lodi (`odeslat/route.ts:149, 175`). Člověk,
kterému telefon spadl do vody nebo přihlášení selhalo (`:170–172`), přijde
znovu, vyplní totéž a dostane „účet už existuje“. **Účet ale nikdy vědomě
nezaložil**, takže si to vyloží jako cizí zásah nebo vlastní chybu. Proto
věta z E mluví o tom, že loď počká, a ne o zapomenutém účtu. A proto je
oprava D (loď nejdřív, nebo úklid) i oprava zážitku, nejen bezpečnosti.

## Podmínka

1. **Účet posádky nesmí vzniknout s kódem, který mezitím vyprší.** Kód se
   ověří a zamluví před poli účtu. Jinak stavíme generátor účtů bez lodi
   s pocitem viny k tomu.
2. **Žádná hláška nesmí být nepravdivá v žádné větvi** („vypršelo“, „výzva
   na úvodu“, „účet existuje“ bez mailu). Kde pravdu ještě neznáme (G 11),
   věta se nepíše.

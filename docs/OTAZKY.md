# Otázky k odpovězení (11. 12. 2026)

Soupis toho, co čeká na rozhodnutí — **po jedné otázce, na kterou se dá
odpovědět jednou větou**. U každé stojí, o čem to je v provozu, co se tím
odemkne, a kde to je, kdyby se na to chtělo kouknout. Doporučení je u každé
označené; když s ním souhlasíš, stačí říct číslo.

Fronta práce je [FRONTA.md](FRONTA.md). Tenhle soubor je jenom ta její část,
která nejde postavit bez odpovědi.

**Jak se to tu udržuje.** Odpovězená otázka odsud **zmizí** a odpověď se
zapíše do závěru toho konzilia, odkud přišla — jinak by vznikly dva zdroje
pravdy. Co se mezitím postavilo, odsud zmizí taky.

---

## Rychlé — jedna věta a jde se stavět

### 1. Čí telefon je v hlášce „ozvi se"?

Nový kapitán si přidá loď, systém ji nespáruje s ničím a musí mu říct, na
koho se obrátit. Dnes ta hláška nevznikne vůbec, protože není koho uvést.

- **(a) Rozhodčí ročníku** — Miloš. Je to on, kdo lodě do ročníku pouští.
  *Doporučuju.*
- (b) Pořadatel té regaty — ale u přihlášky do ročníku žádná regata ještě
  není.
- (c) Obecná adresa poháru — nikdo konkrétní, takže na ni nikdo neodpoví.

Komu se to ukáže: každému, kdo uvízne. **Co se odemkne:** fáze 3, tedy
lednová výzva.
Zdroj: `konzilium/vstup-kapitana/ZAVER.md`.

### 2. „Obvykle do X dnů" — jaké číslo?

U čekající přihlášky má stát, jak dlouho se čeká na schválení. Bez čísla
tam bude věta bez slibu („ozveme se"), což je horší než nic: kapitán neví,
jestli má čekat den nebo tři týdny.

- **(a) Do 3 dnů** — *doporučuju*, pokud to chceš slíbit.
- (b) Žádné číslo, jen „ozveme se".

**Co se odemkne:** text na přihlášce do ročníku.

### 3. Push o schválení přihlášky — dřív než mail?

Dnes se kapitán o schválení dozví mailem. Push by byl rychlejší, ale
znamená **svázat telefon s účtem**, což dnes schválně není
(`ucet.tsx:149`).

- **(a) Ne, zůstane mail** — *doporučuju*: je to jednorázová zpráva, na
  kterou nikdo nečeká na vodě.
- (b) Ano, push — pak se musí vázat zařízení na účet.

### 4. Push, když se změní první vyzývací znamení?

Regata se nepřesouvá, jen se posune začátek — třeba z 10:00 na 10:30.
Kapitáni, kteří už jedou, to dnes nezjistí.

- **(a) Ano, jen přihlášeným lodím té regaty** — *doporučuju*, je to
  doporučení konzilia.
- (b) Ne.

Text by byl: „První vyzývací znamení v 10:30 místo 10:00."
Zdroj: `konzilium/rozhodci-2/ZAVER.md`.

### 5. Vodoznak loga u převzaté novinky bez fotky

Převzatá novinka, která nemá vlastní obrázek, dnes ukazuje logo poháru jako
vodoznak. **Tys to 29. 10. výslovně chtěl**, konzilium nad revizí webu ho
chce pryč — podle něj vypadá jako značka pod cizím obsahem.

- (a) Nechat, jak sis to vyžádal.
- (b) Pryč.

Ukážu screenshot, pokud se chceš podívat, než odpovíš.
Zdroj: `nahled-prevzateho.tsx`, `konzilium/revize-webu/ZAVER.md:444`.

### 6. Strop pošty 30 zpráv za hodinu

Co se nad strop nevejde, dnes **tiše zmizí** — nikdo se nedozví, že mail
neodešel. Při lednové výzvě může přijít víc přihlášek za hodinu než 30.

- **(a) Strop nechat, přidat frontu před poštou a ve správě ukázat počet
  zahozených** — *doporučuju*, je to doporučení konzilia.
- (b) Strop zvednout.

**Co se odemkne:** klid u lednové výzvy.

---

## Potřebují, abys to viděl

### 7. Co má tabule ukazovat mezi startem a prvním dojezdem?

Tabule v klubovně dnes mezi startovní procedurou a prvním dojezdem
**nechá viset to předchozí**. Plátno podob má `Konec`, `Pauza`,
`Po-dojeti`, `Rank`, `Zavod-mapa` a `Zavod-bez-poloh` — podobu `start`
nemá, takže se nemá co kreslit a nikdo neví, co tam chybí.

Nabídnu tři podoby jako obrázky (pole na mapě · startovní listina ·
velké hodiny a kdo velí) a vybereš. Dokud nevybereš, tabule tu mezeru má.
Zdroj: `konzilium/rezie-tabule/ZAVER.md`.

### 8. Má tabule mezi koly ukázat, co se mění v celkovém pořadí?

Dnešní regata zamíchá pořadím seriálu a na tabuli to není. Otázka je,
jestli to lidi v klubovně chtějí vidět **během** dne, nebo je to rozptýlení
od toho, co se zrovna jede.

Taky ukážu obrazem, protože tady rozhoduje dojem, ne popis.

### 9. Pět věcí na webu, které posoudí jedině oko

Konzilium je našlo, ale v kódu se nepoznají: závoj pod textem na fotce
úvodu (má být aspoň 50 % černé), popisky na panelech počasí o 1–2 px
větší, poloha výřezu zvlášť pro každou fotku a dvě drobné vady.

Pošlu je jako jeden obrázek s očíslovanými místy; řekneš ano/ne u každého.
Zdroj: `konzilium/revize-webu/ZAVER.md:407`, `:421`, `:627`.

---

## Zprávy a pokyny — tady jsi se právem ptal, co je co

Ptal jsi se, jakou „tabulku zpráv" myslím. Jsou to **tři různé věci**,
které se dnes jmenují podobně, a to je ta nejasnost:

| Co to je | Kde to žije dnes | Kdo to vidí |
|---|---|---|
| **Vývěska regaty** (`ZpravaRegaty`) — *„rozprava bude v 9:00 u klubovny"* | postavené, tabule a infopanel | kdo se podívá na tabuli |
| **Pokyn komise** (`UkonZaJizdy`) — *„změna úseku, vlajka C"* | postavené, appka posádky je kreslí | posádka na vodě |
| **Tabulka zpráv** z konzilia — co odchází do telefonů | **jen tabulka v dokumentu**, v kódu žádný text zprávy není | kapitáni s appkou |

### 10. K čemu pokyn visí — k rozjížďce, nebo ke dni?

Rozhodl jsi, že pokyn je potřeba a posádka ho musí vidět v appce. Jenže
dnešní pokyny (změna úseku, chybějící značka) patří **k jedné rozjížďce**,
kdežto vlajka Y (vesty povinné) a zákaz spinakrů platí **na celý den**.

- **(a) Pokyn dostane rozsah: rozjížďka, nebo den** — *doporučuju*. Komise
  vybere, odkdy to platí, a po dojezdu rozjížďky pokyn na den nezmizí.
- (b) Všechno zůstane u rozjížďky — pak se zákaz spinakrů musí vyhlásit
  u každé rozjížďky zvlášť a mezi nimi neplatí.

**Co se odemkne:** vlajka Y a zákaz spinakrů v appce.

### 11. Které z těchhle zpráv doopravdy chceš posílat do telefonů?

Tohle je ta „tabulka zpráv" — v kódu dnes neexistuje jediný z těch textů.
Řekni, co z toho posílat, a postaví se to jako jedno místo, kde ty texty
žijí (ne roztroušeně po kódu).

| Událost | Text, jak ho navrhlo konzilium | Posílat? |
|---|---|---|
| odklad s časem | „1. rozjížďka odložena, nový start 11:30." | |
| odklad bez času | „1. rozjížďka odložena. Nový čas na vodě a v appce." | |
| dnes už se nejede | „Dnes už nestartujeme: nedostatek větru. Jedeme do přístavu." | |
| zrušená rozjížďka | „1. rozjížďka zrušena: {důvod}." | |
| všeobecné odvolání | „Všeobecné odvolání. Nový start 11:08." | |
| zkrácení dráhy | „Zkráceno u Návětrné 1 — tam je cíl." | |
| uznání výsledků | „Výsledky uznané, počítají se do poháru." | |
| nová verze směrnice | „Platí směrnice verze 3: {co se mění}. Verze 2 neplatí." | |
| zrušená regata | „Regata {název} se nekoná: {důvod}." | |
| přesunutá regata | „Regata {název} se přesouvá na {datum}: {důvod}." | **ano** (rozhodnuto) |
| vlajka Y, zákaz spinakrů | pokyn komise | **ano** (rozhodnuto) |
| první vyzývací znamení | „První vyzývací znamení v 10:30 místo 10:00." | otázka 4 |

Stačí u řádků napsat ano/ne; kde je ne, zpráva neodejde a nikde se
neslibuje.

---

## Velké věci — tady je rozhodnutí o rozsahu, ne o detailu

### 12. Jde web ven s ostrými daty, a pod jakou adresou?

Dnes je venku ukázkový ročník. Dokud ho nikdo nešíří, nic nehoří; jakmile
se adresa někde objeví, je první krok `noindex` na ukázkových datech, aby
se vyhledávačům nepodstrčil vymyšlený ročník jako skutečný.

- (a) Zatím ne, nic se nemění (stav z 5. 12.).
- (b) Ano, do lednové výzvy — pak řekni adresu a postaví se úklid.

**Souvisí s tím úklid produkce:** pruh *Ukázková data*, zkušební lodě
„ZKOUŠKA — smazat" a „test3", a Jarní vítr, který v prosinci tvrdí
*„Právě se jede 4. rozjížďka"*. To **není otázka** — udělám to, jen
potřebuju tvoje ano k mazání zkušebních dat na produkci.

### 13. Zveřejnit ročník 2027 ještě před lednovou výzvou?

Výzva pozve lidi na web. Když tam ročník 2027 nebude, přijdou na ročník
2026 a nebudou mít kam kliknout; když tam bude, musí snést, že většina
termínů je ještě nejistá.

- **(a) Ano, i s nejistými termíny** — *doporučuju*, protože výzva bez
  cíle nemá kam vést.
- (b) Ne, až budou termíny.

**Co se odemkne:** celá fáze 3 (lednová výzva).

### 14. Protesty — zbytek, nebo konec?

Rozhodnuté je, že protestní komise se nestaví, protože pohár není pod
svazem. Postavený je protestní limit podle ZPJ 60.3(b) a cesta komise
(zrušení s důvodem, odložení, důkaz z trasy). **Nepostavené jsou tři věci
z R13:** protest vytlačené lodi, náprava podle 61.4(c) a zproštění viny
podle 43.1(a).

V provozu to znamená: loď, kterou někdo vytlačil, dnes nemá v systému
jak to říct — řeší se to u stolu a do systému se zapíše až výsledek.

- **(a) Nechat u stolu** — *doporučuju* pro první sezónu. Při velikosti
  startovního pole je papír rychlejší než formulář.
- (b) Postavit to.

### 15. Vypsání závodu jako plný dokument?

Osnova vypsání stojí a dva body si aplikace dosadí sama. Aby to byl
dokument, o kterém mluví ZPJ, musí Miloš vydat dva body a někdo vést místo
konání.

- **(a) Zůstane, jak je** — *doporučuju*, dokud to nikdo nevyžaduje.
- (b) Dotáhnout do plného dokumentu — pak to potřebuje Miloše.

### 16. Sedm věcí, které chtějí nový model dat

Revize webu je vyřadila, protože to není jiná obrazovka, ale **změna
modelu** — tedy migrace a práce na dny, ne na hodiny:

záznam „kdo to udělal" u stavů a publikací · verze fotek papíru místo
přepisu · mazání přihlášky v jedné transakci · zpráva „výsledky stáhnuty
k opravě" · rozprava v modelu a na stránce regaty · náhradní termín regaty
a automat, který ji zavírá.

Z nich má provozní váhu **záznam „kdo to udělal"**: dnes se u stavu
nedozvíš, kdo ho změnil, takže při sporu („kdo loď vyloučil?") není
doklad.

- **(a) Vzít jen záznam „kdo to udělal", zbytek odložit** — *doporučuju*.
- (b) Nechat všech sedm ležet.
- (c) Vzít všechno.

### 17. Posádka na regatu — souhlas s pořadím stavby?

Konzilium navrhlo pořadí kroků (bod 9) a čeká se, jestli s ním souhlasíš.
Krok 2 je jediný nepostavený.

Ukážu to jako pořadí s jednou větou u každého kroku, ať se dá zastavit
jednotlivý krok, ne jen celek.

### 18. Fáze 4 vstupu kapitána — stavět v tomhle pořadí?

Historie podle ročníku → převod lodí mezi kapitány → přejmenování lodi.
Je to **změna modelu s migrací**, takže na to platí totéž co na 16.

- **(a) Odložit za lednovou výzvu** — *doporučuju*.
- (b) Stavět teď.

---

## Nejsou to otázky — někdo to musí vzít do ruky

Tohle nerozhoduješ, ale dokud se to neudělá, nikdo neví, jestli to, co je
postavené, funguje.

- **Zkouška stavitele trati, 23 bodů.** Tři týdny stavby nikdo nedržel
  v ruce. **Začíná instalací balíčku z interního testu Play** — po dnešním
  sloučení appkové dávky se posunul otisk, takže stará appka v telefonu už
  aktualizace po síti nedostane.
- **Sezení se skutečným pořadatelem.** Ze 37 scénářů nikdo neodjel ani
  jeden s pořadatelem, který není ty.
- **Tabule na skutečné televizi.** Celá je nasazená, ale viděl ji jen
  prohlížeč. Čtení ze čtyř metrů a barvy na cizí televizi posoudí jedině
  oko u obrazovky. Ultrawide 3440 × 820, kvůli kterému se celá přepisovala
  na `--tv`, změřený není.
- **Tracking z telefonu.** Nasazený 24. 10., z telefonu neověřený.

---

## Co se 11. 12. rozhodlo a odsud zmizelo

- **Jméno poháru** se zatím nerozhoduje; domluvíš s Milošem sám. Krok 6
  (openGraph, nápis, věta pro cizího) tím stojí vědomě.
- **Doba doručení pushe se měřit nebude.** Podmínka je „dojde", ne „za jak
  dlouho": pokyn musí být v appce, jak si ji posádka vyzvedne.
- **Přeložený termín i mailem — ano**, kapitánům lodí, kterých se to týká.
- **iPhone se zatím nezprovozňuje**, možná po zimě.
- **Nic se nezveřejňuje navenek**; testuje se v Play (Miloš, Filip na
  Androidu, případně ochotní závodníci). Veřejný záznam v Play ani APK na
  `/appka` tedy ve frontě nejsou.
- **Pilulky „mimo hru"** — plná šedá, schváleno obrazem.
- **R38** se rozšířil: pořadatel pomocníky spravuje oběma směry u své
  regaty, na přepínači z 21. 11.
- **Pruh stavu lodi** je od dneška pod hodinami a věta říká úkon.
- **Technické věci** (zrušený krok `Deploy`, chybějící log běhu) si držím
  sám; nehromadí se.

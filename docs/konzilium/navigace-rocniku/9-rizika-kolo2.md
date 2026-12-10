# 9-rizika — kolo 2

Bez prohlížeče, doloženo kódem. Na mocku nestojím, jeho vady mě neoslabují.

## Kde ustupuju

**D, tvar seznamu lodí: ustupuji ve prospěch 7-psycholog, 1-ergonomie a 2-design.**
Jeden řádek na loď s úkony v detailu zmenší riziko víc než moje patka na
kartě. 34× „Deaktivovat…" na 7,4 displeje (`prihlasky/page.tsx:96–100`,
měřili 1 a 7) je přesně to místo, kde se klepne o řádek vedle. Patka se
přestěhuje **do detailu lodi**
jako jeho poslední oddíl: vyndat z poháru, odebrat vazbu a přeřadit
kategorii, všechno přes `DruheKlepnuti`. Deaktivace a aktivace zůstanou
u stavů přihlášky, protože jsou vratné. Na řádku čekající lodi smí být
plné „Schválit" (2-design, bod 6). Schválení je běžná práce fronty a dá se
vrátit deaktivací.

**A, termín a údaje: ustupuji 1-ergonomii a 2-designu,** ale jen pro
neodjetou regatu, kde smí úprava ležet sbaleně na řádku v Regatách. Hranice
podle stavu je v bodě „Nové" 1. Body uznané regaty zamyká server sám
(`KalendarSprava.cs:422–434`).

## Kde držím

**A, kroky stavu: jedno místo pro každý úkon. Držím proti variantě, která
nechá kroky na řádku i v okně.** Dnes je „Odjeto" na kartě Kalendáře
(`kalendar/page.tsx:550–566`) **a zároveň** v patě okna regaty
(`stav-regaty.tsx:110–124`, `sVpred`). Jedno místo pro každý úkon:

| Úkon | Jediné místo | Kdo (server) |
|---|---|---|
| založit regatu / akci | Regaty, sbalené „Nová regata" nad seznamem, jen při `smiZalozit` | rozhodčí |
| upravit termín a údaje, neodjetá | Regaty, sbalené `<details id="termin-…">` na řádku | rozhodčí (`smiUpravit`) |
| upravit termín a údaje, odjetá nebo zrušená | pata okna regaty, „Stav regaty" | rozhodčí |
| potvrdit termín | Regaty, krok vpřed na řádku | rozhodčí |
| vypsat | dlaždice *Vypsání závodu* (5-jachting) | pořadatel té regaty |
| odjeto | poslední krok *Dne regaty* (5-jachting) | pořadatel té regaty |
| zrušit, kroky zpět, skrýt regatu | pata okna, „Stav regaty" (dnes už tam) | rozhodčí / správce |

Nový důvod pro *Odjeto* v Dni regaty: jakmile má regata rozjížďky
v poháru, zpátky se nevrátí (`Kalendar.cs:135–139`). Den regaty je
jediné místo, kde je zároveň vidět, že dojezdy jsou zapsané. Pata „Stav
regaty" tím ztratí kroky vpřed a ponese, co o ní říká `AGENTS.md`:
„kroky zpět, zrušení a skrytí". U *Vypsat* platí podmínka: zveřejnění
dokumentu a stav `Vypsany` zůstanou na serveru dvě volání se dvěma
kontrolami práv. Sloučit je smí obrazovka, endpoint ne.

**E, zveřejnění ročníku: držím patku tabu Regaty a druhé klepnutí. Držím
proti 3-ux („nahoru do Regat").** Nový důvod: pruh míchá informaci
s úkonem. Věta „Ročník je skrytý" vysvětluje prázdný web
(`kalendar/page.tsx:159–161`) a patří nahoru, tlačítko s největším
dosahem ve správě ne. Návrh: nahoře věta jen u skrytého ročníku, s odkazem
`#rocnik`, obě tlačítka v patce. „Pustit ročník ven" dostane
`DruheKlepnuti` (`nebezpecne={false}`), skrytí ho už má (`:189`).

**E, komunitní akce: se 3-ux a 5-jachting** do vlastního sbaleného oddílu
pod regatami. Kroky akce zůstanou na její kartě v `StavRegaty`, okno nemá
(`kalendar/page.tsx:590–600`). Riziko: akce dnes drží pole `zpet=akce`
(`kalendar/akce.ts:37–38`). Pokud se po přesunu ztratí, založení akce
se tiše uloží jako **regata poháru** (`druh: tab(formular) === "akce" ?
"Akce" : "Pohar"`, `akce.ts:74`). Tím se do poháru dostane závod, který
tam nepatří. Jméno oddílu nechávám 4-jazyku.

## Kde jsme se shodli

- Shody 1–6 z KOLO2.md podepisuji beze změny.
- **G, „aktuální = neuznaná"** sedí na zámek serveru: za uznáním server
  zamyká body (`KalendarSprava.cs:432`) a opravu rozjížděk pustí až po
  „Vzít uznání zpět…" (`uznani.tsx:98–128`). Nahoře bude, co se smí měnit.
- **5-jachting (bod 4) a 6-byznys (bod 4) nejsou ve sporu.** Druhé
  klepnutí u opravy uzavřené regaty už existuje („Vzít uznání zpět…"),
  novou bránu tedy stavět netřeba. Stačí ji při úklidu neoslabit.
- 2-design, bod 3: na řádku lodi žádná červená, ta až uvnitř druhého
  klepnutí. 1-ergonomie, bod 6: odkazy na `/regaty#termin-{regata}`.
  Kotva musí přežít i návrat po zápisu (`kalendar/akce.ts:120–124`).

## Nové, co vylezlo z cizích posudků

**1. Úprava termínu odjeté regaty pošle push celému ročníku a nikdo to
nevidí.** `Kalendar.JdeOPresun` (`Kalendar.cs:309–310`) platí pro každý stav
kromě `Planovany`, tedy i pro **odjetou a uznanou** regatu.
`KalendarSprava.cs:440–459` pak zařadí upozornění všem, kdo sledují ročník:
„Termín se mění z … na …". Navíc zapomene konec dne (`:466–467`). Server
termín u uznané pustí, protože body nemění (`:423`). Dnes ten formulář
visí na **každé** kartě Kalendáře včetně odjetých, s holým „Uložit" bez
věty následku. Kdo opraví překlep v datu loňské regaty, rozešle
telefonům zprávu o přesunu závodu, který se už jel, a ten push se vzít
zpátky nedá. Úprava odjeté regaty proto nesmí ležet na řádku. Návrh:
(a) upravovat ji jen v patě okna (tabulka A); (b) při změně data
u neplánované regaty formulář řekne „Pošle upozornění všem, kdo ročník
sledují". Jestli má server přesun u `Odjety` hlásit vůbec, je otázka na
Filipa a vada mimo navigaci.

**2. Detail lodi dnes vidí jen správce, deaktivaci dělá i rozhodčí.**
Detail `?lod=` je za 403 pro každého mimo správce
(`KapitanstviEndpoints.cs:81`), kdežto deaktivaci, vrácení a jméno
pouští server i rozhodčímu a pořadateli ročníku
(`PrihlaskyRocnikuEndpoints.cs:62–65`). Pokud se detail postaví z dnešního
detailu lodí, **rozhodčí přijde o deaktivaci**. Je to shoda 4 o úroveň
hlouběji. Detail proto musí stát na API přihlášek, kapitáni jsou přídavek.

**3. Kotva (D, otázka na 1): patří do první etapy, i do „jen přejmenovat".**
`lode/akce.ts:17–23` vrací `?lod=` bez `#`, takže hláška o odmítnutí
(„Posledního kapitána API odebrat nenechá") leží tři displeje pod místem,
kde člověk stojí. To je tiché selhání, ne pohodlí.

**4. Otázka 6-byznysu:** skrýt správcovskou část podle role **stačí**,
protože server kontroluje každý zápis sám. Musí ale platit dvě věci:
403 kapitánství neshodí stránku a detail stojí na API přihlášek. Pak je
to varianta za 6 h, ne za 15.

## Podmínka

**O každém tlačítku na sloučených obrazovkách rozhoduje pole z odpovědi
API** (`mozneStavy`, `smiUpravit`, `smiPublikovat`, `smiZalozit`,
`moznosti`, `smiVyndat`), **ne výpočet z rolí ve webu.** A 403 jednoho
zdroje schová jen jeho oddíl, ne stránku. `regaty/page.tsx:135–136` počítá
práva přes `smi()`: na větu „na kom to je" to stačí, na tlačítko ne.
Jinak se při prvním rozjetí pravidel objeví úkon, který API odmítne,
nebo zmizí úkon, který ta role má.

# 3-ux — kolo 2

Bez prohlížeče, jen kód. V kole 1 jsem cookie nastavoval před každým
během sám, jistotu, že ji nikdo nepřepsal, nemám. Pruh 195 px a regaty
od 434 px se shodují s 1-ergonomií i 2-design.

## Kde ustupuju

**B — `/vysledky` přesměrovat na *Regaty*, ne na *Co teď*.** Ustupuju
1-ergonomii a 7-psychologovi; nový důvod je v kódu *Co teď*.

Napřed odpověď na otázku 6-byznysu: **ano, pořadatel celého ročníku vidí
v *Co teď* rozjížďky k revizi.** `web/app/sprava/[serie]/page.tsx:238–239`
pustí úkol „Opravit vrácené výsledky" každému, kdo má
`smi(Organizator, serie, zavod)`, a pověření na ročník pokrývá každou
zastávku (`co-smim.ts`, `smi`). Data mu server vydá
(`VysledkyEndpoints.cs:1081–1090`: `celyRocnik`). Revize mu tedy nezmizí.

Fronta v *Co teď* ale neumí všechno, co Zápis výsledků pořadateli dával:
- „Zapsat dojezdy" vzniká jen u regaty ve stavu `Vypsany` s datem od dneška
  a jen u **první** takové (`page.tsx:271–274`, `[0]`). Po klepnutí na
  *Odjeto* úkol zmizí, i když výsledky ještě nejsou dopsané. Druhá regata
  téhož víkendu úkol nedostane vůbec.
- „Uznat výsledky" (otevřený zápis, `kPodpisu`) vidí jen rozhodčí
  (`page.tsx:300–301`). Pořadatel, který dopisuje odjetou regatu, nemá
  v *Co teď* nic.
- Když nic nečeká, stojí tam „Teď nic nečeká" (`page.tsx:449–455`). Kdo
  přišel ze záložky „Zápis výsledků" opravit regatu, dostane prázdno.

*Regaty* s aktuálními nahoře (shoda 2) obsahují vše z fronty i to, kam
fronta nevidí. Přesměrování má vést tam, kde cíl leží vždycky.

## Kde držím

**A — jedno místo pro každý úkon. Dělicí čára je role ze
`Kalendar.KdoSmi`, ne vzhled karty.** Rozhodují 1, 2 a 9 proti 5 a 6.

| Úkon | Kdo smí (server) | Jediné místo |
|---|---|---|
| založit regatu, akci | rozhodčí (`KalendarEndpoints.cs:111`) | *Regaty*, sbalené „Nová regata" nahoře, jen se `smiZalozit` |
| upravit termín a údaje | rozhodčí (`:133`) | *Regaty*, sbalené `<details>` na řádku |
| potvrdit termín | rozhodčí (`KdoSmi` → `Rozhodci`) | *Regaty*, krok vpřed na řádku |
| vypsat | pořadatel té regaty (`KdoSmi` → `Organizator`) | okno regaty, dlaždice *Vypsání závodu* (5) |
| odjeto | pořadatel té regaty | okno regaty, pata „Stav regaty" (případně poslední krok Dne, 5) |
| zrušit | rozhodčí | okno regaty, pata „Stav regaty" za druhým klepnutím (dnes) |
| zveřejnit / skrýt regatu | správce (`:190`) | okno regaty, pata „Stav regaty" (dnes) |

Proč takhle: **pořadatel jedné regaty do seznamu nechodí** (ZAVER 12. 11.
ho posílá rovnou do okna), takže jeho úkony bydlí v okně. Práce rozhodčího
nad celým kalendářem (předsezóna, přesuny) bydlí v seznamu.

**Dnes je jeden úkon na dvou místech už teď.** `PataRegaty` má `sVpred`
(`stav-regaty.tsx:202`), takže „Potvrdit termín" i „Vypsat" nabízí Kalendář
na kartě i okno regaty v patě každé dlaždice. Podle téhle tabulky ubude
z paty „Potvrdit termín" a z řádku v *Regatách* „Vypsat" a „Odjeto".
Odpovídá to 9-rizikům, bod 4: kroky pořadatele nejsou jedním klepnutím
na sousední kartě.

Cena pro 1-ergonomii: *Odjeto* stojí 3 klepnutí místo 2. Server ale
regatu zavře sám po dvou dnech (`uzavrenoAutomatemV`,
`kalendar/page.tsx:510–516`), *Odjeto* je spíš oprava zapomnění.

**E — akce pod regatami, zveřejnění ročníku v patce. Skrytý ročník se
ale ohlásí nahoře.**
- Akce: **oddíl „Komunitní akce" v *Regatách* pod regatami**, ne podtab.
  Podtab je druhá úroveň navigace uvnitř tabu, tedy krok navíc. Akce nemají
  okno regaty (`kalendar/page.tsx:494`), takže jejich kroky i úprava
  zůstanou na kartě akce (`StavRegaty`, ř. 590–600). Sbalený, s počtem.
  Jméno tabu ať potvrdí 4-jazyk.
- Ročník: **oba úkony (pustit ven, skrýt) do patky *Regat*, oba za druhým
  klepnutím**, jak chce 9. Ve stavu *skrytý* ale musí nahoře zůstat jedna
  věta „Ročník je skrytý, web ho neukazuje" s odkazem do patky. Proč:
  Filip 23. 9. hledal, proč je web prázdný (`kalendar/page.tsx:157–160`);
  patka pod devíti řádky by tu diagnózu schovala. Věta pro každého,
  tlačítka jen správci (`smiPublikovat`).

**G — držím moderátorovu definici s jednou výjimkou.** Aktuální =
neuznaná a nezrušená. Výjimka: **odjetá regata bez jediné rozjížďky jde
dolů**. Uznat ji nejde nikdy: podmínka „Žádná rozjížďka nemá loď v cíli"
(`Uznani.cs:253`) se nesplní, takže by regata, kde nefoukalo, visela
nahoře celý rok.

Přebije-li Filip definici na „dnešní nebo nejbližší": odjetá neuznaná
spadne dolů a uznání musí připomínat *Co teď* (rozhodčímu umí, pořadateli
ne, viz B); druhá regata téhož víkendu bude dole.

## Kde jsme se shodli

- 9-rizika 1: akce se vracejí na nové adresy a staré přesměrují s celým
  dotazem. Bez toho odmítnutý zápis skončí bez hlášky, a to je slib naprázdno.
- 7-psycholog 5: sloučený seznam lodí má jedno počítadlo. 9-rizika 2: tlačítka v *Regatách* počítá API (`mozneStavy`, `smiUpravit`),
  ne `smi()` ve webu. `regaty/page.tsx:135–136` je vzor, který se na úkony
  přenést nesmí.
- 1-ergonomie 6 a 4-jazyk 2: odkazy „v kalendáři" přepsat na kotvu cíle,
  ne nechat na přesměrování.
- 9-rizika, dobře 4: oprava uznané regaty je zamčená
  „Vzít uznání zpět" s důvodem. Krok navíc u výjimky už existuje,
  nový nestavět (6).

## Nové, co vylezlo z cizích posudků

1. **Sloučené *Regaty* potřebují obě API, jinak aktuální regatu nepoznají.**
   `ZastavkaVysledkyDto` (`VysledkySprava.cs:116–125`), ze kterého čtou
   dnešní *Regaty*, nemá o uznání ani slovo. `VysledkyUznanoV` nese jen řádek
   kalendáře (`KalendarEndpoints.cs:249`). Definice G se proto bez
   kalendářového API spočítat nedá. To je druhý důvod pro můj bod 5
   z kola 1: výpadek jednoho zdroje ukázat v řádku, ne celou stránkou.
2. **Prázdný stav horní části chybí všem návrhům.** Starý ročník (vše
   uznané) i nový v listopadu (nic založeno) dají prázdnou horní část nad
   sbaleným oddílem. Návrh: „Žádná regata nečeká" a pod tím rovnou „Nová
   regata" (se `smiZalozit`), nebo „regaty zakládá rozhodčí".
3. **Proti 2-design 1:** úpravu termínu odjeté regaty nedávat do paty okna.
   Na řádku ve sbaleném oddílu je schovaná dost; druhé místo je zdvojení.

## Podmínka

Žádný úkon na dvou místech a žádný bez cesty. Tabulku z A projít po pěti
rolích proti `KalendarEndpoints` a `PrihlaskyRocnikuEndpoints` a zkouškou
ve `web/testy/` hlídat, že `polozkyRocniku` nedá žádné roli tab, který API
odmítne, a že každý úkon z tabulky má roli s cestou k němu.

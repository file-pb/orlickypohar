# 5-jachting — kolo 2

Prohlížeč jsem nepoužil a nic jsem neměřil, takže nemám co vztahovat ke
cookie. Podklady jsou kód a pravidla.

**Oprava vlastního kola 1.** Psal jsem, že stav `Vypsany` se přepíná jen
v Kalendáři. To neplatí. `PataRegaty` (`stav-regaty.tsx:180–205`, `sVpred`)
nabízí kroky vpřed pod každou dlaždicí okna regaty, včetně *Vypsání závodu*
(`vypsani/[zavod]/page.tsx:176`, tlačítko „Vypsat závod" z `kroky-regaty.ts:29`).
Zdvojení tedy je **Kalendář × pata okna regaty**, ne „jen Kalendář". Závěr
se tím nemění, jen zlevňuje (6-byznys a 3-ux to viděli správně).

## Kde ustupuju

- **C, 4-jazykovi: *Lodě ročníku*, krátce *Lodě*.** Ptal se, jestli se
  v oboru říká „v poháru" i lodím, které na schválení teprve čekají.
  Neříká. V seriálech ČSJ se do pořadí zpravidla počítá, kdo jel, a stav
  „čeká na schválení do seriálu" praxe skoro nezná. „V poháru" je tam
  vždy loď, která boduje. Nadpis nad čekajícími, vrácenými a deaktivovanými
  by tedy lhal i podle oboru. Obor dostane slovo tam, kde je pravdivé:
  **oddíly uvnitř** „V poháru (34)", „Čeká na schválení do poháru",
  „Vráceno k doplnění", „Vyndané z poháru". Tím zároveň odpadá otázka
  moderátora, jak pojmenovat oddíl čekajících pod nadpisem *Lodě v poháru*.
- **E, 4-jazykovi: akce jako podtab, ne sbalený oddíl.** V kole 1 jsem chtěl
  oddíl pod regatami. Podtab *Pohár · Komunitní akce* už existuje
  (`kalendar/page.tsx:136–145`) a nese i vlastní založení „Nová akce"
  (`:219`). Přestěhovat ho je levnější než stavět oddíl a akce se nepletou
  se závody. Jméno podtabu „Regaty poháru" od 4-jazyka sedí: v oboru jsou
  regaty poháru závody seriálu a akce mezi ně nikdo nepočítá.

## Kde držím

### A. Jedno místo pro každý úkon (proti 1-ergonomii a 2-designovi, kteří chtějí krok vpřed na řádku Regat)

Nový důvod: úkony se dělí podle toho, **kdy a nad čím se v oboru dělají**,
ne podle toho, kde je to blíž palcem.

| Úkon | Jedno místo | Proč tak v oboru |
|---|---|---|
| založit regatu, akci | *Regaty*, hlava seznamu | kalendář se skládá v předsezóně nad celým rokem |
| upravit termín a údaje | *Regaty*, sbalené u řádku, **jen neodjeté** | termín je věc kalendáře; termín odjeté regaty je fakt, ne úkon |
| potvrdit termín | *Regaty*, u řádku | rozhodčí potvrzuje termíny v zimě hromadně, nad seznamem |
| vypsat | okno regaty, dlaždice *Vypsání závodu* | regata je vypsaná vydáním vypsání (89.2(a), Dodatek J) |
| odjeto | okno regaty, *Den regaty*, poslední krok | regatu uzavírá kancelář závodu večer, ne termínová listina |
| zrušit | okno regaty, oddíl *Stav regaty* | výjimka s větou následku, už tam je (`stav-regaty.tsx:128–176`) |

Z toho plyne: pata okna regaty **přestane nabízet „Potvrdit termín"**
(`kroky-regaty.ts:28`) a řádek Regat nenabízí „Vypsat" ani „Odjeto". Když
budou krok vpřed nabízet obě místa, vznikne přesně zdvojení, kvůli kterému
konzilium vzniklo. Cenu proti ergonomii přiznávám: 1-ergonomie naměřil
*Odjeto* z Kalendáře za 2 klepnutí. Odjeto se ale dělá jednou za regatu, na
konci dne, kdy pořadatel v okně regaty už stojí: Den regaty je jeho obrazovka
celý den. Krok navíc tam nevzniká.

### G. Aktuální = všechny neuznané; držím s jednou výjimkou

Definice odpovídá praxi: regata „žije", dokud nejsou konečné výsledky
(předběžné → protestní lhůta → konečné). Odjetá a neuznaná regata patří
nahoře, protože kancelář ještě není zavřená. V předsezóně bude nahoře
všech osm regat. To je v pořádku, protože tehdy je práce kalendářová, nad
celým rokem.

**Výjimka:** regata odjetá **bez jediné platné rozjížďky** (bezvětří, silný
vítr, všechny rozjížďky přerušené závodní komisí podle pravidla 32) se
nikdy „neuzná", protože není co. Na Orlíku je to běžné, ne okrajové. Podle
pracovní definice by zůstala nahoře navždy. Proto: odjetá regata bez
rozjížďky jde dolů spolu s uznanými. **Přebije-li to Filip** definicí
„dnešní nebo nejbližší", musí odjetá a neuznaná regata zůstat aspoň
úkolem v *Co teď*, jinak rozhodčímu zmizí uznání z dohledu.

## Kde jsme se shodli

- Shody 1–6 moderátora podepisuju beze změny.
- **9-rizika, bod 6:** „Pustit ročník ven" do patky *Regat*, s druhým
  klepnutím. V oboru je to jednorázový úkon předsezóny (vydání kalendáře),
  na denní obrazovce nemá být nahoře. Tím je za mě E rozhodnuté:
  **akce = podtab *Komunitní akce* v Regatách, zveřejnění ročníku = patka
  Regat.**
- **2-design, bod 1:** úprava odjeté regaty jen v patě okna regaty. Sedí
  s mým řádkem „jen neodjeté" v tabulce A.
- **3-ux, scénáře:** pět tabů, oprava uzavřené regaty přes sbalené
  „Odjeté" → okno → *Rozjížďky*.

## Odpovědi na otázky z kola 1

- **1-ergonomie (z telefonu, nebo u stolu?):** oprava po uznání, ať jde
  o chybu v bodování nebo o rozhodnutí žádosti o nápravu, se v praxi dělá
  u stolu, často dny po regatě, ne na vodě ani na molu. Hluboká cesta
  nikomu neublíží.
- **7-psycholog („regata", nebo „výsledky"?):** rozhodčí myslí regatou:
  „výsledky Jarního větru". Úkol v *Co teď* pojmenovaný regatou stačí,
  vlastní jméno fronty netřeba.
- **9-rizika (kdo vyndává loď z poháru):** v oboru ten, kdo seriál vypisuje
  a řídí, tedy rozhodčí ročníku. Pořadatel jedné regaty nikdy. Pořadatel
  celého ročníku smí, jak mu server dovolí (`VSTUP-LODI.md`, bod 2 kroků
  API). Druhé klepnutí ano. Omezit to jen na správce by bylo užší než
  praxe.

## Nové, co vylezlo z cizích posudků

1. **Popis stavu `Vypsany` neodpovídá praxi.** „Vypsání a plachetní
   směrnice jsou venku" (`kroky-regaty.ts:29`, stejně `PLAN.md:259`).
   Plachetní směrnice se v praxi často vydávají až při prezenci a vypsání
   jen uvádí, kdy budou k dispozici. Regata je vypsaná samotným vypsáním.
   Když popis podmiňuje stav směrnicemi, pořadatel buď klepne „Vypsat"
   s nepravdou, nebo čeká a nepustí přihlášky. Návrh: popis „Vypsání závodu
   je venku, lodě se mohou přihlašovat." Je to oprava textu, žádný krok
   nepřibude.
2. **Zrušení regaty v modelu dává rozhodčí** (`PLAN.md:261`). V oboru ho
   vyhlašuje pořadatel (vyhlašující orgán), rozhodčí ho zapisuje do
   seriálu. Pro navigaci to nic nemění, protože *Stav regaty* v okně je
   jedno místo pro oba. Zapisuju to jen pro Filipa jako otevřenou věc.

## Podmínka

**Kroky stavu se nesmějí rozdělit na dvě místa.** „Vypsat" a „Odjeto" jen
v okně regaty, „Potvrdit termín" jen v *Regatách*. Když řádek Regat
převezme z Kalendáře kroky vpřed a pata okna regaty si je ponechá, sloučení
jedno zdvojení odstraní a nové založí.

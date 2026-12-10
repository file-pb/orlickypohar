# 5-jachting — kolo 1

Měřítko: Závodní pravidla jachtingu 2025–2028 (překlad ČSJ) a praxe
pořadatelů a správců seriálů. Obrazovku jsem neměřil, žádný nález není
o rozvržení. Zvyk, ne pravidlo, je tak označený.

Kdy kdo co hledá (zvyk praxe):
| Kdy | Kdo | Co hledá a pod jakým slovem |
|---|---|---|
| předsezóna (listopad–duben) | správce seriálu, rozhodčí | **kalendář**: termíny, potvrzení, přesun, zrušení |
| předsezóna, výzva v lednu | rozhodčí, správce | **lodě poháru**: kdo se hlásí do seriálu, kdo je schválený |
| týdny před regatou | pořadatel | **vypsání závodu**, pak **plachetní směrnice** |
| den regaty | pořadatel u stolu | **přihlášky** a **prezence**, startovné |
| den regaty a večer | závodní kancelář, rozhodčí | cíl, **předběžné výsledky** na vývěsce, protesty |
| po regatě | rozhodčí | **konečné výsledky** té regaty, pak **průběžné pořadí** seriálu |

Přehled přes celý ročník chtějí jen kalendář a lodě poháru. Zbytek se dělá
u jedné, **aktuální** regaty: tak to během kola řekl zadavatel a tak pracuje
kancelář závodu, která po závodě končí.

## Co je dobře

1. **„Přihlášky" jen u regaty.** V pravidlech i ve vypsáních je přihláška
   vždy přihláška **na závod** (pravidlo 76.1: vyhlašující orgán smí
   „odmítnout nebo zrušit přihlášku lodi"; Dodatek J ukládá uvést ve vypsání
   způsob a lhůtu přihlášek). Moderátorův návrh nechat slovo jen v okně
   regaty odpovídá oboru přesně.
2. **Spojit Přihlášky ročníku s Loďmi a kapitány.** Pro správce seriálu je to
   jeden záznam: loď, kategorie, kdo za ni odpovídá (pravidlo 46 váže
   odpovědnou osobu k lodi). Stejně to má Manage2Sail: profil lodi
   s posádkou na jednom místě, přihláška na regatu na jiném.
3. **Okno regaty má řadu Vypsání → P. směrnice → Z. trať → Přihlášky.**
   Je to pořadí oficiálních dokumentů, jak je pořadatel vydává
   (pravidla 89.2(a), 90.2, Dodatek J) a jak je Miloš 27. 10. vyjmenoval
   (`co-smim.ts:479–484`). Tohle se při slučování nesmí rozbít.
4. **Kalendář jako slovo patří veřejnosti.** Závodník hledá „kalendář",
   na webu ho má (`ZAVER.md:173`). Ve správě je to předsezónní práce na
   seznamu regat, ne samostatná agenda. Zrušit tab ve správě oboru neublíží.
5. **Den regaty má krok „prezence"** (`den.tsx:193`, `testy/den-regaty`).
   Prezence je v praxi druhá polovina přihlášky na regatu (přihlášen →
   na místě, zaplaceno). Je správně u regaty a správně jako krok dne.

## Co je špatně

### 1. „Vypsat regatu" v Kalendáři je tentýž úkon jako vydat vypsání závodu, jen na jiném místě

- **Nález** — Stav `Vypsany` se přepíná v Kalendáři ročníku
  (`co-smim.ts:258–264`: „Vypsat svou regatu a nahlásit, že se odjela"),
  kdežto dokument *Vypsání závodu* se vyplňuje v dlaždici okna regaty
  (`co-smim.ts:488–506`). `PLAN.md:259` definuje `Vypsany` jako „vypsání
  závodu a plachetní směrnice".
- **Proč to vadí** — V oboru „vypsat závod" **znamená** vydat vypsání. Jiný
  úkon to není (89.2(a): vyhlašující orgán vypsání vydá; tím je závod
  vypsaný). Dvě místa pro jednu věc umožňují regatu „vypsanou" bez dokumentu,
  nebo dokument bez stavu. Podle toho druhého se přitom smí přihlašovat
  (`PLAN.md:7191`, `ZAVER.md:415`). A pořadatel jedné regaty, kterého
  rozhodnutí z 18. 11. posílá rovnou do okna regaty, se ke Kalendáři
  nedostane (`ZAVER.md:347–362`).
- **Návrh** — Úkon *vypsat* přesunout do dlaždice *Vypsání závodu*: zveřejnit
  dokument = regata je vypsaná. Tím zároveň padá podmínka z 18. 11. Nepřibude
  obrazovka, ubude jedno místo.

### 2. „Odjeto" nepatří do kalendáře, ale na konec dne regaty

- **Nález** — *Odjety* hlásí pořadatel v Kalendáři ročníku (`co-smim.ts:261`).
- **Proč to vadí** — V praxi regata skončí na vodě a kancelář ji uzavírá
  vyvěšením výsledků. Nikdo se kvůli tomu nevrací do termínové listiny ročníku.
  Pořadatel večer stojí v okně své regaty (Den regaty, konec dne), ne
  v kalendáři.
- **Návrh** — *Odjeto* dát jako poslední krok Dne regaty v okně regaty.
  V seznamu regat ročníku ho nechat jen rozhodčímu jako opravu.

### 3. Tab „Zápis výsledků" nemá v oboru protějšek; jeho obsah už je v „Co teď"

- **Nález** — Pro rozhodčího popisuje *Co teď* „Které regaty čekají na uznání
  a co je zapsané a není venku" (`co-smim.ts:219–220`) a *Zápis výsledků*
  „Uznat výsledky regat, zapsat rozhodnutí protestu, opravit zápis"
  (`co-smim.ts:283–286`). Ta druhá tři slovesa se ale dělají v okně regaty
  (*Rozjížďky*). Tab ročníku je jen rozcestník regata → rozjížďky.
- **Proč to vadí** — Výsledky, protesty i uznání se v praxi dělají **vždy
  u jedné regaty**: předběžné výsledky, protestní lhůta, konečné výsledky
  na oficiální vývěsce té regaty. Napříč ročníkem se díváme jen na **průběžné
  pořadí seriálu**, a to tenhle tab neukazuje. V kole 12. 11. jsem jméno
  *Zápis výsledků* hájil já. **Změnilo se to**, že od té doby vzniklo *Co teď*
  s frontou rozhodčího, takže tab dnes dělá totéž podruhé.
- **Návrh** — Tab zrušit, adresu `/sprava/{ročník}/vysledky` přesměrovat na
  *Co teď*. Fronta „čeká na uznání / vráceno k revizi" zůstane tam, ale jen
  pro **aktuální** regatu. Odkaz z ní vede rovnou na *Rozjížďky* té regaty.

### 4. Oprava výsledku uzavřené regaty je v oboru výjimka a nesmí ležet vedle běžné práce

- **Nález** — Dnešní *Zápis výsledků* nabízí rozhodčímu „opravit zápis"
  (`co-smim.ts:285`) jako rovnocenný úkon k uznání, a to v seznamu přes
  všechny regaty ročníku (`vysledky/page.tsx`).
- **Proč to vadí** — Po vyvěšení konečných výsledků a uplynutí protestní
  lhůty jsou výsledky v praxi uzavřené. Pravidla dovolují měnit je už jen
  výjimečně: znovuprojednání (pravidlo 66) má krátkou lhůtu, oprava chyby
  v bodování jde jen úzkou cestou. Zadavatel to řekl stejně: zásah je
  nestandardní a nemá být „na ráně". Seznam, kde stojí minulé regaty se
  stejným úkonem jako ta dnešní, svádí ke změně listiny, podle které se
  už rozdaly ceny a body do poháru.
- **Návrh** — Uzavřená regata v *Co teď* není. Oprava vede jedinou cestou,
  přes řádek té regaty v seznamu regat → okno regaty → *Rozjížďky*, a tam
  ji kryje druhé klepnutí s větou následku („změní konečné výsledky
  a body v poháru"). Žádný nový krok, jen vědomě delší cesta.

### 5. Kalendář nese i akce, které nejsou regaty

- **Nález** — Kalendář má přepínač regaty / akce (`kalendar/page.tsx:219`,
  `:240`, „Nová akce", komunitní akce).
- **Proč to vadí** — Brigáda, spouštění lodí nebo grilování v klubu do
  kalendáře klubu patří, ale **závodem nejsou**: nemají vypsání ani
  výsledky a do poháru se nepočítají. Když tab, který je převezme, ponese
  jméno *Regaty*, nemají v něm akce kde být a správce je nebude hledat.
- **Návrh** — Akce převzít do seznamu regat jako oddělený oddíl pod regatami,
  se svým nadpisem. Jméno tabu ať posoudí 4-jazyk s vědomím, že pod ním
  nejsou jen závody.

### 6. Seznam lodí poháru ve správě a „Lodě ročníku" na webu

- **Nález** — h1 *Lodě ročníku* má správa (`lode/page.tsx:70`) i veřejný tab
  (`ZAVER.md:173`). Slovník kapitána přitom zakazuje „do ročníku"
  (`testy/slovnik.test.ts:117–122`) a VSTUP-LODI mluví o lodi
  „schválené v poháru".
- **Proč to vadí** — Správce i kapitán v oboru mluví o **lodích v poháru**,
  případně o „účastnících seriálu". *Ročník* je slovo pro rok a pro pořadí,
  ne pro to, jestli loď smí bodovat. Sloučený tab je místo, kde se rozhoduje
  právě tohle.
- **Návrh** — Sloučený tab pojmenovat podle toho, co se v něm rozhoduje, tedy
  „loď v poháru". Konečné znění je na 4-jazyku.

## Co bych potřeboval vědět

- **Filip:** Platí, že regata je vypsaná ve chvíli, kdy je vyvěšené vypsání
  závodu? Jestli ano, stav `Vypsany` bez dokumentu nemá existovat
  (nález 1). Jestli ne, potřebuju vědět, co jiného „vypsat" u vás znamená.
- **Filip / Miloš:** Zrušení regaty v praxi vyhlašuje pořadatel
  (vyhlašující orgán), dnes je to ale stav rozhodčího (`PLAN.md:261`).
  Je to záměr, tedy že rozhodčí zapisuje do seriálu, co pořadatel ohlásil?
- **3-ux:** Dostane pořadatel jedné regaty v okně regaty vše, co dnes smí v Kalendáři?
- **9-rizika:** Zveřejnit ročník a skrýt ho z webu (`kalendar/page.tsx:179–191`)
  jsou úkony správce soutěže nad celým seznamem. Mají v *Regatách* zůstat
  vedle běžných úkonů u řádku, nebo patří do paty seznamu?

## Čeho se nedotýkám

- Přesná jména tabů a h1 (4-jazyk). Dodávám jen, jak se tomu říká v oboru.
- Vizuál karet (2-design), práva a nevratné úkony (3-ux, 9-rizika).
- Pořadí a načasování prací (6-byznys).
- Průběžné pořadí seriálu ve správě (jediný výsledek napříč ročníkem).

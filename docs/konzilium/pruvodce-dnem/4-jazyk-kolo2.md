# 4-jazyk — kolo 2

## Kde ustupuju

- **S1 (c), tlačítko „Uzavřít den“ na konci: ustupuji 5-jachting.** V kole 1
  jsem chtěl poslední zastávku s úkonem *Uzavřít den*. 5-jachting ukázal, že
  rozhodčí končí den na vodě (*Jedeme do přístavu*) a okno zavře server sám
  po 90 min (`Uzavirani.cs`, Z3). Zastávka, kde se jen klepne na zavření,
  by byla krok navíc. Uznání je skutečný poslední úkon a jmenuje se svým
  slovem z karty, **Uznat výsledky**.
- **S1 (b), předěl do přístavu: ustupuji napůl 3-ux a 5-jachting.** Předěl
  na ose být má, ale **jako hranice mezi zastávkami, ne jako šestá
  zastávka**. *Na vodě* se odškrtne právě úkonem *Jedeme do přístavu*,
  takže předěl je okamžik, kdy se odškrtne, a nadepíše se doslovnou citací
  appky: **„Jedeme do přístavu“ 15:12 · Jan Novák · vrátit jde do 15:27**.
  Jméno *Do přístavu* jako zastávka by bylo stav pojmenovaný předložkovou
  vazbou. *Návrat a lhůta* jsou dvě věci v jednom jméně a mají 14 znaků
  (2-design chce ≤ 9).

## Kde držím

- **S1 — jedno slovo, jeden význam: „uzavřený den“ = hotový den.**
  Rozplétám to takhle:
  1. Slovo **uzavřít den** dostane jen Filipův význam: nic nevisí, jde se na
     pivo. V průvodci to **není tlačítko, ale stav** poslední zastávky:
     **„Den uzavřený · nic na tebe nečeká“** (7-psycholog má skoro stejnou
     větu).
  2. Zavření okna záznamu se v průvodci ukáže jako stav s časem: **„záznam
     poloh skončí 16:42“**. Kde ho pořadatel smí zavřít dřív (Lodě na vodě,
     pata), jmenuje se tlačítko **„Ukončit záznam poloh“**, ne „Uzavřít
     den“. Je to změna proti závěru Lodí živě, bod 12, a říkám ji rovnou.
  3. API `konec-dne` a `DuvodKonceDne` zůstávají v kódu. Na obrazovce je
     místo nich citace *Jedeme do přístavu*.
  4. Výsledek: čtyři „konce“ se zúží na tři slova se třemi významy. *Jedeme
     do přístavu* = konec na vodě, *záznam poloh skončí* = technika,
     *den uzavřený* = hotovo. *Odjeto* zmizí z rozhodčího cesty, protože ho
     na poslední den nastaví *Jedeme do přístavu* samo.
- **S1 (c) — poslední zastávka „Hotovo“, ne „Uznáno“ ani „Uzavření“.**
  „Uznáno“ neplatí pro 1. den vícedenní regaty, protože se uznává jednou na
  konci (5-jachting sám). Den 1 by tak skončil na zastávce, která se nikdy
  nerozsvítí. „Uzavření“ je dnes zavření okna. **Hotovo** platí pro každý
  den: v posledním obsahuje uznání, v ostatních lhůtu za ten den.
- **S1 (a) — Rozprava je zastávka, úkon v ní „Otevřít den“.** Námitka 3-ux,
  že zastávku nemá co rozsvítit, neplatí: rozsvítí ji otevření okna
  a pod ní stojí `otevrenoV` (2-design). Jméno zastávky je čas dne, ne
  událost, která musí proběhnout. Proto nepřijímám ani **„Rozprava
  proběhla“** (9-rizika): tvrdí, že se něco stalo, a data to nevědí.
  Podobně **„U počítače“** (3-ux, 7-psycholog) není fáze, ale místo.
  U počítače sedí rozhodčí i v Přípravě.
- **S7 — „Den regaty“, v pruhu úkonů „Den“.** Nikdo jiné jméno nenavrhl.
  Sedí k adrese okna regaty a k větě „Den uzavřený“ na konci.

Osa tedy zní: **Příprava · Rozprava · Na vodě · Výsledky · Hotovo**
(8 · 8 · 7 · 8 · 6 znaků). Předěl *„Jedeme do přístavu“* stojí mezi
*Na vodě* a *Výsledky*.

## Kde jsme se shodli

- **S2 — třetí cesta: v průvodci vždy jen jedno nevratné tlačítko, a to to,
  které je na řadě.** Po bodu výš zbývají dvě: *Otevřít den* a *Uznat
  výsledky*. Každé má jiné sloveso i předmět a nikdy nestojí vedle sebe.
  Ruka, která si zvykne na místo, tak čte pokaždé jiný nápis (7-psycholog,
  Lodě živě). Obavu 9-rizika to podle mě kryje. Úkon tím nedostane druhé
  místo, protože karty ho ukazují jen jako stav (3-ux).
- **S3 — věta následku otevření dne** (9-rizika, bod 1) má jmenovat všechny
  tři zámky slovy formuláře: **„Otevřít den: startovní listinu pak mění jen
  rozhodčí · posádky vidí jen sebe, ven nic · telefony začnou posílat
  polohu.“** Věta, která brání, má tvar brány uznání: **„Nejde: regata
  není vypsaná“**, **„Nejde: regata je 12.–13. 12., dnes je 9. 12.“**.
  Když bude vrácení (doporučení nechávám 9-rizika), sloveso je stejné jako
  v appce, **„Vrátit (do 8:55)“**, a pod ním věta, co se nevrátí.
- **S4 — z oboru jedna podmínka:** API vrací kód fáze, slovo dává web
  z jednoho místa (`den-regaty.ts`, jako `STAVY` v `lib/vysledky.ts`).
  Řádek „podle čeho“ má tvar **„podle: 2. rozjížďka běží od 11:04“**,
  prvním pádem za dvojtečkou, takže se nic nesklání.
- **S5 — věta prohlášení:** jedno prohlášení v druhém klepnutí. Tvar
  5-jachting, „Žádný protest ani žádost o nápravu neleží neprojednaná“,
  má dvojí zápor a shodu rodů uprostřed. Navrhuji tvar dlaždice
  **„Protesty a žádosti o nápravu: projednané, nebo žádné“**, k odškrtnutí,
  a jiným tvarem než dlaždice z dat (5-jachting). Zkrácení lhůty zvlášť,
  ve stejném kroku: **„Zkrátit lhůtu 17:12 → teď · důvod“** (9-rizika).
- **S6 — jedna osa dne a nad ní řádek „2. den ze 2“** (5-jachting). Osa
  regaty nad osou dne by na ose znamenala dvě různá „hotovo“. Na konci
  1. dne stojí **„1. den hotový · lhůta za 1. den do 19:40“**.

## Nové, co vylezlo z cizích posudků

- **Další sloveso pro konec**: 7-psycholog píše „Den ukončený z vody
  v 15:12“. To je pátý tvar konce. Ať průvodce místo něj cituje appku
  (předěl výš), jinak se slovník znovu rozjede.
- **Délka jmen**: 2-design počítá kroužek 71 px a nejvýš ~9 znaků. Návrhy
  *Návrat a lhůta* (14) a *U počítače* (10) neprojdou, *Do přístavu* (11)
  taky ne. Moje osa projde celá.
- **„Hotovo. Na zdraví.“** (1-ergonomie) a „Den je hotový“ (7-psycholog)
  stojí obě na slově hotovo. Poslední zastávka je tak tím slovem, které
  na konci dne volí všichni sami.
- **Odklad AP nad H** (5-jachting): podstav *Na vodě* pojmenovat stejně
  jako vlajku v appce, **„odloženo · AP nad H“**, kód vlajky nepřekládat.

## Podmínka

Bez toho, aby „uzavřít den“ znamenalo v průvodci jen hotový den a zavření
záznamu se jmenovalo jinak, za návrhem nestojím. Jinak průvodce v půli
odpoledne slíbí pivo.

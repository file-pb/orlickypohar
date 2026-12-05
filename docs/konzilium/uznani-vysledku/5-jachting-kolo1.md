# jachting a ČSJ — kolo 1

Číslování pravidel beru tak, jak ho používá kód (`Protesty.cs`: 60.3(b)).
Kde cituju jiné pravidlo zpaměti, píšu to; znění ZPJ 2025–2028 v českém
překladu je třeba ověřit, než se věta dostane na obrazovku.

## Co je dobře

1. **Jeden úkon za regatu odpovídá tomu, jak regata v praxi končí.**
   Protestní komise nejedná po rozjížďkách, jedná večer v klubovně nad celým
   dnem, a „výsledky po protestech" se vyvěšují jednou. Úkon mezi
   rozjížďkami, který pravidla nikde nepožadují, dnes aplikace vymýšlí navíc.
2. **Lhůta zůstává u dojezdu poslední lodi a uznání čeká na tu poslední.**
   Ať platí výchozí 60.3(b) (lhůta každé rozjížďky zvlášť), nebo obvyklá
   formule směrnic (od poslední rozjížďky dne), čekání na `MAX(DojezdV)` je
   v obou případech správné: když uplyne poslední lhůta, uplynuly i všechny
   dřívější. Nic se tím nezkracuje.
3. **„Předběžné výsledky" je přesně to, čím jsou.** Vyvěšená čísla před
   projednáním protestů jsou v praxi *předběžné* (provisional) a závodníci
   to slovo znají. Že do seriálu jdou až uznané, je správně: předběžné
   pořadí poháru by se večer měnilo podle verdiktů.
4. **Uzavření rozjížďky bez lhůty je čistší než dnešní podpis.** Zamyká
   záznam závodní komise o dojezdech, tedy podklad, nad kterým se protest
   projednává. To je úkon komise po dojetí; lhůta na něj nepatří.
5. **Uznání s autorem a časem** (bod 1). Čas vyvěšení výsledků je v pravidlech
   opěrný bod pro další lhůty (žádosti o nápravu kvůli chybě ve výsledcích,
   znovuotevření), takže se ukládat musí. Podpis ho dnes neukládá
   (`VysledkySprava.cs:255-256`, podle návrhu).

## Co je špatně

### 1. Vícedenní regata se dá uznat v sobotu večer
- **Nález** — podmínky bodu 1 hlídají jen rozjížďky, které v regatě
  existují. Nedělní rozjížďky ale v sobotu večer ještě nemusí být založené
  nebo jsou odložené koncem dne. Po sobotním „Jedeme do přístavu" a dvou
  hodinách tak podmínky sedí a regata jde uznat i se seriálem — o den dřív.
  Model přitom konec regaty zná: `Zavod.DatumKonce` (`Zavod.cs:333`)
  a `KonecDneRegataKonci` (`Zavod.cs:539`).
- **Proč to vadí** — do pořadí poháru vstoupí půlka regaty a v neděli se
  musí uznání rušit (bod 4 návrhu), s pushem a s „předběžnou" regatou mezi
  tím. V praxi se vícedenní regata uznává a vyhlašuje jednou, po posledním
  dni; po každém dni se vyvěšují jen výsledky dne, pořád předběžné.
- **Návrh** — přidat podmínku: uznat jde až v poslední den regaty
  (`DatumKonce ?? Datum`) nebo po konci dne s `KonecDneRegataKonci`.
  Žádné uznání po dnech — to by byl úkon navíc, který pravidla nechtějí.
  Odpověď na otázku 1: **až po posledním dni.**

### 2. Lhůta se počítá od dojezdu, ne od konce závodního dne
- **Nález** — obvyklá formule plachetních směrnic počítá lhůtu od dojezdu
  poslední lodi **v poslední rozjížďce dne, nebo od signálu „dnes se už
  nezávodí", podle toho, co je později**. Aplikace ten signál má —
  `Zavod.KonecDneV` (`Zavod.cs:527`) — a návrh ho do lhůty nepouští.
- **Proč to vadí** — když se poslední rozjížďka dojede v 15:00 a další se
  pak hodinu marně čeká na vítr, než padne „Jedeme do přístavu" v 16:30,
  aplikace pustí uznání v 17:00, zatímco podle směrnice běží lhůta do 18:30.
  Rozhodčí uzná výsledky, proti kterým se ještě smí protestovat.
- **Návrh** — lhůta regaty = `Protesty.Limit(max(MAX(DojezdV), KonecDneV))`
  a větu o tom (a o dvou hodinách) dát do vzoru plachetních směrnic poháru
  (řez `Smernice`), aby aplikace hlídala to, co je vyvěšené, ne vlastní
  výklad.

### 3. Oprava po uznání nesmí regatu shodit do „předběžné"
- **Nález** — bod 4: vrácení rozjížďky k revizi uznání zruší a regata je
  zase předběžná, případně mimo seriál.
- **Proč to vadí** — pravidla to tak nemají. Výsledky platí, dokud se
  nezmění; závodní komise chybu ve výsledcích ze svých záznamů opraví
  a vyvěsí opravené (90.3(c), zpaměti), protestní komise po znovuotevření
  vydá nové rozhodnutí. Mezitím nikdo neprohlásí regatu za neoficiální.
  Vyndat ji ze seriálu by znamenalo, že kvůli překlepu u jedné lodi
  zmizí body všem.
- **Návrh** — odpověď na otázku 3: **seriál počítá z naposled uznané
  podoby** a veřejně se regata označí „výsledky se opravují", ne
  „předběžné". Nové uznání po opravě **nečeká na novou protestní lhůtu**
  (viz nález 4).

### 4. Opravený dojezd by spustil lhůtu znovu
- **Nález** — lhůta regaty má být `MAX(DojezdV)` (bod 1). Při revizi po
  protestu nebo po zjištěné chybě se zápis přepisuje
  (`ZapisSprava.cs:362-366` zapisuje `DojezdV`). Dopsaná zapomenutá loď
  s pozdějším časem posune poslední dojezd — a lhůta poběží od rána znovu,
  i když regata skončila předevčírem.
- **Proč to vadí** — rozhodnutí protestu nebo oprava výsledku novou
  protestní lhůtu neotevírá (otevírá jen lhůtu pro znovuotevření a nápravu,
  a ty běží od vyvěšení rozhodnutí). Rozhodčí by po opravě nemohl znovu
  uznat a musel by lhůtu „zkracovat" s důvodem, který nedává smysl.
- **Návrh** — lhůtu regaty při prvním uznání **zafixovat** (uložit konec
  lhůty k regatě) a další uznání po opravě ji už nepočítat.

### 5. Zkrácení lhůty není v moci aplikace, ale směrnice
- **Nález** — návrh přebírá zkrácení „o patro výš" (bod 1). Dnes ho zapisuje
  rozhodčí s důvodem (`Protesty.ProcNejdeZkratit`).
- **Proč to vadí** — lhůta je to, co stojí ve vyvěšené směrnici. Změnit ji
  dodatečně jen ústně v klubovně je podle pravidel změna směrnice bez
  vyvěšení (90.2, zpaměti) a závodník, který chtěl protestovat v 17:50,
  přijde o právo. V praxi to „všichni jsou tu, nikdo neprotestuje" funguje
  jen tehdy, když to směrnice dovoluje.
- **Návrh** — zkrácení ponechat, ale do vzoru směrnic poháru dopsat větu,
  že lhůta končí dřív, když rozhodčí po dojetí všech lodí v klubovně oznámí,
  že protesty nejsou, a zapíše to. Aplikace pak hlídá vyvěšené pravidlo.

### 6. Regata bez rozhodčího: uznává ten, kdo u ní nebyl
- **Nález** — otázka 5: Izolepu a Vánoční startuje pořadatel, uznání má
  dodatečně dát Miloš z webu.
- **Proč to vadí** — uznání je doklad, o který se opírá protest (bod 1
  návrhu). Podle pravidel výsledky vyvěšuje závodní komise, která regatu
  vedla — tou byl pořadatel. Miloš by podepsal čísla, která neviděl, a na
  protest by neuměl odpovědět.
- **Návrh** — stačí to, ale jen s doložením: u uznání regaty bez rozhodčího
  povinný řádek „podle hlášení pořadatele …" (kdo vedl regatu), uložený
  v historii uznání. Nová role pro pořadatele kvůli dvěma regatám ne.

## K ostatním otázkám návrhu

- **Otázka 6 — předběžné ven automaticky.** Ano. Závodní komise vyvěšuje
  výsledky co nejdřív, ruční publikace po rozjížďce je úkon navíc. Čas
  vyvěšení se ale **ukládá**: od něj běží lhůty žádostí o nápravu kvůli
  chybě ve výsledcích, které si směrnice často vypisují.
- **Otázka 7 — zaškrtnutí „protesty vyřízené".** Ne jako zvláštní políčko —
  vždy zaškrtnuté políčko je šum. Totéž řekne samo tlačítko: „Protesty jsou
  vyřízené — uznat výsledky regaty". Výslovnou otázku na protesty nechávám
  na kolo 2, je to spor s UX a psychologem, ne s pravidly.
- **Otázka 2** je ergonomická; z pravidel jen tolik, že uzavření rozjížďky
  smí být součástí „Ukončit rozjížďku" — závodní komise po dojezdu poslední
  lodi záznam uzavírá tak jako tak.

## Co bych potřeboval vědět

- **Filip:** vypisuje pohár plachetní směrnice s vlastní protestní lhůtou,
  nebo platí výchozí 60.3(b)? Na tom stojí nálezy 2 a 5.
- **Filip:** vyhlašuje se na poslední regatě dne hned po protestech, tedy
  na čísla, proti kterým ještě běží lhůta pro znovuotevření? Pak uznání
  musí předcházet vyhlášení, ne obráceně.
- **rizika:** unese fixace lhůty (nález 4) import ročníku — má import nést
  i konec lhůty, nebo stačí „uznáno"?
- **jazyk:** „uznat" vedle „uzavřít rozjížďku" — v praxi se říká „oficiální
  výsledky" a „výsledky po protestech". Jak se to srovná s tím, co veřejně
  napíše tabule?

## Čeho se nedotýkám

Počet klepnutí v cílovce (ergonomie), vizuální odlišení předběžných čísel
(design), tok obrazovek a prázdné stavy (UX), slova na tlačítkách
a „třetí uzavření" (jazyk), tlak na rozhodčího v klubovně (psycholog),
souběh, transakce a otisk importu (rizika). Evidenci protestů jako celek
nezakládám — K2 platí.

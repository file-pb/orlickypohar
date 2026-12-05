# bezpečnost a rizika — kolo 1

## Co je dobře
- **Autor a čas uznání se ukládají** (`VysledkyUznanoV`, `UznalId`, historie).
  Dnes podpis nenechá stopu (`VysledkySprava.cs:255-256`). U úkonu, kterým se
  regata dostává do pořadí poháru, se pak dá zpětně zjistit, kdo co pustil.
- **Seriál jde za uznáním, ne za publikací.** Dnes stačí jedno klepnutí na
  publikaci, aby pořadím poháru pohnula i nepodepsaná čísla
  (`PoradiEndpoints.cs:98-111` čte jen `Publikovano`). Uznání tu díru zavírá.
- **Automat dál neuznává.** Robot po dvou dnech regatu jen zavře
  (`UzavreniRegat.cs:63-90`). Kdyby i uznával, hodiny na serveru by rozhodly
  za rozhodčího.
- **Jen aditivně, `StavVysledku` beze změny.** Starý JavaScript na telefonech
  dostane dál stejné hodnoty.
- **Push přes outbox v jedné transakci** se stavem (vzor `PublikujAsync`,
  `VysledkySprava.cs:349-380`). Buď se uloží „uznáno" i zpráva, nebo nic.

## Co je špatně

### 1. Zámek z návrhu nikoho nezastaví
- **Nález** — Bod 6 počítá s tím, že uznání zamkne regatu (`FOR UPDATE`).
  Jenže zápis zamyká **řádek rozjížďky** (`ZapisSprava.cs:281`), ne regatu.
  A přechod stavu (`PrepniStavAsync`, `VysledkySprava.cs:221-260`) nezamyká
  nic a transakci nemá. Na zámek regaty tak nikdo nečeká.
- **Proč to vadí** — Scénář: Miloš v klubovně klepne *Uznat*. Ve stejné
  vteřině správce nebo druhé přihlášení vrátí rozjížďku 3 k revizi. Obě
  transakce přečtou stav před tou druhou (READ COMMITTED) a obě projdou.
  Výsledek je uznaná regata s rozjížďkou v revizi. Přitom „revize zruší
  uznání" se nespustí, protože revize viděla regatu ještě neuznanou.
  V pořadí poháru pak visí čísla, která rozhodčí právě opravuje.
- **Návrh** — Každý úkon, který mění sadu regaty, nejdřív zamkne řádek
  `Zavody`, teprve potom řádky rozjížděk, a to ve stejném pořadí: uznání,
  zápis, přechod stavu, přepnutí `DoSerie`, publikace, zkrácení lhůty.
  Zrušení uznání se zapíše ve stejné transakci jako přechod, který ho
  vyvolal. Do `VysledkySpravaTests` přidat test se dvěma souběžnými
  požadavky, ne jen s porovnáním stavu.

### 2. Uznaná čísla se dají změnit, aniž by uznání padlo
- **Nález** — Návrh ruší uznání jen při vrácení rozjížďky k revizi (bod 4).
  Body uznané regaty ale mění i jiné úkony:
  - přepnutí `DoSerie` (po podpisu ho smí rozhodčí, `Workflow.cs:55-56`);
  - eliminace uzavřené rozjížďky (`Workflow.cs:108-110`);
  - stažení publikace (`PublikujAsync(false)`);
  - koeficient nebo posun regaty do seriálu;
  - deaktivace lodi v ročníku, která „přepočítá pořadí ostatním lodím"
    (`PrihlaskyRocnikuSprava.cs:81`).
- **Proč to vadí** — Uznání má být doklad, o který se opírá protest. Když se
  pod ním dají čísla přepsat bez záznamu, doklad lže, a nikdo to nepozná.
- **Návrh** — Do `Workflow` přidat jednu funkci, která řekne o každém úkonu
  nad uznanou regatou, jestli ho **odmítne s větou**, nebo **zruší uznání
  s důvodem**. Stažení publikace navrhuju odmítnout. Deaktivaci lodi zapsat
  jako vědomou výjimku (je ročníková a 2. 12. ji tak Filip chtěl), ale
  s řádkem v historii uznání.

### 3. Přechod stávajících regat může zapnout uznání všem, nebo nikomu
- **Nález** — Bod 6: „pro regaty z importu a z doby před přestavbou platí
  uznání jako výchozí". Výchozí hodnota sloupce by uznala i **každou nově
  založenou regatu** a celý mechanismus by se vypnul, aniž by co spadlo.
  Plošné doplnění by zase uznalo i regatu, která se právě jede (procesní
  děj u *Jarního větru* pouští ven nepodepsaná čísla, `ZavodEndpoints.cs:357-361`).
- **Proč to vadí** — V prvním případě nová pravidla neplatí nikde. V druhém
  vtrhnou do pořadí předběžná čísla. Ani jedno nic neohlásí.
- **Návrh** — Sloupec nechat nullable a bez výchozí hodnoty. Migrace doplní
  uznání jen tam, kam dnes sahá pořadí, tedy přesně podle podmínky
  `PoradiEndpoints.cs:98-111`. Seriál pak čte **uznáno A ZÁROVEŇ
  `Rozjizdka.Publikovano`**, nenahrazuje jedno druhým. Jinak by u starých
  regat vtrhly do pořadí i rozjížďky, které nikdo nepustil ven. Test:
  pořadí ročníku je před migrací i po ní stejné do posledního bodu
  (`SerieTests` nad sešitem rozhodčího a `PoradiTests`). Mimochodem: opis
  `KalendarSprava.VPoharu` (`:218-223`) dnes nekontroluje `Stav == Odjety`,
  takže se od originálu už liší. Při přepnutí je potřeba sjednotit obě místa.

### 4. Import tiše uzná regatu, kterou rozhodčí nechal předběžnou
- **Nález** — Kontrakt má výchozí `Potvrzeno` a `Publikovano = true`
  (`ImportKontrakt.cs:62-63`). Návrh k tomu přidává výchozí „uznáno". Otisk
  ročníku čte jen rozjížďky (`Prepis.cs:107-127`). `KolizeAsync` hlídá
  publikaci a revize, uznání ne.
- **Proč to vadí** — Scénář: Miloš zruší uznání kvůli pozdnímu protestu.
  Někdo pak nahraje starší soubor, ve kterém pole uznání vůbec není. Výchozí
  hodnota regatu znovu uzná, v režimu `bezpecny`, bez kolize.
- **Návrh** — Výchozí „uznáno" použít jen pro regatu, která v databázi ještě
  není. U existující regaty se stav uznání zachová. Změnit ho jde jen
  v režimu `oprava`, a kolize ji hlásí jako „uznalo by / zrušilo by uznání".
  Do otisku přidat `VysledkyUznanoV`.

### 5. Lhůta regaty má dvě díry, kudy se dá uznat bez čekání
- **Nález (a)** — Bez dojezdu se lhůta nepočítá a podpis „nečeká"
  (`Protesty.cs:101-104`). Regata zapsaná jen pořadím v cíli, bez časů,
  připouští i `PoradiVCili` bez `DojezdV` (`VysledkySprava.cs:403`). Taková
  regata má `MAX(DojezdV) = null` a uznat jde hned po dojetí.
- **Nález (b)** — Zkrácení platí, kdykoliv je dřív než výchozí limit
  (`Protesty.cs:71`). Když se lhůta přesune na regatu, sobotní zkrácení
  zkrátí i neděli, protože pozdější dojezd jen posune výchozí limit
  a zkrácení dál „zkracuje".
- **Proč to vadí** — V obou případech se uzná regata, u které lhůta na
  protest ještě běží. Na tom stojí K2 i ZPJ 60.3(b).
- **Návrh** — (a) Regata s počítanými rozjížďkami bez jediného dojezdu
  uznání odmítne, dokud rozhodčí lhůtu výslovně nezkrátí s důvodem.
  (b) Ke zkrácení uložit dojezd, nad kterým bylo vydané, a když se `MAX(DojezdV)`
  posune, zkrácení přestane platit. Do `MAX` brát jen rozjížďky, které se
  počítají (ne eliminované).

### 6. Push dvakrát a push nadvakrát
- **Nález** — Pokud uznání pustí rozjížďky ven přes `PublikujAsync`
  s `upozorneni`, odejde N zpráv „Výsledky N. rozjížďky jsou venku" a k nim
  zpráva o uznání (`VysledkySprava.cs:375-379`). Dvojité klepnutí
  na *Uznat* bez kontroly „už uznáno" pod zámkem pošle zprávu dvakrát.
  Uznání po opravě pošle „uznané" podruhé a o opravě neřekne nic.
- **Návrh** — V transakci uznání nastavit `Publikovano` přímo, bez
  upozornění. Zprávu zařadit jen při přechodu z neuznáno na uznáno, a to
  pod zámkem z bodu 1. Opakované uznání ať má text „Výsledky regaty X jsou
  po opravě znovu uznané".

### 7. Regata vypadlá z pořadí, o které nikdo neví (otázky 3 a 5)
- **Nález** — Po zrušení uznání, nebo u regaty bez rozhodčího (Izolepa,
  Vánoční), zůstane regata mimo pořadí, dokud ji někdo neuzná. Automat ji
  neuzná a upomínka není. Vyndaná regata navíc pohne škrty ostatních lodí,
  protože počet odjetých rozjížděk určuje, kolik se škrtá.
- **Proč to vadí** — Pořadí poháru se změní a nic neřekne proč. U Potvrzeno
  je chybějící upomínka v pořádku, protože to do pořadí nesahá. Uznání do
  něj sahá.
- **Návrh** — K otázce 3: **regatu z pořadí vyndat**. Snímek naposled
  uznané podoby by byla druhá kopie výsledků, tedy druhý zdroj pravdy, a ten
  se rozejde. Vyndat ale nikdy potichu: veřejné pořadí u ní ukáže „regata X
  se opravuje / čeká na uznání" a správa ročníku má pruh se seznamem
  neuznaných regat po lhůtě. Push to být nemusí. K otázce 5 platí totéž:
  stačí to jen s tímhle viditelným stavem.

### 8. Kontrola práv musí být na serveru, ne v obrazovce
- **Nález** — `Role.Rozhodci` pokrývá i správce (`Prava.cs:82`). Pomocník
  u cíle ani pořadatel ji nemají.
- **Návrh** — Uznání i jeho zrušení ověřovat
  `rozsahy.SmiAsync(new Pozadavek(Role.Rozhodci, serieId))` na endpointu,
  jako u `VysledkyEndpoints.cs:670`. Integrační test: pořadatel dostane 403,
  rozhodčí jiného ročníku taky.

## Co bych potřeboval vědět
- **Filip:** Smí uznat i správce? Kód to dnes dovolí (`Prava.cs:82`), O3 o tom
  mlčí. Když Miloš nepřijede, je to jediná cesta, jak dostat regatu do pořadí.
- **5-jachting:** U vícedenní regaty, smí se lhůta prvního dne uzavřít
  dřív, než se odjede druhý den? Na tom stojí bod 5b i otázka 1.
- **3-ux:** Co uvidí zapisovatel v cílovce, když je rozjížďka uzavřená
  a jeho poslední snímek server odmítne? Dnes to drží revize
  (`ZapisSprava.cs:293`), ale věta na obrazovce je pro uzavření nová.
- **7-psycholog:** Ukazovat ve veřejném pořadí „čeká na uznání", nebo to
  tlačí na rozhodčího víc, než je zdravé?

## Čeho se nedotýkám
- Počet klepnutí v cílovce a jestli je uzavření součást „Ukončit rozjížďku"
  (otázka 2). To patří ergonomii.
- Slova „uzavření" a „uznání" (otázka 4). To patří jazyku.
- Jak vizuálně odlišit předběžná čísla. To patří designu.
- Jestli evidovat protesty (otázka 7). Rámec K2 platí. Z pohledu rizik
  stačí zapsaný autor a čas uznání; zaškrtávátko „vyřízeno" nic neověří.

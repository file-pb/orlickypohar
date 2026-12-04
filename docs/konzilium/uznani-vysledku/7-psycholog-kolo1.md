# psycholog — kolo 1

## Co je dobře

1. **Jeden úkon tam, kde rozhodčí doopravdy rozhoduje.** Dnes se váha
   „tohle platí" rozkládá na N podpisů v nejhorší chvíli, mezi
   rozjížďkami, kdy má hlavu na vodě. Návrh ji soustředí do klubovny,
   kde je čas a lidi. Kognitivně správně: rozhodnutí patří tam, kde je
   pozornost volná, ne kde je nejvíc podnětů.
2. **Server řekne větou, proč to nejde** (vzor `Protesty.ProcNejdePodepsat`,
   `Protesty.cs:118-130`: „běží ještě 37 min, do 16:20"). Pod tlakem
   čekajících závodníků je odmítnutí s časem a důvodem něco, co rozhodčí
   může přečíst nahlas. Mění konflikt „rozhodčí nechce" na „pravidlo
   říká" — chrání ho to před lidmi v místnosti.
3. **Ukládá se kdo a kdy** (bod 1, dnes u podpisu ne,
   `VysledkySprava.cs:255-256`). Pro rozhodčího to není kontrola, ale
   ochrana: za týden může ukázat, že uznal po lhůtě a s jakým stavem.
   Bez dokladu stojí v hádce jeho paměť proti paměti závodníka.
4. **Předběžná čísla nehýbou seriálem** (bod 3). Lidi si předběžné pořadí
   poháru fotí a posílají; když se pak hne, vnímají to jako „přepsali mi
   body", ne jako opravu. Seriál jen z uznaného odstraňuje celou třídu
   zklamání, ne jeden případ.
5. **Jeden push „uznané" místo N pushů „venku"** (bod 1). Opakovaná
   zpráva stejného tvaru otupuje — po třetí „rozjížďka je venku" už
   nikdo nečte, která. Jedna zpráva s jinou větou nese i jinou váhu.

## Co je špatně

### 1. Šťastná cesta z Filipova popisu vede přes zrušení uzavření
- **Nález** — Filip popisuje: odjede se, *cestou se vyřeší protesty
  v klubovně*, pak se uzná. Rozhodnutí protestu (DSQ, RDG) se ale podle
  bodu 2 zapisuje jen „vrácením k revizi s důvodem a novým uzavřením".
  Ve správě to dnes znamená: „Zápis se vrátí tomu, kdo ho pořídil"
  (`web/app/sprava/[serie]/vysledky/[zavod]/page.tsx:700-702`), a přechod
  zpět na `Navrzeno` patří pořadateli (`Workflow.cs:108-116`). Protest
  v klubovně tedy není výjimka — je to **běžný den**, a každý je
  vyřízený jen přes úkon pojmenovaný jako vada („Co je špatně",
  `page.tsx:693`) a přes druhého člověka.
- **Proč to vadí** — rozhodčí v klubovně, s čekajícími lidmi, dělá
  rutinní věc obřadem pro chybu a čeká, až zápis opraví někdo jiný.
  Dva psychologické následky: (a) úkon vnímaný jako přiznání chyby se
  pod tlakem odkládá nebo obchází — nejsnáz zkrácením lhůty a uznáním
  bez zapsaného DSQ; (b) závislost na druhém člověku, který už může být
  u lodi, je přesně to, co v místnosti plné netrpělivých lidí vyvolává
  improvizaci.
- **Návrh** — zapsání rozhodnutí protestu jako vlastní úkon rozhodčího
  nad uzavřenou rozjížďkou před uznáním („Zapsat rozhodnutí protestu":
  loď, kód, věta), bez vracení zápisu a bez slova „špatně". Revize ať
  zůstane pro skutečnou chybu v zápisu z vody.

### 2. Zrušení uznání je vedlejší účinek, ne úkon
- **Nález** — bod 4: „vrácením rozjížďky k revizi se uznání regaty
  zruší". Rozhodčí dělá úkon nad **jednou rozjížďkou** a jako vedlejší
  efekt veřejně odvolá **celou regatu**.
- **Proč to vadí** — nejtěžší věc, kterou rozhodčí v celém toku udělá
  (veřejně vzít zpět „oficiální prohlášení"), by se stala, aniž by ji
  vědomě dělal. Z pohledu závodníků je odvolané uznání zásah do důvěry
  silnější než jakékoli předběžné číslo: „uznané" pak přestane znamenat
  „nezmění se". Druhá strana: rozhodčí, který jednou nechtěně odvolal
  regatu opravou překlepu, se příště opravě vyhne a nechá chybu viset.
- **Návrh** — „Zrušit uznání regaty" jako samostatný úkon nad regatou
  s povinným důvodem a druhým klepnutím (`web/app/sprava/druhe-klepnuti.tsx`,
  věta následku: „Regata X přestane být uznaná, výsledky budou znovu
  předběžné a z pořadí poháru…"); revize uznané rozjížďky bez něj nejde
  a server to řekne větou.

### 3. Lhůta regaty postaví rozhodčího proti místnosti
- **Nález** — lhůta od `MAX(DojezdV)` přes celou regatu (bod 1). Když se
  poslední rozjížďka dojede v 15:00 a protesty jsou vyřízené v 16:00,
  aplikace drží uznání do 17:00. Jediná cesta je zkrácení s důvodem.
  Kód sám o lhůtě říká, že nehlídá čistotu, jen čas: „Rozhodčí tím
  nedostane jistotu, dostane čas" (`Protesty.cs:101-102`).
- **Proč to vadí** — zkrácení se tím stane **normou**, ne výjimkou, a
  dělá se pod sociálním tlakem („tak to zkrať, ne?"). Úkon, který kód
  koncipuje jako výslovný pokyn s váhou, se odbude větou „všichni
  souhlasí". Dojem z popisu, ne měření — ale Filipova věta „pak jestli
  ještě někdo neprotestuje další" říká, že ve skutečnosti se čeká na
  lidi, ne na hodiny.
- **Návrh** — u uznání ukazovat lhůtu jako informaci a nabídnout
  zkrácení přímo ve stejném formuláři s předvyplněným důvodem
  „Protesty vyřízené, nikdo další se nehlásil (čas oznámení)"; důvod
  zůstává povinný a uložený, ale není to druhý úkon, za který se
  rozhodčí stydí.

### 4. Předběžné bez vysvětlení, co se může změnit
- **Nález** — bod 3 dává jen štítek „čísla se ještě mohou změnit".
  Dnešní tabule má totéž (`tabule/vysledky.tsx:139-147`). Appka stav
  výsledků nečte vůbec (`stavVysledku` je v `app/src` jen ve schématu
  a ukázce).
- **Proč to vadí** — obecné varování lidi po druhém vidění přestanou
  číst (habituace). Nedůvěra pak nevzniká z toho, že se číslo změnilo,
  ale z toho, že **nevěděli proč**. Závodník, který byl třetí
  a v uznaných je pátý kvůli DSQ, potřebuje vidět důvod, jinak to
  přisoudí aplikaci nebo rozhodčímu.
- **Návrh** — u uznané regaty ukazovat u lodi, které se pořadí proti
  předběžnému změnilo, krátkou poznámku původu („DSQ po protestu, 2. r.").
  Data pro ni dá úkon z nálezu 1.

### 5. Otázka 3 (seriál při opravě): vyndat regatu je horší
- **Nález** — návrh nechává otevřené, zda seriál při zrušeném uznání
  počítá z poslední uznané podoby, nebo regatu vyndá.
- **Proč to vadí** — vyndání znamená, že všem lodím na webu najednou
  zmizí body za celou regatu kvůli jedné opravě. Pro diváka to vypadá
  jako havárie, pro rozhodčího je to trest za poctivou opravu.
- **Návrh** — seriál drží poslední uznanou podobu se značkou „regata
  v opravě" u té regaty, dokud se znovu neuzná.

### 6. Váha jednoho úkonu bez okamžiku na nádech
- **Nález** — uznání v jedné transakci pustí ven vše, přepne regatu
  a pošle push (bod 1). Nevratné co do pushe.
- **Proč to vadí** — u úkonu s váhou celé regaty dělá chyba z rychlosti
  (špatná regata ze seznamu na telefonu, uznání o rozjížďku dřív) nejvíc
  škody, a bez krátké vratné chvíle ji rozhodčí bude opravovat veřejně,
  tedy přes nález 2.
- **Návrh** — potvrzovací krok (druhé klepnutí) ukáže souhrn, který
  rozhodčí může přečíst nahlas: název regaty, počet započtených
  rozjížděk, kolik zrušených, kdy uplynula lhůta. Bez zaškrtávátek.

### 7. Otázka 7 (zaškrtnutí „protesty vyřízené"): ne
- **Nález / Proč** — samotné zaškrtávátko bez obsahu je rituál, který se
  pod tlakem odklepne bez čtení; dává falešný pocit pojistky. Odpovědnost
  už nese uznání samo, se jménem a časem.
- **Návrh** — místo zaškrtnutí ať souhrn z nálezu 6 vypíše zapsaná
  rozhodnutí protestů (nález 1), nebo větu „Žádné rozhodnutí protestu
  nezapsáno". Prázdný seznam je silnější otázka než zaškrtávátko.

### 8. Otázka 5 (regata bez rozhodčího): uznává, co neviděl
- **Nález** — Miloš uzná dodatečně z webu regatu, kterou startoval
  pořadatel.
- **Proč to vadí** — podepisovat za něco, čemu člověk nebyl přítomen,
  vede buď k bezmyšlenkovitému odklepnutí, nebo k odkládání. Obojí
  je pro důvěru závodníků horší než jasné „uznal pořadatel".
- **Návrh** — souhrn uznání u takové regaty ukáže, kdo zápis pořídil
  a kdo ho uzavřel; veřejně stojí „uznal: <jméno>", aby bylo vidět,
  kdo za čísla ručí.

## Co bych potřeboval vědět

- **Jachting:** jak často se v praxi poháru po protestu mění pořadí —
  je nález 1 běžný den, nebo jednou za sezónu? A ohlašuje se konec
  protestů v klubovně nahlas (čas oznámení), aby se o něj dalo opřít
  zkrácení lhůty?
- **UX / rizika:** smí dnes rozhodčí sám zapsat do rozjížďky `KRevizi`,
  nebo opravdu jen pořadatel? Závisí na tom, jak těžký nález 1 je.
- **Filip:** má se po uznání někdy veřejně ukázat „uznání odvoláno",
  nebo stačí regatu tiše vrátit na předběžnou? Pro důvěru doporučuju
  viditelné odvolání s důvodem.
- **Design:** unese telefon na 390 pt u každé lodi poznámku původu změny
  (nález 4), aniž by se z výsledků stal seznam výjimek?

## Čeho se nedotýkám

- Otázka 1 (vícedenní regaty) a správnost ZPJ 60.3(b) — jachting.
- Otázka 2 (klepnutí v cílovce, počty úkonů na vodě) — ergonomie.
- Otázka 4 (jména „uzavření" a „uznání") — jazyk; jen poznámka, že
  slovo „revize" pro zápis rozhodnutí protestu nese význam chyby.
- Otázka 6 (automatická publikace předběžných) — ergonomie a UX.
- Souběh, import, otisk ročníku a výchozí uznání starých regat — rizika.
- Vizuální odlišení předběžných a uznaných — design.

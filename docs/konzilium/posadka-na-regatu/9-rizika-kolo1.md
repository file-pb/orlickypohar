# 9-rizika — kolo 1

Výchozí stav (ověřeno v kódu):
- Telefon drží **jediný** klíč k lodi: jeden slot (`app/src/lib/klic.ts`,
  `KLIC`), nové párování ho přepíše (`uplatni`).
- Klíč nese loď, ne člověka. `KlicLodi` má `LodId`, volné `Jmeno` a `VydalUcetId`
  (kdo ho vydal, ne kdo ho drží), `Klice/KlicLodi.cs` ř. 33–55. Server tedy
  **neví, kdo telefon drží**.
- Trasa padá za `klic.LodId`, natvrdo při založení (`Trasy/TrasySprava.cs`
  ř. 119–130). Okno se hledá přes účast **té lodi** ve stavu `Prihlasena`
  nebo `Potvrzena` (`Okna/OknaSprava.cs` ř. 191–202). Kde loď v běžícím okně
  přihlášená není, vrátí se `MimoOkno` a trasa nevznikne.
- Živá poloha lodi je nejčerstvější bod ze **všech** tras dané `LodId`
  (`Polohy/PolohySprava.cs` ř. 512–527, `GroupBy(LodId)` + `MaxBy(CasGps)`).

Odpověď na otázku zadání: **trasa dnes padá za loď posledního párování
telefonu**, bez ohledu na přihlášku, prezenci a na to, kde člověk sedí.

## Co je dobře

1. **Pravidlo 6 (žádná trvalá vazba hosta) zmenšuje plochu útoku.** Role
   `Posadka` dnes smí vydávat klíče k lodi (`Klice/KliceSprava.cs` ř. 59–63).
   Host, který jel jednou, tak natrvalo smí pouštět další telefony do cizí
   lodi a za každý z nich posílat její polohu. Bez trvalé vazby tohle právo
   zanikne samo.
2. **Pravidlo 2 (rozhoduje `Ucast`) míří na správný zdroj pravdy.** Účast už
   dnes hlídá rozhodčí a pořadatel a mají k ní pravidla přechodů
   (`Zavody/Prihlasky.cs` ř. 80–110, `RozhodlRozhodci`). Trvalá vazba
   a párování takovou kontrolu nemají.
3. **Pravidlo 5 (konflikt rozhodne člověk u prezence) je správně postavené
   jako zábrana s důvodem, ne jako tichý filtr.** Tichý filtr by vyrobil
   loď bez trasy a nikdo by nevěděl proč.
4. **Odpovědi klíčů neprozrazují nic** (`KliceSprava.cs` ř. 105–118, 138–149).
   Nový tok to zachová, jen když nepřidá odpověď „jsi zapsaný jinde“.

## Co je špatně

### 1. Dnes: telefon posílá za starou loď a poloha lodi pak skáče
- **Nález** — Kapitán A jede jako host na B a telefon s klíčem A si nechá.
  Loď A mezitím jede regatu s jinou posádkou (kapitán ji půjčil). Okno
  `ProLodAsync` pro A běží, takže kapitánův telefon na palubě B zakládá
  trasu za A (`TrasySprava.cs` ř. 119–130). `LodeAsync` pak bere pro A
  nejčerstvější bod ze dvou fyzicky různých lodí (`PolohySprava.cs` ř. 526).
- **Proč to vadí** — Na veřejné mapě i na tabuli A skáče mezi dvěma místy po
  minutě. Horší je, že **tentýž záznam slouží rozhodčímu k revizi protestu**
  (`PolohySprava.cs`, záznam pro pořadatele a rozhodčího). Trasa za A, kterou
  ve skutečnosti jela B, je tak chybný důkaz. Opravit to zpětně nejde,
  protože `Trasa.LodId` je zapsané při založení.
  Stejně dopadne i opačná cesta: host se na B spáruje a příště sedí zase na A,
  jenže v telefonu má klíč B.
- **Návrh** — Server odmítne založit trasu za loď, u které už v běžícím okně
  jiný telefon posílá body z místa vzdáleného víc než ~500 m. Odmítnutí se
  zapíše do přehledu klíčů pořadatele (`ProRegatuAsync`) jako „dva telefony,
  dvě místa“. Tohle se dá udělat hned a nečeká to na pravidla 1–6.

### 2. Pravidlo 4 se nad dnešním klíčem postavit nedá
- **Nález** — „Telefon posílá trasu za loď, u které je člověk zapsaný“
  předpokládá, že server zná člověka u telefonu. `KlicLodi` ho nezná
  (`KlicLodi.cs` ř. 47–55: jen `Jmeno` jako text). Klíč posádky vzniká
  schválně bez účtu (`app/src/lib/klic.ts`, hlavička: „od posádky chceme
  jen zdvojení zdrojů, ne registraci“).
- **Proč to vadí** — Přesměrovat trasu podle osoby by šlo jen přes klíč účtu
  (`KlicUctu`), tedy jen u lidí s účtem. Telefon člověka bez účtu by dál
  posílal za svou loď a selhání 1 by trvalo přesně u lidí, kterých je na
  molu nejvíc. Kdyby se stavba opřela o osobu, tracker by navíc začal
  sledovat **člověka**, a to je jiný zpracovatelský účel než „trasa patří
  lodi“ (`TrasyEndpoints.cs` ř. 10–13).
- **Návrh** — Trasa ať dál patří klíči lodi. Pravidlo 4 přepsat na
  **regatový klíč**: `KlicLodi` dostane volitelné `ZavodId`, kapitán lodi B
  nebo pořadatel u prezence ho vydá hostovi a platí jen pro tu regatu.
  Appka drží dva sloty a po dobu okna té regaty má regatový klíč přednost.
  Po regatě zanikne sám, takže stálý klíč A v telefonu zůstane a host
  se nemusí párovat zpátky.

### 3. Pravidlo 5 jde zneužít k zablokování soupeře
- **Nález** — Pravidlo 5 zastaví prezenci druhé lodi, když je na ní tentýž
  člověk. Otevřená otázka „kdo smí zapsat koho“ zatím připouští, že kapitán
  lodi B zapíše do své posádky kohokoli.
- **Proč to vadí** — Scénář: kapitán B zapíše do své posádky kapitána soupeřovy
  lodi C a projde prezencí dřív. Prezence C se pak zastaví „kvůli konfliktu“
  a pořadatel to ráno v klubovně rozplétá. Totéž funguje i bez zlého úmyslu,
  stačí překlep ve výběru osoby. Se „zapsanou osobou“ by se navíc
  přesměrovala i trasa (pravidlo 4), takže by si soupeř přivlastnil cizí
  telefon.
- **Návrh** — Osoba s účtem se do cizí posádky na regatu dostane jen tak, že to
  **sama potvrdí** (kódem nebo klepnutím v appce). Pořadatel u prezence smí
  zapsat jen osobu bez účtu. Konflikt prezenci nezastaví automaticky:
  pořadatel ho uvidí, rozhodne rozhodčí a z `Zaznamenej` zůstane stopa, kdo
  rozhodl.

### 4. Osoby bez účtu se slévají podle jména, takže pravidlo 5 bude hlásit jmenovce
- **Nález** — Kormidelník bez účtu se dohledává podle shody jména a příjmení:
  `o.Jmeno == jmeno && o.Prijmeni == prijmeni && o.UserId == null`
  (`Zavody/PrihlaskySprava.cs` ř. 470–472). Kdyby posádka podle pravidla 3
  převzala tenhle vzor, dva různí „Jan Novák“ na dvou lodích budou jedna
  `Osoba`.
- **Proč to vadí** — Pravidlo 5 pak zastaví prezenci kvůli dvěma lidem, kteří
  jsou ve skutečnosti různí. Ve výsledcích se navíc jejich starty sečtou
  jednomu člověku.
- **Návrh** — Členem posádky bez účtu je vždycky nová `Osoba` vázaná na tu
  jednu účast. Z kontroly pravidla 5 se vynechá. Pravidlo 1 se tím vynucuje
  jen u osob s účtem a posudek ať to přizná, místo aby předstíral úplnost.

### 5. Seznam osob v posádce jsou osobní údaje lidí, kteří nic nepodepsali
- **Nález** — Souhlas se sbírá jen od toho, kdo přihlášku podává
  (`PrihlaskySprava.cs` ř. 485–487, `SouhlasV`, `SouhlasVerze`). Dnešní
  `Ucast.Posadka` je volný text do 400 znaků, který nikdo strukturovaně
  nečte. Pravidlo 3 z něj dělá evidenci pojmenovaných osob a ve spojení
  s pravidlem 4 i jejich polohu.
- **Proč to vadí** — Vzniká vazba jméno + loď + trasa po minutách u lidí bez
  souhlasu a často bez účtu, tedy bez možnosti se odhlásit nebo smazat.
- **Návrh** — Jméno hosta bez účtu ať vidí jen pořadatel a rozhodčí té
  regaty, ven ne. Veřejně se ukáže jen loď a kormidelník, jako dnes.
  Po uzavření sezóny se jména anonymizují.

### 6. Pravidlo 4 mlčí o době před prezencí
- **Nález** — Tracking běží už ve stavu `Prihlasena` (`PolohySprava.cs`
  ř. 179–180, `OknaSprava.cs` `NaZavode`); pravidlo 4 mluví jen „po prezenci“.
- **Proč to vadí** — Mezi otevřením okna a prezencí se trasa dál řídí trvalým
  párováním, takže selhání 1 v tom úseku zůstává. Tohle je přesně čas
  přesunu na start, ze kterého se při sporu o procedurou čte nejvíc.
- **Návrh** — Dopsat: před prezencí posílá jen stálý klíč lodi, která je sama
  `Prihlasena`; regatový klíč (bod 2) platí od vydání.

### 7. Tiché selhání: telefon, který do okna nepatří, se nedozví proč
- **Nález** — Kapitán A je na B a jeho loď A na regatě není. Pak dostane
  `MimoOkno` (`TrasySprava.cs` ř. 86–88), tedy zprávu „loď není přihlášená“,
  ve které chybí, že sedí na jiné lodi. Loď B může zůstat bez jediného
  telefonu.
- **Proč to vadí** — B na mapě chybí, i když telefon na palubě je; pořadatel
  vidí jen „B bez klíčů“ (`ProRegatuAsync`).
- **Návrh** — Přehled klíčů pořadatele ukáže i telefony, které se v okně ozvaly
  (`HlasSeAsync`) a poslat nemohly; pořadatel hostovi vydá regatový klíč k B.

## Co bych potřeboval vědět

- **5-jachting**: Mění se posádka mezi rozjížďkami tak často, že regatový klíč
  musí jít vydat i na vodě, nebo stačí u prezence?
- **3-ux**: Vejde se potvrzení hostem (bod 3) do prezence bez čekání?
- **Filip**: Má záznam trasy dál sloužit jako podklad k protestu? Pokud ano,
  bod 1 je nutná podmínka, ne vylepšení.
- **Filip**: Platí dál, že posádka nemusí mít účet? Pak pravidlo 1 jen u účtů.
- **3-ux** (neověřeno): ukáže appka text `MimoOkno`, nebo selhání spolkne?
- **Filip** (dojem, neověřeno): klíče vydané členem posádky po odebrání jeho
  vazby nejspíš platí dál, klíč na vazbě vydavatele nevisí.

## Čeho se nedotýkám

Počet kroků (1-ergonomie), vzhled hosta a konfliktu (2-design), zda je „jeden
člověk, jedna loď“ praxí (5-jachting), důvěra a zátěž (7-psycholog), vkus a cena.

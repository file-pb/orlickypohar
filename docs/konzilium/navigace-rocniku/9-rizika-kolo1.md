# 9-rizika — kolo 1

Podklad je kód, ne obrazovka: nic z níže netvrdí, jak věc vypadá na 390 px.
Tvrdím, kdo co smí, co se dá vzít zpátky a kde se po přesunu něco tiše ztratí.

## Co je dobře

1. **Tlačítka stavu regaty počítá server, ne web.** Kalendář kreslí kroky
   z `zastavka.mozneStavy` (`kalendar/page.tsx:497`), které API filtruje podle
   role (`KalendarEndpoints.cs:222`, `Kalendar.KdoSmi`: `Vypsany`/`Odjety`
   pořadatel té regaty, zbytek rozhodčí), a `StavAsync` totéž kontroluje znovu
   (`:172`). Přesun karty jinam proto práva nerozbije, **pokud se přesune i se
   zdrojem dat** (viz špatně 2).
2. **Žádné sloučení neotvírá díru na serveru.** Každý zápis má vlastní
   kontrolu: publikace jen správce (`KalendarEndpoints.cs:190`), přihlášky
   ročníku rozhodčí nebo pořadatel celého ročníku (`PrihlaskyRocnikuEndpoints.cs:62–65`),
   kapitánství jen správce (`KapitanstviEndpoints.cs:81`). Nejhorší, co
   špatně složený tab udělá, je slib, který API odmítne 403 — ne úkon navíc.
3. **Nevratné úkony lodí už druhé klepnutí mají**: deaktivace, odmítnutí,
   vyndání z poháru (`prihlasky/page.tsx:96–100, 378, 421`), odebrání vazby
   (`lode/page.tsx:424`), skrytí ročníku (`kalendar/page.tsx:189`). Sloučení
   je smí jen přestěhovat, ne přepsat.
4. **Oprava uznané regaty je zamčená už dnes.** Uznaná regata se opraví až po
   „Vzít uznání zpět…" s povinným důvodem za druhým klepnutím
   (`vysledky/[zavod]/uznani.tsx:98–128`). To přesně odpovídá doplnění
   zadavatele „možné, ale ne na ráně" — a nesmí se to při úklidu oslabit.
5. **Zrušení regaty a skrytí na webu bydlí v oddílu „Stav regaty"** s větou
   následku nad tlačítkem (`stav-regaty.tsx:128–176`), odděleně od kroků
   vpřed. Tohle oddělení je ta správná šablona i pro sloučený tab.

## Co je špatně

### 1. Přesměrování po zápisu míří na staré adresy — chyba zmizí potichu
- **Nález** — všechny akce se po zápisu vracejí natvrdo na svůj tab:
  `kalendar/akce.ts:29–34` (`/kalendar?chyba=…&kde=…#termin-…`),
  `prihlasky/akce.ts:19–24` (`?chyba=…&p=…#p-…`), `lode/akce.ts:17–23`
  (`?lod=…&chyba=…`). Odkazů na tyto tři adresy je v `web/app` a `web/lib`
  dalších 31 souborů (8 / 12 / 11).
- **Proč to vadí** — když `/kalendar` jen přesměruje na `/regaty` a cestou
  zahodí dotaz, odmítnutý zápis („Odjetý závod zrušit nejde…", 403 „nemáš
  práva") skončí na obrazovce **bez hlášky** a se zavřeným formulářem
  (`kde=zalozeni` ho drží otevřený, `akce.ts:91`). Člověk odejde v domnění,
  že se uložilo. U deaktivace lodi zase zmizí kotva `#p-` a potvrzení
  „Loď je deaktivovaná" nikdo neuvidí.
- **Návrh** — v témže commitu, který tab ruší, přepsat cíle `redirect` ve
  všech třech `akce.ts` na novou adresu; staré adresy ať přesměrují
  **s celým dotazem**. Jako podmínka hotového: odmítnutý zápis na staré
  i nové adrese ukáže hlášku (zkouška v `web/testy/`).

### 2. Sloučené „Lodě v poháru" mají dvě různé brány a jedna nesmí shodit druhou
- **Nález** — přihlášky pouští rozhodčího i pořadatele celého ročníku,
  kapitánství jen správce. Stránka lodí při 403 vrací celou obrazovku
  „Kapitány lodí určuje správce" (`lode/page.tsx:115–120`).
- **Proč to vadí** — slepí-li se stránky tak, že se načtou oba zdroje a
  převezme se větev `nesmi` z lodí, **rozhodčí přijde o deaktivaci
  a schvalování** (funkce bez cesty, pravidlo 3 zadání). Opačná chyba:
  formuláře kapitána/role/kategorie se ukážou rozhodčímu a pořadateli
  podle `smi()` z webu → slib, který API odmítne.
- **Návrh** — přihlášky jsou páteř stránky a rozhodují o „nesmíš";
  oddíl kapitánství se kreslí **jen když** jeho čtení vrátí data, 403 z něj
  znamená „oddíl chybí", ne „stránka chybí". O tlačítcích ať rozhoduje
  odpověď API (jako `p.moznosti`, `p.smiVyndat`), ne výpočet z `udelena`
  — `regaty/page.tsx:135–136` dnes práva počítá ve webu a ten vzor se
  na úkony přenést nesmí.

### 3. Na jedné kartě lodi se potkají tři různé tvary potvrzení
- **Nález** — dnes jsou nevratné úkony lodě rozdělené do dvou tabů: vyndat
  z poháru („Vrátit to nejde", `prihlasky/page.tsx:421–428`), odebrat vazbu
  (e-mail ji nevrátí, `lode/page.tsx:424`), přeřadit kategorii přes
  zaškrtávátko `vim` (`lode/akce.ts:79–92`, jiný tvar než `DruheKlepnuti`)
  a deaktivace, která vratná je.
- **Proč to vadí** — po sloučení stojí správce nad jednou kartou, kde
  vratná deaktivace a nevratné vyndání leží vedle sebe a přeřazení
  (přepočte body **cizím** lodím) se potvrzuje třetím způsobem. Nejlevnější
  omyl je splést si „Deaktivovat" s „Vyndat".
- **Návrh** — na kartě lodi jedna patka „Co se nedá vrátit" na konci:
  vyndání, odebrání vazby a přeřazení kategorie, všechno přes
  `DruheKlepnuti` s předmětem; deaktivace zůstává u stavů přihlášky.

### 4. Krok vpřed jedním klepnutím na každé kartě celého ročníku
- **Nález** — Kalendář dává „Potvrdit termín" i „Odjeto" jediným klepnutím
  přímo ze seznamu (`kalendar/page.tsx:550–566`). „Odjeto" se zpátky vrátit
  nedá, jakmile má regata rozjížďky v poháru (`Kalendar.cs:135–139`).
- **Proč to vadí** — převezme-li tab *Regaty* úkony Kalendáře jako řadu
  karet, stojí jednoklepové kroky u všech regat ročníku, i minulých
  a budoucích. Podle doplnění zadavatele se běžně pracuje s **jednou,
  aktuální regatou** — klepnutí na sousední kartu je tedy jediný realistický
  způsob, jak úkon udělat u špatné regaty.
- **Návrh** — kroky vpřed jen u aktuální regaty (nejbližší nezrušená od
  dneška); ostatní karty nesou jen „Otevřít regatu →" a jejich kroky žijí
  v oddílu „Stav regaty" v okně regaty, kde už jsou (`stav-regaty.tsx:110–124`).
  Žádný nový krok: u aktuální regaty se klepe stejně jako dnes.

### 5. Zápis výsledků dává minulé regaty na stejnou úroveň jako aktuální
- **Nález** — rozcestník `vysledky/page.tsx:90` kreslí kartu pro každou
  regatu ročníku; odjetá, ale neuznaná regata (výchozí stav, když pořadatel
  neuznává) má zápis otevřený a „Chyba v zápisu → Vrátit k opravě" je za
  jedním rozbalením (`vysledky/[zavod]/karta.tsx:352–366`) bez druhého
  klepnutí.
- **Proč to vadí** — zámek dává až uznání. Dokud regata uznaná není,
  je oprava staré regaty stejně blízko jako zápis dnešní — to je přesně
  „na ráně", které zadavatel nechce.
- **Návrh** — tab zrušit a frontu („co není venku, co se vrátilo")
  přesunout do *Co teď*; regaty mimo aktuální se k opravě otevírají jen
  z okna regaty (*Rozjížďky*). Uznání jako zámek nechat beze změny.

### 6. „Pustit ročník ven" jedním klepnutím na denní obrazovce
- **Nález** — skrytí ročníku má druhé klepnutí, zveřejnění ne
  (`kalendar/page.tsx:181–187`). API samo říká, že publikace je jiné
  rozhodnutí „zejména u ročníku s vymyšlenými daty" (`KalendarEndpoints.cs:188`).
- **Proč to vadí** — zveřejnění je technicky vratné, prakticky ne: co
  jednou viděla veřejnost a mikrocache před webem, se skrytím nevezme.
  Na Kalendáři, kam se chodí párkrát za rok, to snesu; přestěhované nahoru
  na *Regaty*, kam se chodí denně, je to nejsilnější tlačítko na nejčastější
  obrazovce.
- **Návrh** — pruh stavu ročníku s oběma tlačítky do patky tabu *Regaty*
  (pod seznam), ne do hlavy; „Pustit ročník ven" dostane `DruheKlepnuti`
  s větou, co všechno se ukáže, `nebezpecne={false}`.

## Co bych potřeboval vědět

- **Filip:** co je „aktuální regata" pro rozhodčího, když se dvě zastávky
  jedou týž víkend (`regaty/page.tsx:65` počítá dnešní)? Na tom stojí bod 4.
- **3-ux:** souhlasíš, že u pořadatele jedné regaty zůstává *Regaty* jen se
  svými zastávkami (`jenSveZastavky`), přestože mu dnes Kalendář ukazuje
  celý ročník (`KalendarEndpoints` mu ho pouští)? Ztratí tím pohled, ne úkon.
- **5-jachting:** je vyndání lodi z poháru v praxi úkon, který dělá někdo
  jiný než správce? Pokud ne, patří za druhé klepnutí i oddílem jen správci.
- **1-ergonomie:** kolik klepnutí stojí po návrhu 4 „Odjeto" u aktuální
  regaty? Mělo by zůstat stejně (jedno).

## Čeho se nedotýkám

Jména tabů a slovo „Přihlášky" (4-jazyk), vzhled a hierarchie karet
(2-design), pořadí a cena prací (6-byznys), zátěž a důvěra (7-psycholog).
Okno regaty a jeho dlaždice beru jako hotové a neměnné, pokud se úkony
do něj nestěhují.

# názvosloví a čeština — kolo 1

## Co je dobře

1. **„Podepsat" dělá dvě věci a návrh je rozděluje.** Podpis dnes zamyká
   zápis i čeká na lhůtu (`Workflow.cs:108-116`, `VysledkySprava.cs:232-235`).
   Slovo „podpis" navíc slibuje odpovědnost za celé pořadí včetně protestů,
   a právě tu větu nález K2 z popisu vyškrtl (`web/lib/vysledky.ts:56-65`).
   Úkon, který říká jen „dojezdy sedí", si zaslouží jméno, které neslibuje víc.
2. **„Uznat výsledky" je slovo, které v doméně už žije.** Používá ho komentář
   u automatu (`Uzavirani.cs:15`: *„podmínka, kterou si rozhodčí klade před
   uznáním výsledků"*) a s „uzavřením" se nepere. Pro úkon za celou regatu ho
   hájím, pro rozhodčího i pro diváka.
3. **Jedno slovo pro jeden úkon na všech místech.** Uznání je jeden úkon,
   jeden push a jedna věta na tabuli. Dnes jeden fakt nese podle místa
   „podepsaná" (`sprava/[serie]/page.tsx:313`), „zapsáno" (štítek) a
   „schválením" (`vysledky.ts:116`). Návrh dává šanci to srovnat.
4. **Enum se nepřejmenovává.** Jazyk žije v popiscích (`STAVY`, `JAK_JISTE`),
   ne v hodnotách API. Slovo jde opravit bez zásahu do kontraktu a starého JS.
5. **Odmítnutí větou** (vzor `Protesty.ProcNejdePodepsat`). Hláška
   s časem a pravidlem (*„běží ještě 40 min, do 17:20 … (ZPJ 60.3(b))"*,
   `Protesty.cs:110-113`) je nejlepší text v celé správě výsledků. Stejný tvar
   má mít i uznání.

## Co je špatně

### 1. „Uzavření rozjížďky" už existuje a znamená opak
- **Nález** — Cílovka u „Ukončit rozjížďku" dnes píše *„Rozjížďka se uzavře
  a časomíra se zastaví"* (`app/…/cil.tsx:770`). Server o tom říká
  *„Zastavená časomíra ji uzavře hned a zápis zůstane otevřený"*
  (`ZapisSprava.cs:858`). Dnešní „uzavřít rozjížďku" tedy znamená zastavit
  čas a **nechat zápis otevřený**. Návrh tímtéž slovem pojmenuje **zamčení
  zápisu**. A „uzavření" v projektu není tři, jak píše otázka 4, ale pět:
  regata Odjetá z kalendáře, automat po dvou dnech (`UzavreniRegat.cs:34`),
  konec dne (*„Regata se uzavře jako odjetá"*, `KonecDneEndpoints.cs:88`),
  *Uzavřít závodní den* (`sprava/[serie]/tracker/[zavod]/page.tsx:203`,
  `OknaEndpoints.cs:40`) a časomíra v cílovce. Návrh by přidal šesté.
- **Proč to vadí** — Rozhodčí klepne „Ukončit rozjížďku", přečte „rozjížďka se
  uzavře" a myslí si, že je zamčeno. Zápis je přitom otevřený a v klubovně
  ho z vody kdokoliv přepíše. To je přesně ta díra, kterou má bod 2 zavřít.
  Na otázku 4 tedy odpovídám: **ne, rozhodčí to neunese.**
- **Návrh** — Úkon nazvat podle toho, co dělá: tlačítko **„Zamknout zápis"**.
  Štítek stavu `Schvaleno` nechat **„zapsáno"**: je dnes ve správě
  (`vysledky.ts:67`) i na tabuli (`tabule/vysledky.tsx:21`), takže ho starý
  JS i diváci už znají. Popis: *„Dojezdy sedí, zápis z vody je zamčený.
  Opravit jde jen vrácením k revizi."* Slovo „uzavřít" nechat regatě
  a dni. U rozjížďky ho z věty v cílovce vyndat:
  *„Časomíra se zastaví. Zápis zůstává otevřený, dokud ho nezamkneš."*

### 2. „Předběžné" se srazí s „průběžným", které už všude visí
- **Nález** — „Průběžné" dnes znamená dvě věci: pořadí regaty v běhu
  (`tabule/vysledky.tsx:119`, *„Průběžné pořadí"*) a pořadí seriálu
  (`menu.tsx:62`, `serie/[slug]/poradi/page.tsx:25`, appka
  `serie/[slug]/poradi.tsx:36`). K tomu procesní děj *„Kdy ukazovat průběžné
  výsledky"* (`sprava/[serie]/kalendar/page.tsx:370`). Návrh přidá
  „předběžné". Liší se od „průběžné" dvěma písmeny a na tabuli by stálo
  vedle něj: „Průběžné pořadí · předběžné".
- **Proč to vadí** — Divák od tabule ta dvě slova nerozliší a rozhodčí je
  v řeči taky splete. Po přestavbě se navíc obrátí: „Průběžné pořadí seriálu"
  bude obsahovat **jen uznané** regaty, kdežto „průběžné pořadí" regaty
  **jen neuznaná** čísla. Stejné slovo pak na dvou obrazovkách říká opak.
- **Návrh** — „Předběžné" nezavádět. Veřejně jeden pár: **„průběžné"** do
  uznání a **„uznané"** po něm, na webu, na tabuli, v appce i v pushi.
  Pořadí seriálu zůstane „průběžné" a pod nadpisem jedna věta:
  *„Počítají se regaty s uznanými výsledky."*

### 3. „Konečné" po uznání lže dvakrát
- **Nález** — Návrh bod 5: tabule ukáže „Konečné pořadí" už po uznání.
  Správa ale „Konečné" říká stavu Potvrzeno (*„Konečné. Dál se
  needituje."*, `vysledky.ts:74`). A bod 4 dovoluje uznání vzít zpět.
- **Proč to vadí** — Po uznání bude veřejně „konečné" to, co ve správě
  „konečné" není. A „konečné pořadí", které se po pozdním protestu vrátí na
  průběžné, je věta, kterou závodník ocituje v protestu proti nám.
- **Návrh** — Tabule po uznání: **„Uznané výsledky"** místo „Konečné
  pořadí". Slovo „konečné" nechat jen archivnímu Potvrzeno a konečnému
  pořadí ročníku (`karusel-poradi.tsx:79`), tedy věcem, které se už nevrací.

### 4. Varování na tabuli je přivázané k Potvrzeno
- **Nález** — *„Pořadí ještě není potvrzené — dojezdy se dopisují
  a schvalují"* a *„N z M potvrzeno"* (`tabule/vysledky.tsx` ~128-143) se
  řídí stavem Potvrzeno, který po přestavbě nic veřejně neznamená.
- **Proč to vadí** — Uznaná regata bude dál hlásit „není potvrzené", dokud
  správce v archivu neklikne. To je upomínka, kterou rámec 3 zakazuje, jen
  přesunutá na veřejnost.
- **Návrh** — Varování navázat na uznání: *„Výsledky ještě nejsou uznané.
  Čísla se mohou změnit."* Počítadlo „N z M potvrzeno" vypustit. Protesty do
  věty nedávat, ze stejného důvodu, ze kterého je K2 vyndal z popisu.

### 5. Push opakuje titulek a „zrušit" už je obsazené
- **Nález** — Titulek pushe je jméno regaty (`VysledkySprava.cs:379`). Návrh
  do těla píše *„Výsledky regaty X jsou uznané"*, takže jméno stojí na
  zamčené obrazovce dvakrát a tělo se do náhledu nevejde. Bod 4 navíc mluví
  o tom, že se „uznání regaty zruší". Jenže „zrušená" je v projektu rozjížďka,
  která se nejela (`vysledky.ts:85`, *Zrušit rozjížďku*), a zrušená regata je
  regata, která se nekonala.
- **Proč to vadí** — Z „zrušeného uznání regaty" se v historii, logu
  a hlavně v řeči stane „zrušená regata".
- **Návrh** — Texty pushů (titulek = jméno regaty):
  po rozjížďce *„Průběžné výsledky po 2. rozjížďce."*, po uznání
  *„Výsledky jsou uznané a počítají se do poháru."*, při zpětvzetí
  *„Výsledky se znovu projednávají. Do poháru se zatím nepočítají."* (nebo
  podle otázky 3). Úkon i historie: **„Vzít uznání zpět"**, nikdy „zrušit".

### 6. Dnešní texty, které přestavbou zastarají, nebo už zastaraly
- **Nález** — Pětice míst, kde text dnes nesedí, nebo po přestavbě sedět
  nebude:
  - `vysledky.ts:116`: *„projde ověřením a schválením znovu"*. Ověřeno je od
    K3 (7. 11.) zrušené.
  - `tabule/vysledky.tsx` ~155: *„Jakmile je správce pustí"*. Od O3 pouští
    rozhodčí.
  - `tabule/vysledky.tsx:24` má *„eliminováno"*, správa říká *„zrušená"*
    (`vysledky.ts:85`).
  - `Protesty.cs:113`: *„Podepsat jde, až uplyne"*. Lhůta se stěhuje na
    regatu, takže věta bude *„Uznat výsledky jde, až uplyne"*.
  - Kalendář: *„Až po podpisu rozhodčího / Hned, i nepodepsané"*
    (`kalendar/page.tsx:376`). Podpis zmizí.
  - Správa ročníku: *„rozjížďka je podepsaná, a nikdo ji neuvidí"*
    (`sprava/[serie]/page.tsx:313`).
- **Proč to vadí** — Přestavba, která přejmenuje úkon jen na tlačítku, nechá
  staré slovo v pěti hláškách. Rozhodčí pak čte „podepsat" o úkonu, který
  se jmenuje jinak.
- **Návrh** — Součástí zadání přestavby ať je slovník: jedna tabulka
  slovo → úkon → kde všude stojí. Výpis výš je její první verze. A jedna
  kontrola v testech webu, která v textech `web/` a `app/src` najde zbylé
  „podeps" a „ověřen" mimo komentáře.

## Co bych potřeboval vědět

- **Jachting:** Jak tomu říká Miloš v klubovně a jak ČSJ ve vyhlášení?
  „Uznané", „oficiální", „schválené výsledky"? Filip řekl *„uzavření
  výsledků, oficiální prohlášení"*. Je-li v jachtingu běžné „oficiální",
  přikloním se k němu pro veřejnou stranu. „Uzavření" ne, viz nález 1.
- **Ergonomie / UX:** Bude-li zamčení zápisu součástí „Ukončit rozjížďku"
  (otázka 2), musí věta v dialogu říct obojí. Potřebuju vědět, jestli jde
  o jeden úkon, nebo dva, abych nepsal větu pro tvar, který nevznikne.
- **Design:** Vejde se „Průběžné pořadí · uznané výsledky chybí" nebo
  podobný řádek na 390 pt, nebo má stav dostat vlastní štítek místo věty?
- **Filip:** Souhlasíš se slovem „zamknout"? V dokumentaci se „archivní
  zámek" říká Potvrzeno (`docs/PLAN.md:492-497`). V UI to nikde nestojí,
  ale v PLAN.md by se ta dvě slova měla rozejít, nejspíš na „archiv".

## Čeho se nedotýkám

- Jestli se uznává po dni, nebo po regatě (otázka 1), a jestli je potřeba
  zaškrtnutí „protesty vyřízené" (otázka 7): to je jachting a rizika.
  Jazykově jen tolik, že zaškrtávátko s „vyřízené" by vrátilo větu, kterou
  K2 vyškrtl.
- Počet klepnutí v cílovce a automatika předběžných výsledků (otázky 2, 6):
  ergonomie a UX.
- Barvy a vizuální odlišení průběžných a uznaných čísel: design.
- Co seriál počítá po zpětvzetí (otázka 3): rizika. Text pushe v nálezu 5
  podle toho upravím.

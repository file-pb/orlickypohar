# Zadání: zjednodušení průchodů rozhodčího (6. 12. 2026)

Zadání vychází z `REVIZE-PRUCHODU.md`. Všech pět návrhů z ní Filip
6. 12. 2026 schválil. Platí vedle `ZAVER.md`: tam, kde ho zadání mění,
to stojí v bodu Z0.

Je to cíl a hranice, ne návod ke stavbě. Jak úkol postavit, rozhoduje
ten, kdo staví. Body Z1–Z6 jsou na sobě nezávislé, kromě závislostí
uvedených u bodu.

**Pořadí podle poměru přínosu a ceny:** Z0 → Z1 → Z2 se Z4 → Z3 → Z6 → Z5.

## Hranice pro všechny body

- **Žádná regrese odladěných obrazovek:**
  - stavitel trati;
  - panel startu a odpočet;
  - cíl a dojezdy v appce.

  Zadání kolem nich smí jen ubírat nebo sjednocovat. Rozvržení se
  nemění.
- Velitelský čas zůstává v appce hlavního startéra
  (`docs/OPONENTURA-ROZHODCI.md`, oddíl „Velitelský čas (R19)“).
- Miloši nic nechodí. Zprávy mu posílá jen Filip.
- Appku ověřovat buildem Release v simulátoru, ne Debug přes Metro.

## Z0 — Zapsat rozhodnutí do závěru

- **Cíl:** do `ZAVER.md` přibude oddíl „Rozhodl Filip 6. 12. 2026
  (revize průchodů)“ s pěti body Z1–Z6 a odkazem na
  `REVIZE-PRUCHODU.md`.
- **Mění se:**
  - doplněk bodu 2 „druhý úkon se nabídne hned po prvním“ neplatí;
  - moderátorské rozhodnutí k R44 („Uznání se zpozdilo“) neplatí;
  - scénáře R14, R33, R35, R37, R52 a R53 zůstávají na plátně
    a označí se rolí, která je dělá.
- **Hotovo, když:** závěr i plátno říkají totéž co toto zadání.

## Z1 — Procedura za jízdy jen v appce, web ji jen ukazuje

- **Proč:** start s webovými hodinami se už jednou pokazil výpadkem
  spojení (střípek 14 v `OPONENTURA-ROZHODCI.md`). Web nesmí být druhý
  zdroj času.
- **Rozsah:** webová cílová obrazovka a prvky trati přestanou ovládat:
  - startovní proceduru;
  - převzetí velení;
  - vlajky C a M;
  - zkrácení.

  Místa podle inventury: `web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/cil/cil.tsx`
  (převzetí velení ř. 389 a 574 je ověřené, rozsah ř. 563–737 je převzatý
  ze SCENARE R9) a `prvky.tsx:227-263,857-899` (převzaté ze SCENARE R9,
  ověřit).
- **Zůstává:**
  - web zapisuje dojezdy;
  - web zobrazuje stav procedury a velení (kdo velí, čas startu, vlajky),
    a to informativně, včetně stáří údaje.
- **Server:** zvážit, zda tyto úkony z webu odmítnout i na serveru. Bez
  toho jde zákaz obejít voláním API. Rozhodne ten, kdo staví.
- **Hotovo, když:**
  - na webu není žádné tlačítko, které mění proceduru, velení, C, M nebo
    zkrácení;
  - informativní zobrazení odpovídá appce velitele;
  - zápis dojezdů na webu funguje beze změny.

## Z2 — *Pustit ven* a *Skrýt* pryč, výsledky jsou předběžné samy

- **Proč:** závěr uznání (bod 6) *Pustit ven* a push po rozjížďce
  vyřadil a kód je má dál. P3 říká, že den bez komplikací pošle jeden
  push, a to při uznání.
- **Rozsah:**
  - Rozjížďka je po dojezdu veřejná jako *předběžná* bez úkonu
    rozhodčího.
  - Zmizí karta „Pustit ven — …“ (`web/app/sprava/[serie]/page.tsx:312`)
    a „Skrýt … rozjížďku na webu“ (`vysledky/[zavod]/page.tsx:655`).
  - Zmizí publikace s pushem (`VysledkyEndpoints.cs:252`, `/publikace`).
- **Hotovo, když:**
  - po dojezdu ukazuje veřejná stránka i appka kapitána pořadí s pruhem
    *předběžné*;
  - push před uznáním neodejde žádný;
  - opravy před uznáním se na veřejné stránce projeví hned.
- **Riziko:** chybné předběžné pořadí uvidí veřejnost. Řeší se opravou
  (Z5), ne skrytím.

## Z3 — Konec dne je pro rozhodčího jeden úkon

- **Proč:** *Jedeme do přístavu* zkrátí okno na teď + 90 minut
  (`KonecDne.cs:102`) a záznam pak skončí sám.
- **Rozsah:**
  - V appce se *Uzavřít závodní den* nestaví a po *Jedeme do přístavu*
    se nic dalšího nenabízí.
  - Web v *Živé polohy* (`tracker/[zavod]/page.tsx:203`) tlačítko
    ponechá pro pořadatele.
  - Maketu R08-T-Uzavrit upravit podle toho.
- **Hotovo, když:**
  - po *Jedeme do přístavu* skončí záznam poloh nejpozději za 90 minut
    bez dalšího klepnutí;
  - test to hlídá.

## Z4 — „Uznám zítra“ jen jako poznámka

Dá se postavit spolu se Z2.

- **Rozsah:**
  - Žádný panel *Odložit uznání* s termínem a náhledem.
  - V bloku uznání bude nepovinná věta pro veřejnost bez jmen, například
    „Uznání čekám do neděle, kontroluji papírový zápis.“ Ukáže se
    v pruhu *předběžné*.
  - Řádek „Uznání se zpozdilo“ se nestaví.
- **Hotovo, když:**
  - věta jde zapsat, změnit i smazat;
  - s uznáním sama zmizí;
  - žádná zpráva s ní neodchází.

## Z5 — Jeden způsob opravy

- **Pravidla:**
  1. **Na vodě:** každý vlastní úkon dne jde vzít zpět tlačítkem *Vzít
     zpět* na místě, kde se klepl. Vzetí zpět je záznam s časem, ne
     smazání (P1).
  2. **Po regatě:** do uznání se výsledky opravují přímo, jako na cílové
     obrazovce. Po uznání jen přes *Vzít uznání zpět…* s důvodem.
- **Rozsah:**

  | Úkon | Scénář | Poznámka |
  |---|---|---|
  | trest | R25 | dnes nejde smazat (`api.ts:354-371`) |
  | OCS | R40 | vedle něj *Vrátila se* jako **jiný** záznam (odčinění) |
  | přípravná vlajka | R39 | |
  | *Jedeme do přístavu* | P2 | vrácení konce dne |

  Oprava výsledků do uznání je hotová na main (R34). Vzetí uznání zpět
  existuje (R13). U obou jen sjednotit slova.
- **Závisí na P1 a P2:**
  - server přijme vzetí zpět podle času klepnutí, i po ukončení
    rozjížďky (dnes trest bere jen při `Probiha`,
    `TrestyZaJizdySprava.cs:60,100,103`);
  - vzetí zpět jde frontou.

  Bez toho se Z5 nestaví (P5: na obrazovce žádná nepravda).
- **Hotovo, když:**
  - u všech čtyř úkonů je *Vzít zpět* na stejném místě;
  - záznam ukáže obojí, úkon i jeho vzetí zpět, s časem;
  - komise večer odliší omyl (vzat zpět) od nápravy (odčiněno).

## Z6 — Úklid po regatě udělá server, konec sezóny správce

- **Úklid (R34):**
  - Server zahodí historii trati mimo doklad sám. Doklad je to, co
    vymezuje ZAVER bod 10: trasy lodí a polohy bóje mezi přijetím trati
    a koncem odjeté rozjížďky.
  - Výčet dnes vrací `UklidDto` (`Boje/BojeEndpoints.cs:28`).
  - Ruční tlačítka *Zahodit je* a *Zahodit záznam* rozhodčímu zmizí.
- **Otevřené:** lhůta, po které se zahazuje. Revize navrhla 30 dní po
  uznání jako odhad, protože chyba po uznání (R13) přijde třeba za
  týden. Potvrdí Filip.
- **Konec sezóny (R47):**
  - Nestaví se jako průchod rozhodčího. Ročník potvrzuje správce, jako
    dnes rozjížďky (`Workflow.cs:108-116`).
  - Rozhodčí dostane v *Co teď* kartu „všechno uznané“.
- **Hotovo, když:**
  - po lhůtě zmizí zahoditelná historie a doklad zůstane;
  - test hlídá, že se doklad nezahodí.

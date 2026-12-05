# Bezpečnostní analytik a risk manager — kolo 2 (druhý běh)

`S/` = `src/OrlickyPohar.Api/Features/`. Opravy maket a pravidla 1–6 beru.

## S2 — změřeno v kódu: co udělá *Jedeme do přístavu*

**Okno nezavře, jen ho zkrátí.** Sledování poloh běží dál nejvýš 90 minut.
- `S/Zavody/KonecDneSprava.cs:141-151`: „Okno se zkracuje, nezavírá“.
  Uloží původní konec a nastaví `okno.TvrdyKonec = ZkracenyKonec(...)`.
- `S/Zavody/KonecDne.cs:102`: `RezervaNaNavrat = 90 min`. Na `:261-262`
  se nový konec spočítá jako *teď + 90 min*, nebo původní konec, je-li
  dřív. Proč, píše `:94-100`: v počasí, kvůli kterému se končí, je
  poslední poloha lodí „to nejcennější, co tracker má“. Okno „dřív uzavře
  web, až jsou všichni v přístavu“.
- *Uzavřít závodní den* zavře hned: `S/Okna/OknaSprava.cs:126-130`
  (`ZavrenoV = ted`) a vrátí, co zůstalo otevřené (`Zbylo`).
- Vrácení konce dne (do 15 min, `KonecDne.cs:110`) původní konec obnoví,
  ale okno, které mezitím zavřel web, znovu neotevře
  (`KonecDneSprava.cs:211-216`).
- Věta 3-ux „konec dne den uzavírá“ (`api.md` ř. 97) tedy platí pro starty
  a zápis (rozhodčímu zamkne dojeté), **ne pro sledování**.

**Pro riziko z toho plyne, že úkony jsou dva.** Kdyby *Jedeme do přístavu*
sledování vypnulo, ztratily by se polohy přesně při návratu v bouřce.
*Uzavřít den* ale není povinný úkol: okno skončí samo nejvýš za 90 minut.
Nabízet ho až po *Jedeme do přístavu*, s výčtem lodí, které jsou ještě
venku (R08-T-Uzavrit to už dělá), a nedávat ho do Co teď jako úkol.

## Kde ustupuju

- **S5 — co je doklad (shoda s 5-jachting).** Ustupuju z „kdykoli“.
  Změřil jsem, co úklid smí zahodit (`S/Boje/BojeSprava.cs:300-333`):
  záznam bóje, na který neukazuje prvek trati a který nestál ve vodě při
  žádném přijetí trati. Do toho spadá i **pípnutí „bóje ujela“ během
  rozjížďky**. Je to přesně doklad k žádosti o nápravu za posunutou
  značku (ZPJ 62.1(a), 32.1(c)) a ke znovuotevření (66). Trasy lodí úklid
  nemaže, jsou to jiná data (`PolohyEndpoints`).
  **Shoda:** doklad = trasy lodí + každý záznam bóje pořízený od přijetí
  trati do konce odjeté rozjížďky. Takové záznamy server drží do lhůty
  pro změny bodování a teprve pak je pustí úklidu. Ranní překlepy
  a nepoužitá pípnutí před přijetím jdou zahodit kdykoli. Rozhodčí tím
  nedělá nic navíc, jen úklid zahodí méně.
- **S1 — troubení hned po převzetí (otázka Den 3).** Ustupuju k (b) od
  3-ux. Rámec 3 (`OPONENTURA-ROZHODCI.md:600-604`) dělá ze serveru autoritu
  velení a troubení před jeho potvrzením by vyrobilo dvě znamení.

## Kde držím

- **S1 — syntéza (b) + (c) + (d), k tomu 7-psycholog.**
  - (d) **Server** řadí převzetí a úkony procedury podle času klepnutí
    a úkon starého velitele s časem po převzetí odmítne. Odmítnutý
    telefon to ohlásí vibrací a větou. Bez tohohle dva telefony bez
    signálu vyrobí dvě různé procedury a o tom, která platí, rozhodne
    pořadí doručení.
  - (b) Nový telefon troubí až po potvrzení serverem; do té doby věta
    „troubí Miloš, domluv se vysílačkou“.
  - (c) Troubí jen telefon na startovním člunu (5-jachting); znamení dávají
    vlajky. Jedna otázka při převzetí, žádný nový pojem.
  - *Vzít velení zpět* v rozbalení s větou „jen po domluvě vysílačkou“.
  Přesvědčilo by mě jen jiné rozlišení než čas klepnutí.
- **S9 — DNF při ukončení: do rozhodnutí Miloše bez automatického DNF.**
  Automatický DNF zapíše do dat rozhodnutí, které podle 5-jachting bez okna
  v PS neobstojí (ZPJ 35, A5.1). Je navíc tiché: v appce ho nejde přepsat
  (`R10-A-Ukoncit` sám píše „v appce už ne“). Lodě bez dojezdu proto
  zůstanou bez kódu. Uznání je pak ukáže mezi podmínkami jako „N lodí
  bez dojezdu ani kódu“ a rozhodne se večer u M nad papírem a trasami.
  Dialog ukončení je vyjmenuje („zůstanou bez kódu: Vlnka, Tučňák“).
  Až Miloš okno do PS dá, platí DNF s výčtem a s možností změny u lodi
  (návrh 5-jachting). Přesvědčilo by mě, kdyby uznání lodě bez kódu
  nehlídalo. Pak DNF s výčtem.
- **S10 — ano, s ověřenou adresou. Beru to jako shodu s 3-ux.** Role
  čeká jako „čeká na potvrzení adresy“ a zapne se, až si ji držitel účtu
  ověří. Udělení se zapíše (kdo, kdy). Slepá ulička z dneška
  (`opravneni/page.tsx:228-231`) tím zmizí a cizí člověk se pořadatelem
  nestane.
- **S11 — krytí v datech: z poloviny.**
  - **Kdo rozhodl, uložené je.** `S/Spolecne/OkolnostRozhodnuti.cs:14-42,92-103`
    zapisuje `KdoId` a `KdyRozhodl` u trestu, kódu (OCS), úkonu za jízdy,
    procedury, zrušení a konce dne; zkrácení má `Trat.ZkratilId`
    (`S/Boje/Trat.cs:120`). Upozornění „soudíš vlastní rozhodnutí“ tedy má
    s čím porovnat.
  - **Kdo soudí a jak to dopadlo, uložené není.** Protest žádná entita
    není, je to jen předpona důvodu vrácení k revizi
    (`web/lib/protest.ts:10-14`, „aplikace protesty neeviduje“).
    *Zamítnut* a *Neplatný* nic nemění, takže nemají kam se zapsat.
    Jména komise z bodu 11 také ne.
  - **Návrh:** minimální záznam protestu (rozjížďka, strany, výsledek ze
    čtyř, jména komise, kdo a kdy). Bez něj formulář slibuje, co nikde
    nebude, a upozornění na střet nemá druhou stranu porovnání. Doménu
    nepřestavuje, přidá jeden záznam, jak chce vzor 9.

## Kde jsme se shodli
- **S8** přijímám: tlačítko podle stavu, vlajka nepředvybraná a jmenovaná
  na červeném tlačítku. Doplňuju: úkon jde do fronty i s vlajkou, aby
  server poznal AP nad A od N nad A i bez signálu.
- **S3, S4, S6, S7:** mimo můj obor. **Nové scénáře:** souhlas.

## Nové, co vylezlo z cizích posudků
1. **Odebraný pořadatel zůstane pomocníkem a s tím velet** (3-ux ověřuje
   R15, „neověřeno, zda se hlídá i při zápisu“). Ověřil jsem, že se
   nehlídá: `PomocniciSprava.cs:62-65` kontroluje jen `DoV == null`,
   podmínka „je pořadatel“ platí jen při zaškrtnutí (`Pomocnik.cs:211`).
   Tomáš, kterému rozhodčí v R15 vezme pořadatele, tak u jiné regaty dál
   převezme velení i spustí proceduru (`VysledkyEndpoints.cs:848-869`).
   **Návrh:** věta druhého klepnutí v R15 vypíše „pomáhá u X“
   a odebrání ho odškrtne v téže transakci.
2. **Vypršelé přihlášení vypadá ve frontě jako výpadek signálu** (3-ux,
   R20, `outbox.ts:189-191`). Úkony tak čekají, dokud se rozhodčí na břehu
   nepřihlásí, a on je považuje za odeslané „až chytí signál“. Ztrátu
   to nezpůsobí, pokud server přijme úkon podle času klepnutí (pravidlo
   5). Fronta ale musí říct „vypršelo přihlášení“, jinak čeká potichu.
3. **Přijetí trati po vyzývacím znamení** (5-jachting, nález 4) potvrzuje,
   že přijetí nemá jít frontou. Přijetí doručené pozdě by z platné trati
   udělalo důvod k nápravě.

## Podmínka
Server kryje, co obrazovka na vodě slibuje (pravidlo 5), a navíc:
převzetí a procedura podle času klepnutí s odmítnutím úkonů starého
velitele (S1); odebrání pořadatele v téže transakci odškrtne i jeho
pomocníka. Bez toho fronta jen posune tiché selhání na později.

# Revize průchodů rozhodčího (6. 12. 2026)

Analýza, ne stavba. Kód, makety ani plátno se neměnily. Zdroj je
`ZAVER.md`, `navrh/SCENARE*.md`, `OTAZKY-MILOS.md` a kód na `main`
(539b3a4a). Co je odhad, je tak označené.

## Výsledek

- **Složitost je hlavně v šířce plátna, ne v hloubce práce.** Plátno má
  54 scénářů a 172 maket. Každý scénář je nakreslený na všech zařízeních,
  na kterých se odehrává, takže samotné R21 a R22 (trať) mají 26 maket.
  Rozhodčí přitom **při každém závodě projde 12 průchodů**, většinou na
  1–4 obrazovky.
- **Naučit je třeba 12 průchodů, 5 reflexů na vodě a 4 vzorce.** Zbytek
  tvoří výjimky, které ty vzorce jen opakují. Vzorce jsou:
  1. panel *Odložit / Zrušit*;
  2. *Vzít zpět*;
  3. platí čas klepnutí;
  4. karta v *Co teď*.
- **Dnes: 17 naučených průchodů a 30 k nalezení.** Dalších 6 scénářů
  není práce rozhodčího.
  (R39 je součástí R09, proto 12 + 1 + 5 + 30 + 6 = 54.)
- **Po návrzích níž: 16 naučených průchodů, 4 vzorce a 28 k nalezení.**
  Počet naučených klesne jen mírně. Hlavní zisk je jinde:
  - plátno zůstane celé, scénáře jiných rolí se jen označí;
  - sedm různých postupů opravy splyne do dvou pravidel;
  - dva úkony, které by se jinak staly, se nepostaví.
- **Koncept se drží.** Žádný návrh nesahá na stavitele trati, panel
  startu, odpočet, cíl ani dojezdy v appce. Tři návrhy znamenají jen
  „tohle nestavět“.

## Krok 1 — seznam průchodů

Zkratky:
- **Zařízení:** M = monitor, T = web v telefonu, A = appka. Tučně je
  hlavní zařízení.
- **Obr.** = počet maket na plátně za všechna zařízení. **Kroky** jsou
  odhad počtu klepnutí z popisu scénáře.
- **Četnost:** ● každý závod · ◐ občas · ○ výjimka. Neoznačená četnost
  je podle ZAVER nebo scénáře, *(o)* je můj odhad.
- **Učení:** **N** = naučit, **R** = reflex na vodě, kde není čas hledat,
  **H** = najde, když nastane, **—** = není průchod rozhodčího.

### Sezóna (doma)

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R00 | Co teď | rozhodčí · **M**, T | ● | 3 / 1 | nic, karty úkolů vedou samy | N |
| R01 | Kalendář ročníku | rozhodčí, správce · **M** | 1× ročně | 2 / ~10 | přepínače *Dojezdy smí zapisovat* a *Výsledky smí uznat* | H |
| R02 | Fronta lodí do poháru | rozhodčí · **M**, T | ◐ (zimní dávka) | 3 / 2 na loď | schválit / vrátit / odmítnout s důvodem | H |
| R03 | Předání lodi novému majiteli | rozhodčí · **M**, T | ○ | 3 / 2 | nabídne se v přihláškách ročníku | H |
| R04 | Kapitán volá „proč nejsem v poháru“ | rozhodčí · **T** | ◐ | 2 / 2 | hledání, stejná slova jako u kapitána | H |
| R15 | Pořadatelé a oprávnění | rozhodčí · **M** | 1× ročně, ○ | 3 / 3 | udělit, odebrat | H |
| R16 | Kód pro loď bez kapitána | rozhodčí · **T** | ○ | 2 / 2 | vystavit kód | H |
| R47 | Konec sezóny, předání správci | rozhodčí → správce · **M** | 1× ročně | 3 / 3 | server dnes neumí | H |
| R35 | Otázky k aplikaci | rozhodčí · T | mimo pohár | 2 | — | — |

### Před regatou

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R05 | Je regata připravená? | rozhodčí · **M**, T | ● | 2 / 0–1 | jeden pohled; trať „hotovo“ přijde kartou | N |
| R17 | Program dne a vypsání | pořadatel; rozhodčí doplní · **M** | ● kontrola, ◐ doplnění | 1 / 1–4 | čas 1. vyzývacího znamení | N |
| R06 | Přihlášky a hosté | rozhodčí, pořadatel · **M**, T | ● | 4 / 1 na loď | potvrdit přihlášku | N |
| R19 | Pomocník u startu a cíle | rozhodčí · **T**, A | ● *(o)* | 3 / 2 | zaškrtnout jde jen rozhodčím (`PomocniciEndpoints.cs:80`) | N |
| R18 | Stáhnout chybnou směrnici | rozhodčí · **M** | ○ | 2 / 3 | stáhnout verzi s důvodem | H |
| R46 | Regata zrušená nebo přesunutá ráno | rozhodčí · **T** | ○ | 3 / 3 | zrušit s důvodem; zprávu pošle tabulka zpráv | H |

### Ráno v den regaty

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R20 | Připravit telefon na molu | rozhodčí · **A** | ● | 1 / ~4 | kontrola přihlášení a zvuku | N |
| R07 | Stůl a fronta v klubovně | rozhodčí, pořadatel · **T** | ● | 2 / 1 na loď | stejné jako R06 | N |
| R08 | Rozprava, rozjížďky, otevřít den | rozhodčí · **T**, A | ● | 4 / ~3 | appka upozorní, rozhodčí potvrdí | N |
| R42 | Ztracený telefon rozhodčího | rozhodčí · **T** | ○ | 2 / 3 | předat velení, odhlásit telefony | H |
| R14 | Rozhodčí na regatě není | **pořadatel** · T | ○ | 4 | — (zástup jedním úkonem) | — |

### Trať

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R21 | Trať z člunu: kontrola, vrátit, přijmout | stavitel + rozhodčí · **A** (M, T) | ● | 14 / 2–3 | přijmout, *Vrátit…*; po znamení appka odmítne sama (bod 7) | N |
| R22 | Přestavba a trať pro další rozjížďku | rozhodčí · **A** | ◐ (stočený vítr) | 12 / ~5 | odemknout, přesunout, přijmout; náhled nabídne „stejná / přestavět“ | R |

### Start

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R09 | Procedura, vlajky, zkrácení | velitel · **A** | ● | 6 / 2–4 | odpočet a znamení vede appka | N |
| R39 | Přípravná vlajka P/I/Z/U/černá | velitel · **A** | ● (P předvybraná), jiná ◐ | 2 / 0–1 | dlaždice vysvětlí vlajku větou | v R09 |
| R36 | Start i cíl na jednom telefonu | velitel · **A** | ◐ *(o: malé regaty)* | 2 / 1 | přepínač *Start · Cíl*, upozornění na znamení | R |
| R24 | Odklad a zrušení bez signálu | velitel · **A** | ◐ (bezvětří) | 5 / 2 | jeden panel; vlajku jmenuje červené tlačítko | R |
| R23 | Převzetí velení | druhý rozhodčí · **A** | ○ | 4 / 2 | pilulka *velíš ty / velí X* | R |
| R37 | Dva velitelé bez signálu | server | ○ | 2 / 0 | rozhodne server podle času klepnutí | — |
| R40 | OCS loď se vrátila | velitel · **A** | ◐ | 2 / 1 | *se vrátila a odstartovala* | R |
| R41 | Vlajka Y, vesty | velitel · **A** | ◐ (studená voda) | 2 / 2 | místo vlajky; vyvěsit, svěsit | H |

### Jízda

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R25 | Trest omylem jiné lodi | velitel · **A** | ○ (trest sám ◐) | 3 / 2 | *Vzít zpět* | H |
| R27 | Loď hlásí protest v cíli | velitel · **A** | ◐ | 1 / 1 | poznámka k lodi a času | H |
| R29 | Telefon lodi se nehlásí | rozhodčí · **A**, T | ◐ | 4 / 2–3 | odepnout; odklad otevře týž panel jako R24 | H |
| R30 | Rozjížďka navíc | rozhodčí · **A** | ◐ | 1 / 2 | ohlásit, trať přes R22 | H |

### Cíl a konec dne

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R10 | Cíl a konec dne | rozhodčí, pomocník · **A** | ● | 5 / 1 na loď + 2 | dlaždice *Na trati*, *Jedeme do přístavu* | N |
| R26 | Pomocník sám v cíli | **pomocník** · A | ◐ | 4 / 1 na loď | týž cíl bez panelu velitele | H |
| R28 | Loď, která se objevila na vodě | rozhodčí · **A**, M | ○ | 2 / 2 + večer | nová loď s dojezdem jedním úkonem | H |
| R38 | Odškrtnout pomocníka s frontou | rozhodčí, pořadatel · **T** | ○ | 3 / 2 | počet neodeslaných dojezdů a *Zavolat* | H |
| R45 | Vícedenní regata, den 2 | rozhodčí · **A**, T, M | ◐ (letní okruh) | 3 / 0 | přehled zbytku ze soboty | H |

### Po regatě

| ID | Průchod | Kdo · zař. | Kdy | Obr./kroky | Naučit / nástroj nabídne | Učení |
|---|---|---|---|---|---|---|
| R12 | Uznat výsledky regaty | rozhodčí · **M**, T | ● | 4 / 2 | blok uznání a lodě bez kódu; jinak se uznat nedá | N |
| R34 | Oprava dojezdů a úklid po regatě | rozhodčí · **M**, A | oprava ◐, úklid ● | 8 / 2–4 | oprava jako na cílové obrazovce; výčet úklidu dodá server | H |
| R43 | Porovnat zápisy dvou zapisovatelů | rozhodčí · **M** | ◐ | 2 / 1 na rozdíl | ukáže jen rozdíly | H |
| R11 | Protest | rozhodčí, komise · **M** | ◐ | 3 / 3 | doklady vedle sebe | H |
| R48 | Střet zájmů | rozhodčí · **M** | ◐ *(o: malá komunita)* | 2 / 0 | upozorní sám | H |
| R44 | „Uznám zítra“ | rozhodčí · **M** | ◐ | 2 / 3 | odložit s časem a důvodem | H |
| R13 | Chyba po uznání | rozhodčí · **M** | ◐ | 4 / 3 | *Vzít uznání zpět…* s důvodem | H |
| R31 | Výsledky ven před uznáním | rozhodčí · **T** | (závěr uznání to vyřazuje) | 3 / 4 | *Pustit ven*, *Skrýt* | H |
| R32 | Vyřadit rozjížďku z poháru | rozhodčí · **M** | ○ | 2 / 2 | náhled, komu se pohne pořadí | H |
| R49 | Náprava proti rozhodčímu | rozhodčí · **M** | ○ | 1 / 2 | ukáže, kdo co rozhodl | H |
| R50 | Protest komise a RDG | rozhodčí · **M** | ○ | 2 / 3 | formulář je až další krok | H |
| R51 | Vyloučení lodi | rozhodčí · **M** | ○ | 3 / 2 | DNE do všech rozjížděk jedním úkonem | H |
| R33 | Kolik zpráv dostane kapitán | kapitán | průřez | 2 / 0 | — | — |
| R52 | Co uvidí kapitán po zamítnutí | kapitán · T | — | 2 / 0 | — | — |
| R53 | Kapitán bez appky | kapitán · T | — | 2 / 0 | — | — |

### Součet

| | Počet | Scénáře |
|---|---|---|
| Naučit, každý závod | **12** | R00 R05 R06 R07 R08 R09 (s R39) R10 R12 R17 R19 R20 R21 |
| Reflex na vodě | **5** | R22 R23 R24 R36 R40 |
| **Naučené celkem** | **17** | |
| Najde, když nastane | **30** | zbytek |
| Není průchod rozhodčího | **6** | R14 R33 R35 R52 R53; R37 je chování serveru |

## Krok 2 — návrhy na zjednodušení

Všech pět návrhů Filip 6. 12. potvrdil.

Seřazeno podle toho, kolik ubere z učení.

### 1. Jeden vzorec opravy: „Vzít zpět“ na zapsaném úkonu, „opravit“ ve výsledcích — **ANO**, potvrdil Filip 6. 12.

- **Co:** dnes je oprava sedmero různých míst a slov:
  - trest omylem (R25);
  - odčinění OCS (R40);
  - změna přípravné vlajky (R39);
  - svěšení Y (R41);
  - vrácení konce dne (P2);
  - oprava dojezdů (R34);
  - vzetí uznání zpět (R13).

  Navrhuju dvě pravidla pro celou appku i web:
  - **na vodě:** každý vlastní úkon dne má u sebe *Vzít zpět*, na tom
    místě, kde se klepl, se záznamem a časem;
  - **po regatě:** do uznání se výsledky opravují přímo, po uznání jen
    přes *Vzít uznání zpět…* s důvodem.
- **Jak to vypadá:**
  - *Na vodě:* rozhodčí klepne 720° na Lunu 1 místo Luny 2. V témže okně
    trestů má u řádku Luny 1 *Vzít zpět*. Trest zůstane v záznamu jako
    *vzat zpět · 11:42* a rozhodčí klepne znovu na Lunu 2.
  - Stejné tlačítko na stejném místě má OCS (vedle něj *Vrátila se*, což
    je jiný záznam), zvolená přípravná vlajka i *Jedeme do přístavu*.
  - *Večer:* v zápisu výsledků prohodí dvě lodě přímo, jako na cílové
    obrazovce. Po uznání to jde jen přes *Vzít uznání zpět…* s důvodem.
- **Ubere z učení:** R40 přestane být samostatný reflex (5 → 4) a R25 se nemusí hledat. Ze sedmi
  postupů opravy zbudou dvě pravidla.
- **Doklady, že to už zčásti platí:**
  - ZAVER bod 10: „*Vzít zpět* … jen pro vrácení úkonu“;
  - P1: „Vzetí zpět je **záznam**, ne smazání“;
  - Filip 6. 12. v `OTAZKY-MILOS.md`: oprava „přímo … stejně jako na
    cílové obrazovce, dokud není regata uznaná … Po uznání už jen
    vrácením k revizi s důvodem“.

  Náhledová větev to pro opravu dojezdů už staví (`b7c8826b`).
- **Ztratí se:** nic z pravidel. Odčinění OCS **není** vzetí zpět
  (OCS platil, loď ho napravila). Zůstane proto jako jiný záznam, jen na
  stejném místě.
- **Riziko:** sjednocená slova by mohla smazat rozdíl mezi „omyl“
  a „napraveno“, který komise večer potřebuje (P1, stav trestu *uložen ·
  vykonán · přepsán · vzat zpět*). Proto: jedno místo, dva druhy záznamu.
- **Vůči ZAVER:** v souladu.

### 2. Úklid a konec sezóny udělá nástroj nebo správce, ne rozhodčí — **ANO**, potvrdil Filip 6. 12.

- **Co:**
  - **R34, úklid:** server po uznání sám zahodí to, co ZAVER označil za
    zahoditelné, a doklad nechá.
  - **R47, konec sezóny:** jako průchod rozhodčího nestavět. Ročník
    potvrzuje správce, jako dnes rozjížďky (`Workflow.cs:108-116`).
    Rozhodčímu stačí karta „všechno uznané“ v *Co teď*.
- **Ubere z učení:** R47 z průchodů k nalezení (30 → 29). U úklidu ubere
  i nevratná tlačítka *Zahodit je* a *Zahodit záznam* bez druhého
  klepnutí (SCENARE R34, průřez 4).
- **Doklad:** ZAVER bod 10 říká, že doklad tvoří „trasy lodí a polohy
  bóje mezi přijetím trati a koncem odjeté rozjížďky. Zbytek jde zahodit
  kdykoli a výčet dodá server (`UklidDto`)“. Když výčet dodá server,
  rozhodčí k němu nic nepřidá.
- **Ztratí se:** ruční kontrola před zahozením.
- **Riziko:** chyba po uznání (R13) přijde třeba týden po regatě. Doklad
  ale zůstává, maže se jen zbytek. Zahazovat až po lhůtě, například
  30 dní po uznání *(o)*.
- **Vůči ZAVER:** v souladu. Bod 10 „zahodit kdykoli“ dovoluje i „zahodí
  sám“.

### 3. Konec dne je pro rozhodčího jeden úkon — **ANO**, potvrdil Filip 6. 12. (částečně proti bodu 2)

- **Co:** rozhodčí klepne jen *Jedeme do přístavu*. *Uzavřít závodní den*
  se mu po něm nenabízí. Okno se zavře samo na konci rezervy a na webu
  v *Živé polohy* zůstane tlačítko pro pořadatele, kdyby chtěl zavřít
  dřív.
- **Ubere z učení:** krok, který rozhodčí dělá **každý** závod, a jedno
  rozhodnutí „mám teď i uzavřít?“.
- **Doklady:**
  - *Jedeme do přístavu* zkrátí okno na teď + 90 min (`KonecDne.cs:102`
    `RezervaNaNavrat = 90 min`; `KonecDneSprava.cs`, komentář „Okno se
    zkracuje, nezavírá“). Na konci zkráceného okna záznam skončí sám.
  - *Uzavřít* tedy jen zavře o ≤ 90 min dřív (web
    `tracker/[zavod]/page.tsx:203`).
  - V appce *Uzavřít* dnes vůbec není. Návrh tedy znamená **nestavět**
    druhý úkon, nic se nepředělává.
- **Ztratí se:** až 90 min záznamu poloh navíc, tedy baterie posádek
  a soukromí, i když trasy po konci dne ten den nikdo nepotřebuje.
- **Riziko:** malé. Posádka, která chce sledování vypnout dřív, to zvládne
  ve své appce *(o, neověřeno)*.
- **Vůči ZAVER:** bod 2 rozhodl, že jde o dva úkony, a to platí dál. Jeho
  doplněk „druhý … nabídne se hned po prvním na témže místě (1)“ ale
  přehodnotit. Měření prokázalo, že úkony jsou dva, ne že je rozhodčí musí
  udělat oba. Rezerva 90 min existuje právě proto, aby se nemuselo
  zavírat ručně.

### 4. *Pustit ven* zrušit, „Uznám zítra“ jen jako poznámka v bloku uznání — **ANO**, potvrdil Filip 6. 12.

- **Co:**
  - Rozjížďka je po dojezdu veřejná jako *předběžná*, sama, bez pushe.
    Tlačítka *Pustit ven* a *Skrýt rozjížďku na webu* zmizí.
  - R44 nemá vlastní panel s časem a náhledem. Je to nepovinná věta
    „uznání čekám do …“ v bloku uznání, bez automatického přepisu na
    „Uznání se zpozdilo“.
- **Ubere z učení:** R31 celý (4 kroky, dvě rozhodnutí: pustit, skrýt; 29 → 28 k nalezení)
  a polovinu R44.
- **Doklady:**
  - Závěr uznání (bod 6) *Pustit ven* a push po rozjížďce vyřazuje
    (SCENARE R31, ř. 314). Kód je má dál: karta „Pustit ven — …“
    (`web/app/sprava/[serie]/page.tsx:312`) a „Skrýt … rozjížďku na webu“
    (`vysledky/[zavod]/page.tsx:655`).
  - P3: „Den bez komplikací pošle jeden push, při uznání.“ Předběžné
    výsledky tedy nikomu nepípnou a chyba v nich nikoho nevyruší.
- **Ztratí se:** možnost schovat chybné pořadí před veřejností. Pruh
  *předběžné* („Po protestech se ještě mohou změnit“, R44) to vysvětluje
  sám.
- **Riziko:** u R31: kapitán uvidí chybné pořadí a zavolá. Řeší se to
  opravou podle návrhu 1, ne skrytím. U R44: termín se nehlídá.
- **Vůči ZAVER:** R31 je v souladu se závěrem uznání. R44 jde **proti
  moderátorskému rozhodnutí** („Řádek ‚Uznání odloženo na {datum}‘ se po
  tom datu změní na ‚Uznání se zpozdilo · rozhodčí {jméno}‘“).
  Přehodnotit ho proto, že moderátor ho přidal jen kvůli nepravdě, kterou
  způsobí uplynulý termín (Otevřené v R44). Bez termínu ta nepravda
  nevznikne a celé hlídání odpadne.

### 5. Procedura za jízdy jen v appce, web ji jen ukazuje — **ANO**, potvrdil Filip 6. 12.

- **Co:** dnes jsou na vodu dvě konzole. Webová cílová obrazovka umí
  proceduru, převzetí velení, C a M i zkrácení:
  - `web/.../cil/cil.tsx:389` „Převzít velení startu?“;
  - `cil.tsx:574`;
  - rozsah podle SCENARE R9 `cil.tsx:563-737`, `prvky.tsx:227-263,857-899`.

  Na webu zůstane jen informativní zobrazení stavu a zápis dojezdů.
- **Ubere z učení:** druhou variantu R09, R23 a R24 se čtyřmi
  `window.confirm` místo druhého klepnutí. Ubere i stavbu: P2 (fronta
  podle času klepnutí) a bod 1 (troubí jen startovní člun po potvrzení
  serverem) by se jinak musely postavit dvakrát.
- **Proč:** appka je velitelský čas. Hodiny vznikají v telefonu hlavního
  startéra a drží i bez spojení. Start s webovými hodinami se v praxi už
  jednou pokazil výpadkem spojení (Filip, 27. 10. 2026,
  `docs/OPONENTURA-ROZHODCI.md`, střípek 14). Webová procedura by byla
  druhý zdroj času, který výpadek rozbije.
- **Ztratí se:** velení z telefonu bez appky, a to je záměr.
- **Riziko:** kdo na člunu nemá appku, velení nepřevezme. To je
  v pořádku: velí jen ten, kdo drží velitelský čas, a ZAVER ráno s appkou
  počítá (R20).
- **Hranice:** appka zůstává nedotčená a dojezdy na webu taky. Mizí jen
  procedurální tlačítka webu.
- **Vůči ZAVER:** v souladu s rozhodnutím o velitelském čase
  (`OPONENTURA-ROZHODCI.md`, potvrzeno 27. 10. 2026). Druhý běh konzilia
  to neotvíral, SCENARE R9 web jen popsal.

### Zamítnuto: zúžit plátno

Návrh přesunout šest scénářů, které nedělá rozhodčí (R14, R33, R35, R37,
R52, R53), z plátna do testů Filip 6. 12. zamítl, zužovat ho netřeba. Nic
se neschovává: stačí je na plátně označit, kdo je dělá.

## Co je dobré a nesahat na to

- **Jeden panel *Odložit / Zrušit*** pro start, po startu, konec dne
  i odklad z R29 (body 3 a 8). To je přesně ten sjednocený vzorec,
  který Filip hledá.
- **Platí čas klepnutí** jako jediné pravidlo pro převzetí velení,
  odškrtnutého pomocníka i ztracený telefon (P1, P2, R37, R38, R42).
  Tři výjimky se tak učí jako jedna věta.
- **Přepínač *Start · Cíl*** je stejný pro velitele, pomocníka i jeden
  telefon (R10, R26, R36).
- **P předvybraná** (moderátor k R39). Přípravná vlajka tak u každého
  startu nestojí žádné klepnutí.
- **Uznání jedním úkonem za regatu** (OTAZKY-MILOS) a **oprava přímo do
  uznání** (Filip, 6. 12.).
- **Přijetí trati na webu i v appce.** Stavitel může postavit den předem
  a rozhodčí přijme doma. 14 maket u R21 je cena kreslení, ne učení.

## Koncept se drží?

Drží. Složitost plátna dělá šířka výjimek a tří zařízení, ne hloubka
práce. Rozhodčí se naučí 12 průchodů na každý závod a čtyři vzorce. Návrhy
1–5 jsou úpravy uvnitř závěru, takže **třetí konzilium netřeba**.
Přehodnotit se mají jen dvě dílčí rozhodnutí: druhý úkon konce dne
(bod 2) a hlídaný řádek odloženého uznání (moderátor, R44). Obě
přehodnocení Filip 6. 12. potvrdil.

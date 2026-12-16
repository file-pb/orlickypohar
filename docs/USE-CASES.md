# Use casy — jeden seznam (osnova, 14. 12. 2026)

**Z čeho to je.** Ze dvou zdrojů:

- ze všech závěrů konzilií od 12. 11. do 12. 12. 2026 (tabulka níž);
- ze schůzky Filipa s Milošem 14. 12. 2026, zapsané v [PRUCHODY.md](PRUCHODY.md).

Body ze schůzky jsou **hypotézy z nočního přepisu**. Platí, až je Filip potvrdí.

**Co to není.** Není to plán ani rozhodnutí. Z osnovy vznikne nová fronta,
až ji Filip upřesní. Kroky průchodu se doplní potom. Dokud nová fronta
nevznikne, platí [FRONTA.md](FRONTA.md).

> **16. 12.: rozhodnuté use casy jsou postavené a nasazené.** Co z nich
> zbylo, je v oddílu [Zbytky po stavbě](#zbytky-po-stavbě-audit-16-12).

**Stav se ověřoval proti kódu 14. 12.** na `origin/main` `777ceb87`, a to
cíleným grepem a podle commitů. Kde doklad chybí, je u stavu otazník: stav
z textu závěru, v kódu neověřený.

## Jak se to čte

Jeden řádek na use case:

**ID · kdo · cíl · odkud · stav · závisí na**

**Postup ke stavbě** (Filip 14. 12.): u use casu, který mění obrazovku,
se nejdřív udělá návrh formulářů ke schválení. Teprve potom se
implementuje.

**Stav**

`potvrzeno 14. 12.` u řádku znamená, že ho Filip zrevidoval a schválil
beze změny.

| Stav | Co znamená |
|---|---|
| `postaveno` | je v kódu |
| `k průchodu` | postaveno, ale nikdo to celé neprošel s Milošem ani na vodě |
| `rozhodnuto` | rozhodnuto, nepostaveno |
| `otevřené` | nikdo to nerozhodl, nebo si rozhodnutí odporují |
| `vada` | je postavené, ale nefunguje nebo lže |
| `chybí` | nikde to není ani rozhodnuté |

**Odkud**

- **S** je schůzka 14. 12. Za lomítkem je číslo z PRUCHODY.md, třeba S/P4.
- Zkratka konzilia s číslem bodu jeho závěru, třeba *kapitán B6*.
- Starší zdroje jménem dokumentu, třeba STAV-RESENI nebo FRONTA C2.

**Laděné obrazovky**

- **[P7]**: stavitel, start a cíl. Platí pravidlo 7 v AGENTS.md: změna
  rozvržení nebo chování se nejdřív ukáže jako srovnání.
- **[P8]**: tabule, pravidlo 8.

**Čeká na konzilium.** Use casy, které závisí na dvou konziliích z 9. 12.,
nesou značku ⏳. Ta konzilia ještě neproběhla a jejich adresáře neexistují:

- **⏳N**: *navigace webu a appky po rolích* (`docs/konzilium/navigace/`);
- **⏳PS**: *průchody správy pro rozhodčího* (`docs/konzilium/pruchody-spravy/`).

Až jejich závěry dojdou, doplní se sem.

## Konzilia, ze kterých to je

Data jsou z gitu: první a poslední commit závěru. Konzilia neběží od
9. 12., ale **od 12. 11.**

| Konzilium | Kdy | O čem | Zkratka |
|---|---|---|---|
| `ZAVER.md` (kořen) | 12.–18. 11. | navigace správy, Co teď, veřejný ročník, pořadí | kořen |
| `stavitel-trati` | 17.–18. 11. | stavitel v appce | stav1 |
| `stavitel-trati-2` | 21. 11. | stavitel, jedna obrazovka | stav2 |
| `rezie-tabule` | 24. 11.–12. 12. | tabule | tabule |
| `revize-webu` | 27. 11.–11. 12. | audit webu | web |
| `uznani-vysledku` | 4. 12. | uznání jedním úkonem | uznání |
| `rozhodci` | 5. 12. | role rozhodčího, 1. běh | roz1 |
| `rozhodci-2` (+ `REVIZE-PRUCHODU`, `navrh/SCENARE*`) | 5.–11. 12. | 54 průchodů rozhodčího | roz2 |
| `vstup-kapitana` (+ `USE-CASES-KAPITAN`) | 5.–11. 12. | kapitán a jeho loď | kap |
| `vstup-navstevnika` | 7.–11. 12. | první vstup, účty | návš |
| `posadka-na-regatu` | 9.–11. 12. | posádka a klíče na regatu | pos |
| `posadky-ergonomie` | 9.–10. 12. | QR, telefony, slovník posádky | erg |
| `pruvodce-dnem` | 9. 12. | Den regaty | den |
| `lode-zive` | 9.–10. 12. | Lodě na vodě | živě |
| `rozcestnik-appky` | 9.–11. 12. | sledování × řízení, tři tečky | rozc |
| `navigace-rocniku` | 10. 12. | pět tabů správy ročníku | nav |
| `pujcovni-lod` | 11. 12. | půjčovní loď, kormidelník | půjč |
| *navigace* | ⏳ | menu, účet, drobečky, okno regaty | ⏳N |
| *pruchody-spravy* | ⏳ | kam Miloš přistane a kam klepne | ⏳PS |

`docs/konzilium/role/` není konzilium. Je to rámec řady konzilií po rolích
(zadání, retrospektivy a zpětné revize).

---

## 1. Přihláška a evidence lodí

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| PL1 | kapitán | Loď, která v poháru není, přihlásí na regatu **jednou přihláškou** a tím i do poháru | S/P4 × kap B6, UC1 | **nasazeno 16. 12., PR #656** (uloží se počet osob, který kapitán viděl); věty v přihlášce #661 v main · **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto`, **zadání zrevidované 14. 12.** pod tabulkou | PL14, PL15 |
| PL2 | kapitán | Přihlásí na regatu loď, která v poháru už je | S/W2, kap UC4, B10 | **sloučeno do PL1** 14. 12. (řádek *Vlastní, v poháru*) | PL1 |
| PL3 | kapitán | Novou loď přihlásí do poháru: lednová výzva, `/prihlaska`, mezikrok při shodě jména | kap UC1, B2, B7; návš 3 | **nasazeno 15. 12., PR #634** (staré adresy přesměrují do kalendáře); **nedodělané texty, viz Z1** · **Zrušeno 14. 12.** Do poháru se bez regaty nehlásí, bylo to matoucí. Tlačítko *Přihlásit loď do poháru {rok}* nad kalendářem a samostatná cesta `/prihlaska` zmizí, do poháru se vstupuje přihláškou na první regatu (PL1). Mezikrok při shodě jména lodi se přenese do PL1 | PL1 |
| PL4 | kapitán | Vidí stav přihlášky na regatu (čeká / vráceno / schváleno), opraví vrácenou a o rozhodnutí dostane push i mail | kap UC3, B1, B3; FRONTA C2; S 14. 12. | **nasazeno 16. 12., PR #640** (i appka) · **Zrevidováno 14. 12.** Dnes je to stav přihlášky do poháru v *Moje lodě* (`web/app/moje-lode/page.tsx:80`). Nově: **stav se ukáže pod regatou na jejím řádku v kalendáři** (web i appka) místo tlačítka *Přihlásit*, takže nepotřebuje vlastní panel. Vrácenou přihlášku kapitán opraví odtamtud v tomtéž formuláři jako v PL1, předvyplněném tím, co poslal. Push a mail o rozhodnutí vedou na ten řádek. *Moje lodě* se ukážou jen kapitánovi se dvěma a víc loďmi (NA8) | PL1, PL14, ZA7 |

| PL5 | kupec lodi | Kdo uprostřed sezóny koupí loď, přihlásí ji na další regatu a ve formuláři jen změní kontakty kapitána. Loď jede dál a v poháru má pořád své body. **Body jdou vždycky za lodí**, ať na ní jede kdokoliv, stejně jako u lodi z půjčovny | kap UC2a, UC2b, B4, B5; S 14. 12. | **nasazeno 15. 12., PR #634** (koupil/půjčil, předání schválením) · Dnes `postaveno` přes přihlášku do poháru: mezikrok při shodě jména a *Předat a schválit* (`sprava/[serie]/prihlasky`), stará posádka a klíče se zruší. **Zrevidováno 14. 12.**: vstup se přesune do formuláře přihlášky na regatu (PL1). Zvláštní úkon předání se nestaví. Když se u lodi mění kapitán, formulář se zeptá proč (koupil / půjčil si). Rozhodčí u přihlášky uvidí upozornění „změna kapitána: koupě“ a schválením přihlášky potvrdí i předání. Co se starou posádkou a telefony, se rozhodne s návrhem formulářů (dnes se zruší) | PL1 |
| PL6 | rozhodčí, správce | Schválí přihlášky na regatu a opraví údaje lodi. **Zadání zrevidované 14. 12.** pod tabulkou | S/W3, kap B9, B11; S 14. 12. | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto`. Dnes se schvaluje přihláška do poháru v tabu Lodě (`/sprava/<ročník>/prihlasky`) | PL1, NA9 |
| PL7 | rozhodčí | Seznam přihlášek na regatu je seřazený podle stavu, „čeká na tebe“ nahoře | roz1 2, 3; S 14. 12. | **nasazeno 16. 12., PR #641** (řazení) · `rozhodnuto` 14. 12. **Hledání ani hromadné schválení se zatím nestaví**: startuje kolem 30 lodí a ty se dají odklepat jedna po druhé | PL6 |
| PL8 | pořadatel | U stolu zapíše loď, která přijela bez přihlášky | roz1 5, ZR1 × kód (`PrihlaskySprava.cs:274`, Filip 2. 12.) | **opraveno v main, PR #603** · `rozhodnuto` 14. 12. (O2): loď je v poháru. **Jestli pořadatel zápisem u stolu loď rovnou schválí, je přepínač u regaty** (Filip 14. 12.). Zapíná a vypíná ho rozhodčí podle toho, jaký tým regatu pořádá: někde zvládne pořadatelský tým přihlášky, start i cíl sám, jinde musí štábní kulturu držet rozhodčí. Vypnuto: loď zapsaná u stolu čeká na rozhodčího (P3). Regata už má dva přepínače stejného tvaru: `PoradatelZapisujeVysledky` a `PoradatelUznava` (`Zavod.cs:470`, `:636`). Formulář je stejný jako v PL1, vyplňuje ho pořadatel. Před stavbou návrh | PL1, UR9 |
| PL9 | kdokoli s účtem | Přihlásí loď z půjčovny | půjč B6; S 14. 12. | **Sloučeno do PL1** 14. 12. Žádný zvláštní seznam lodí z půjčovny: je to loď, která přijela, a ve formuláři se jen zaškrtne *z půjčovny*. Stejnou loď pozná mezikrok při shodě jména. Pole kormidelník zmizí. Zůstává: po regatě se posádka a klíče zruší, další regatu si loď půjčí někdo jiný a evidence proběhne znovu; v pořadí je jako každá jiná loď a body jdou za ní. Slovo pro toho, kdo ji přihlašuje, je ve slovníku `kormidelník` (`web/lib/slovnik-kapitana.ts:149`); holé „kapitán“ u půjčovní lodi nepadá | PL1 |
| PL10 | kapitán | Přihláška na regatu bez neergonomických míst | S/P6, pos F 9. 12. | **Sloučeno do PL1** 14. 12. Předvyplnění, posádka s přepínači, bez pole kormidelník a bez druhé přihlášky to řeší. Zbytek (počet osob, prohlášení, souhlas verze 3) vyřeší návrh formulářů PL1 | PL1 |
| PL11 | kapitán | Loď z minulého ročníku: přihláška na první regatu nového ročníku se předvyplní z údajů, které loď v poháru měla, pokud to jde (Filip 14. 12.). Samostatná obnova do poháru není (PL3) | kap UC6, S 14. 12. | **nasazeno 15. 12., PR #634** · `rozhodnuto` | PL1 |
| PL12 | kapitán | Obnoví zapomenuté heslo | kap UC5, B13 | **potvrzeno 14. 12.** · `postaveno` e-mailem; cesta přes rozhodčího `?` | — |
| PL14 | kapitán | Kalendář ročníku je **jeden sloupec řádků** a na každém řádku vpravo je tlačítko *Přihlásit* na tu regatu. Dnes jsou to dva sloupce karet bez tlačítka | S (komentář 14. 12.) | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` | PL1 |
| PL15 | kapitán | Přihláška nese **poznávací znak lodi** (velký červený trup, modrý pruh na plachtě). Číslo plachty má nanejvýš asi pětina lodí. Dnes znak píše jen rozhodčí do účasti v zápisu (`Zavod.cs:841`, `ZapisSprava.cs`) | S (komentář 14. 12.) | **opraveno v main, PR #603 (krok 1)** · `rozhodnuto` | PL1 |
| PL13 | rozhodčí | Náhradní loď: body jdou lodi, která doopravdy jela | půjč B10b; S 14. 12. | **Zamítnuto 14. 12.**: převod bodů se nestaví. Náhradní loď se přihlásí jako každá jiná (PL1) a body jdou jí. Kdyby to bylo třeba, opraví to rozhodčí ručně | — |

### PL1 · zadání (zrevidováno s Filipem 14. 12.)

**Kdo:** kapitán, nebo ten, kdo loď půjčuje a řídí (dočasný kapitán).
**Cíl:** jedním formulářem přihlásit loď na regatu. Loď mimo pohár se tím
přihlásí i do poháru. Nikdy to nejsou dvě přihlášky.

**Vstup:** tlačítko *Přihlásit* na řádku regaty v kalendáři ročníku, na
webu (PL14) i v appce (ZA7). Rozbalí formulář.

**Dnes:** `web/app/serie/[slug]/zavody/[zavod]/prihlaska/page.tsx` pustí
jen loď schválenou v poháru. Jinak pošle na zvláštní přihlášku do poháru
(`/prihlaska`), kde se čeká na rozhodčího. Loď mimo pohár zapíše jen
pořadatel (*„Jedeš jen tuhle regatu…? Domluv se s pořadatelem"*, ř. 284).

**Každá loď na regatě poháru jede pohár.** Volba „mimo pohár" u lodi
neexistuje, ani u lodi z půjčovny. „V poháru poprvé" v tabulce níž
znamená jen, že o lodi systém ještě nic neví. (Rozjížďky mimo pohár jsou
jiná věc a platí pro všechny lodě stejně.)

**Pravidlo, na kterém to stojí: body jdou vždycky za lodí** (Filip
14. 12.). Loď může v sezóně jezdit se čtyřmi různými lidmi, a kdo ji
koupí nebo si ji půjčí, jen přepíše kontakty kapitána.

**Formulář:**

- **Druh lodi zaškrtne ten, kdo přihlašuje:** vlastní, z půjčovny, nebo
  půjčená od soukromého majitele.
- **Je předvyplněný vším, co systém o lodi a posádce ví.** Kapitán ho
  zkontroluje, něco může změnit, a potvrdí. Pokyn „jedno klepnutí" je
  obrazný: co nejjednodušeji, protože skoro všechno už tam je.
- **Výběr lodi jen u víc lodí.** Kdo má jednu loď, jde rovnou na ni.
  Mezikrok „se kterou lodí se hlásíš" dostane jen ten, kdo jich má víc.
- **Posádka jsou spárovaní lidé, nic se nepíše rukou.** Formulář ukáže
  posádku lodi, tedy ty, kdo se k ní připojili na minulých regatách,
  a u každého přepínač *jede / nejede*. Další jde přidat. Volné textové
  pole `posadka` zmizí.
- **Počet osob na palubě** zůstává předvyplněný.
- **Pole kormidelník zmizí.** Komu kapitán dá kormidlo do ruky, je jeho
  věc a do systému se nepíše. Kormidelník má smysl jen u lodi, kterou
  majitel půjčí a sám na ní nejede. Tam je to ten, kdo loď přihlašuje,
  tedy dočasný kapitán. Pravidlo O8 (pravdu má telefon kormidelníka) se
  tím čte jako „pravdu má telefon dočasného kapitána".
- **Nový člen, který k lodi ještě připojený není** (kamarád na jednu
  regatu): jak ho přidat, se rozhodne s návrhem formulářů. Varianty jsou
  jménem s telefonem až přes QR, nebo jen přes QR.
- **Kdo přihlašuje:** kapitán té lodi, který je přihlášený. Neřeší se,
  kdo přesně to je.

| Loď | Co je předvyplněné | Co se doplní |
|---|---|---|
| Vlastní, v poháru už jela | loď, posádka | jen změny |
| Vlastní, v poháru poprvé | nic | loď: jméno, kategorie, plachta (když má), poznávací znak (PL15); posádka |
| Z půjčovny, v poháru už jela | loď | kdo ji přihlašuje a jede, posádka |
| Z půjčovny, v poháru poprvé | nic | loď se znakem, kdo ji přihlašuje a jede, posádka |
| Od soukromého majitele | loď, jela-li už v poháru | kdo ji přihlašuje a jede (dočasný kapitán), posádka |

- **Schvaluje vždy rozhodčí** (P3). U lodi v poháru kontroluje jen to, co
  je pro regatu nové. **Neschválenou loď vidí na listině jen rozhodčí.**
  Nikde jinde se neukáže, dokud ji neschválí (P2). Dnes je loď v poháru
  na listině hned.
- O rozhodnutí přijde push a mail, jako dnes u přihlášky do poháru.
- Cesta „jen tahle regata, do poháru ne" zmizí (O1).
- Posádku jde zapsat i během čekání, telefony se připojí až po schválení
  (PO9).
- **Do poháru se vstupuje jen přihláškou na regatu** (PL3). Samostatná
  přihláška do poháru zmizí. Mezikrok „není to tahle loď?" při shodě jména
  se přenese sem.
- Loď z minulého ročníku má formulář předvyplněný z loňských údajů
  (PL11).

**Před stavbou:** nejdřív návrh formulářů ke schválení, teprve pak se
implementuje.

**Hotovo, když:**

- Kapitán u každého z pěti druhů lodí přihlásí loď jedním formulářem
  a nic nevyplňuje dvakrát.
- U vlastní lodi v poháru jen zkontroluje předvyplněné a potvrdí.
- Rozhodčí přihlášku schválí jedním úkonem. Loď se pak objeví na listině
  regaty, a byla-li mimo pohár, i v poháru.

### PL6 · zadání (zrevidováno s Filipem 14. 12.)

**Kdo:** rozhodčí ročníku, případně správce.
**Cíl:** ještě před regatou projít, kdo se online přihlásil, a přihlášky
předem poschvalovat. V klubovně pak u prezence jen odklepne, že kapitán
dorazil (DR2).

**Kde:** v okně regaty pod **Přihláškami** (Den regaty, krok 2). Žádný
druhý panel. Překlikávat mezi Přihláškami a Loděmi by bylo zdvojení agendy.

**Jak:**

- **Seznam lodí, které se na regatu hlásí**, s osou stavu na řádku
  (dnešní karta přihlášek: přihláška → zapsaná → na místě).
- **Detail lodi se rozklepne přímo tam a ukáže celý profil lodi**, ne jen
  změny. Rozhodčí chce vidět všechno.
- **Co se od minula změnilo, nese piktogram** u daného údaje: kapitán,
  člen posádky, plachta. U nové lodi je jako nové označené všechno.
- **Upozornění u přihlášky:** *změna kapitána: koupě* (PL5), *loď
  z půjčovny*.
- **Úkony v detailu:** *Schválit*, nebo *Doptat se*, tedy vrátit
  k doplnění s důvodem (PL4). Údaje lodi a znak jde opravit tamtéž.
- Schválením se nová loď dostane do poháru i na listinu regaty.

**Detail lodi mimo regatu:** z pořadí poháru, rozklepnutím lodi, kdo na
to má práva. Tab **Lodě** ve správě ročníku zmizí (NA9).

**Před stavbou:** návrh formulářů ke schválení.

**Hotovo, když:**

- Rozhodčí před regatou projde všechny online přihlášky v jednom seznamu
  a u každé vidí celý profil lodi s vyznačenými změnami.
- Každou schválí, nebo vrátí jedním úkonem, a nemusí přitom odejít
  z Přihlášek.
- Změna údajů se propíše do listiny, výsledků i pořadí poháru.

## 2. Posádky

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| PO1 | kapitán | Sestaví posádku lodi: pozve člena QR kódem nebo krátkým kódem a při přihlášce na regatu přepne, kdo jede | S/W4, erg B1–B7, kap B12; S 14. 12. | **nasazeno 15. a 16. 12., PR #634 (web) a #646 (appka)**; odebrání člena ve formuláři má jen appka, viz Z3 · **Zrevidováno 14. 12.: posádka se spravuje jen ve formuláři přihlášky na regatu** (PL1). Tam ji kapitán vidí s přepínači *jede / nejede*, přidá člena přes QR a může ho odebrat. Stálá posádka a lidé z minulých regat jsou jeden seznam u lodi. Dnes je posádka v appce i na webu v *Moje lodě* (tři skupiny *Stálá posádka · Na regatu · Telefony*), a ty budou jen pro kapitána s víc loďmi (NA8). Odebrat člověka smí jen kapitán a majitel. Před stavbou návrh | PL1, NA8 |
| PO2 | člen posádky | Připojí telefon k lodi: jedna čtečka QR, *Posílat polohu za loď X*, dialog, když přepisuje klíč | erg B1–B3, rozc B2 | **potvrzeno 14. 12.** · `postaveno` | — |
| PO3 | kapitán | Sestaví posádku **na regatu** jménem: počet osob, kormidelník, hosté | pos B5, kap B10 | **Sloučeno do PL1 a PO1** 14. 12. Posádka na regatu jsou připojení lidé s přepínači ve formuláři přihlášky. Pole kormidelník a volné textové pole zmizí | PL1, PO1 |
| PO4 | host | Jede regatu na cizí lodi: klíč na regatu, potom *Skončit na lodi B* | pos B2, erg B7, B10 | **potvrzeno 14. 12.** · `postaveno`, na telefonu neověřeno | — |
| PO5 | kapitán | Na přihlášce zvolí *jedu jako kapitán / v posádce lodi X* | pos F 9. 12. | **Zamítnuto 14. 12.**: volba se nestaví. Do cizí posádky se člověk dostane QR kódem jejího kapitána (PO1). Pravidlo jedné role na regatě hlídá server (`PosadkaNaRegatu.cs`) a konflikt uvidí rozhodčí v přihláškách | — |
| PO6 | pořadatel, rozhodčí | Vyřeší konflikt osob: přesune člověka mezi loděmi, odhlásí ho (krok 5) | pos B3, B9.5 | `rozhodnuto`, **odložené** (O10): nejsou to základy. Konflikt osob zatím řeší rozhodčí ručně | — |
| PO7 | pořadatel | Dva telefony jedné lodi ukazují dvě místa: vidí to a jeden odepne | pos B6, 2b | **potvrzeno 14. 12.** · `postaveno`. Pravdu má kormidelník, jak je v kódu (O8). Opravit závěr `posadka-na-regatu` | — |
| PO9 | kapitán, posádka | Posádku jde zapsat už během čekání na schválení. Telefony se připojí až po schválení rozhodčím | S (komentář 14. 12., P7) = kap B12 (`407e1758`) | `k průchodu`, Filip potvrdil, že to tak má zůstat | — |
| PO10 | člen posádky bez appky | Načte QR od kapitána a z téhož QR se dostane k instalaci appky. Po instalaci se spáruje bez dalšího kódu. Kapitán nemusí ukazovat zvlášť *Appka do telefonu* a zvlášť kód do posádky | S (komentář 14. 12.) | **nasazeno 16. 12., PR #638** · `postaveno` zčásti. QR míří na web `/klic` a ten telefonu bez appky napíše *nainstaluj ze stránky Appka a tenhle QR načti znovu* (`web/app/klic/klic-z-kotvy.tsx:52`). QR platí 48 h a do použití nepropadne. Chybí přímé stažení na té stránce. **Rozhodnuto 14. 12. (O18): varianta (a)**, tlačítko *Stáhnout appku* rovnou na stránce QR, po instalaci se týž QR načte znovu. Přijde s licencí Applu (leden): Universal Links (QR otevře appku rovnou) a převzetí kódu přes schránku na iPhonu, přes Play na Androidu. Prodiskutuje se dodatečně | — |
| PO8 | kapitán | Loď půjčená od soukromého majitele: přihlásí ji ten, kdo si ji půjčuje (dočasný kapitán) | pos F 9. 12., půjč; S 14. 12. | **nasazeno 15. 12., PR #634, kromě oznámení majiteli**, viz Z2 · **Zrevidováno 14. 12.: potvrdí rozhodčí, jako u koupě (PL5).** Kdo si loď půjčuje, najde ji ve formuláři přihlášky a zaškrtne *půjčená od soukromého majitele*. Rozhodčí u přihlášky uvidí upozornění „loď přihlašuje někdo jiný než majitel“ a schválením ho na tu regatu udělá dočasným kapitánem. Majitel dostane oznámení, že jeho loď někdo přihlásil, a může se ozvat. Po regatě se posádka a klíče zruší. Dnešní schovaný úkon majitele (`ce037694`, `af7ab873`) přestane být jedinou cestou | PL1, PL5 |

## 3. Vypsání regaty

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| VR1 | pořadatel, rozhodčí | Založí regatu (plánovaná), potvrdí termín a vypíše ji | S/W6, nav 3 | **nasazeno 15. 12. (`89a4d2b0`)** · **Zrevidováno 14. 12.** Dnes: tab Regaty → *Založit regatu*, *Potvrdit termín* na řádku, *Vypsat* dlaždicí v okně regaty. **Přihlásit se na regatu jde až po vypsání**: kapitán ví, do čeho jde, a rozhodčí nedostává přihlášky na nevypsanou regatu. Na plánované regatě je v kalendáři místo tlačítka *Přihlásit* věta, že přihlášky se otevřou s vypsáním. Důsledek: lednová výzva přivede kapitány jen k regatám, které už jsou vypsané | PL14, VR2 |
| VR2 | pořadatel | Vyplní vypsání: sedm kolonek, místo, dráhu, hodinu posledního startu | STAV-RESENI, FRONTA A | **potvrzeno 14. 12.** · `postaveno`. Data u Jarního větru jsou prázdná | — |
| VR3 | rozhodčí | Vyvěsí plachetní směrnice: PDF, verze, push na novou verzi | STAV-RESENI, FRONTA C2 | **potvrzeno 14. 12.** · `postaveno` | — |
| VR4 | pořadatel | Přesune nebo zruší regatu s důvodem. Jde to pushem i mailem | roz2 F 5. 12., nav F1, F2 | **potvrzeno 14. 12.** · `postaveno`. Vada „konec dne" je `otevřené`: každá změna data smaže konec dne (`KalendarSprava.cs:535`). U náhradního termínu je to záměr, vadí to u opravy data už odjeté regaty | — |
| VR5 | správce | Zveřejní nebo skryje ročník. Ročník 2027 jde ven i s nejistými termíny | nav 3, návš F | **potvrzeno 14. 12.** · `postaveno`; doména čeká na Miloše | — |

| VR6 | pořadatel, rozhodčí | Už při vypsání regaty uvede, na kolik rozjížděk se jede a jaká je u nich předpokládaná trať. Alespoň jednu rozjížďku založí předem. Na vodě se rozjížďky dál přidávají a ubírají a po rozpravě se trať může vyměnit, třeba kvůli počasí | S (komentář 14. 12., O6) | **nasazeno 16. 12., PR #651** · `rozhodnuto`. Web dnes rozjížďku založí kdykoliv, s orientačním časem startu (`VysledkyEndpoints.cs:686`); appka jen ve dnech regaty. Plánovaný počet rozjížděk ve vypsání `chybí`. Jestli jde trať navázat na rozjížďku předem, je třeba ověřit | TR1 |

## 4. Účty a role

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| UR1 | správce | Udělí roli, odebere ji a vrátí. Úkon se zapíše | S/W7, web 7, roz2 P1e | **potvrzeno 14. 12.** · `postaveno`, k průchodu. Role na e-mail (pozvání bez účtu, roz2 10) **se nestaví**: člověk si nejdřív založí účet, pak dostane roli. Kapitán lodi není role, vzniká přihláškou (PL1, PL5, PO8) | ⏳N |
| UR2 | rozhodčí | *Zastoupit mě na této regatě* a řádek *Zapisuje / uznává* | roz1 7 | **Zamítnuto 14. 12.**: zvláštní zástup se nestaví. Když Miloš nejede, zapne u regaty oba přepínače z UR9 a pořadatelský tým zvládne všechno včetně uznání | UR9 |
| UR3 | rozhodčí, pořadatel | Zaškrtne a odškrtne pomocníka u regaty. Pomocník má práva jen k té regatě | roz2 P1c, F 11. 12. (R38) | **potvrzeno 14. 12.** · `postaveno`; omezení na regatu `?` | — |
| UR4 | správce | Kdo pořadatele odebere, odškrtne ho i jako pomocníka | roz2 P1d | **opraveno v main, PR #597** · `rozhodnuto` 14. 12., **postavit**: odebráním role pořadatele se odškrtne i jako pomocník u regat; zápis do *Kdo co udělal*. Dnes to nedělá | — |
| UR5 | návštěvník | Založí účet: fanoušek, kapitán, posádka kódem od kapitána | návš 1–4, 6 | **potvrzeno 14. 12.** · `postaveno` | ⏳N |
| UR6 | správce | Uklidí účty bez lodi | návš 8 | `rozhodnuto`, **odložené** 14. 12.: nejsou to základy. Mazání chce servisní účet u poskytovatele | — |
| UR7 | všichni | Přihlašovací stránky Zitadelu jsou česky | návš F1 | **čeká na upstream (15. 12.):** nové přihlašovací rozhraní Zitadelu češtinu nemá, přidává ji až zitadel/zitadel#12286 (otevřený, neposouzený); zapsáno v runbooku platformy (file-pb/platform#9) · `rozhodnuto` 14. 12., **postavit**: Zitadel češtinu umí, nastavení a překlad textů. Dnes web přiznává „(zatím anglicky)“ (`web/app/prihlaseni/login/page.tsx:150`) | — |
| UR9 | rozhodčí | **Dva přepínače u regaty** (Filip 14. 12.): (1) ***Pořadatelský tým to zvládne sám***: pořadatel smí zapsat loď u stolu a tím ji schválit (PL8), zapisovat dojezdy a přijmout trať (TR9); (2) ***Pořadatelský tým smí i uznat výsledky***. Uznání je zvlášť, protože jde o body do poháru: když ho tým udělá špatně a Miloš se na to nepodívá, vrátí se mu to | S 14. 12. (O19); STAV-RESENI R38; uznání F3 | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto`. Dnes jsou to `PoradatelZapisujeVysledky` (rozšíří se o zápis lodí u stolu) a `PoradatelUznava` (`Zavod.cs:470`, `:636`); stačí přejmenovat a rozšířit, nic se neslučuje | — |
| UR10 | kdokoli přihlášený | Klepne na *Odhlásit* a skončí na hlavní stránce webu jako nepřihlášený divák, odhlášený i u Zitadelu | S 14. 12. (Filip zkusil) | **opraveno v main, PR #596** · **`vada`**: po odhlášení zůstane na stránce Zitadelu. Web (`web/app/odhlaseni/route.ts`) zahodí cookie, odvolá obnovu a pošle prohlížeč na `end_session_endpoint` s `client_id` a `post_logout_redirect_uri` na hlavní stránku (`web/lib/oidc.ts:349`), ale bez `id_token_hint`. Hypotézy k ověření: návratová adresa není v Zitadelu u aplikace povolená jako post-logout URI, nebo Zitadel bez `id_token_hint` ukáže vlastní stránku | — |
| UR8 | správce, rozhodčí | Vidí *Kdo co udělal* | FRONTA C2, web mimo revizi | **potvrzeno 14. 12.** · `postaveno` | — |

## 5. Den regaty a prezence

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| DR1 | rozhodčí, pořadatel | Projde celý Den regaty od prezence po uznání a vždy vidí, na koho se čeká | S/W9, S/P5, den 1, 2 | **potvrzeno 14. 12.** · `k průchodu`. **Platí jízdní řád se 14 kroky na 4 místech** (O6); dopsat ho do závěru `pruvodce-dnem`. Trať a rozjížďky se dají připravit už před regatou (VR6). S dnešními rozhodnutími: krok 2 = poschvalování přihlášek předem (PL6, PL7), kroky 8–9 jde připravit už v kroku 1 (VR6), krok 12 = 2 h od dojezdu (O5), krok 13 pořadatel jen s druhým přepínačem (UR9). Projít za běhu, ne jen v kódu | VR6, ⏳PS |
| DR2 | pořadatel | Prezence: startovné, kapitán, telefony, souhlas, příjezd, QR na regatu. Každý krok jde vrátit | S/W5, web 4, půjč B3 | **nasazeno 15. 12. (`89a4d2b0`)** · **Zrevidováno 14. 12.** Dnes `k průchodu` (osa opravena 13. 12.). U předem schválené lodi (PL6) stačí u stolu *dorazil* a *zaplatil* a loď je „na místě“. **Souhlas s pravidly** je zaškrtávací pole: zaškrtne ho už kdo přihlašuje online, nebo rozhodčí u stolu; rozhodčí jen vidí, že je splněný. **Loď bez připojeného telefonu jde na vodu** s piktogramem upozornění: někdo s telefonem problém má. Cíl na sezónu je naučit posádky telefony nastavit, aby trasování mělo kvalitu. Loď bez přihlášky viz PL8, člověk bez appky PO10 | ⏳PS |
| DR3 | rozhodčí | Otevře závodní den. Brána chytí čtyři omyly, vrátit jde do 15 minut | den 5 | **potvrzeno 14. 12.** · `postaveno` | — |
| DR4 | rozhodčí | Appka upozorní před prvním znamením, že den není otevřený | roz1 6 × den 8 | **Zamítnuto 14. 12.** (O7): start řídí appka a den se otevírá ráno na webu (DR3). Upozornění v appce se nestaví | — |
| DR5 | rozhodčí | Vícedenní regata: *N. den z M*, *Hotovo* každý den, lhůta po dnech | den 3 | **opraveno v main, PR #599** · `vada`: web počítá lhůtu dne, server maximum za regatu. **Zrevidováno 14. 12.**: lhůta je po rozjížďkách (O5, 2 h od dojezdu poslední lodi); web i server ji počítají stejně a krok 12 ukáže nejpozdější konec z odjetých rozjížděk. Každý den má své *Hotovo*, ale **výsledky se uznávají jednou, na konci regaty**: body do poháru jsou za celou regatu a dílčí uznání by protest z dalšího dne stejně otevřel | — |
| DR6 | rozhodčí | Plné tlačítko *Odjeto* v posledním kroku dne | nav H4 | **Zamítnuto 14. 12.** (proti konziliu `navigace-rocniku` H4, 4 : 3): plné tlačítko do Dne regaty se nestaví. Regata se stane odjetou z appky (*Jedeme do přístavu*, „regata končí“, DR8) nebo ji po dvou dnech přepne server; ruční *Odjeto* zůstává jen v patě okna regaty jako záchrana (`web/app/sprava/stav-regaty.tsx:89`) | DR8 |
| DR7 | pořadatel | Lodě na vodě: verdikt, kdo se nehlásí, odepnutí, *Ukončit záznam poloh* | živě 1–16, den 6, 11 | **potvrzeno 14. 12.** · `postaveno`; příznak podvržené polohy je `rozhodnuto` | — |
| DR8 | rozhodčí | *Jedeme do přístavu*, pak uzavření regaty. Když se na to zapomene, uzavře ji automat po dvou dnech | roz2 Z3, uznání 2, STAV-RESENI | **potvrzeno 14. 12.** · `postaveno` | — |
| DR9 | rozhodčí, pořadatel | Ví, kde na něj něco čeká: **badge kaskádou tab → řádek regaty → krok Dne regaty** | roz1 1, kořen 6; S 14. 12. | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` 14. 12. **Panel *Co teď* se ruší** (NA10). Místo něj nese tab badge s počtem věcí, které na člověka čekají (jako Messenger), v seznamu regat řádek té regaty a v Dni regaty zvýrazněný krok („na tahu jsi ty“). Úkoly mimo regaty (zveřejnit ročník, oprávnění) nesou badge na svém tabu. **Badge se ukáže jen tomu, kdo úkon smí**, ze stejného výpočtu práv jako server (přepínače UR9, pomocník, pořadatel jen své regaty). Hotovo, když žádný badge nevede k úkonu, který server odmítne, a kdo úkon smí, badge vidí | NA10, UR9, ⏳N, ⏳PS |
| DR10 | rozhodčí | Vyhlásí pokyn komise (Y) už **před startem** | FRONTA C2 (R41) | **nasazeno 16. 12., PR #653** (tlačítko dole pod 360°/720°) · **nasazeno 15. 12. (`89a4d2b0`)** · **Rozhodl Filip 15. 12.:** tlačítko *Pokyn lodím* je před startem dole v panelu pod 360°/720°, ne pod odpočtem · `rozhodnuto` 14. 12. [P7]. Dnes jde pokyn (postaven 12. 12.) vyhlásit jen u rozjížďky, která se jede (`UkonyZaJizdySprava.cs:142`). **Pokyn se z té meze vyjme**: ve dni regaty jde vyhlásit kdykoliv, i ráno a během procedury; *na den* platí od vyhlášení, *na rozjížďku* pro tu, která se startuje. Změna úseku a chybějící značka zůstávají jen za jízdy. Hotovo, když vlajku Y vyhlášenou ráno vidí posádka v appce před procedurou | srovnání |
| DR11 | rozhodčí | Otevře den, i když některá přihlášená loď nedorazila | průchod za běhu 14. 12. | **opraveno v main, PR #598** · **`vada`**: karta rozpravy (`.den-otevrit`) se ukáže až po odbavení poslední lodi na prezenci; řádek kroku 7 nevede nikam a „Otevřít den“ v trackeru vede zpátky do Dne bez formuláře. Loď, která nepřijede, den zablokuje | DR3 |
| DR12 | rozhodčí | Po uznání může uznání vzít zpět a Den je hotový | průchod za běhu 14. 12. | **opraveno v main, PR #598** · **`vada`**: krok 8 zůstává „appka“ i u odjeté regaty bez přijaté trati (`web/lib/den-regaty.ts`), Den píše „Teď se čeká na vodu“, místo *Po návratu* se sbalí, brána zmizí a *Vzít uznání zpět* není nikde (ani ve Výsledcích) | VY2 |
| DR13 | rozhodčí | Po rozhodnutí protestu na odjeté regatě uzná výsledky | průchod za běhu 14. 12. | **opraveno v main, PR #598** · **`vada`**: Den čeká na zamčení rozjížďky („1 rozjížďka čeká na tebe“), rozhodčí zamykací tlačítko nemá, Výsledky píšou „zamkne se samo — Jedeme do přístavu“ (přístav už byl) a hláška po protestu „rozjížďku zamkne uznání“. Podmínka kroku 13 `nezamcene.length === 0` si s tím odporuje | VY3 |
| DR14 | rozhodčí, pořadatel | Nabízí se jen úkon, který server pustí | průchod za běhu 14. 12. | **opraveno v main, PR #598** · **`vada`**: rozhodčímu se nabízí startovné (Hotově / Převodem), API ho odmítne „Na tohle nemáš v ročníku roli“ (`PrihlaskyEndpoints.cs:81`); „Na tahu jsi ty“ a „Teď: prezence lodí“ míří na něj bez ohledu na práva. Totéž pravidlo jako badge v DR9 | DR9 |
| DR15 | rozhodčí | Drobnosti Dne regaty | průchod za běhu 14. 12. | **nasazeno 16. 12., PR #636 a #637** · `vada`: krok 2 po rozpravě dál píše „vyřídíš při prezenci“; krok 12 vede na Výsledky, ale protest se zapisuje v Dni (#uznani); „1 podaný protest“ zůstává i po rozhodnutí; po *Vrátit k opravě* se jako potvrzení ukáže popis akce; po uložení *Kdo uvidí polohy* se ztratí kotva; telefony bere Den, Přihlášky a tracker každý odjinud | — |
| DR16 | pořadatel, rozhodčí | Lodě na vodě rozvržené jako tabule: mapa je vidět pořád, vedle ní **seznam lodí (ne pořadí)** seřazený podle toho, co chce zásah, stavy lodí jako badge na řádku. Samostatný pruh s verdiktem, počty a frontou zmizí. Klepnutí na řádek ukáže dole, kde má tabule karusel, pevný detail lodi. Na telefonu je mapa nahoře a detail jako vysouvací karta | Filip 14. 12. (přes implementační session) | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` ve směru, **návrh připravuje oblast appky**, nic se nestaví. Mění rozvržení `…/tracker/[zavod]/` (pravidlo 7: nejdřív srovnání). Příznak podvržené polohy (DR7) a telefony z jednoho zdroje (DR15) se postaví rovnou do nového rozvržení | DR7, DR15 |

## 6. Trať — web i appka

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| TR1 | rozhodčí | Naplánuje trať na webu. Appka ji ukáže stejnou a přijme | S/W8, S/P5 | **nasazeno 15. 12. (`89a4d2b0`)** · **Zrevidováno 14. 12.** `k průchodu`. Rozhodčí na webu naplánuje trať k rozjížďce dopředu, i při vypsání (VR6); staví se na každou regatu znovu (TR3e). Appka ji na vodě ukáže stejnou, stavitel bóje dopípne skutečnou polohou a trať přijme. **Naplánovaná bóje je v appce jen bod na mapce**, navigace k bodu se nestaví | VR6, TR3 |
| TR2 | stavitel (rozhodčí, pořadatel) | Postaví trať v appce od nuly, opraví ji a přijme | S/P2, S/A1, stav1, stav2 | **`vada`**, [P7]. **Zrevidováno 14. 12.: souhrn TR3a–e, nic navíc.** Hotovo, když stavitel postaví trať od nuly, prvek přemístí nebo odstraní bez slepé uličky a přijatou trať vědomě odemkne a znovu přijme. Další výhrady doplní Filip po fyzickém průchodu | TR3a–e |
| TR3 | stavitel | Nic se nesmaže omylem: prvek, *Sebrat z vody*, přestavba přijaté trati | S/P2 × stav1 (nesouhlas psychologa), stav2 9, 10 | **nasazeno 16. 12., PR #654** (doplněk: odstranění na každý průjezd, posun k tlačítku, azimut nad fotkami, varování na prvek za cílem; opravy z prokliku #648, #655, #658); na skutečných telefonech a na vodě neověřeno · **nasazeno 15. 12. (`89a4d2b0`)** · Rozepsané na TR3a–TR3c | O3, O13 |
| TR3a | stavitel | **Odstraní prvek z trati** úplně | S (komentář 14. 12.) | `vada`: *Smazat prvek z trati* existuje, ale u přijaté trati detail nenabízí nic a neřekne proč (`lib/detail-prvku.ts:45`). Na schůzce se mazání objevilo až po „nelogickém kroku", zřejmě po přestavbě. U značky s opakováním se mazání nenabízí vůbec. **Rozhodnuto 14. 12.**: detail přijaté trati ukáže větu a tlačítko *Odemknout* s druhým klepnutím [P7] | srovnání |
| TR3b | stavitel | **Přemístí prvek**: nemění tvar, barvu ani funkci, jen ho znovu napípá, nebo vybere místo z mapy | S (komentář 14. 12.) | `vada` (ergonomie): *Přesunout sem* existuje jako pípnutí, ale Filip ho s Milošem nenašel. Přesun výběrem z mapy `chybí`. **Rozhodnuto 14. 12.**: jedno tlačítko *Přemístit*, uvnitř volba napípat, nebo vybrat z mapy [P7] | srovnání |
| TR3d | stavitel | **Start a cíl jako prvky trati** (čára se dvěma konci). Buď je celé zruší a postaví jinde, nebo jim přemístí konce, a to napípáním, nebo z mapy | S/P1 (*vyčistit*, komentář 14. 12.) | **ověřeno v kódu 16. 12., nasazeno** (#622, #654): detail čáry přepíná mezi oběma konci a *Přemístit* (napípat, nebo z mapy) platí pro vybraný konec; odstranit jde start i cíl zvlášť | TR3a, TR3b |
| TR3c | stavitel | **Sebrat z vody**: razítko, že bóje už ve vodě není (úklid po regatě). Ze zápisu nemizí (`BojeSprava.cs:383`) | S (komentář 14. 12.) | `vada` (srozumitelnost): Filip ani Miloš nepochopili, k čemu je, a četli ho jako přemístění. **Rozhodnuto 14. 12.: vypustit.** Fyzické vylovení bóje se neeviduje. Pro regatu je to totéž co zrušení prvku (TR3a). Před stavbou je třeba ověřit, co na sebrání v kódu visí (`TratSprava.cs:13`, `:241`, `BojeSprava.cs:84`) [P7] | srovnání |
| TR3e | stavitel | Trať se staví **na každou regatu znovu**. Prvek se mezi regatami jako použitelný neeviduje. Pevnou bóji plavební dráhy, molo, plavidlo nebo objekt na břehu napípá z motoráku, nebo vybere z mapy. Vlastní bóji spustí na místě a napípá | S (komentář 14. 12.) | **ověřeno v kódu 16. 12.**: bóje patří vždy jedné regatě (`Features/Boje/Boje.cs`, povinné `ZavodId`) | — |
| TR4 | stavitel | Fronta úkonů se odešle i po návratu appky do popředí | ZKOUSKA-STAVITELE, vada C | **nasazeno 15. 12. (`89a4d2b0`)** · `vada` [P7], **rozhodnuto 14. 12.**: appka frontu odešle sama při návratu signálu a při návratu do popředí. Dnes jen při otevření stavby, postavení nebo zahození prvku (`stavba.tsx:156-160`). Obrazovka se nemění, jde jako krátké srovnání. Hotovo, když bóje postavená bez signálu dojde na web po návratu signálu, aniž stavitel sáhne na appku | — |
| TR5 | rozhodčí | Upraví trať za jízdy: změna úseku (C), chybějící značka (M) | STAV-RESENI | **potvrzeno 14. 12.** · `postaveno` | — |
| TR6 | stavitel | Vyfotí značku a prohlédne galerii | stav2 7, 11 | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` 14. 12., **stavět** [P7]. Prohlížení fotek v detailu značky je postavené; přidání chybí (`detail-znacky.tsx:93` ho zdůvodňuje posunem otisku, ten už neplatí: `expo-image-picker` i `expo-camera` jsou v appce od 26. 11.). V detailu prvku *Vybrat z galerie* nad *Vyfotit* (konzilium `stavitel-trati-2`). Pomůže poznat pevnou značku, když se trať staví znovu (TR3e) | TR3e |
| TR7 | rozhodčí | Kdo přijme trať po vyzývacím znamení, dostane odmítnutí s větou | roz2 7 | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` 14. 12. [P7]. Dnes kontrola chybí v appce, na webu i na serveru, trať jde přijmout kdykoliv. Po vyzývacím znamení appka i web přijetí odmítnou větou s časem („Po vyzývacím znamení (12:25) se trať pro 2. rozjížďku měnit nesmí.“), server taky; přijetí nejde frontou bez signálu. **Navíc (Filip 14. 12.): v seznamech tratí (appka i web) dostane trať, na které se jede rozjížďka, viditelný štítek nebo dlaždici přes editaci *Zamčeno, jede se 2. rozjížďka*, aby bylo hned vidět, proč ji nejde změnit**. Podoba je otevřená a ukáže se v návrhu ve dvou variantách: dlaždice přes editaci, nebo oranžový běžící pruh (karusel) přes řádek trati | — |
| TR8 | stavitel | Vidí stav polohy slovem s hysterezí a tvar tečky stavu | stav1 4, 5 | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` 14. 12. [P7]. Tři slovní stavy v proužku, živé číslo jen u *Pípnout* a v detailu; hystereze 25 → 20 m; tečka plný disk / kroužek / kroužek s diagonálou, barva jen druhý kanál, tvary se už nikdy nemění (konzilium `stavitel-trati` body 4, 5). Práh 25 m v kódu je (`poloha.ts:33`), zbytek ověřit; co chybí, jde do téhož srovnání stavitele jako TR3a–e | — |
| TR9 | rozhodčí | Ví, kdo zakládá trať druhé rozjížďky, a jestli azimut jde rádiem | stav2 otázky 2, 3 | **opraveno v main, PR #600** · `rozhodnuto` 14. 12.: (1) trať druhé rozjížďky zakládá kdokoliv, rozhodčí v kanceláři i stavitel z vody (kopie trati, nebo nová); (2) appka azimut a vzdálenost **ukazuje**, nepřijímá (dnešní stav); (3) pomocník smí nahlásit *hotovo*, přijmout trať ne. Přijetí zůstává rozhodčímu, **a pořadateli, když je u regaty zapnutý přepínač *Pořadatelský tým to zvládne sám*** (UR9) (`Pomocnik.cs:155–158`) | — |

## 7. Start

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| ST1 | rozhodčí | Odstartuje rozjížďku: zápis času, odpočet, hlas, spuštění jednou | S/P1, S/A2, STAV-RESENI, rozc 8a | `k průchodu`. *Vyčistit* ze schůzky se netýkalo procedury, ale startu jako prvku trati (TR3d). Výhrada k OCS je ST9. **Další výhrady dodá Filip, až obrazovku projde fyzicky** [P7] | Filip |
| ST2 | rozhodčí | Odloží start, všeobecně odvolá, svěsí opakovač | STAV-RESENI, roz2 3 | **potvrzeno 14. 12.** · `postaveno`. Text panelu *Ano, zrušit — N nad A* `?` [P7] | — |
| ST3 | rozhodčí | Velení startu se řídí **hierarchií telefonů danou dopředu** (Filip 14. 12.): velí nejvýše postavený telefon, který má signál. Když velitel (Miloš) vypadne, velení přejde na dalšího v pořadí (pomocník). **Jakmile se velitel vrátí, velení si automaticky vezme zpět** a uvidí, co mezitím zástupce udělal. Pořadí nerotuje a určuje se samo: **nejdřív podle role** (rozhodčí, pořadatel, pomocník), **při stejné roli podle toho, kdo byl k regatě přidán dřív** (první přijatý pomocník je výš než druhý). Nikdo nic nenastavuje. Troubí jen velící telefon | roz2 1 | **nasazeno 16. 12., PR #649**; na skutečných telefonech a na vodě neověřeno · **Návrh startu schválen ke stavbě (Filip 14. 12., staví oblast startu):** zástupce převezme velení klepnutím; velitel „neozývá se“ po 60 s; „přidaný k regatě“ = u pomocníka čas zaškrtnutí, u rozhodčího a pořadatele čas udělení role · `rozhodnuto` 14. 12. [P7]. Dnes je pilulka *velíš ty* a ruční převzetí, bez fronty a bez hierarchie. **Velitelský čas (Filip 14. 12.):** pravdu o čase má telefon velitele, ne server. Ztráta signálu velení nebere: velitelův telefon dál jede, sbírá razítka a po návratu signálu je odešle jednou frontou (ST5); jeho razítka přebijí, co mezitím zapsal zástupce. Zástupce velí jen tehdy, když velitelův telefon opravdu nejede. Do běžící procedury se nesmí vložit čas jiného telefonu. Když selže appka úplně, jede rozhodčí na stopkách a papír a zapíše se to dodatečně | — |
| ST4 | rozhodčí | Zapíše OCS a tresty 360°/720° s časem klepnutí, i bez signálu | roz2 P1a, STAV-RESENI | **potvrzeno 14. 12.** · `postaveno` [P7]. Změna „přes čáru, hrozí OCS“ před startem je v ST9 | — |
| ST9 | rozhodčí | Zapíše loď, která je **přes čáru před startem**, a ví, proč to jde nebo nejde | S (komentář 14. 12., O14) × srovnání startu bod 1 (Filip 10. 12.) | **nasazeno 15. 12. (`89a4d2b0`)** · **Návrh startu schválen ke stavbě (Filip 14. 12., staví oblast startu):** OCS určuje velitelův telefon („velitelský čas je pravda, co přebije server; ostatní může maximálně doporučovat“), server a ostatní telefony OCS jen navrhují · `vada` (srozumitelnost). Dlaždice OCS je do startovního znamení záměrně ztlumená (`odpocet.tsx:1040`, ZPJ 29.1: předčasný start vzniká až startem) a rozsvítí se sama v okamžiku startu. Na schůzce to vypadalo, že ji zapnul jiný trest, a nebylo jasné proč. **Rozhodnuto 14. 12.**: OCS jde klepnout už během procedury jako *přes čáru, hrozí OCS*. Trvá, dokud rozhodčí neklepne, že se loď vrátila. Startovním znamením se z něj sám stane OCS. Výstraha jde **i do appky posádky** (O16) [P7] | srovnání, ZA6 |
| ST10 | pomocník, velitel | **Pomocník je rozšířený pohled velitele** (Filip 14. 12.). Stojí na druhém konci dlouhé startovní nebo cílové čáry a posílá veliteli **návrhy**: loď přes čáru, dotek značky, kdo dojel. Velitel je vidí jako návrhy a odklepne je: *beru pomocníka* (zahodí svůj názor), nebo *beru svůj*. Pomocník nikdy nerozhoduje sám a nic si nepřetáhne na svou stranu | S 14. 12. | **nasazeno 15. 12. (`89a4d2b0`)** · **Návrh startu schválen ke stavbě (Filip 14. 12., staví oblast startu):** pomocník smí dotek kterékoliv značky, s jejím výběrem · **V cíli `postaveno`**: pomocník je příznak u regaty, ne role (`5c1099d3`, `55fc0182`); každý zapisovatel píše na svém telefonu (snímky zápisu, `6a235fb7`) a na webu je **porovnání zápisů vedle sebe** s rozdíly zvýrazněnými po místech v cíli a tlačítkem *Převzít zaškrtnuté* (`…/[cislo]/porovnani/page.tsx`, `f91452a4`); maketa pomocníka v cíli z appky je v `konzilium/rozhodci-2/navrh/makety/R26-A-CilPomocnik`. Je to výběr **po rozjížďce na webu**, ne živé návrhy veliteli v appce. **Na startu `chybí`, stavět jako v cíli** (Filip 14. 12.) [P7]: pomocník zapisuje přes čáru a dotek na svém telefonu, každý zápis je snímek a velitel u rozdílů vybere *beru pomocníka* / *beru svůj*. Navázat na existující snímky a porovnání z cíle, nestavět druhou mašinérii | ST3, CI1, CI3, CI5 |
| ST5 | rozhodčí | Úkony jdou jednou frontou: `cekajici-start.ts` zmizí a chyba 401 se nehlásí jako „bez signálu" | roz2 P2 | **nasazeno 15. 12. (`89a4d2b0`)** · **potvrzeno 14. 12.** · `rozhodnuto` [P7]. Jeden šuplík pro všechny úkony startu (dnes `cekajici-start.ts` drží jen jeden úkon, druhý ho přepíše), odklad s novým časem jako jedna zpráva, vypršené přihlášení se hlásí jako „přihlas se znovu“. Odesílá razítka velitelského času (ST3) | — |
| ST6 | rozhodčí | Zkrátí dráhu (vlajka S), lodím přijde push | FRONTA C2 | **nasazeno 15. 12. (`89a4d2b0`)** · **Návrh startu schválen ke stavbě (Filip 14. 12., staví oblast startu):** *Zkrátit dráhu* je na obrazovce trati vedle C a M · `chybí`, **stavět** (Filip 14. 12.) [P7]. V úkonech za jízdy vedle C a M přibude *Zkrátit dráhu*: výběr značky s novým cílem a čas. Posádkám push „Dráha zkrácena, cíl u značky 3“, ukáže to tabule a dojezdy se zapisují u nové cílové značky. Hotovo, když to rozhodčí udělá dvěma klepnutími, posádky to do minuty vědí a dojezdy se počítají správně | — |
| ST7 | rozhodčí | Přípravná vlajka P (R39) | roz2, FRONTA B | **Zamítnuto 14. 12.** (Filip): startuje se jen pod P. Volba přípravné vlajky se nestaví; předčasný start zůstává OCS s odčiněním. Výjimku (I, Z, U, černá) opraví rozhodčí večer u výsledků. Otázka v `OTAZKY-MILOS.md` je tím zodpovězená | — |
| ST8 | rozhodčí, pořadatel | Sleduje regatu, nebo jí velí. Řídit jde jen dlaždicí a jen v okně regaty | rozc A1–A8 | **potvrzeno 14. 12.** · `postaveno` [P7] | — |

## 8. Cíl

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| CI1 | rozhodčí, pomocník | Chytá lodě v cíli klepnutím: mřížka, odlet do seznamu, shoda, návrh z trasování | S/P1, S/A3, web (cíl 10. 12.), STAV-RESENI | `k průchodu`. *Vyčistit* se týkalo cíle jako prvku trati (TR3d). Další výhrady dodá Filip po fyzickém průchodu [P7] | Filip |
| CI2 | rozhodčí | Ukončí rozjížďku | roz2 P5, 4 | **nasazeno 16. 12., PR #652** (appka i web) · **Rozhodl Filip 15. 12.:** i web dostane *Ukončit rozjížďku* s kódy, *Zastavit čas* zůstává vedle · **`vada`**: dialog píše „dojezdy a kódy jde dál dopisovat" (`cil.tsx:985`), ale appka zbylým lodím zapíše DNF (`lib/cil.ts:365`). **Rozhodnuto 14. 12. (O4)**: DNF se zapíše dál, ale předtím modal ukáže zbylé lodě a rozhodčí to schválí nebo kód změní [P7] | srovnání |
| CI3 | dva zapisovatelé | Porovnají své zápisy vedle sebe | STAV-RESENI, web | **potvrzeno 14. 12.** · `postaveno` | — |
| CI4 | rozhodčí | Klepací cíl na webu, se shodou a podle vzoru appky | STAV-RESENI (K7), web | **nasazeno 16. 12., PR #645** · **Rozhodl Filip 15. 12.:** shoda na webu je jedna řádka jako v appce a „=“ je schované pod jménem lodi (CI4-3, CI4-4) · **opraveno v main, PR #601 (část)** · `rozhodnuto` 14. 12. [P7]: sjednotit s appkou jako vzorem — pořadí u shody počítat jako appka (dnes web `i + 1`) a `window.confirm` u *Pustit časomíru znovu* (`cil/cil.tsx:481`) nahradit druhým klepnutím s větou následku. Srovnání ke schválení | — |
| CI5 | pomocník | Cíl bez panelu velitele | roz2 10 | **nasazeno 16. 12., PR #657**; na skutečných telefonech a na vodě neověřeno · **Rozhodl Filip 15. 12.:** pomocník má praporek *Navrhnout ukončení*, velitel rozhodne *Ukončit rozjížďku… / Ještě ne* · `rozhodnuto` 14. 12. [P7]: pomocník v cíli vidí jen mřížku lodí a svůj zápis, bez panelu velitele (*Ukončit rozjížďku*, *Zastavit časomíru*). Panel dostane, jen když převezme velení podle hierarchie (ST3). Navrhuje, nerozhoduje (ST10) | ST3, ST10 |

## 9. Výsledky a uznání

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| VY1 | rozhodčí | Uzná výsledky regaty jedním úkonem v bráně Dne regaty | S/W10, uznání 1, den 7 | **potvrzeno 14. 12.** · `postaveno` (krok 13). Uznává se jednou na konci regaty (DR5), pořadatel jen s druhým přepínačem (UR9); vady DR12, DR13 předané k opravě | ⏳PS |
| VY2 | rozhodčí | Vezme uznání zpět, opraví výsledky a znovu je uzná. Lodě dostanou push | uznání 4, roz2 Z5 | **potvrzeno 14. 12.** · `postaveno` | — |
| VY3 | posádka, rozhodčí | Protest: podání z telefonu, rozhodnutí, zproštění viny, náprava | uznání 3, FRONTA C2 (R13) | **potvrzeno 14. 12.** · `postaveno` | — |
| VY4 | rozhodčí | Rozhodnutí protestu nese jména komise | roz1 11 | `rozhodnuto`, **odložené** 14. 12.: na Orlíku rozhoduje prakticky rozhodčí sám a jeho jméno u rozhodnutí je | — |
| VY5 | rozhodčí | Upozornění „soudíš vlastní rozhodnutí" | roz2 5 | `rozhodnuto`, **odložené** 14. 12.: s jedním rozhodčím by upozornění svítilo pokaždé | — |
| VY6 | rozhodčí | Zrušenou rozjížďku vrátí jen ze dvou důvodů | roz2 6 | **nasazeno 16. 12., PR #639** · `rozhodnuto` 14. 12., **postavit**: vrácení zrušené rozjížďky jen s volbou důvodu *V zápisu je omyl — N nevisela* / *Rozhodla komise o nápravě* (ZPJ 64.2). Dnes volba chybí | — |
| VY7 | všichni | Body, škrty a pořadí seriálu sedí se sešitem rozhodčího | S/W11 | **potvrzeno 14. 12.** · `postaveno` v testech, s Milošem neprošlo | — |
| VY8 | rozhodčí | Protestní lhůta: od dojezdu rozjížďky, od konce dne, nebo od AP? | roz1 ZR3 × uznání F1 × den 3, otázka 6 | `rozhodnuto` 14. 12. (O5): **2 h od dojezdu poslední lodi rozjížďky** (ZPJ 60.3(b)), jak to počítá server | — |
| VY9 | návštěvník | Tabulka pořadí: popisek, *Vydáno*, hvězdička u shody | kořen 12 | **nasazeno 16. 12., PR #647** · `rozhodnuto` 14. 12., **dodělat**: popisek, *Vydáno* a hvězdička u shody bodů na veřejné tabulce pořadí jsou postavené zčásti | — |

## 10. Appka závodníka

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| ZA1 | závodník | Vidí, co se na regatě děje: stav startu, pokyny komise, trať, kdo dojel, výsledky | S/P3, S/Z1, STAV-RESENI R34, FRONTA C2 | **nasazeno 15. 12. (`89a4d2b0`)** · **potvrzeno 14. 12.** · `postaveno`, doplní se výstraha „přes čáru, hrozí OCS“ (ZA6), pokyn komise před startem (DR10) a zkrácení dráhy (ST6). Další výhrady po fyzickém průchodu | O11 |
| ZA2 | kapitán | Přihlásí loď na regatu (a do poháru) **z appky** | S/P3, S/Z2 | **nasazeno 16. 12., PR #644 a #646**; na skutečných telefonech a na vodě neověřeno · `chybí`, appka posílá na web. **Rozhodnuto 14. 12. (O11)**: přihláška je na řádku regaty v kalendáři na úvodní stránce appky (ZA7), se stejnou logikou jako PL1 | PL1, ZA7 |
| ZA3 | kapitán | Spravuje posádku z appky: přidá a odebere člověka, sestaví posádku na regatu | S/P3, S/Z3 × erg B6 | **Sloučeno do ZA2** 14. 12.: posádka se spravuje ve formuláři přihlášky z appky, stejně jako na webu (PO1) | O11 |
| ZA4 | závodník | Trasování vydrží celou rozjížďku | S/Z4, FRONTA D | **potvrzeno 14. 12.** · `postaveno`, na vodě neověřené | — |
| ZA6 | posádka | Na *Moje regata* vidí výstrahu **„přes čáru, hrozí OCS"**, jakmile ji rozhodčí klepne, a vidí, kdy ji odvolá. Po startu tam vidí OCS | S (komentář 14. 12., O16) | **nasazeno 15. 12. (`89a4d2b0`)** · **Návrh startu schválen ke stavbě (Filip 14. 12., staví oblast startu):** push o OCS a „přes čáru“ jde jen té lodi; na tabuli jako ostatní tresty, ostatní lodě to v appce nemají; výstraha svítí, dokud posádka neodčiní a rozhodčí neodklepne, jako u jiného trestu · `rozhodnuto`. Riziko: v poslední minutě nemusí výstraha dojít včas, a proto rozhodčí volá i hlasem. Push podle tabulky zpráv (`Zpravy.cs`) | ST9 |
| ZA7 | všechny role | **Když se nezávodí, je úvodní stránka appky kalendář regat aktuálního ročníku**, pro všechny role i bez role. Když se závodí, má závodník na úvodu dál svou kartu (*Moje regata*, ZA1). U regaty je *Přidat do kalendáře v mobilu* a *Přihlásit* (ZA2). **Upřesněno 15. 12.: úvod appky je kalendář a pod ním dlaždice podle rolí** (dnešní rozcestník: rozhodčí, stavitel, pořadatel…), ne kalendář místo dlaždic. **Rozvržení potvrzeno 15. 12.** (ukázka: kalendář nahoře, dlaždice dole u palce). **Dlaždice *Výsledky a pořadí* se do appky zatím nedává**; místo ní je dole dlaždice pro kapitána nebo posádku k jejich závodu (nejbližší regata jejich lodi a co se od nich čeká, např. stav přihlášky, posádka). Dlaždice *Sledování* tím z úvodu zmizí, kalendář ji nahrazuje | S (komentář 14. 12., O11) | **nasazeno 16. 12., PR #640** (ZA7-12 až 14) · **část nasazena 15. 12. (`89a4d2b0`)** · `rozhodnuto`. Mění rozcestník appky (konzilium `rozcestnik-appky`). Kalendář v mobilu: **jedno klepnutí zapíše událost rovnou do kalendáře telefonu**, bez souborů (Filip 14. 12.). To znamená `expo-calendar`: posune nativní otisk, takže to vyjde s nejbližším novým balíčkem do obchodu | ⏳N |
| ZA8 | kormidelník půjčené lodi | Přihlásí se z appky na další regatu na půjčené lodi. Jezdí třeba tři regaty, každou na klíč jen pro tu regatu, a na šestou chce zase | S (komentář 14. 12., O11) | **Uzavřeno 14. 12.** přes PL1, PL9 a PO8: půjčenou loď přihlásí z appky kdokoliv s účtem tímtéž formulářem; posádka a klíče po regatě zaniknou, na další regatu se přihlásí znovu s předvyplněním z minula | PL1, PL9 |
| ZA5 | posádka | Push dojde i na telefon, který má jen klíč lodi a nemá účet | roz2 P3, FRONTA C2 | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto` 14. 12., **postavit**: push (výstraha OCS, pokyn komise, zkrácení dráhy) dojde i na telefon připojený jen klíčem lodi bez účtu | — |

## 11. Navigace

| ID | Kdo | Cíl | Odkud | Stav | Závisí na |
|---|---|---|---|---|---|
| NA1 | rozhodčí | Po přihlášení přistane tam, kde má práci. Najde minulé ročníky a jedním klepnutím se dostane k prezenci, výsledkům, startu a trati | S (průchody), konzilium ⏳PS | **Uzavřeno 15. 12. bez konzilia ⏳PS**: pořadatel jedné regaty jde rovnou do ní (NA4), ostatní do Kalendáře ročníku s badgi (DR9, NA3). Minulé ročníky z přehledu správy. Zbytek ukážou návrhy formulářů a Filipův fyzický průchod | — |
| NA2 | všechny role | Hlavní menu, menu účtu, drobečky, okno regaty, nabídka appky | konzilium ⏳N | **Uzavřeno 15. 12. bez konzilia ⏳N**: *Moje lodě* jen pro víc lodí (NA8); úvod appky = kalendář + dlaždice podle rolí (ZA7); drobeček končí patrem (NA5); úvod webu věta a tlačítko podle fáze (NA7); správa tři taby (NA3). Sloučené konzilium nad celkem má smysl až po postavení | — |
| NA3 | rozhodčí, pořadatel, správce | Správa ročníku ve **třech tabech: Kalendář, Novinky, Oprávnění** | nav 1–7 | **nasazeno 16. 12., PR #641** · `rozhodnuto` 15. 12. Dnes pět tabů (*Co teď · Regaty · Lodě · Novinky · Oprávnění*). *Co teď* zmizí (NA10), *Lodě* zmizí (NA9), **tab *Regaty* se přejmenuje na *Kalendář*** (je to kalendář regat). Kalendář nese badge za úkoly ve všech regatách, řádek regaty za svou; úkoly ročníku mimo regaty (zveřejnit ročník, potvrdit termíny) nad seznamem. Oprávnění s badgem za čekající žádost. **Otevřené (Filip):** jestli vůbec lišta tabů, Oprávnění by mohla do submenu; zatím nechat tři taby a ustálit později | NA9, NA10, DR9, ⏳N |
| NA4 | pořadatel jedné zastávky | Po přihlášení skončí rovnou ve své regatě | kořen F1 × nav | **nasazeno 16. 12., PR #643 a #659** · `rozhodnuto` 14. 12. (O9), upřesněno 15. 12.: **pořadatel jediné regaty jde po přihlášení rovnou do jejího okna**, i když je odjetá a uznaná (uvidí výsledky). Kdo pořádá dvě a víc, jde do kalendáře ročníku s badgi. Dnes `sprava/page.tsx:67` přesměruje jen do ročníku | ⏳N |
| NA5 | všichni | Drobeček končí patrem. Test hlídá, že role nedostane tab, který API odmítne | kořen 11, nav (3-ux) | **potvrzeno 15. 12.** Drobeček končí patrem (postaveno 16. 11.). Hlídání „role nedostane tab, který API odmítne“ se sloučí s pravidlem badge z DR9 do jednoho testu: taby (NA3) i badge ukazují jen to, co server pustí | ⏳N |
| NA6 | závodník, rozhodčí | Rozcestník appky a nabídka ve třech tečkách podle stavu telefonu | rozc B1–B4 | **potvrzeno 14. 12.** · `postaveno` | — |
| NA8 | kapitán | *Moje lodě* jsou jen pro kapitána se dvěma a víc loďmi. S jednou lodí je to zbytečný mezikrok: posádka ho zajímá, až když se hlásí na regatu (PL1), a stav přihlášky vidí pod regatou (PL4) | S 14. 12. | **nasazeno 16. 12., PR #650** · **15. 12.: tlačítko *Telefony na loď* má i loď z půjčovny** (Filip; připojuje ji kormidelník, PL9) · `rozhodnuto`. Dnes jsou *Moje lodě* v menu pro každého kapitána | ⏳N |
| NA9 | rozhodčí, správce | **Tab Lodě ve správě ročníku zmizí.** Přihlášky se vyřizují v okně regaty (PL6). Detail lodi mimo regatu se otevře rozklepnutím lodi v pořadí poháru, kdo na to má práva. Úkony, které dnes bydlí v tabu Lodě (kapitáni, přejmenování, plachta, *Co se nedá vrátit*), se přestěhují do toho detailu | S 14. 12. × nav 1, 4 (tab Lodě postaven 10. 12.) | **nasazeno 16. 12., PR #641** · `rozhodnuto`, mění závěr `navigace-rocniku` | ⏳N, PL6 |
| NA10 | rozhodčí, pořadatel, správce | **Tab *Co teď* ve správě ročníku zmizí.** Pozornost si říkají taby samy badgem (DR9) | S 14. 12. × nav (*Co teď* postaven) | **nasazeno 15. 12. (`89a4d2b0`)** · `rozhodnuto`, mění závěr `navigace-rocniku`; vstup pro ⏳N a ⏳PS | DR9 |
| NA11 | všechny role | **Pracuje se jen s aktuálním ročníkem.** Historie a testovací pohár jsou dočasné přepnutí v Archivu a v Ladění; nabídka účtu má Ročník, Web, Ladění, Archiv. Zadání: [srovnani/jeden-rocnik](srovnani/jeden-rocnik/SROVNANI.md) | S 16. 12. | `rozhodnuto` 16. 12., k postavení | — |
| NA12 | pořadatel, editor, správce | **Články regaty mají vlastní dlaždici *Novinky* v pruhu regaty**: seznam jen jejích článků a *Napsat článek* s vybranou regatou. Zadání: [srovnani/novinky-regaty](srovnani/novinky-regaty/SROVNANI.md) | S 16. 12. | `rozhodnuto` 16. 12., k postavení po NA11 | NA11 |
| NA13 | rozhodčí, pořadatel, správce | **Tab Kalendář má regaty v kartách jako rozjížďky**: dlaždice s datem, osa Termín → Vypsání → Přihlášky → Závod → Uznání a na koho se čeká. Termíny k potvrzení jsou jen jednou. Zadání: [srovnani/kalendar-karty](srovnani/kalendar-karty/SROVNANI.md) | S 16. 12. | `rozhodnuto` 16. 12., k postavení po NA12 | NA3, DR9 |
| NA14 | editor, pořadatel, správce | **Tab Novinky má články v kartách**: datum vydání, osa Rozepsáno → Venku a jeden úkon. Rozepsané jsou nahoře, stažení a smazání v úpravě článku. Zadání: [srovnani/novinky-karty](srovnani/novinky-karty/SROVNANI.md) | S 16. 12. | `rozhodnuto` 16. 12., k postavení po NA13 | NA12, NA13 |
| NA15 | správce, rozhodčí | **Tab Oprávnění má kartu pro každé místo**: celý ročník a každá regata, i ta bez lidí. Člověk se přidává rovnou tam a kdo čeká na roli, je vidět. Zadání: [srovnani/opravneni-karty](srovnani/opravneni-karty/SROVNANI.md) | S 16. 12. | `rozhodnuto` 16. 12., k postavení po NA14 | NA13 |
| NA7 | návštěvník | Na úvodu webu je věta o stavu ročníku a tlačítko podle fáze | web 9 × návš 3 | **nasazeno 16. 12., PR #642 a #660**; #662 v main (Filip 16. 12.: dokud není vypsaná první regata, úvod nabízí *Kalendář <rok>* místo *Přihlásit loď*) · `rozhodnuto` 15. 12. Věta o stavu ročníku a tlačítko podle fáze: **před sezónou** „Ročník 2027: první regata 18. dubna, přihlášky otevřené“ → *Přihlásit loď* (kalendář, PL14); **den regaty** „Dnes se jede Jarní vítr, 2. rozjížďka“ → *Sledovat regatu* (tabule); **mezi regatami** „Po 3 regatách vede {loď}“ → *Pořadí poháru*; **po sezóně** „Ročník 2026 je uzavřený“ → *Výsledky ročníku*. Dnes stojí jen tlačítko kapitána | ⏳N |

---

## Mimo jádro — teď se nestaví

Ze schůzky platí: **dotahují se základy**. Tyhle řádky proto do nové fronty
nevstupují. Zůstávají ve svých dokumentech.

- **Tabule [P8].** Dávky 1–4 a desky z 12. 12. jsou postavené. Rozhodnuté
  a nepostavené zůstává:
  - F2–F5, F7, F8, F9.4 a F10;
  - vlajky v semaforu (S, P a N pořád lžou, S4);
  - tři otázky z [OTAZKY.md](OTAZKY.md), které chtějí obrázek.

  FRONTA vede tabuli jako „postavenou celou". To platí jen pro dávky 1–4.
- **Nápady od konkurence**: [konkurence/K-PROJEDNANI.md](konkurence/K-PROJEDNANI.md),
  13 nápadů, nic rozhodnutého.
- **Odložené a zamítnuté**, mimo revizi webu:
  - verze fotek papíru;
  - mazání přihlášky v jedné transakci;
  - push „výsledky staženy k opravě";
  - rozprava v modelu;
  - náhradní termín s automatem;
  - vypsání jako plný dokument J1.
- **Ověření, které není use case, ale bez kterého se nehne nic**:
  - zkouška stavitele, 26 bodů, s balíčkem z Play;
  - tracking z telefonu;
  - sezení se skutečným pořadatelem;
  - tabule na skutečné televizi.

## Kde revize skončila (14. 12. večer)

- **Zrevidováno:** přihlášky (PL), posádky (PO), vypsání (VR), účty
  a role (UR), den regaty (DR), trať (TR), start (ST), cíl (CI),
  výsledky (VY), appka závodníka (ZA).
- **Appka závodníka (ZA)** potvrzena 14. 12. večer.
- **Navigace (NA)** prošla 15. 12. ráno; konzilia ⏳N a ⏳PS se nesvolávají, NA1 a NA2 uzavřeny tím, co je rozhodnuté. **Revize je kompletní.**
- **Implementace:** všechno rozhodnuté je předané session *Implementace
  zrevidovaných use casů*. Co mění obrazovku, přijde nejdřív jako návrh.

## Zbytky po stavbě (audit 16. 12.)

Z auditu session *Implementace zrevidovaných use casů* a *Navrhnout
stavitele trati v appce*: přepisy, poznámky podsessions, popisy PR #596
až #662 a kód na `f4ca9680`. API i web tenhle commit vydávají, CI prošla.

### Chybí proti rozhodnutí

- **Z1 · Nápověda učí zrušený postup (PL3).** `web/app/napoveda/page.tsx:92`
  říká, že se loď nejdřív jednou za rok přihlásí do poháru a pak na regatu.
  Platí jedna přihláška na regatu (PL1). Na produkci to tak je. Stejné znění
  má nabídka (`web/app/menu.tsx:56`) a *Moje lodě* bez přihlášení
  (`web/app/moje-lode/page.tsx:71`). Opravit před lednovou výzvou.
  Návody v PDF jsou z 26. 10., před stavbou; obsah nekontrolován.
- **Z2 · Majitel se nedozví, že jeho loď někdo přihlásil (PO8).** Vědomě
  vynechané v PR #634, v žádném souhrnu to nezaznělo. Rozhodčí upozornění má.
- **Z3 · Odebrání člena posádky ve formuláři na webu (PO1).** Umí ho appka
  (#646); na webu jen *Moje lodě*. Taky vynechané v #634.
- **Z4 · Úprava podané přihlášky u lodi z půjčovny** se na webu podle #634
  nepředvyplní. Na dnešním kódu neověřeno.
- **Z5 · Oprava data odjeté regaty smaže konec dne (VR4).**
  `KalendarSprava.cs:535`. U náhradního termínu je to záměr.

### Na rozhodnutí Filipa

- **Z6 · Trať před startem: prvky ztlumené, nebo schované (DR10).** Filip
  14. 12. odpověděl na [srovnání](srovnani/pokyn-pred-startem/SROVNANI.md)
  „Všechny tři", tedy i krok 2, kde jsou schované. Postavené jsou ztlumené
  (#612) a 15. 12. se znovu rozhodlo jen o místě tlačítka.
- **Z7 · Upozornění na body jen z mapy při přijetí trati** má appka, web ne
  (otázka z #625).
- **Z8 · Pomocník na startu nemůže vzít svůj návrh zpět** (#633). V cíli
  to jde (#657).
- **Drobnosti bez rozhodnutí:** „+" na mapce trati ve správě přibližuje do
  středu výřezu, na Izolepě na pevninu (Filip 9. 12.: doladit jindy);
  hlavička webu se nepřihlášenému na 375 px láme do dvou řádků.

### Úkon, ne kód

- **Přepínač *Pořadatelský tým to zvládne sám* (UR9)** je u regat ve výchozím
  stavu vypnutý. Bez něj čekají přihlášky i zápis u stolu na rozhodčího.
  Zapnout před vypsáním první regaty. Stav na produkci nekontrolován.
- **Přihlášky podané na webu před #656** můžou mít nižší počet osob, než
  kapitán viděl. Kolik jich je, se nezjišťovalo.

### Neověřené na skutečném zařízení

Testy a simulátor prošly, skutečný telefon, Android a voda ne: velení (ST3),
přes čáru a pomocník (ST9, ST10), praporek v cíli (CI5), stavba trati za
pohybu (TR), focení značky (TR6), kalendář v telefonu (ZA7), přihláška
a posádka z appky (ZA2), instalace z QR (PO10). [Zkouška
stavitele](ZKOUSKA-STAVITELE.md) je z 11. 12.; před použitím ji srovnat
s přestavbou detailu (#622, #654).

Nejbližší regata je **15. 5. 2027** (Jarní vítr). Datum 27. prosince, které
uvádějí zprávy implementační session, v kalendáři není.

### Čeká nebo je odložené

- **UR7** čeká na zitadel/zitadel#12286. Hotový překlad (295 textů) je
  v [podklady/zitadel-login-cs.json](podklady/zitadel-login-cs.json).
- **DR7** na iPhonu čte podvrženou polohu jen s nativním kódem, nepostaveno.
- **Odložil Filip:** PO6, UR6, VY4, VY5.

## Otázky pro Filipa — rozpory

Ptát se budu po oblastech. Odpovědi se zapisují k řádkům výš.

**O17 · Půjčená loď opakovaně v appce (ZA8).** *Vyřešeno 14. 12., viz ZA8.* Jak se z appky přihlásí na
další regatu ten, kdo jezdí na půjčené lodi a klíč dostává vždy jen na
jednu regatu? Filip to chce ještě probádat.

## Rozhodnuto 14. 12.

- **O1 · Jedna přihláška.** Jedna přihláška do regaty i do poháru, kterou
  nakonec odsouhlasí rozhodčí. Cesta „jen tahle regata, do poháru ne"
  zmizí, každá loď je v poháru. Rozepsáno podle Filipova komentáře u PL1.
- **O2 · Loď zapsaná u stolu.** Platí kód: loď je rovnou v poháru.
- **O4 · DNF při ukončení rozjížďky.** DNF se zapisuje dál. Předtím ale
  modal ukáže lodě, kterým se zapíše, a rozhodčí to buď schválí, nebo
  lodím kód změní. Je to změna chování v cíli, proto jde nejdřív jako
  srovnání *teď × návrh* (pravidlo 7).

- **P1–P5 (komentář k PL1).** Druhý mód půjčené lodi je loď od soukromého
  majitele. Nová loď je na listině regaty až po schválení rozhodčím.
  Schvaluje se vždy, u lodi, která v poháru je, s menší prací. Poznávací
  znak se píše k lodi a rozhodčí ho opraví.
- **P6.** Loď půjčenou od soukromého majitele přihlásí ten, kdo si ji
  půjčuje. Je to dnešní dočasný kapitán (PO8).
- **P7.** Kormidelník a posádka na regatu se vyplní už při přihlášce, kde
  to jde. Posádku jde zapsat i během čekání, telefony se připojí až po
  schválení. Tak to funguje dnes a tak to má zůstat (PO9).

- **O3 · Stavitel (komentář 14. 12.).** Prvek nešel smazat, objevilo se to
  až po nelogickém kroku, nejspíš po přestavbě zamčené trati. *Sebrat
  z vody* je nesrozumitelné. Use casy jsou dva: prvek **úplně odstranit**,
  nebo ho **přemístit**, tedy znovu napípat nebo vybrat z mapy beze změny
  tvaru, barvy a funkce. Rozepsáno jako TR3a–TR3c, zbytek je otázka O13.

- **TR3a, TR3b (14. 12.).** Přijatá trať ukáže v detailu větu a tlačítko
  *Odemknout*. Přemísťuje se jedním tlačítkem *Přemístit*, uvnitř je
  volba napípat, nebo vybrat z mapy.
- **O12 · Vyčistit start a cíl.** Šlo o start a cíl jako prvky trati, ne
  o proceduru. Buď se úplně zruší a postaví jinde, nebo se jim přemístí
  prvky (TR3d).

- **O13 · Sebrat z vody.** Vypouští se. Úkony s prvkem jsou tři:
  **vytvořit** (nový prvek jinde), **přemístit** (napípat znovu, nebo
  z mapy) a **zrušit** (i když se bóje fyzicky vyloví). Trať se staví na
  každou regatu znovu (TR3e).

- **O14 · Výhrady ke startu.** Dlaždice OCS byla před startem vypnutá a
  nebylo jasné proč (ST9). Další výhrady ke startu a cíli dodá Filip, až
  obrazovky projde fyzicky.

- **O15 · OCS před startem.** Rozhodčí vidí loď přes čáru už před
  startem a volá na ni, takže dlaždice OCS má jít klepnout během
  procedury. Je to výstraha, která trvá, dokud ji rozhodčí neodvolá
  (loď se vrátila). Startovním znamením se z ní stane platný OCS.
  Z pohledu rozhodčího je to běžný trest, jen začíná dřív. Staví se přes
  srovnání (pravidlo 7).
  Na schůzce Miloš chtěl loď přes čáru oznámit a s vypnutou dlaždicí
  k tomu neměl technickou možnost.
- **O16.** Výstraha „přes čáru" jde i do appky posádky (ZA6).

- **O5.** Protestní lhůta běží 2 h od dojezdu poslední lodi rozjížďky.
- **O8.** Pravdu má telefon kormidelníka.
- **O10.** Krok 5 posádek zůstává odložený.

- **O6.** Platí jízdní řád Dne regaty se 14 kroky (varianta B). Doplnění:
  trať a rozjížďky nejsou jen krok na vodě, dají se připravit už s vypsáním
  (VR6). Na vodě se pak jen mění.

- **O7.** Upozornění v appce před prvním znamením se nestaví. Start řídí
  appka a den se otevírá ráno na webu.

- **O9.** Pořadatel jedné regaty po přihlášení skončí rovnou v ní.

- **O11.** Pro závodníka je v appce nejdůležitější přihláška a posádka.
  Úvodní stránka appky bude kalendář regat ročníku pro všechny role,
  s přidáním do kalendáře v mobilu a s přihláškou na řádku (ZA7, ZA2).
  Otevřené zůstává, jak se přihlásí ten, kdo jezdí opakovaně na půjčené
  lodi (ZA8).

- **O18.** Na stránce QR bude tlačítko *Stáhnout appku*, ať se nelítá po
  webu tam a zpátky. Automatické převzetí kódu po instalaci se probere,
  až bude licence Applu. Na iPhonu ho Apple neumožňuje ani s licencí,
  jde jen obejít přes schránku.

- **O19.** Přepínače důvěry v pořadatele budou dva: *Pořadatelský tým
  to zvládne sám* (přihlášky u stolu, dojezdy) a zvlášť *smí i uznat
  výsledky*, protože jde o body do poháru (UR9).

## Návrh pořadí — kostra nové fronty (není rozhodnutí)

1. **Vady, které berou důvěru.** Na laděných obrazovkách se opravuje rovnou
   jen chyba. Změna chování jde přes srovnání.
   - TR2, TR3a–e a TR4 (stavitel) jako jedno srovnání;
   - CI2 (dialog lže);
   - k tomu zkouška stavitele s balíčkem z Play.

   Proč první: na schůzce to selhalo před Milošem.
2. **PL1 po Filipově komentáři.** Jedna přihláška odemyká PL8, ZA2
   a ergonomii přihlášky. Lednová výzva přivede nové lodi právě touhle
   cestou.
3. **Start a cíl.** ST3, ST5 a CI4 jako jedno srovnání *teď × návrh* ke
   schválení. ST1 a CI1 podle odpovědi na O14.
4. **Přihláška a posádka.** Na webu PL14, PL15, PL10, PO3 a PO5. V appce
   ZA7, ZA2 a ZA3, ZA8 po O17.
5. **Průchod s Milošem**, až dojdou konzilia ⏳N a ⏳PS. Projdou se řádky
   `k průchodu`: DR1, DR2, VR1, TR1, VY1, PL6 a UR1. Teprve tady vzniknou
   kroky a z nich testy.
6. **Drobnosti, které jsou rozhodnuté**, v jedné dávce: PO10 (a), PL7, UR2, UR4, VY4,
   VY5, VY6, DR6, TR7 a NA5.

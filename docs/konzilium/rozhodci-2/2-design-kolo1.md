# Vizuální design — kolo 1 (druhý běh)

Měřeno: všech 84 maket v headless Chrome (CDP, DPR 1) na šířce z jejich `$preview`. Skript prošel každý
prvek s textem a změřil kontrast proti skutečnému podkladu (WCAG 2.2), velikost cílů a písma, plná a červená
tlačítka a pilulky. Rámeček *Dnes/Cíl* je z měření vyňatý. Dvanáct maket jsem prohlédl na snímku. Skript a
výstup leží ve scratchpadu sezení, do repa nejdou. Data neposuzuju.

## Co je dobře
1. **Monitor není natažený telefon** — až na jednu výjimku (níž bod 6). R02-M i R03-M jsou seznam a detail
   vedle sebe, R01-M tabulka se sloupcem *Na koho čeká*, R12-M tři sloupce (rozjížďky · souhrn · co uznání
   udělá), R00-M úkoly vlevo a *čeká na druhého* vpravo. Text sahá až k x = 1408–1416 ze 1440.
2. **Webové pilulky jsou u všech tří autorů jeden komponent**: podklad #232830, 13 px, tučně, ve všech 30 M
   a 23 T maketách. Kontrast slova na pilulce: zelená #58c98c 7,16, žlutá #e0b04f 7,40, modrá #6bb3cc 6,31,
   šedá #9aa3ac 5,79, červená #e2726a 4,83. Všechno nad AA.
3. **Na webu žádné selhání kontrastu**: 0 ze 53 M/T maket. Dark tokeny maket jsou totožné s tmavou sadou
   `globals.css:163-215`.
4. **Telefon dává úkol nad navigaci**: R00-T má první úkol celý na obrazovce (karta 108–286 px), navigace je
   až pod úkoly. Tím je vyřešený můj nález z prvního běhu (8 dlaždic nad úkoly).
5. **Stav signálu je v appce jeden vzor** (○ bez signálu · ◐ slabý · ● signál + *čeká na odeslání (N)*) ve
   27 z 31 A maket. Odpočet je nejtěžší prvek obrazovky (R09-A *3:42*, ≈72 px mono).

## Co chybí ve scénářích
- **Světlý web.** Všech 53 M/T maket je tmavých (STYL.md: „tmavě jako dnešní správa“). Správa ale ve
  výchozím stavu světlá je, tmavou se stane jen podle systému (`globals.css:1-140` světlá `:root`, `:160`
  media dotaz). Rozhodčí s telefonem venku (R4 cestou, R7 stůl u okna, R19 molo) uvidí světlou verzi, kterou
  nikdo nenakreslil. Nová žlutá #e0b04f má na bílé **2,00:1**, zelená #58c98c 2,07, modrá #6bb3cc 2,35. Pro
  mapu stavů ve světlém režimu nejsou hodnoty.
- **Tmavá appka na vodě.** ZAVĚR bod 8 (Filip): appka se řídí nastavením telefonu, světlá je jen bez
  nastavení. Všech 31 A maket je světlých, tmavá varianta odpočtu a cíle (theme.ts `dark`, výstraha #c9922f)
  chybí. Telefon v tmavém režimu se přitom na vodu dostane taky.
- **Druhé zařízení u večerních scénářů.** R12 a R13 (uznání, oprava) mají v SCENARE.md zařízení „M, T“, ale
  nakreslené jsou jen na monitoru. Uznání večer v klubovně se nejspíš dělá z telefonu.

## Co je špatně v návrhu

### 1. Světlá appka: výstraha a „bez signálu“ v kontrastu 2,95 (R9, R10, R20–R29)
- **Nález** — #c98a12 je ve STYL.md „výstraha **okraj**“, autoři ho ale použili jako **písmo**: *○ bez
  signálu*, *◐ slabý signál*, *vyprší ve 12:10*, *vypnuté*, *⚑ protest 13:48* mají na #ffffff **2,95:1** (AA
  chce 4,5). Selhání je ve 19 A maketách. Je to přesně ta informace, kterou rozhodčí na vodě hlídá. Další
  dva úniky tmavé sady do světlé: #9aa3ac na #f7f6f3 **2,37** (R08-A *5:00* 72 px, R09/R23 *minuta*) a
  ztlumené úkony v R23-A-Ztraceno (*Odložit, OCS, Všeobecné odvolání, Zrušit rozjížďku*) **2,56**.
- **Proč to vadí** — na slunci je 2,95 nečitelné. Zrovna stav „bez signálu“ rozhoduje, jestli úkon odešel. V
  R23 má rozhodčí poznat, které úkony mu vzal Tomáš, a při 2,56 je nepřečte.
- **Návrh** — výstrahu jako písmo psát tokenem `vystraha` #8a5000 (theme.ts light, **6,51:1**), #c98a12
  nechat jen na okraj. Ztlumené úkony psát v `tlumeny` (#4a5560 7,04 / #5d666f 5,84) s čárkovaným okrajem,
  ne v šedi pod 3:1.

### 2. Appka zavádí paletu, kterou tokeny nemají (všechny A)
- **Nález** — makety appky: #f7f6f3, #4a5560, #c9ced3, #c98a12, #b3261e, plné tlačítko #14171a.
  `app/src/constants/theme.ts` light: #fbfaf8, #5d666f, #e2e0dc, vystraha #8a5000, stavZruseny #a8433a, voda
  #1f6f8b. Shoda je jen u textu. `tools/kontrola-tokenu.py` hlídá, že každý token appky má stejnou hodnotu
  na webu.
- **Proč to vadí** — při stavbě buď spadne kontrola, nebo vývojář maketu potichu přemapuje na staré tokeny.
  Pak kontrasty změřené na maketě neplatí pro to, co se postaví.
- **Návrh** — v maketách A použít tokeny z theme.ts. Když má být plné tlačítko černé místo `voda`, ať je to
  nový token na obou stranách, vyslovené a hlídané.

### 3. Hranice ovládacích prvků pod 3:1 i ve světlé appce (všechny A)
- **Nález** — obrysová tlačítka a dlaždice v appce (R09 *Odložit/OCS/…*, R10 *Vrátit poslední*, *Ukončit
  rozjížďku…*, R20 *Povolit Nerušit…*) ohraničuje jen #c9ced3: na #ffffff **1,58**, na #f7f6f3 1,47. Karta a
  pozadí se liší o 1,08. Na webu je obrys #2c3238 na #1b1f23 **1,28**.
- **Proč to vadí** — WCAG 1.4.11 chce 3:1. Na slunci je dlaždice jen text na bílé a není vidět, kde začíná
  cíl. V prvním běhu jsem totéž hlásil na webu a v maketách se to přeneslo i do appky.
- **Návrh** — obrys ovládacích prvků v `tlumeny` (≥5,8:1) nebo 2px #8a939c. #c9ced3 nechat jen na dělicí
  čáry a karty, na které se neklepe.

### 4. Mapa stavů z ZÁVĚRU bodu 9 v maketách není (průřez, M/T)
- **Nález** — ZÁVĚR chce pět významů. Makety jich mají čtyři barvy a červenou navíc:
  - **modrá** #6bb3cc = *čeká na tebe/zapsání*, ale i *obnova*, *předání*, *termín platí*, *vypsáno* a v
    R07-T *zapsaná* / *3 zapsané*. Je to zároveň barva plného tlačítka a odkazu.
  - **zelená** = *v pořádku* i *uznané*, *venku*, *zapsaná*. „Platí venku“ tak vlastní barvu nemá.
  - **žlutá** = *čeká na druhého*, ale i *host*, *předběžné*, *staví se*, *zástup*, *na vodě*. STYL.md to
    slučuje už sám.
  - **červená** pilulka *stažená* (R18-M) proti STYL („červená jen nevratné úkony a chyby“).
  - *zapsaná* je v R04/R06/R16 zelená a v R07-T modrá: jeden stav, dvě barvy u dvou autorů.
- **Proč to vadí** — modrá pilulka vedle modrého tlačítka se čte jako úkon. Předběžné a uznané výsledky se
  liší jen slovem, což byl smysl pátého významu.
- **Návrh** — jedna tabulka v STYL.md: čeká na tebe = `--pozor` (#e8a33d / světle #a05d00), čeká na druhého
  = tlumená čárkovaná, v pořádku = zelená, platí venku = `voda`, mimo hru = šedá. *Obnova*, *předání*,
  *host* jsou druh, ne stav, takže bez barvy (obrys). Ke každé barvě světlá i tmavá hodnota.

### 5. Hierarchie: červená a plná výplň nejsou tam, kde má být hlavní úkon
- **Nález** —
  - R09-A-Panel: čtyři rovnocenné dlaždice, z nichž *Zrušit rozjížďku* má 2px červený okraj a červené písmo
    18 px. Nejnevratnější úkon je nejviditelnější prvek pod odpočtem. Totéž červené orámování na první
    úrovni je v dalších 9 A maketách (`grep b3261e`), přestože STYL.md pouští červenou jen do druhého
    klepnutí. Stejný panel v R24-A-Zruseni je neutrální, takže autor se neshodl sám se sebou.
  - Co teď: R00-M má 4 a R00-T 3 stejně plná tlačítka. Nejdřív čekající úkol (*Předání lodi · nejdřív, čeká
    člověk*) odliší jen rámeček. R02-M má 2 plná (*Schválit obnovy* a *Schválit Tučňáka*). R20-A má 2 plná
    černá (*Obnovit přihlášení*, *Hotovo, jdu velet*) a přepínače *Hlásí/Troubí* ve stejné černé výplni.
- **Proč to vadí** — palec i oko jdou na nejtěžší prvek. Na vodě je to zrušení rozjížďky, v Co teď nic,
  protože je všechno stejně těžké. Vzor 2 („jeden plný úkon nahoře“) na obrazovce neplatí.
- **Návrh** — plná výplň jen u prvního úkolu Co teď, ostatní obrysově (R00-M/T). V R02-M plné jen u
  aktivního detailu. Přepínače v R20 jako přepínače, ne jako černá tlačítka. *Zrušit rozjížďku* v panelu
  neutrálně, červeně až v R24-A-ZruseniPotvrzeni.

### 6. Dvě kostry monitoru a tří telefonu (jednotnost autorů)
- **Nález** — monitor: 16 maket (autoři 1 a 2) má levý sloupec 240 px s položkami *Přihlášky do poháru*,
  *Pořadatelé a oprávnění* a regatu v něm (*Připravenost … Živé polohy*). 14 maket autora 3 (R11–R13, R28,
  R32, R34) má horní lištu s *Přihlášky ročníku*, *Oprávnění* a vodorovnými taby regaty **bez**
  *Připravenosti*. Telefon: autor 1 má hlavičku „☰ Správa · Pohár 2027 · Miloš K.“, autoři 2 a 3 hlavičku
  nemají vůbec, jen drobečky (R07, R08, R10, R14, R22, R31, R35). R34-M-ZahoditHistorii je jediná M maketa
  jako jeden panel ≈400 px vlevo a 1000 px prázdna: bez mapy trati, o jejíž historii jde.
- **Proč to vadí** — Filip na plátně uvidí dvě aplikace. Při stavbě se jedna kostra vybere náhodou a s ní i
  jména záložek.
- **Návrh** — závazná kostra M = levý sloupec (víc místa pro regatu a počty). Autor 3 přenese R11–R34 do ní.
  Telefon dostane hlavičku autora 1 všude. R34 Zahodit jako panel vedle náhledu trati.

### 7. Kontakt jako cíl o výšce 17 px (R4, R14, R0)
- **Nález** — telefon člověka, na kterého se čeká, je v T podtržený odkaz vysoký **17–18 px** (R00, R02,
  R04-T-Lod, R05, R06, R14 ×2, R16). R03-T *603 111 222* 38 px. V R10-A *‹ panel* 18 px.
- **Proč to vadí** — vzor 4 dělá z kontaktu hlavní úkon čekající věci (R4: „do 30 s“). Jako drobný odkaz ve
  větě nemá váhu ani terč. Počet klepnutí nechávám 1-ergonomii.
- **Návrh** — kontakt u čekající věci jako obrysové tlačítko „Zavolat Petrovi“ (≥44 px). Číslo zůstane v
  textu.

### 8. Drobnosti
- R34-M-Uklid: písmo **10 px** (stupnice webu končí na 12,8 px, `--pismo-popisek`).
- Délka řádku na M: R18-M-Stahnout ≈89 znaků, R03-M ≈76, R15-M-Odebrat ≈73. Věta následku nad 75 znaků se
  čte hůř (dojem z typografické praxe). Panel druhého klepnutí stačí do 40 rem.

## Zařízení
- **R7 stůl** má jen T (R07-T, 1180 px, roluje se). Prezence u stolu se dělá na notebooku nebo tabletu.
  Chybí maketa M (nebo 768): fronta vlevo, karta lodi vpravo.
- **R12/R13** chybí T (viz Co chybí).
- **Světlý T a tmavý A** chybí napříč (viz Co chybí). To je hlavní mezera zadání „na mobilu, monitoru a v
  appce“.
- R33-A (kapitán) dobře: 13 px a víc, bez ovládání.

## Otázky z maket
- **Den 3 (R23, převzetí velení)** — karta hned po doručení ano. Úkony „ztlumené, ne schované“ ano, ale
  čitelné (≥4,5, bod 1). Dnes 2,56.
- **Den 5 (dva konce dne)** — dva úkony beru, jen vizuálně odlišené. *Jedeme do přístavu* jako hlavní,
  *Uzavřít závodní den* obrysově a v druhém klepnutí (jak to má R08-T).
- **Den 11 (čas vypršení přihlášení, R20)** — ano. Čas ale písmem `vystraha` #8a5000, ne #c98a12 (dnes
  2,95).
- **Před sezónou 1 (sloupec Na koho čeká)** — ano, je to správné využití šířky monitoru. Varování ⚠ u 0
  škrtů se slovem, ne jen ikonou.
- **Po regatě 7 (otázky k aplikaci)** — jen v patě okna. Řádek *Mimo pohár* mezi úkoly vrací šum, který Co
  teď odstranilo. Výpadek načtení zůstává červeným pruhem (R00-M), to je chyba a smí být červená.
- **Před regatou 2 / R3 (co uvidí dosavadní posádka)** — blok *Co uvidí dosavadní posádka* v R03-M je dobrá
  hierarchie. Červené plné *Ano, předat* až ve druhém klepnutí sedí na STYL. Je to ale jiný tvar než dnešní
  `DruheKlepnuti` (obrys). Rozhodnout jeden tvar pro obě místa.

## Čeho se nedotýkám
Počty klepnutí a průchodů (1-ergonomie), znění vět a slov stavů (4-jazyk), správnost toků a offline logiky
(3-ux, 9-rizika), pravidla a vlajky (5-jachting). Rozhodnutí ZÁVĚRU neotvírám. Bod „Co chybí: tmavá appka“
je jen jeho důsledek (bod 8), ne spor.


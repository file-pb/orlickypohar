# 2-design — kolo 1

## Co je dobře

1. **Body na loď drží pořadí seriálu v jednom tvaru.** Řádek je loď, pod
   ní jedna tlumená řádka a vpravo zastávky (`web/app/serie/[slug]/poradi/page.tsx`
   ř. 153–159). Půjčovní loď do toho zapadne bez nového typu řádku. Kdyby
   body šly na posádku, musely by se z jedné lodi stát dva řádky nebo
   řádky bez lodi. To je v tabulce s ukotveným sloupcem nejdražší změna,
   jaká jde.
2. **Výsledky regaty už ukazují, kdo loď dnes jel.** Pod jménem lodi
   stojí kormidelník té regaty (`zavody/[zavod]/sekce-vysledky.tsx`
   ř. 34–36 a 109–116, styl `.majitel`, `globals.css` ř. 1043). U půjčovní
   lodi je to přesně informace, kterou čtenář hledá. Bod 3 návrhu
   („výsledky normální") je tak z pohledu designu správně a nic nestojí.
3. **Paleta má zavedenou kázeň „bez nové barvy“.** Stavy obsazují
   zelenou, červenou a oranžovou (`globals.css` ř. 13–22), třídy mají
   vlastní tři barvy (ř. 47–49) a úkony jsou výslovně „nekódují stav“
   (ř. 54–83). Posun v pořadí se kreslí šipkou, ne barvou (ř. 1040–1042).
   Pro půjčovní loď je to hotový precedens: rozdíl nese slovo, ne odstín.
4. **Neutrální štítek už existuje a má jasný význam.** `.stitek`
   (ř. 927–931) je tlumená pilulka a podle komentáře u `--r-stitek`
   (ř. 139–144) je to „tvar štítku, na který se neklepe“. Značka
   „půjčovní“ je přesně takový fakt: neklepe se na ni a jen popisuje.
5. **Karta prezence umí fakt jako piktogram s textem** (`Fakt`,
   `web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx` ř. 344–362). Má
   i hotový tón pro „kapitán bez účtu“ (`rp-kap-ne`, ř. 467–473). Půjčovní
   loď proto nepotřebuje nový grafický prvek. Stačí jí fakt, který už umíme
   nakreslit.

## Co je špatně

1. **Pod jménem lodi v seriálu bude půjčovna, tvářit se bude jako člověk.**
   - **Nález** — Druhá řádka v pořadí je `l.majitel` (`poradi/page.tsx`
     ř. 158). API ji skládá jako `MajitelJmeno ?? Majitel.Jmeno + " " +
     Majitel.Prijmeni` (`Features/Bodovani/PoradiEndpoints.cs` ř. 164).
     Majitel je tedy osoba se jménem a příjmením. Půjčovna se do toho
     vejde jen jako fiktivní „osoba“ nebo jméno jednatele. Obojí se pak
     vykreslí stejným písmem a na stejném místě jako „Jan Novák“ u lodi,
     kterou Novák opravdu jede.
   - **Proč to vadí** — Čtenář seriálu si přečte „LUNA · Petr Dvořák“ a myslí
     si, že Dvořák vede pořadí. U půjčovní lodi to není pravda ani jednou za
     rok. Tahle řádka je jediný lidský údaj v celém řádku seriálu, a proto
     ho čtenář bere jako „čí je to výsledek“.
   - **Návrh** — U půjčovní lodi se v druhé řádce místo majitele ukáže
     **štítek „půjčovní“** (neutrální `.stitek`, bez barvy) a za ním jméno
     půjčovny jako firmy, ne jako osoby. Kormidelníci po zastávkách do
     seriálu **nepatří**. Hlavička každé zastávky už vede rovnou do výsledků
     té regaty (`poradi/page.tsx` ř. 144–147) a tam kormidelník je. Seriál
     tak říká „loď“ a regata říká „kdo jel“, jedno klepnutí od sebe.

2. **Štítek vedle jména lodi by rozbil ukotvené sloupce na telefonu.**
   - **Nález** — Sloupec lodi má `min-width: 9rem` a sloupec bodů je
     ukotvený natvrdo na `left: 9rem` (`globals.css` ř. 1011–1019). Buňky
     se nezalamují (`white-space: nowrap`, ř. 1008). První řádka už nese
     pořadí, jméno a šipku posunu („4. Charlotte III ▲2“). Pilulka
     „půjčovní“ přidá zhruba 5 rem a buňka lodi přeroste 9 rem. Při
     vodorovném posuvu pak ukotvené body sjedou přes konec jména.
     *Odvozeno z CSS, v prohlížeči na 390 pt neměřeno.* Dlouhá jména
     tím trpí už dnes, štítek by to udělal pravidlem.
   - **Proč to vadí** — Body jsou podle komentáře u ř. 1016 „číslo, kvůli
     kterému se na ni divák dívá“. Kdyby je překryl štítek, pokazilo by to
     nejdůležitější buňku webu.
   - **Návrh** — Značka smí jen do **druhé řádky** (`.majitel`), nikdy
     na řádku se jménem. Jméno půjčovny se v té řádce zkrátí výpustkem.
     Celé jméno je na stránce Lodě ročníku ve sloupci majitele
     (`serie/[slug]/lode/page.tsx` ř. 113), kde je místo.

3. **V listině prezence půjčovní loď nejde poznat, a právě tam na tom záleží.**
   - **Nález** — V režimu listiny karta schválně skrývá kapitána
     (`karta.tsx` ř. 467, `!listina && l.kapitan`) i kategorii (ř. 575).
     Řádek lodi tak ukáže jen jméno, plachtu a typ (ř. 567–578). Půjčovní
     loď vypadá stejně jako loď, kterou pořadatel zná z minulé regaty.
   - **Proč to vadí** — Pořadatel u stolu vidí „Varianta“, vybaví si
     posádku z června a pozdraví špatné lidi. Hlavně ale nepozná, že tahle
     loď **pokaždé začíná bez kapitána** a potřebuje *Kapitána u stolu*.
     Je to jediný řádek, kde se něco musí udělat, a vypadá jako ostatní.
   - **Návrh** — Půjčovní loď dostane slovo „půjčovní“ v řádce `small` za
     číslem plachty (ř. 570–576), textem a bez barvy. Dokud nemá kapitána
     na tuhle regatu, ukáže se i v listině fakt `ty` v tónu `rp-kap-ne`
     s textem „bez kapitána“. Tón už znamená přesně tohle a nic nového se
     nekreslí. Výjimka se tak ukáže jen řádku, kterého se týká, jak chce
     `posadka-na-regatu/ZAVER.md` ř. 243–252.

4. **Návrh neříká, kam značka nesmí, a pravidlo 8 to vyžaduje.**
   - **Nález** — Tabule čte kormidelníka z účasti (`web/lib/tabule.ts`
     ř. 63 a 240) a je chráněná pravidlem 8 v AGENTS.md: nic se nesmí
     přerovnat. Odladěná cílová obrazovka appky nese třídu barevným okrajem
     dlaždice (`globals.css` ř. 40–46) a chrání ji pravidlo 7.
   - **Proč to vadí** — „Půjčovní“ je údaj pro evidenci a pro prezenci.
     Na vodě a na tabuli nemá žádnou funkci. Kdo by ho tam přidal
     „pro úplnost“, ubral by šířku jménu lodi na dlaždici a do odladěného
     rozvržení by vnesl regresi.
   - **Návrh** — Do závěru výslovně: značka se ukazuje **jen** v listině
     prezence, na kartě Lodě ve správě, na veřejné stránce Lodě ročníku
     a ve druhé řádce pořadí seriálu. Tabule, cíl, start a výsledky regaty
     zůstávají beze změny.

5. **Barva by se tu bila se vším, co už barvu má.**
   - **Nález** — Pokušení dát půjčovním lodím odstín, aby byly vidět
     „na první pohled“. Volné místo v paletě ale není. Zelená, červená
     a oranžová jsou stavy (ř. 13–22). Červená, tmavě modrá a šedá jsou
     třídy, a ty se na cíli čtou z okraje dlaždice (ř. 40–49). Tlumené
     tóny drží úkony (ř. 75–84). Každý nový token navíc kontroluje
     `tools/kontrola-tokenu.py` (ř. 26–27).
   - **Proč to vadí** — Barevná půjčovní loď by na cíli nebo v listině
     tvrdila něco o stavu nebo o třídě, a to by nebyla pravda.
     Barvoslepý by ji navíc stejně nepoznal.
   - **Návrh** — Žádný nový token. Značka je slovo v neutrálním `.stitek`
     nebo v tlumené řádce `small`, nic víc.

6. **Náhradní loď je opačný obraz, ne tentýž problém.**
   - **Nález** — U půjčovní lodi zůstává loď a mění se lidé. U náhradní
     lodi zůstává posádka i přihláška a pod ní se jednou mění trup.
     Výsledky regaty (`sekce-vysledky.tsx` ř. 104–116) mají v řádku lodi
     jen jméno lodi a kormidelníka.
   - **Proč to vadí** — Kdyby se náhradní loď vedla jako půjčovní, objevila
     by se v seriálu jako nový řádek s jednou zastávkou. Body vlastní lodi
     by měly díru (DNC).
   - **Návrh** — Vizuálně jde o jiný případ. Ve výsledcích regaty stojí
     pod vlastní lodí tlumená řádka „na lodi X“, v seriálu se neukáže nic.
     Jestli body jdou vlastní lodi, rozhodne 5-jachting. Design jen nesmí
     přidat řádek.

## Co bych potřeboval vědět

- **5-jachting** — Sešit rozhodčího (`data/2026-poradi-rozhodci.json`)
  nese jen jméno lodi, bez majitele a bez jakékoliv značky. Vede Miloš
  půjčovní lodě nějak jinak? Píšou se ve výsledcích ČSJ jako
  „loď (charter)“, nebo s kormidelníkem místo majitele?
- **4-jazyk** — Jaké slovo na štítek: „půjčovní“, „půjčená“, nebo jméno
  půjčovny samo? Potřebuju ho krátké, nejvýš asi 9 znaků, protože se vejde
  jen do druhé řádky ukotveného sloupce.
- **3-ux / Filip** — Je půjčovna v evidenci **firma se jménem**, nebo osoba?
  Dnešní tvar majitele (jméno + příjmení) firmu neumí. Bez odpovědi
  návrh 1 nejde nakreslit poctivě.
- **1-ergonomie** — Kolik půjčovních lodí je typicky na jedné regatě?
  Při jedné až dvou stačí slovo v řádku. Při pěti a víc by stálo za
  úvahu je v listině seskupit.

## Čeho se nedotýkám

- Model bodování (rozhodnuto Filipem) a otázka, komu jdou body náhradní lodi.
- Klíče, vazby a vypršení kapitána na regatu (9-rizika, 3-ux).
- Počet kroků u prezence a umístění úkonu *Kapitán u stolu* (1-ergonomie).
- Přesné znění štítku a vět u prezence (4-jazyk).
- Tabule a obrazovky appky z pravidel 7 a 8. Navrhuju jen, aby se jich
  značka nedotkla.

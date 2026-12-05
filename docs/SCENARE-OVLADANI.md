# Scénáře pro zkoušku ovládání a ergonomie

K čemu to je: **zjistit, kam se která role nedostane** a kde se cesta hledá
déle, než má. Výsledky plus audit kódu jsou podklad pro úpravy navigace — ne
seznam přání, ale seznam míst, kde někdo stál a nevěděl kudy.

Tohle je **zásobník na několik sezení, ne program jednoho odpoledne.** Jeden
člověk, který projde všechny role za sebou, přestane po druhé skupině měřit
ovládání a začne měřit, jak se aplikaci naučil a jak je unavený. Pořadatel
zkouší C; přihlášení pod účtem rozhodčího z něj rozhodčího nedělá. Co vzít
do prvního sezení, je na konci.

## Zadává se úkol, ne cesta

U každého scénáře je **Zadání** a **Pro moderátora**. Účastník slyší nebo čte
jen *Zadání* — očekávaná cesta, „čeká se", ruční adresa i organizační pokyny
pro druhý telefon jsou moderátorův list. Přečtené dohromady měří následování
návodu a potvrdí hypotézu, se kterou se do zkoušky šlo.

Napovědět se smí **až po třech minutách** a zapíše se **přesné znění nápovědy.**
Tři minuty platí na hledání odkazu. Při dávce dojezdů se zmeškaná loď musí
zachytit hned — pomoc o minutu později už zakryje selhání v tempu. **Otázky se
při rychlých dojezdech odkládají až za dávku**, jinak nestíhání vyrobí
moderátor.

## Co se zapisuje

Místo *dokončil / nedokončil* čtyři možnosti:

- **samostatně**
- **s pomocí** (a přesné znění nápovědy)
- **nedokončil**
- **zdánlivě dokončil, data nesedí** — obrazovka řekla hotovo, v datech to není
  nebo je to jinak

Dál čas, kolik špatných odboček, a jeho vlastní věta o tom, co čekal. Ta věta
je nejcennější — říká, kde čekal odkaz, který tam není.

**Co je špatná odbočka, se určí předem**, ne při zápisu: krok, ze kterého se
musel vrátit, protože na něm úkol dokončit nelze. **Jiná funkční cesta než
očekávaná není chyba** — je to zjištění o tom, kde cestu lidi hledají.

**Pozorování se zapisuje zvlášť od návrhu.** „Otevřel kalendář, pak směrnici"
je pozorování; „směrnice patří do nabídky" je návrh. Smíchané dohromady vydají
preferenci autora za zjištění účastníka.

U známého zákazu (C2, B4, B5, D4, D5) se neměří „nedokončil", ale dvě věci:
**rozpoznal důvod** a **našel skutečně dostupný další krok.** Bez toho se
v zápisu smíchá správné odmítnutí, chybějící funkce a nenalezený odkaz — a
oprava se pak navrhne na špatné místo.

Moderátor, který kouká pořadateli na telefon, při zápisu dojezdů klepnutí
propásne. Potřeba je druhý pozorovatel, nebo se souhlasem záznam obrazovky
a hlasu.

**Moderuju vlastní aplikaci**, kterou jsem napsal. Proto: zadání je napsané
předem a čte se slovo za slovem, nápověda se zapisuje v přesném znění,
a návrh úpravy nesmí vzniknout během sezení — jen pozorování.

## Kde se to zkouší a co z toho plyne

**Mock** (`tools/fake-api.py` + `npm --prefix web run dev`) na A, B, C, D, E
a F: scénáře zapisují a mažou data, na produkci nemají co dělat. Skupina B
a F1 přibyly 6. 10. 2026 (viz níž).

Mock **nic neukládá na disk.** Data načte při startu do konstanty `D`
(`json.load` v `tools/fake-api.py`) a nikdy je nezapisuje zpátky; stav žije
v běžícím procesu. Celou sestavu s databází na tomhle stroji rozjet nejde
(není tu kontejnerový běh a Docker Hub je odtud nedostupný — `README.md`,
oddíl *Rychlý start*). **Hranice závěru je tedy tahle:**

- **Co mock dokládá:** že je stav správný v běžícím procesu.
- **Co nedokládá:** trvanlivost. Zůstává neověřená a tak se i zapíše — ne jako
  úspěch, ne jako selhání.
- **„Potvrzeno serverem"** znamená **nové nezávislé načtení** bez místního
  konceptu v telefonu a porovnání **všech očekávaných údajů** (pořadí, časy,
  kódy). Zelená hláška `uloženo` sama nestačí.
- **Restart mocku během scénáře měření zneplatní.** Zapíše se jako neplatné,
  ne jako „data nesedí".

Rozlišují se tři stavy, ne dva: **místní zápis v telefonu**, **čeká na
odeslání**, **potvrzeno serverem.** Obrazovka to umí
(`uloženo / ukládám… / neuloženo`), zápis to musí rozlišovat taky.

### Co mock vymáhá a co ne

**Skupina B, posádka v A3 a F1 už jdou** (6. 10. 2026): mock umí `/ja/lode`,
`/ja/lode/{id}/kod`, `/ja/lode/{id}/pripojeni`, `/ja/pripojeni` a nároky,
včetně **platnosti kódu, přechodů rolí a odmítnutí**. Projeto scénáři B1–B5.
Účty pro ně: **`jana`** (majitelka lodi JOY, žádná role ve správě) a
**`petr`** (posádka lodi SENDY, která **nemá kapitána** — na tom stojí B5).
Jeden kód je nasazený **už prošlý** (`PROSLY`), aby se u B2 nečekalo
patnáct minut.

**Od 8. 10. 2026 mock role vymáhá.** Brána stojí na jednom místě, hned za
kontrolou tokenu, hlídá `/sprava/**` a pravidla má opsaná z `Prava.Smi`:
rozhodčí není stupeň, pověření k jedné zastávce platí jen na ni, právo na
celý web všude. Kde role závisí na tom, *co* se posílá, hlídají si to
handlery samy — stupeň workflow podle `Workflow.KdoSmi`, zařazení do poháru
podle `KdoSmiDoSerie`, vyloučení přihlášky podle `Prihlasky.cs`.

**Obrazovka nabízí jen to, co projde:** `smiZapisovat`, `smiPublikovat`,
`smiZalozit`, `smiPridatRozjizdku` i nabídka stupňů se počítají z práv toho,
kdo se ptá. Projito: rozhodčí na potvrzené rozjížďce vidí jen *Vrátit do
poháru* a *Vrátit k revizi*, správce celou sadu, a pořadatel cizí regaty
dostane „K výsledkům téhle regaty nemáš přístup".

Dvě věci z toho stojí za zapamatování, protože mění, co scénáře měří:

- **Potvrzení a publikace nejsou práce rozhodčího.** `Workflow.KdoSmi` dává
  rozhodčímu *Ověřeno*, *Schváleno* a *K revizi*; *Potvrzeno*, *Eliminováno*
  i puštění ven patří **správci**. D2 tedy rozhodčí dotáhne po *Schváleno*
  a dál to předává — zadání „pusť je ven" se bez správce nedokončí.
- **C2 není odmítnuté právo, ale chybějící funkce** — zapsat posádku ve
  správě nejde nikomu, ani v mocku, ani ve webu.

**Druhý zapisovatel na mocku je.** Mock bere token jako jméno účtu
(`TOKENY` v `tools/fake-api.py`): `filip` je správce ročníku, `milos`
organizátor jedné zastávky, `zdenek` rozhodčí celého ročníku (přidán
8. 10. 2026, aby skupina D nejela jako správce), neznámé jméno mock odmítne
čtyřistajedničkou — dřív padalo na Filipa (změněno 6. 10. 2026).
Scénář **C7 je tím celé proveditelné** — ověřeno průchodem od konfliktu
přes porovnání dvou sloupců až po ruční společný výsledek.

**Výpadek nevyrábí mock, ale zařízení:** letový režim na telefonu nebo
*Offline* v nástrojích prohlížeče.

## Co už víme z auditu kódu (6. 10. 2026)

Tyhle věci není potřeba objevovat znovu — je potřeba změřit, **jak moc vadí**:

| Zjištění | Kde |
|---|---|
| ~~Nabídka účtu se počítá **jen z rolí na ročník**. Kdo má roli na celý web a žádnou v ročníku, nevidí v nabídce ročníkové položky — ačkoliv na ty obrazovky smí a po zadání adresy ho pustí~~ | **hotovo 6. 10. 2026** — nabídka i rozcestník počítají z jedněch pravidel, která ročníková práva míchají s rolí na celý web: funkce `prava` ve `web/lib/co-smim.ts`, kterou volá `web/app/profil.tsx`. Kdo má roli jen na web, jde přes položku Správa (`maSpravu` ve `web/app/profil.tsx`); zkratky „Ročník {slug}" zůstávají schválně jen pro vlastní ročníky |
| ~~**Přihlášky nemají v nabídce položku.** Jde se na ně oklikou z kalendáře („přihlášky →") nebo z výsledků regaty („přihlášené lodě →")~~ | **hotovo 6. 10. 2026** — rozcestník ročníku vypisuje u každé regaty Výsledky · Přihlášky · Plachetní směrnice (`polozkyZastavky` ve `web/lib/co-smim.ts`, vykresluje je `web/app/sprava/[serie]/page.tsx`). V rozbalovací nabídce pod ikonkou účtu položka není a nemá být — ta vede jen na rozcestník |
| ~~**Správa nemá rozcestník.** Neexistuje `/sprava` ani `/sprava/{ročník}`; jediná navigace je rozbalovací nabídka pod ikonkou účtu~~ | **hotovo 6. 10. 2026** (70cb074) — `web/app/sprava/page.tsx`, `web/app/sprava/[serie]/page.tsx`; nabídka na rozcestník vede, `maSpravu` ve `web/app/profil.tsx` |
| **Posádku nejde zadat ve správě.** Pořadatel ji jen vidí; zapsat ji umí kapitán ve veřejné přihlášce nebo import. Kormidelník totéž | `Podrobnosti` v `prihlasky/[zavod]/page.tsx` |
| ~~**Koncept z telefonu se vydává za ztracenou práci, i když je to vlastní přepsaný zápis.** `rozdily` hází do jedné hromady řádek, který v uloženém zápisu vůbec není, a řádek, kde uložené má jiné. Obojí se vypíše pod „Proti uloženému zápisu má navíc tohle" a „počítej i s nimi", ve formuláři dokonce jako zápis, „který uložená čísla nemají" — a *Doplnit do formuláře* jedním klepnutím vrátí cizí opravu zpátky~~ | **nalezeno reprodukcí C12 a opraveno 8. 10. 2026** — `podleRizika` (`koncept.ts`) rozdíly rozděluje a obě obrazovky mají **dva seznamy**: „tohle uložený zápis vůbec nemá, bez doplnění se to ztratí" a „tady má uložený zápis něco jiného… mohl to být druhý zapisovatel, který tvůj zápis opravil". Ve formuláři jsou místo jednoho tlačítka dvě — *Doplnit chybějící* a *Přepsat rozdílná čísly z telefonu* |
| ~~**Předání opraveného zápisu zpátky rozhodčímu je tiché.** Úkol „Ověřit a pustit ven" se počítal jen pro zastávky, kde není venku všechno, takže rozjížďka, která už venku je a jen prošla revizí, rozhodčímu nenaskočila — a přitom čekala na jeho podpis~~ | **hotovo 8. 10. 2026** — přehled zastávek vydává `kPodpisu` (zapsané, ještě ne potvrzené) a `kPublikaci` (potvrzené a přesto ne venku), a „Co teď" z nich dělá **dva různé úkoly**: *Ověřit výsledky* rozhodčímu podle **stavu zápisu**, *Pustit ven* správci podle publikace. Publikace není podpis — „čísla platí" říká rozhodčí, „ať to vidí veřejnost" správce. **Od 27. 10. 2026 pouští výsledky ven rozhodčí** a *Pustit ven* je jeho dlaždice; správci zůstalo *Potvrzeno* a zveřejnění regaty (viz D2) |
| ~~**Rozhodčí se k výsledkům dostane jen přes „Co teď".** V „Celém ročníku" má Kalendář a Oprávnění, ne Výsledky, a odkazy u jednotlivých regat chtějí organizátora všechny tři. Zbývá úkol „Ověřit a pustit ven", a ten se počítá jen pro rozjížďky, které nejsou k revizi — dokud je něco k revizi, rozhodčí na tu regatu odkaz nemá~~ | **hotovo 8. 10. 2026** — položka smí mít víc podob a vybere se ta, na kterou člověk má (`prvniPlatna` v `web/lib/co-smim.ts`). Rozhodčí teď vidí Výsledky v celém ročníku i všechny tři odkazy u každé regaty, se svými popisy („Ověřit rozjížďky, vrátit k revizi a pustit ven", „Kdo přijel a koho vyloučit ze závodu"). Opsané ze serveru, který ho u všech tří pouští (`VysledkyEndpoints.PohledAsync`, `PrihlaskyEndpoints.PrehledAsync`, `SmerniceEndpoints.SmiAsync`). **„Co teď" se nechalo být**: regata vrácená k revizi čeká na pořadatele, ne na rozhodčího — ten na ni teď má odkaz, i když ho to nenutí |
| **Medailonek pořadatele je jen z kalendáře.** ~~Směrnice taky~~ — ty jsou od 6. 10. 2026 na rozcestníku ročníku | `Zastavka` v `kalendar/page.tsx`, odkaz pod `smiMedailonek`; směrnice jsou položka *Plachetní směrnice* v `polozkyZastavky` (`web/lib/co-smim.ts`) |

Prokázaná chyba z auditu je podklad pro opravu **i když ji zkouška mine.** Malá
zkouška není důkaz, že nevadí — jen ji nepotkala.

## Co našlo první sezení (9. 10. 2026)

První nález je od Filipa při vlastním průchodu, ne z auditu — a je to
blokátor podle pravidla *Kdy je toho dost*, takže šel do oprav hned.

| Zjištění | Oprava |
|---|---|
| ~~**Do editace bójí nejde vlézt z kalendáře ani z detailu zastávky.** Odkaz na bóje byl jen na rozcestníku ročníku; kalendář si svůj výpis odkazů u regaty skládal ručně (přihlášky, výsledky, směrnice) a o bójích nevěděl~~ | **hotovo 9. 10. 2026** — kalendář bere výpis z `polozkyZastavky` (`web/lib/co-smim.ts`), tedy z téhož zdroje jako rozcestník. Přibyly bóje a zmizely odkazy na regaty, ke kterým ten člověk práva nemá |
| ~~**Cesta nahoře neodpovídá tomu, jak se chodí.** U ročníku *Domů » Ročník » Správa*, kde „Ročník" mířil na **veřejnou** stránku, takže krok nahoru vedl ze správy ven; u bójí a směrnic *Domů » Kalendář » Bóje*, ačkoliv se na ně chodí z rozcestníku ročníku~~ | **hotovo 9. 10. 2026** — jeden tvar *Domů » Správa » Ročník » {regata} » {obrazovka}*, skládá ho `drobeckySpravy` (`web/app/drobecky.tsx`). Pravidlo i tabulka cest jsou v `docs/PLAN.md`, *Jak se chodí po správě* |
| ~~**Z veřejné stránky regaty nevedlo do správy nic.** Pořadatel na ní stojí (dívá se na výsledky jako divák) a do své práce se musel vracet přes nabídku účtu a rozcestník~~ | **hotovo 9. 10. 2026** — rámeček s odkazy na tu regatu pro toho, kdo na ni má práva, a na stránce ročníku odkaz na rozcestník. Mikrocache požadavek s cookie sezení nekešuje, takže se rámeček nemůže dostat k někomu jinému |
| ~~**Obrazovka bójí neřekla, čí trať se staví.** Nadpis „Bóje na trati" a nic víc — API o bójích název regaty nevydává~~ | **hotovo 9. 10. 2026** — název se bere z kalendáře (`nazevZastavky`), který smí číst každý, kdo se na bóje dostane; totéž u směrnic. Výpadek toho čtení obrazovku neshodí, jen zůstane bez názvu |

**Dvě nepravdy v mocku**, které by tohle sezení měřilo místo aplikace
(nalezeno při ověřování téhle opravy, opraveno 9. 10. 2026):

- **Kalendář mock nepouštěl pořadateli vůbec** (chtěl rozhodčího na celý
  ročník), kdežto `KalendarEndpoints.PohledAsync` pouští i pořadatele
  jediné zastávky a jen schová tlačítka. Pořadatel by v C* kalendář
  neotevřel a vypadalo by to jako chybějící právo.
- **Řádek kalendáře nabízel tlačítka a medailonek bez ohledu na roli.**
  Server je filtruje (`Kalendar.KdoSmi`, `SmiKalendar || organizator`),
  takže mock ukazoval pořadateli cizí regaty jako jeho vlastní. Teď se
  u každého řádku ptá na *tu* zastávku.

## Co odjela skupina E (9. 10. 2026)

**Odjeto reprodukcí, ne účastníkem.** E1–E5 projetá proti mocku za `filip`
a `dana`. Měří to jen to, co se bez cizího člověka změřit dá: **jestli cesta
existuje, jestli role projde a jestli data sednou.** První orientaci, čas ani
špatné odbočky to neměří — kdo aplikaci zná, nehledá. Sezení s pořadatelem
to nenahrazuje.

| Scénář | Cesta, kterou to šlo | Výsledek |
|---|---|---|
| E1 — určit kapitána | nabídka → Správa → *Lodě a kapitáni* → SENDY → *Určit kapitánem* | samostatně, data sedí (`rucne: true`, `urcil: Filip Burda`) |
| E2 — kapitán od kódu | tamtéž → LUNA → *Potvrdit kapitána* | samostatně, data sedí; **ke kontrole se ale hledá očima** (viz pozorování) |
| E3 — nahradit kapitána | tamtéž → LUNA → *Určit kapitána* z účtu, který k lodi nepatří | samostatně; Miloš kapitánem, Filip spadl na posádku, historie zapsala obojí |
| E4 — udělit roli | Správa → *Oprávnění* → Jana, organizátor, Pohár Slunce | samostatně, data sedí. **Pokračování projito:** Jana po přihlášení dostane rozcestník „pořadatel — Pohár Slunce" s oddílem *Moje regaty*; na přihlášky cizí regaty ji server odmítne a odkáže na rozcestník |
| E5 — správce celého webu | Správa → *Orlický pohár 2027* → *Kalendář ročníku* → *Upravit termín a údaje* | samostatně, data sedí (termín 15. 5. → 22. 5. 2027) |

**E5 potřebuje ročník 2027.** Ročník 2026 má všechny termíny za sebou, takže
„budoucí regatu" v něm není co přesunout; mock se pouští
s `data/2027-kalendar.json`.

### Opraveno hned

| Nález | Oprava |
|---|---|
| ~~**Mock nešel pustit na ročníku bez lodí.** `data/2027-kalendar.json` je jediný ročník s budoucími termíny, tedy jediný, na kterém jde E5 odjet — a mock na něm padal (`_nasad_kody`, `StopIteration` nad prázdnými přihláškami). Přišlo to 6. 10. 2026 s prošlým kódem pro B2 (7b277dc) a do teď to nikdo nepotkal, protože se mock pouštěl jen na 2026~~ | **hotovo 9. 10. 2026** — bez přihlášek se prošlý kód nenasazuje a ten soubor jde servírovat |
| ~~**„Potvrdit kapitán".** Tlačítko u kapitána od kódu skládalo jméno role v prvním pádě (`NAZEV_ROLE`), takže říkalo „Potvrdit kapitán", u majitele „Potvrdit majitel"~~ | **hotovo 9. 10. 2026** — `NAZEV_ROLE_KOHO` (čtvrtý pád) v `web/lib/pripojeni.ts` |
| ~~**„Jarní vítr" uložena.** Věty po zápisu do kalendáře jsou v ženském rodě podle „regaty", ale vkládá se do nich jméno regaty, které má rod svůj~~ | **hotovo 9. 10. 2026** — jméno nese i podstatné jméno: „Regata „Jarní vítr" uložena." (`kalendar/page.tsx`, funkce `hotovo`) |

### Pozorování, ze kterých návrh nevznikl

Zapsané zvlášť schválně: rozhodnout o nich patří k návrhu, ne k měření.

- **Loď ke kontrole stojí pod všemi loděmi bez kapitána.** Řadí se
  `MaKapitana`, pak `KeKontrole`, pak abecedně
  (`SeznamAsync` v `Features/Lode/Kapitanstvi.cs`; mock stejně), takže
  v ročníku, kde kapitána nemá skoro nikdo, je jediný řádek, který čeká
  na rozhodnutí, 37. z 38. Obrazovka přitom o lodích bez kapitána říká
  „normální stav — čeká na určení". Filtr, počet ani oddíl pro ke kontrole
  není a podtitulek počítá lodě bez kapitána („Čeká 36 lodí").
- **„Co teď" o kapitánství neví.** Počítá se jen ze zastávek
  (`coTeď(udelena, serie, mojeZastavky)`), takže s LUNOU ke kontrole hlásí
  „Nic nečeká."
- **Loď s posádkou a bez kapitána je k nerozeznání od lodi, ke které nepatří
  nikdo** — řádek říká jen „bez kapitána", ačkoliv `LodSpravaDto.Vazby`
  posádku nese. Loď ze zadání E1 se najde jen podle jména.
- **Panel lodi není po příchodu vidět.** Odkaz *posádka a kapitán →* vede
  na `?lod=N` na tutéž stránku; panel začíná 1705 px pod okrajem při okně
  768 px a stránka se na něj neposune (žádný fragment ani `id`). Po akci se
  poloha drží (`scrollY` 1427), takže vadí jen první příchod.
- **Hláška o udělení role v ročníku není `role="status"`** — chybová na téže
  stránce `role="alert"` má a na oprávněních celého webu mají obojí.
- **Drobečky na odmítnuté obrazovce říkají „Regata"** místo jména regaty.
  U publikované regaty je přitom jméno veřejné.

**Měřicí past, ne nález:** veřejné čtení má `revalidate: 60`
(`nacti` ve `web/lib/api.ts`), takže po přehození mocku na jiný ročník ukazuje
rozcestník ještě minutu ročníky z toho předchozího. Vypadá to jako chyba
v rozcestníku a není.

## Co odjela skupina F (9. 10. 2026)

Zase **reprodukcí, ne účastníkem** (viz skupinu E). F1 se u čerstvého člověka
měří na odbočkách, a to tahle zkouška neumí. Co změřit šlo: že cesta existuje,
že role projde a že data sednou — u F2 a F3 navíc, že **nejde uložit starší
stav** a že **neodeslaná klepnutí dojdou sama**.

| Scénář | Co se měřilo | Výsledek |
|---|---|---|
| F1 — od začátku do konce | přihlášení → připojení k lodi kódem od pořadatele → směrnice na veřejné stránce regaty → výsledek téže regaty | **řetěz projde celý**, tři zádrhely na cestě (níž) |
| F2 — Zpět | po uložení zápisu přidala cizí ruka dojezd; pak Zpět na cílovou obrazovku a klepnutí | **starší stav neprojde**: po návratu je na obrazovce čerstvý zápis (`router.refresh()` při připojení), klepnutí staví na něm a cizí dojezd zůstal — revize 3, čtyři dojezdy |
| F2 — stará adresa směrnice | stažení verze 2 z vývěsky, pak nové načtení původní adresy | **404**; nestažená verze 1 dál 200 a záznam drží kdo, kdy a proč |
| F3 — bez signálu, obrazovka zavřená | tři klepnutí s vypnutým API, pak znovu otevřená cílová obrazovka | odešla **sama, bez jediného kliknutí**; koncept z telefonu se po uložení zahodil |
| F3 — bez signálu, obrazovka otevřená | dvě klepnutí s vypnutým API, pak se API vrátilo a obrazovky se nikdo nedotkl | „neuloženo" 13:47:42 → „uloženo" do 13:48:39, tedy **v dokumentovaném půlminutovém okně** |

Všechny čtyři případy potvrdilo **nezávislé čtení zápisu z API**, ne zelená
hláška na obrazovce.

**Výpadek vyráběl vypnutý server, ne zařízení.** Pro obrazovku je to totéž
(odpověď nedojde), ale událost `online` tím nenastane — měřil se tedy
třicetisekundový časovač, ne doručení hned po chycení sítě. Na to je potřeba
telefon v letovém režimu.

### Opraveno hned

| Nález | Oprava |
|---|---|
| ~~**Pořadatel nemohl vystavit připojovací kód.** `LodNaZastavceDto` nese `LodId` od 4. 10. 2026 právě kvůli tomu, mock ho ale neposílal: skryté pole zůstalo prázdné a každé vystavení skončilo na „Kód se nepovedlo vystavit". **F1 tím začínal slepou uličkou**~~ | **hotovo 9. 10. 2026** — mock vydává `lodId`, totéž číslo jako u přihlášky |
| ~~**Soubor směrnice v mocku vůbec neexistoval.** `adresa` mířila na `/fake-soubor/…`, kde nic neposlouchalo, takže vracela 404 i před stažením — odvolání nešlo poznat od souboru, který nikdy nebyl. **F2 se o to nedalo opřít**~~ | **hotovo 9. 10. 2026** — mock skládá nejmenší platné PDF a servíruje ho, dokud verze není stažená; po stažení 404, jako když soubor zmizí z R2 |

### Pozorování, ze kterých návrh nevznikl

- **Kdo už k nějaké lodi patří, nemá v „Mých lodích" kudy se připojit
  k další.** Odkaz na `/pripojeni` je jen ve větvi „Zatím nepatříš k žádné
  lodi" (`lode.length === 0` ve `web/app/moje-lode/page.tsx`) — a právě ta
  věta vysvětluje
  všechny tři cesty. Kdo dostane kód na druhou loď, musí adresu znát.
- **Panel lodi v „Mých lodích" se neptá na roli.** Po připojení kódem se
  otevře s `?lod=…` a posádka v něm vidí *Vystavit kód* i rozhodování
  o žádostech. Server to odmítne (403) a obrazovka řekne jen „Kód se
  nepovedlo vystavit" — proti pravidlu *obrazovka nabízí jen to, co projde*.
- **Mock nemá účet bez lodi a bez role**, tedy přesně profil čerstvého
  účastníka z F1: `petr` a `jana` mají loď, `dana` a `zdenek` roli. F1 se
  proto jela Petrem, který už loď má — neměřilo se první připojení, ale
  druhé.
- **Odvolaná směrnice visí na veřejné stránce ještě do minuty.** Soubor
  zmizí hned (404), stránku regaty ale drží `revalidate: 60`. Pro F2 je to
  to podstatné: dokument je odvolaný okamžitě, odkaz na něj do minuty.
  Tatáž past při F1 na chvíli vypadala jako chybějící oddíl se směrnicí —
  stránka byla z mezipaměti z doby, kdy mock neběžel.

## Co přineslo ukazování rozhodčímu (27. 10. 2026)

Jiný druh vstupu než skupiny výš: **nikdo neodjížděl scénář.** Filip ukazoval
aplikaci Milošovi (rozhodčí ročníku) a tohle je postřeh, který při tom vznikl
jemu samotnému — tedy pozorování člověka, který aplikaci zná, ne čerstvého
účastníka. Co z téže diskuse vyšlo na pravidla, je
v `docs/OPONENTURA-ROZHODCI.md`; sem patří jen ovládání.

### Pozorování, ze kterých návrh nevznikl

Filip, 27. 10. 2026: *„když jsem Milošovi ukazoval rozdíl mezi správou pod
přihlášeným uživatelem a detailem regaty, kde se zobrazí lišta pro správu, mi
přišlo, že by stačilo jedno místo. Nevím."* Doplněno jako **podnět k rozvaze,
výslovně ne jako pokyn ke změně**, takže návrh tu stát nemá. Co se k tomu dá
doložit:

- **Vstupy do práce na regatě jsou tři, ne dva.** Rozcestník ročníku
  (`web/app/sprava/[serie]/page.tsx:166`), řádek regaty v kalendáři
  (`web/app/sprava/[serie]/kalendar/page.tsx:380`) a lišta `DoSpravy` na
  veřejné stránce regaty (`web/app/serie/[slug]/zavody/[zavod]/hlava.tsx:111`).
- **Všechny tři vypisují tentýž seznam** z `polozkyZastavky`
  (`web/lib/co-smim.ts:267`), takže obsahem se rozejít nemůžou. Komentář
  v kalendáři říká, proč to tak je: *„dvě ruční kopie se rozešly hned při
  prvním přírůstku — bóje se přidaly na rozcestník a v kalendáři na ně odkaz
  nebyl"*.
- **Každý z těch tří vznikl z jiného nálezu**, dva z nich z téhle zkoušky:
  rozcestník 6. 10. 2026 (správa neměla žádnou navigaci), odkazy v kalendáři
  9. 10. 2026 (*„do editace bójí nejde vlézt z kalendáře"*, viz *Co našlo první
  sezení*), lišta 9. 10. 2026 na vlastní žádost — v `hlavicka.tsx` je u ní
  citát *„klidně ať do správy mohu ze zastávky, když na to mám práva"*.
- **Lišta se sama označuje za zkratku, kalendář ne.** `DoSpravy` končí
  odkazem *„vše k regatě →"* na `/sprava/{ročník}#{regata}` a má dvě podoby
  podle toho, jestli člověk má práva na tu regatu, nebo jen roli v ročníku.
  Řádek v kalendáři vypisuje tytéž odkazy bez jakéhokoliv rámce okolo.

**Co se tímhle nezměřilo:** jestli ta tři místa někoho matou. Postřeh je od
člověka, který aplikaci postavil, a vznikl při vysvětlování — tedy ve chvíli,
kdy se rozdíl popisoval nahlas. Jestli si ho všimne někdo, kdo ji vidí poprvé,
a jestli mu vadí, by změřilo teprve sezení s čerstvým člověkem.

### Instalace appky mimo obchod: návod obstál (28. 10. 2026)

**První věc v tomhle projektu, kterou podle napsaného návodu provedl člověk
zvenčí — a prošla.** Filip: *„Miloš potvrdil, že podle návodu si umí stáhnout
novou verzi apky, ale automatická aktualizace by byla fajn."*

Stojí to za zápis, protože `docs/NAVOD-APPKA-AKTUALIZACE.md` vznikl
s předpokladem, že je to **past na třech místech** (prohlížeč se zeptá, systém
se zeptá, Samsung to rovnou zakáže hláškou, která zní jako virová výstraha) a že
*„kdo to nečeká, skončí u druhého kroku"*. Miloš u druhého kroku neskončil.
Buď byl návod dost podrobný, nebo byl ten předpoklad pesimistický — rozlišit to
z jednoho průchodu nejde a **netvrdím, které to bylo**. Doložené je jen, že to
zvládl.

**Druhá polovina té věty je ale zadání**, a lehčí, než vypadá: *„automatická
aktualizace by byla fajn"*. Ta je postavená od 28. 10. 2026 (`expo-updates`,
kanály, otisk nativní části), a Miloš už verzi, která ji **umí**, nainstalovanou
má. Chybí druhá strana: **není jí co poslat.** Otisk nativní části se od toho
buildu rozešel (`expo-battery` v 09:37, pak sedm bumpů v #511), takže se mu
žádná aktualizace nenabídne — ne proto, že by jeho appka neumí přijímat, ale
protože server nemá co by prošlo. Spraví to jedno nové APK, ne nová funkce.

*(Přesnější formulaci dodala 28. 10. 2026 session, která to stavěla; původně tu
stálo, že si Miloš „nainstaluje verzi, která se aktualizovat nebude" — a to
nebylo pravda ve dvou věcech: on už nainstaloval, a ta verze to umí.)*

**Poučení, které přežije tenhle případ:** návod, který učí ruční postup, má
u sebe dát datum a verzi, pro kterou platí. Tenhle říká *„tohle je naposled, co
ji musíš instalovat ručně"* — a to je pravda jen o APK, které ještě nevzniklo.

### K čemu má grafika sloužit (27. 10. 2026)

Filip na konci té série, jeho vlastními slovy: *„super škála toho, jak emotivně
zobrazit **stavy, priority, stáří, validitu**, nebo **naléhavost, či dikci**…
nebo **aktuálnost**, nebo **na něco navést**."* Záměr k tomu řekl dřív:
*„co nejvíce využít možnosti grafiky pro zpřehlednění stavu a ergonomie."*

**Je to osm os, a projekt dnes nese dvě.** Zapsané proto, že tři z nich jsme
vůbec neotevřeli a bude se k nim chtít vrátit:

| Osa | Čím se nese dnes |
|---|---|
| **stav** | barva (zastávka i trať, výčtově), **od 28. 10. 2026 i rámeček karty** s popisem v horní hraně |
| **navedení** | prstenec u výstražné tečky, *„tohle si všimni"*; a textem „Co teď" |
| **dikce** | **od 28. 10. 2026 barva pruhu a výplň štítku** na vývěsce ve správě i na tabuli |
| **průběh a výsledek** (*„že něco probíhá a jak to dopadlo"*) | **od 28. 10. 2026 i ve správě**: číslo rozjížďky svítí výplní, odjetá je obtažená, zrušená přeškrtnutá |
| **stáří** | jen text (*„hlásí se · stárne · nehlásí se"*, *„naposledy před X"*), v appce dokonce dvoustupňově — **návrh obrysem je v artifactu, nezavedený** |
| **naléhavost** | nic; kandidát je tloušťka okraje |
| **priorita** | nic; dnes ji nese pořadí v seznamu a nic víc |
| **aktuálnost** | nic — a není to totéž co stáří: stará poloha pořád platí, neaktuální ne |
| **validita** | nic; nejblíž je k ní šrafa u nezveřejněné regaty, ale ta je o něčem jiném |

*Řádky nad čarou (stav, navedení, dikce, průběh) jsou obsazené; čtyři spodní
začínají od nuly a nemá je kdo rozhodnout, viz „Co zůstalo otevřené" níž.*

**Poslední řádku Filip doplnil jako devátou** a je jediná, kde projekt kus
práce už odvedl — jen na jednom místě. Na tabuli ji nesou **dva kanály
najednou**: panýlek rozjížďky *„svítí výplní, ne jen barvou číslice — odjetá
vedle něj je jen obtažená"* (tedy **výplň = probíhá**), a k tomu semafor, kde
`sviti-ceka` je žlutá a `sviti-jede` zelená, obojí se září. „Jak to dopadlo"
pak nese barva: zrušená rozjížďka si drží přeškrtnuté číslo, *„ať je po ní
stopa"*.

Ve správě z toho není nic. `StavRozjizdky` má *plánovaná · probíhá · dokončená
· zrušená*, ale v seznamu rozjížděk se to pozná jen ze štítku — tedy čtením.
**Je to tedy devátá osa, která má hotový vzor uvnitř projektu a stačí ho
přenést**, na rozdíl od priority nebo aktuálnosti, kde se začíná od nuly.

**Nejlevnější z celé tabulky je ale dikce.** Druh zprávy se u vývěsky
zadává a ukládá, takže rozdíl mezi klidným oznámením a výstrahou už v datech
leží — jen se nikde neukazuje. Sdělení *„start se odkládá o tři čtvrtě hodiny"*
a *„čeká se, až přejde bouřka"* dnes vypadají na tabuli stejně.

**Pravidlo, které z té série vyšlo** a platí na kteroukoli z os: každá informace
dvěma kanály, aspoň jeden musí přežít ostré světlo i barvoslepé oko, a hodnoty
pro tmavý režim se mají vidět, ne spočítat. Čtyři pokusy o jeden stín jsou toho
doklad.

### Stíny v tmavém režimu nejsou vidět (27. 10. 2026)

Filip: *„asi potřebuji stíny i pro dark režim."* Zní to jako poznámka na okraj,
ale je to doložitelné: **stíny nejsou v tokenech a v tmavém bloku se nepřebíjí
ani jeden** (`box-shadow` se v `@media (prefers-color-scheme: dark)` nevyskytuje
vůbec, zatímco `rgb(0 0 0 / …)` je v souboru šestnáctkrát).

Čeho se to týká:

| Prvek | Stín | V tmavém |
|---|---|---|
| `.profil .nabidka` — nabídka pod ikonkou účtu | `0 8px 24px rgb(0 0 0 / 0.14)` | **neviditelný** |
| `.menu .nabidka` | totéž | **neviditelný** |
| `.paticka-pocasi` — lišta počasí | `0 -4px 16px rgb(0 0 0 / 0.12)` | **neviditelný** |

U lišty počasí je u toho i důvod, proč tam stín je: *„Stín vzhůru, ať je poznat,
že lišta leží na obsahu, a ne v něm."* Právě to se v tmavém režimu ztratí —
a ztratí se to i u obou nabídek, které se pak neoddělí od obsahu pod sebou.

**A projekt na to už jednou narazil a vyřešil to ad hoc.** Karta na tabuli má
`box-shadow: … rgb(0 0 0 / 0.55)` — **čtyřnásobek** proti nabídkám. Tabule je
přitom vždycky tmavá, takže někdo tu hodnotu musel zvednout, aby byl stín vidět.
Je to tedy hotový důkaz, že na tmavém pozadí je potřeba jiné číslo; jen zůstal
u jediného místa a nezobecnil se.

**Směr rozhodl Filip (27. 10. 2026): „myslel jsem, světlý stín."** Tedy ne
zesilovat černou jako na tabuli, ale v tmavém režimu **oddělovat světlem**.

**Na tmavém podkladu je světlý celý stín, ne jen obrys** (Filip, 27. 10. 2026:
*„obrys asi není problém, spíš ten stín na dark asi nebude moc být tmavý ale
bílý"*). Je v tom obrácená logika, ne jiné číslo: ve světlém režimu prvek **vrhá
stín**, protože zaclání světlo; na tmavém podkladu naopak **vyzařuje**, protože
co je výš, zachytí víc světla. Černá rozmazaná vrstva tam tedy nemá co dělat —
nepřidá nic a jen visí v kódu.

Tvar, na kterém to po čtyřech pokusech stojí: **bílý obrys, který odděluje
(`0 0 0 1px rgb(255 255 255 / 0.30)`), a bílý rozptyl pod ním, jehož síla se
ladí**. A platí to i obráceně: ve světlém režimu je bílý obrys k ničemu a zbyde
jen tmavá vrstva, takže to opravdu musí být token přebíjený v obou tmavých
blocích, ne jedna hodnota pro obojí.

*Mezikrok za zaznamenání: napřed jsem tvrdil, že se pod světlým obrysem nechá
tmavá vrstva „pro hloubku". To bylo špatně a Filip to vytkl nad ukázkou. Je to
tentýž omyl jako u hodnot — odvozoval jsem ze světlého režimu místo abych se
podíval na tmavý.*

Vzorec na přebíjení projekt má — barvy jsou tokeny přebíjené ve dvou tmavých
blocích, stín by se choval stejně. Konkrétní čísla ale patří k vidění, ne
k počítání.

**Zavedeno 28. 10. 2026**, viz oddíl níž — včetně toho, že obrys vlastní
okraj prvku nahrazuje, a včetně jedné pasti, na které token nefungoval
vůbec.

### Devět os: co se zavedlo (28. 10. 2026)

Zavedené jako **systém, ne jako úpravy stránek** — barva i stín jsou token
na `:root` přebíjený v obou tmavých blocích, takže se příště nemusí
rozhodovat znovu.

**1 · Stíny jsou tokeny a v tmavém režimu se obracejí.** `--sila-vyzareni`
(0,09, mezi variantami 3 a 4 z ukázky), `--stin-nabidky`, `--stin-listy`
a `--stin-karty-tabule`. Na tmavém podkladu je světlý **celý** stín: bílý
obrys `0 0 0 1px rgb(255 255 255 / 0.30)` odděluje, bílý rozptyl zvedá,
černá vrstva tam není vůbec. Obrys přitom **nahrazuje** vlastní okraj prvku
— u obou nabídek i u lišty počasí jde `border-color` v tmavém režimu na
`transparent`, jinak se kreslí dvojitá linka a světlejší z ní dělá celou
práci stejně. Karta dojezdu na tabuli přestala být výjimkou s
`rgb(0 0 0 / 0.55)`; má týž tvar, jen v `--tv`.

*Co se při tom našlo:* `--stin-karty-tabule` napřed stál na `:root`
a nefungoval vůbec. Hodnota má rozměry v `--tv`, které je definované až na
`body:has(.tabule)`, takže se `var(--tv)` na `:root` nevyhodnotilo, celá
vlastní vlastnost byla neplatná a `box-shadow` spočítaný prohlížečem hlásil
`none`. Token proto bydlí u `--tv`, ne u ostatních stínů. Bez pohledu do
spočítaného stylu by to prošlo jako hotové.

**2 · „Probíhá a jak to dopadlo" je i ve správě.** Číslo rozjížďky nese
stav tak, jak to umí tabule: probíhající **svítí výplní** (oranžová
`--pozor`), odjetá je obtažená zeleně, zrušená si drží přeškrtnuté číslo.
Vedle čísla stojí slovo — *jede se · odjetá · zrušená* — a plánovaná je
schválně beze slova, protože je to výchozí stav většiny řádků v seznamu.

*Upřesnění proti zadání:* v seznamu se `StavRozjizdky` nepoznal „jen ze
štítku", **nevykresloval se vůbec**. `RozjizdkaSpravaRadek` ho v řádku
posílal, ale stránka sahala jen na `stavVysledku`, a to je jiná otázka —
stav zápisu říká, kdo za čísla ručí, stav rozjížďky, co se děje na vodě.
Štítek proto zůstal a číslo dostalo svoje.

**3 · Dikce zprávy je vidět.** Ve správě nese druh zprávy pruh u levé hrany
řádku a štítek: výstraha je **vyplněná naplno** (jediná taková — je to ta
jedna věc, kterou nikdo nesmí přehlédnout), změna programu má oranžový
obrys a podbarvení, oznámení zůstává bez barvy, protože kdyby svítilo
všechno, nesvítí nic. Na tabuli dikce byla, ale změna programu měla jen
barvu linky proti výstraze se dvěma kanály — dostala podbarvení taky.

**4 · Stav regaty je v rámečku karty, publikace šrafou.** Barva jde do
okraje, popis se posadí do jeho horní hrany, a jsou to **dvě nezávislé
osy**: publikace nesmí dostat barvu, tu už má obsazenou stav. Šrafa žádnou
nemá, takže se vedle něj vejde. Platí na rozcestníku ročníku i v kalendáři
správy; štítek *„nezveřejněno"* u karty zůstává, protože šrafa říká „něčím
se to liší" a slovo říká čím.

*Co se při tom našlo:* šrafa z `--zvyrazneni` byla v tmavém režimu
prakticky neviditelná (`#232830` na `#1b1f23`) — kanál, který měl nést
publikaci, nenesl nic. Má teď vlastní token `--srafa`, obě hodnoty vybrané
pohledem na čtyři síly vedle sebe.

**Dvě barvy navíc, obě pojmenované podle významu.** `--pozor` je oranžová
„právě teď" — projekt ji používal natvrdo na třech místech (panýlek *jede
se*, změna programu, stárnoucí poloha v náčrtu) a všechna tři znamenají
totéž. `--pozor-pismo` je tatáž barva stažená do čitelna: `--pozor` je
laděná na výplň a drobné písmo v ní je na bílé sotva čitelné. V tmavém
režimu se ty dvě rozcházet nemusí.

**Ověřeno** v obou režimech a na šířce telefonu (375 px): rozcestník,
kalendář správy, seznam rozjížděk se všemi čtyřmi stavy, vývěska ve správě,
obě nabídky v hlavičce, lišta počasí a tabule. Stav rozjížďky *Probiha*
v mocku nestojí, musel se do dat dosadit.

### Co zůstalo otevřené

**Čtyři osy, které nemá kdo rozhodnout.** Priorita, naléhavost, aktuálnost
a validita v tabulce výš začínají od nuly — není to práce na vizuálu, ale
rozhodnutí, co která z nich vlastně znamená:

- **priorita** — podle čeho se řadí, když ne podle času? Dnes ji nese
  pořadí v seznamu a nic víc.
- **naléhavost** — kandidát je tloušťka okraje, ale ta kartu opticky
  zmenší, takže jeden stupeň, ne škála.
- **aktuálnost** — není to totéž co stáří: stará poloha pořád platí,
  neaktuální ne. Nejdřív je potřeba říct, co v téhle aplikaci zastará.
  **Jeden změřený případ už je:** tabule uměla říct *„Čeká se na rozpravu"*
  i hodinu po rozpravě, protože ta věta stála jako poslední možnost v řadě
  podmínek a platila vždycky, když neplatilo nic jiného (nález 9
  v `docs/TABULE-DIVAK.md`, opraveno 28. 10. 2026). Věta byla pravdivá, jen
  přestala být aktuální — a nic na obrazovce to nepoznalo. Kde ta věta
  vzniká, rozhoduje teď `stavDne` v `web/lib/rozjizdky-tabule.ts`.
- **validita** — nejblíž je k ní šrafa u nezveřejněné regaty, ale ta je
  o něčem jiném, a šrafa je teď obsazená publikací.

**Obrys jako stáří informace** (Filipův nápad, 27. 10. 2026) je
**zavedený v přehledu živých poloh ve správě** (28. 10. 2026, „jen správa" —
Filip). Ukázka, ze které se rozhodovalo:
<https://claude.ai/artifact/RrCtSFm35JvqbsQKbXES83>. Na tabuli nejde, a je to
vysvětlené u první otázky níž.

**Proč to nemůže být plynulé, ačkoli nápad stál právě na spojitosti.**
Telefon odesílá nejvýš jednou za minutu (`ZIVE_MS = 60_000`,
`app/src/lib/tracker/nahravani.ts`), takže i lodi, u které všechno funguje,
stáří pokaždé přejede od nuly k minutě a zase spadne. Plynulý obrys by
z toho udělal pole, kde pětatřicet řádků dýchá každý ve svém rytmu — pohyb,
který nic neznamená, na obrazovkách, jejichž pravidla znějí *„nic se
nehýbe"* a *„blikající prvek v jedné ruce na motoráku je šum"*. **Proto
stupně, a první musí být plochý a aspoň minutu široký.**

**Stupeň to sám o sobě ale neřeší, a první verze návrhu na tom stála.**
Lámala škálu na jedné minutě — jenže minuta je *horní hranice* toho cyklu,
takže ji zdravá loď překročí jednou za minutu, každá ve své fázi. Při
pětatřiceti lodích vyjde změna někde na obrazovce **zhruba každých 1,7 s**,
pořád, i když je všechno v pořádku. Týž pohyb, jen o stupeň hrubší.
Upozornila na to session auditu rolí (28. 10. 2026);
**práh musí ležet nad odesílacím oknem, ne na něm**.

**Ta čísla ale platí jen tam, kde se stáří měří proti hodinám — a to jsou
zrovna dvě různé obrazovky.** Táž session to vzápětí sama zpochybnila;
dohledáno v kódu vychází takhle:

| Kde | Čím se měří | Co z toho plyne |
|---|---|---|
| **správa** (`tracker/[zavod]/zive.tsx:129,299`) | `ted` je `snimek.ted`, tedy **čas serveru**, a `lod.stav` počítá `PolohySprava` proti `TimeProvider` | stáří zdravé lodi doopravdy přejíždí 0 → 60 s a padá zpátky; **sweep je skutečný** |
| **tabule a mapa** (`mapa-trackeru.tsx:825` + `589` + `1019`) | `stariS = cas - posledni.cas`, kde `cas` živě drží `konec`, a `konec` je **nejčerstvější bod celého pole** | stáří je relativní vůči nejčerstvější lodi, ne vůči hodinám; mění se po dávkách, jak data docházejí |

Obrys se navrhuje **do správy**, takže pro něj ten důvod platí beze změny.
Na tabuli má totéž číslo jiný tvar — a tam je to stejně bezpředmětné,
dokud se nerozhodne první otázka níž.

**Dvě obrazovky si přitom neříkají totéž slovem „stáří".** Na tabuli má
loď, která zrovna ohlásila polohu, nulu bez ohledu na to, kolik je hodin —
takže kdyby umlklo celé pole naráz, čísla u jednotlivých lodí se nehnou.
Proto má tabule na stáří dat vlastní ukazatel (`tabule-stari-kolecko`).
Obrys by ten význam zdědil, a je to jiný význam než ve správě.

**Změřit to tady nejde ani v jednom případě.** Mock nastavuje `stari`
napevno podle pořadí lodi — `0.0`, každá třetí `150.0`, každá pátá mlčí
(`tools/fake-api.py:1171–1173`) — a s časem se to nemění vůbec. Žádný
sweep v něm nemůže vzniknout, takže měření v mocku nemůže selhat, a tím
pádem nic nedokládá. Rozhodne až první skutečný provoz telefonů; do té doby
je to **přečtený mechanismus, ne změřený nález**.

**Navržené tři stupně**, všechny prahy z kódu, žádný vymyšlený:

| Obrys | Práh | Odkud to číslo je |
|---|---|---|
| plný, se září | ≤ 2 min | nad odesílacím oknem; appka ten práh má (`stari > 2 * ZIVE_MS`) |
| slabý | 2–5 min | konec `PolohySprava.Starne` |
| žádný, řádek ustoupí | > 5 min | `Nedostupna` |

**Na tabuli je to jiná obrazovka.** Tabule si pořadí přerovnává sama:
`seradNaVode` (`web/lib/poradi-na-vode.ts`) propadne nedostupnou loď pod
všechny, co ještě jedou, takže na pěti minutách řádek **skáče v seznamu**.
Kdyby se ve stejnou chvíli měnil i obrys, je to jedna událost a dvě změny
a loď kmitající kolem pěti minut by lezla nahoru a dolů *a* blikala. Obrys
tam proto musí skončit **přesně v tom okamžiku, kdy se řádek propadá**, ne
o stupeň dřív.

**Obrys nese jas, ne barvu.** Barva je obsazená — stáří ji dnes má na textu
(`.nacrt-cerstva` zelená, `.nacrt-starnouci` oranžová, `.nacrt-nedostupna`
červená). Kdyby ji dostal i obrys, je to totéž podruhé, ne druhý kanál.
Jas navíc projde barvoslepým okem beze zbytku. Text zůstává: obrys dává
přehled o poli, text číslo o jedné lodi.

**Kde to chybělo nejvíc, a kde je to teď:** přehled živých poloh ve správě
(`tracker/[zavod]/zive.tsx`). Měl na řádku třídy `tracker-cerstva ·
tracker-starne · tracker-nedostupna`, ale **v CSS k nim nebylo nic** — stáří
tam bylo čistě text ve dvou sloupcích. Obrys má vlastní třídy
(`stari-hlasi · stari-dlouho · stari-nehlasi`), protože ty původní se lámou
na minutě, tedy uvnitř odesílacího okna.

Dvě věci, které si z provedení zaslouží zápis:

- **Obrys je `inset` a kreslí se po buňkách.** Tabulka sedí v `.tabulka-obal`
  s `overflow-x: auto`, takže cokoli nakresleného vně řádku se ořízne;
  a `box-shadow` na `<tr>` se při `border-collapse: collapse` nekreslí vůbec.
  Vnitřní svislé hrany se zhasínají `clip-path`, jinak by z obrysu bylo pět
  rámečků vedle sebe místo jednoho kolem řádku.
- **Horní hranici neurčuje číslo v kódu obrazovky, ale `stav` z API.** Pět
  minut leží v repu na třech místech, takže čtvrtá kopie by byla čtvrté
  místo, kde se to může rozejít. Tím se zároveň splnil ten předpoklad níž,
  aniž by se do té trojice muselo sáhnout.

**Rozhodnuto: svítí čerstvé, a jen ve správě** (Filip, 28. 10. 2026).
Obrys drží původní metaforu — čerstvé svítí, staré vychládá. Opačná
možnost byla neznačit nic, dokud je všechno v pořádku, a obrys dát *až*
lodi, která se dlouho neozvala; je obhajitelná (*„kdyby svítilo všechno,
nesvítí nic"*), ale obrátila by význam a projekt schválně drží, aby se
tatáž věc četla na obou obrazovkách stejně.

**Volit mezi nimi ale nakonec nebylo potřeba, a je to zapsané jako nález
14 v `docs/TABULE-DIVAK.md`.** Zmrazený kanál poloh — tedy „telefony
umlkly, API odpovídá dál" — nechal na tabuli všech sedmnáct řádků na
`před 0 s` jako čerstvé, a kolečko stáří to nezachytilo, protože drží
stáří **snímku**, ne poloh. Obrys postavený na tom relativním stáří by
v zamrzlém poli **svítil „čerstvé" u všech lodí**, tedy lhal by přesně
v tom jediném případě, kvůli kterému existuje. Z toho plyne pravidlo
jednodušší než volba polarity: **obrys musí sedět na stáří měřeném proti
hodinám.** Správa takové má, tabule ne — `web/lib/stopy.ts` pole `stav`
z API vůbec nepřebírá a obrazovka si ho počítá znovu a jinak. Dvě
obrazovky s touž značkou v opačném významu proto nehrozí: druhá ji nemá.
Kdyby ji jednou dostat měla, musí napřed přestat to pole zahazovat —
a vzor, jak se o `stav` ze serveru opřít, je odzkoušený tady.

**Zbývají dvě věci k rozhodnutí:**

- **Láme se barva textu tam, kde obrys?** Dnes se text přebarvuje na minutě
  (`STARNE_PO_S = 60`), tedy uvnitř odesílacího cyklu. Je to **tentýž
  problém, který posunul obrys na dvě minuty**, jen u textu žije v kódu
  dávno a nikdo ho nenahlásil: na tabuli s pětatřiceti loděmi se někde na
  obrazovce přebarvuje text každých pár vteřin. Posunout i text, nebo nechat
  dva prahy, protože odpovídají na dvě různé otázky?
- **Platí to i jinde než na polohách?** Stejně spojité je stáří u zápisu
  čekajícího na podpis nebo u tratě čekající na přijetí.

**A jedna věc, která zůstává.** Práh pěti minut je v repu
**dvakrát**, pokaždé jako vlastní konstanta — `NEDOSTUPNA_PO_S`
v `web/lib/rezie-tabule.ts` a totéž číslo v `web/app/mapa-trackeru.tsx` —
a k tomu je autoritativní hodnota v C# (`PolohySprava.Starne`), ze které
server počítá stav, který posílá. Dokud se o to číslo nikdo neopře, nevadí
to; jakmile se o něj opře škála, opře se o tři kopie, které se můžou
rozejít. Zavedený obrys se o to číslo **neopírá** — bere `stav` z API —,
takže to není blokace; sloučit je zůstává úklid, který se dřív nebo později
vyplatí.

**Publikace regaty na rozcestníku ročníku** se nedá ukázat: `ZastavkaVysledkyDto`
ten příznak nevydává (`VysledkySprava.cs`), kdežto v kalendáři správy ano.
Šrafa je proto zatím jen v kalendáři. Dotáhnout to znamená přidat pole do
API a přegenerovat klienta (`packages/api-client/generuj.sh` potřebuje
běžící API), ne změnit stránku.

### Pruh partnerů ve správě (27. 10. 2026)

Filip za Miloše: *„rozhodčí, pořadatel a výše nepotřebuje vidět ten spodní pruh
s těmi partnery. Nikde."*

**Proč to nejspíš říká, a je to silnější důvod než estetika:** pruh je **pevný
u spodku okna** a zabírá `--paticka`, tedy **4,75 rem** (na užším okně 4 rem) —
zhruba 76 px. Na telefonu na výšku je to přes desetinu obrazovky, trvale,
a rozhodčí u vody pracuje právě na telefonu. Komentář u komponenty to ostatně
říká sám: *„Je na očích pořád, proto je nízký."*

**Kde se bere:** `<Partneri />` stojí v **kořenovém layoutu**
(`web/app/layout.tsx:115`), takže je na každé stránce webu včetně celé správy.

**Vzorec na to existuje a je použitý.** `--paticka` se už jednou přepisuje podle
kontextu: `body:has(.tabule) { --paticka: calc(3.6 * var(--tv)); }`
(`globals.css:2746`). Totéž by šlo pro správu — pruh skrýt a `--paticka`
vynulovat, aby po něm nezbyla díra.

**Jedna vazba navíc, kterou je potřeba ohlídat:** na `--paticka` nesedí jen
odsazení stránky, ale i **lišta počasí** (`.paticka-pocasi { bottom:
var(--paticka) }`, `globals.css:2034`) a jeden pevný prvek vpravo dole
(`bottom: calc(var(--paticka) + 0.75rem)`). Po vynulování oboje sjede k hraně
okna — správně, ale je to druhý efekt, ne vedlejšák.

**A jedna věc, která není technická.** Loga partnerů bývají závazek, ne
dekorace; mezi nimi je i ČSJ, se kterým pohár *„komunikuje"*
(`docs/OPONENTURA-ROZHODCI.md`, střípek 5). Skrytí se týká jen přihlášených
s rolí — **veřejnost, závodníci i tabule je vidí dál**, takže slib drží. Stojí
za vyslovení jen proto, aby to bylo rozhodnutí, a ne vedlejší účinek úklidu
obrazovky.

**Zapsáno bez návrhu**, s jedinou otázkou k rozhodnutí: týká se to **jen
`/sprava/**`**, nebo i veřejných stránek, když se na ně dívá přihlášený
pořadatel? Miloš řekl *„nikde"*, což zní na druhou možnost — a ta je širší, než
na kterou stačí `body:has()`, protože veřejná stránka regaty je tatáž pro
všechny.

### Návrh zrušit rozcestník ročníku (27. 10. 2026)

Filip, nad snímkem obrazovky `/sprava/2027`: *„tohle je asi zbytečná obrazovka
když použijeme tu /serie/2027/zavody/jarni-vitr a při přihlášení tam doplníme
všechny linky v tomto režimu. Stačí asi hezky ta lišta a je to ne?"*

**Kus pravdy v tom je:** karty regat na rozcestníku vypisují tytéž odkazy, které
dává lišta `DoSpravy` i řádek v kalendáři — z `polozkyZastavky`, tedy třetí
opis téhož (viz pozorování výš). Kdyby se zrušily, nic se neztratí.

**Tři věci ale lišta nahradit nemůže**, a jedna z nich ten návrh dnes rovnou
blokuje:

**(1) Stránka nezveřejněné regaty neexistuje.** `ZavodEndpoints.cs:207–208`
vydává detail jen při `z.Publikovano && z.Serie.Publikovano`, jinak 404.
A **publikaci dělá správce**, ne pořadatel. Takže dokud regatu někdo nezveřejní,
nemá kam lištu pověsit — a to je přesně doba, kdy se na ní nejvíc pracuje:
vypsání, přihlášky, směrnice, stavba trati. Na snímku je to vidět: *Jarní vítr*
má štítek **vypsáno**, ostatních sedm **plánováno**. Pro pořadatele plánované
regaty by cesta do práce nebyla žádná.

**(2) „Co teď" je přehled napříč regatami.** Vydává úkoly, které na stránce
jedné regaty položit nejde — *„Opravit vrácené výsledky — {regata}"*
pořadateli, *„Zapsat dojezdy / Chystá se {regata}"*, a rozhodčímu
*„Ověřit výsledky — {regata}: 3 ze 4 rozjížděk čeká na tvůj podpis."*
Rozhodčí ročníku má **osm regat** a tohle je jediné místo, které mu řekne,
u které z nich něco visí. Bez něj by otevíral osm stránek.

A hlavně: **„Co teď" vzniklo jako oprava nálezu.** Předání opraveného zápisu
zpátky rozhodčímu bylo tiché (viz *Co už víme z auditu kódu*, oprava
z 8. 10. 2026) a tohle je ta oprava. Zrušit ho znamená vrátit tu tichost.

**(3) Věci celého ročníku nepatří žádné regatě** — kalendář ročníku, oprávnění,
výsledky za ročník. Na stránce jedné regaty pro ně místo není.

**Čím se Filipův dojem naplní, aniž by se něco ztratilo:** zeštíhlit rozcestník
na **„Co teď" + Celý ročník** a karty regat z něj vyhodit. Zbude krátká
stránka, na kterou se chodí jednou za den pro odpověď „kde mě něco čeká",
a odkazy na jednotlivé regaty se berou z kalendáře nebo z lišty. Tím zmizí
i ten třetí opis `polozkyZastavky`.

**Zapsáno bez rozhodnutí.** Pokud by se mělo jít cestou „jen lišta", musí
napřed vzniknout to, co dnes není: **stránka regaty dostupná i nezveřejněná
tomu, kdo na ni má práva**. Vzorec na to projekt má (mikrocache nekešuje
požadavek s cookie sezení, takže se lišta nemůže vydat cizímu), ale je to změna
v API, ne v rozvržení.

### Zadání na ovládání od startéra

Z téže diskuse, a je to **nejtvrdší ergonomické zadání, jaké projekt zatím
dostal** — protože není formulované přáním, ale podmínkami provozu. Miloš
o startovní proceduře:

> *„Hele ale já spustím startovní proceduru. Musí to být jednoduše a jedním
> tlačítkem, mobil mi nesmí usnout a musím na něj dobře vidět. Nemůžu v jedné
> ruce držet megafon, dalekohled a řídit motorák, koukat kdo je přes čáru a do
> toho vyplňovat formulář v appce."*

Filip k tomu: *„To byla samozřejmě nadsázka, ale vcelku trefná."* Co z toho
plyne na ovládání, bez návrhu řešení:

- **Jedna ruka, a ta druhá drží něco jiného.** Nejde o počet klepnutí celkem,
  ale o počet klepnutí **za jedné ruky a v pohybu na vodě**.
- **Obrazovka nesmí zhasnout** po dobu procedury. Dnes to neřeší nic — appka
  je na nahrávání trasy, kde na probuzené obrazovce nezáleží.
- **Čitelnost na přímém slunci** na vodě, ne v klubovně. Zkouška u stolu tohle
  nezměří; měřit se to dá jen venku.
- **Žádné formuláře za jízdy.** Vyplňování patří před proceduru (čas startu
  z rozpravy) nebo za ni (cíl), ne doprostřed.
- **Odpočet musí být čitelný na dálku** — Filip: *„veliký odpočet… něco jako
  count down"*.

Pravidlová část téhož střípku (co se v proceduře děje, jaké jsou lhůty a co
pravidla říkají o trestech) je v `docs/OPONENTURA-ROZHODCI.md`, nálezy R11
a R12. **Pozor při zkoušce:** co tam stojí o deseti minutách a o tlačítkách
s loděmi, se podle pravidel dělí na dvě různé věci s různými lhůtami — scénář
se podle toho návrhu psát nemá, dokud to není rozhodnuté.

**Pro tohle zkouška u stolu nestačí.** Zbylé skupiny se dají odjet reprodukcí
nebo v klubovně; tohle ne — měří se jedna ruka, slunce a houpající se motorák.
Dokud se to nezkusí na vodě, zůstává to zadání, ne ověřená vlastnost.

**Jedna věc z toho už hotová je:** `useDisplejSviti`
(`web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/cil/cil.tsx:826`) drží Wake
Lock po celou dobu, co je cílová obrazovka otevřená, a po přepnutí aplikace si
ho vezme znovu. Požadavek *„mobil mi nesmí usnout"* je tedy vyřešený — jen na
jediné obrazovce.

### Vada z provozu: nově přihlášená loď se v seznamu neobjeví

**První střípek, který hlásí, že něco nefunguje** — a je z provozu, ne
z reprodukce. Filip, 27. 10. 2026:

> *„Mj všml jsem si, že když jsme po startu rozjížďky přihlásili novou loď, tak
> se hned nezobrazila v seznamu v apce. A web jsme museli obnovit."*

**Čím to je, doloženo zdrojákem.** Cílová obrazovka je **schválně** postavená
jako snímek k okamžiku otevření, a vlastní komentář to říká:

> *„Stav se bere z vlastností **jen při připojení**. Tlačítko Zpět ale umí
> stránku obnovit z mezipaměti routeru, se zápisem z doby, kdy se odešlo — a
> první klepnutí by pak odeslalo celou starou sadu a novější výsledky smazalo."*
> — `cil.tsx:212–216`

Proto se při připojení volá `router.refresh()` **jednou** (`cil.tsx:218`,
závislost `[router]`) a dál už se nic nenačítá. Rozdíly proti serveru se počítají
*„z podoby, se kterou se stránka otevřela — `key` stránky se při změně zápisu
vymění, takže čerstvější už nebude"*.

Čtení samo cache nemá (`web/lib/prihlasky.ts` čte s `cache: "no-store"`) a
`revalidatePath` se v projektu nevolá nikde, takže to není minutová cache ani
mikrocache — **je to návrh té obrazovky**.

**Proč to není jen kosmetika.** Loď, která dorazí na regatu později a přihlásí
se mezi rozjížďkami, se na otevřené cílovce neobjeví — a **nejde jí zapsat
dojezd**, dokud se stránka neobnoví. Na vodě přitom platí opačné pravidlo:
*„kartu nezavírat a neobnovovat"* (`docs/DEN-ZAVODU.md`, oddíl *Zápis z vody,
když web leží*), protože obnovení bez signálu cílovou obrazovku sebere. Dvě
správné rady si tu jdou proti sobě.

**Zapsáno bez návrhu.** Ten snímkový režim má dobrý důvod — chrání před
přepsáním cizí práce — takže „prostě to obnovovat průběžně" by vrátilo chybu,
kvůli které vznikl. Rozhodnout, jestli se má obnovovat jen *seznam lodí na vodě*
(ne zapsané časy), nebo přibýt ruční *„načíst znovu"*, patří k návrhu, ne
k měření.

**Prověřeno na dalších dvou obrazovkách (27. 10. 2026).** Čtením zdrojáku, ne za
běhu — API ani mock na tomhle stroji neběží, takže je to doložené mechanismem,
ne pozorováním. Výsledek **není stejný**:

| Obrazovka | Obnovuje se? | Objeví se nová loď? |
|---|---|---|
| **cílovka** | `router.refresh()` **jednou** při připojení (`cil.tsx:218`) | **ne** |
| **tracker** | polling po `OBNOVA_MS`, ale **jen polohy** | **ne** |
| **tabule** | celý snímek **každých 5 s**, včetně seznamu lodí | **ano** |

**Tracker má tutéž vadu, a z jiného důvodu než cílovka.** Jeho stránka je
serverová komponenta a načítá pět věcí najednou — mezi nimi `nactiKliceRegaty`,
tedy **seznam lodí a jejich telefonů**, ten z bodu 11 návodu („X z 22 lodí má
spárovaný aspoň jeden telefon"). To se načte **jednou při otevření stránky**.
Průběžně se obnovuje jen `/snimek`, a ten vrací `nactiPolohy`, tedy **pouze
polohy** — ne pole:

```ts
// snimek/route.ts — co se obnovuje každých pár vteřin
const snimek = await nactiPolohy(serie, zavod);
```

Takže otázka z bodu 11 — *„hlásí se celé pole?"* — se po přihlášení nové lodi
zodpoví ze zastaralého seznamu, a loď, která zrovna dorazila, v něm chybí.

*(Napřed jsem to odbyl jako „tišší případ než u cílovky, tam loď nejde zapsat,
tady jen není vidět, že nemá telefon". **Filip to vytkl a má pravdu:** bod 11 je
otázka, podle které se rozhoduje, jestli se smí startovat. Není to kosmetika,
je to vstup do rozhodnutí — viz oddíl níž, který z toho dělá kritérium.)*

**Tabule je naopak v pořádku.** `obrazovka.tsx` obnovuje celý snímek každých
5 vteřin (`OBNOVA_MS`), snímek nese `lode` (`web/lib/tabule.ts:206`) a route má
`force-dynamic` s `nactiZavod(slug, zavod, true)`, tedy bez minutové cache. Nová
loď se na startovní listině objeví do pěti vteřin.

**Drobnost nalezená při tom:** komentář v `tabule/data/route.ts` tvrdí
*„Obrazovka si o snímek říká po dvaceti vteřinách"*, zatímco `OBNOVA_MS` je
**5 000 ms**. Komentář zůstal z doby před zkrácením intervalu (důvod zkrácení je
popsaný u samotné konstanty). Nic to neláme, jen to při čtení plete.

### Čerstvost dat tam, kde se rozhoduje

Filip, 27. 10. 2026: *„u startovní funkce, cílové funkce a dalších zásadních
kroků organizace a rozhodování je potřeba ty informace mít přesné."*

**To je kritérium, a je ostřejší než „jak moc to vadí".** Neptá se, jak nepříjemný
je důsledek, ale **jestli na té informaci stojí rozhodnutí**. Podle něj je
zastaralý seznam lodí u bodu 11 stejně vážný jako na cílovce, protože odpovídá na
otázku *„smíme startovat?"*.

Prošel jsem podle toho všech devatenáct obrazovek správy. **Doloženo zdrojákem,
ne během.** Vzorec je jednoduchý a platí bez výjimky:

> **Po vlastní akci se obrazovka obnoví. Po cizí akci nikdy.**

Serverová akce v Next.js vrátí nový stav tomu, kdo ji vyvolal, takže vlastní
zápis je vidět hned. Změna od někoho jiného — nebo z jiného zařízení téhož
člověka — se nepromítne, dokud se stránka nenačte znovu. `revalidatePath` se
v projektu nevolá nikde a polling mají jen dvě obrazovky.

| Obrazovka | O čem se tam rozhoduje | Obnova po cizí změně |
|---|---|---|
| **cíl** | start rozjížďky, pořadí v cíli | **ne** — `router.refresh()` jen při připojení; oba `setInterval` jsou na hodiny (1 s) a na opakované **odeslání** (30 s), ne na čtení |
| **rozjížďka / výsledky** | ověření, schválení, vrácení k revizi | **ne** |
| **přehled rozjížděk** | stavy, eliminace | **ne** |
| **tracker** | rozprava, uzavření dne, viditelnost, *„hlásí se celé pole?"* | **jen polohy**; pole, okna, nastavení a vývěska jednorázově |
| **bóje a trať** | stavba prvků, **přijetí trati** | **ne** po cizí; po vlastní ano (`router.refresh()` 8×) |
| **přihlášky** | přijetí, vrácení k doplnění, **vyloučení** | **ne** |
| **kalendář** | potvrzení termínu, vypsání, zrušení | **ne** (mimo závodní den, menší dopad) |
| **směrnice** | vyvěšení, stažení s důvodem | **ne** (totéž) |
| tabule *(ne správa)* | nic — jen zobrazuje | **ano, 5 s** |

**Proč to vadí právě o závodním víkendu.** Celý zbytek roku pracuje v aplikaci
jeden člověk a vzorec „po vlastní akci ano" stačí. Závodní den je jediná doba,
kdy jich pracuje několik naráz — pořadatel zapisuje cíl, rozhodčí ověřuje, někdo
u stolu přihlašuje loď, která dorazila pozdě, a na vodě se staví trať. Přesně
tehdy je každá obrazovka obrazem minulosti, a nikdo to nepozná.

**Dvě věci, které to zhoršují, a obě jsou jinde popsané jako správné:**

- **U vody se nemá obnovovat** (`docs/DEN-ZAVODU.md`: *„kartu nezavírat
  a neobnovovat"*), protože načtení bez signálu cílovou obrazovku sebere. Rada,
  jak si čerstvá data vynutit, tedy u vody platit nemá.
- **Cílovka je snímek schválně**, aby nepřepsala cizí práci. Obnovovat ji
  průběžně by vrátilo chybu, kvůli které ten snímek vznikl.

**Zapsáno bez návrhu**, ale s jedním rozlišením, které by návrh měl mít: *čtení*
a *rozepsaný zápis* nejsou totéž. Seznam lodí na vodě, stav rozjížďky nebo počet
spárovaných telefonů jsou **čtení** a obnovovat se můžou bez rizika. Naklepané
časy v cíli jsou **rozepsaný zápis** a ty se přepsat nesmí. Dnešní snímkový režim
chrání obojí najednou, protože to nerozlišuje.

**Zpřesněno Filipem (27. 10. 2026):** *„v okolí startu a cíle je potřeba mít
aktuální a rychlé info. Pak při jízdě uprostřed rozjížďky je minuta naprosto
velkorysá."* Tedy **nemusí se obnovovat všechno pořád** — kritérium je fáze
závodu, ne obrazovka. Cíl a okolí startu čerstvě, zbytek dne snese minutu.
Totéž platí pro opačný směr (upozornění do telefonů), rozepsané
v `docs/OPONENTURA-ROZHODCI.md`, R18 — je to jedno rozhodnutí pro oba směry.

**Neověřeno:** jak dlouho ta nepřesnost v provozu trvá a jestli si jí někdo
všiml jinde než u přihlášené lodi. To je otázka na Miloše a na závodní den, ne na
zdroják.

## Role, se kterými se zkouší

Role se udělují na `/sprava/{ročník}/opravneni`. Pro zkoušku je potřeba
**šest účtů**, ne jeden s přepínáním: půlka nálezů je o tom, co kdo v nabídce
vidí.

1. **Nepřihlášený** — běžný návštěvník.
2. **Kapitán lodi** bez role ve správě.
3. **Organizátor jedné zastávky.**
4. **Rozhodčí ročníku.**
5. **Správce ročníku** a zvlášť **správce celého webu bez role v ročníku**.

### Který účet kterou skupinu odjede

Předchozí verze tohohle dokumentu jmenovala role, které se mají zkoušet, ale
ne účty, kterými se zkoušejí — a ty se od nich v mocku lišily. Tabulka je
**ověřená v mocku 8. 10. 2026** (`tools/fake-api.py`: `OPRAVNENI` a
`_nasad_vazby`), a kde se liší role zadaná od role skutečné, stojí to u ní.

| Skupina | Účet (`op_token`) | Role, kterou doopravdy má | Výchozí stav | Platnost závěru |
|---|---|---|---|---|
| A | žádný — bez cookie | — | ročník je publikovaný | plná |
| B1–B4 | `jana` | **majitelka** lodi JOY (CZE 457), ve správě nic | k lodi nikdo další | plná, s výhradou níž |
| B5 | `petr` | posádka lodi SENDY (CZE 204) | loď **nemá odpovědného** | plná |
| C | `milos` | organizátor **jen zastávky `izolepa`** | 22 účastí, 3 rozjížďky | plná |
| C7, druhý telefon | `filip` | správce ročníku, píše všude | tamtéž | plná |
| D1–D3 | `zdenek` | **rozhodčí celého ročníku** | výsledky `Potvrzeno`, nic nečeká | plná pro navigaci |
| D4, D5 | `zdenek` | tamtéž | — | **jen hláška** — mock odmítá z pravidel stavu, ne z role |
| E1–E3 | `filip` | správce ročníku (`zavod: null`) | LUNA má kapitána od kódu → *ke kontrole* | plná, výhrada u E2 |
| E4 | `filip` | tamtéž | Jana je v seznamu účtů bez role | plná od 8. 10. 2026 — mock roli vymáhá, včetně pokračování za Janu |
| E5 | `dana` | správkyně **celého webu**, v ročníku nic | **ročník 2027** (`tools/fake-api.py data/2027-kalendar.json`) — 2026 má všechny termíny za sebou | plná |

Dvě věci z toho, které měří něco jiného, než co je v názvu skupiny:

- **Skupina se jmenuje „kapitán", účet je majitelka.** `jana` je *majitel*,
  ne *kapitán*. Práva jsou tatáž — odpovědný za loď je majitel i kapitán
  (`Features/Lode/Kapitanstvi.cs`, `Odpovedny`) — ale **kapitána bez
  majitelství mock nemá**, takže se nezkouší, jestli se obě role na
  obrazovce chovají stejně. Zapiš u B, kterou rolí se jelo.
- **E2 si Filip potvrzuje vlastní kapitánství.** Loď *ke kontrole* je LUNA
  a kapitána od kódu na ní má právě `filip`. Scénář se tím dá odjet, ale
  otázka „pozná z obrazovky, proč je ke kontrole" se ptá člověka, který
  tam vidí své jméno. Pro čisté měření přehoď vazbu na jiný účet.

Kombinace, u kterých se **závěr nedělá**, se v zápisu značí `NEODJETO`
s důvodem — ne „prošlo". Od 8. 10. 2026, kdy **mock role vymáhá**, nejsou
žádné: odmítnutí ve správě ročníku je skutečné odmítnutí, ne hláška
z pravidel stavu.

## Příprava dat a lidí

Bez tohohle se měří improvizovaná příprava, ne aplikace. Každý scénář má mít
**výchozí stránku, připravená data a určeného člověka**, který obsluhuje druhý
telefon.

- **Dlouhý seznam do cíle (C5).** V mocku má nejvíc lodí `izolepa` — 22 účastí
  z 37 lodí v ročníku, a to stačí; doplňovat `ucasti` v
  `data/2026-nanecisto.json` není potřeba. Podobná jména tam už jsou (ČERVENÉ
  CAFE / MODRÉ CAFE, SEA MOUSE III / FAR STAR III, MICHELLE / MICINY) —
  hledání v seznamu se zkouší proti nim. Dojezdy musí přijít **těsně za
  sebou**, ne vlastním tempem; přesný scénář je u C5.
- **Prázdná rozjížďka pro C5.** Všechny tři rozjížďky `izolepy` mají dojezdy
  zapsané, a do obsazeného cíle se klepat nedá — dojetá loď ze seznamu zmizí.
  Zadání proto začíná **odstartováním nové rozjížďky**: ta vyjde prázdná jako
  návrh (`tools/fake-api.py`, `pridej_rozjizdku`) a na odjeté zastávce ji
  založit jde (`proc_nejde_na_zavod` pouští `Vypsany` i `Odjety`). Ověřeno
  čtením kódu 8. 10. 2026, **projít si to před sezením stejně.**
- **Vyvěšení směrnice (C3).** Mock přijímá nahrání od 9. 10. 2026 a kontroluje
  totéž co API (`Vyveseni.ProcNejde` a `JePdf`): jen PDF — a rozhoduje
  **obsah, ne koncovka** —, do 20 MB, verze je `max + 1` a starší zůstávají.
  Nahraný soubor se pak vrací přesně tak, jak přišel, takže A6 po C3 ukazuje
  tu správnou verzi. Mít PDF připravené dopředu.
- **Skryté výsledky (A5).** Ročník se přepne ve správě (`POST
  /sprava/serie/{slug}/vysledky-zavodu`, smí **správce**) a mock se pak chová
  jako API: zastávka zůstane i se seznamem lodí, rozjížďky a pořadí odejdou
  prázdné a klient dostane `vysledkySkryte`. Přepnout **před** scénářem a po
  něm vrátit — stav žije v paměti procesu, takže restart mocku ho srovná.
- **Stav výsledků.** Zapisovat jde na zastávce ve stavu `Vypsany` nebo `Odjety`
  (`proc_nejde_na_zavod` v `tools/fake-api.py`) a jen dokud jsou výsledky
  `Navrzeno` nebo `KRevizi` (konstanta `OTEVRENY`, hlídá ji
  `proc_nejde_prepsat`). Vybrat konkrétní rozjížďku předem.
- **Prošlý kód (B2).** Platnost je 15 minut (konstanta `Platnost`
  v `src/OrlickyPohar.Api/Features/Lode/PripojovaciKod.cs`). Čekat na ni
  rozbije sezení — mít prošlý kód připravený dopředu a druhého člověka, který
  kód doopravdy dostane.
- **Konflikt (C7).** Nejdřív si ho **sám projdu a zreprodukuju**, včetně
  přesného pořadí načtení a uložení, a sepíšu správný společný výsledek. Bez
  toho spotřebuje čas na zkoušku příprava a rozbor se odbyde.
  **Druhý zapisovatel musí mít vlastní účet** (viz C7). Nejspolehlivější je
  mít jeho uložení připravené jako hotový příkaz, který se odpálí v daný
  okamžik — ne druhý člověk klikající podle sluchu.

  **Postup, kterým se konflikt vyvolá** (ověřený, `izolepa`, 1. rozjížďka):
  1. Potřebuješ `web/.env.local` — negitovaný soubor (`web/.gitignore:34`), bez
     něj se přihlášení vůbec nenabízí a nikdo není přihlášený. Na tomhle stroji
     už leží; na jiném ho založ takhle. Hodnoty jsou nesmyslné schválně, na
     poskytovatele se nikdo neptá:

     ```
     IDENTITA_AUTHORITY=http://localhost:9/neexistuje
     IDENTITA_CLIENT_ID=zkouska-ovladani
     WEB_URL=http://localhost:3000
     ```

  2. Kdo je kdo, se řídí cookie `op_token`. Jména zná mock: **`filip`**
     (správce ročníku), **`milos`** (pořadatel jedné zastávky — `jarni-vitr`),
     **`zdenek`** (rozhodčí celého ročníku, přidán 8. 10. 2026), **`dana`**
     (správkyně celého webu bez role v ročníku), **`jana`** (majitelka lodi
     bez role ve správě), **`petr`** (posádka lodi bez kapitána) a `vyvoj`
     jako Filip.
     **Jiné jméno mock odmítne** — překlep by jinak tiše udělal správce
     a měřilo by se něco jiného, než co se zadalo. Druhý telefon je tedy
     jiný profil prohlížeče s `op_token=milos`, anebo připravený příkaz
     s hlavičkou `Authorization: Bearer milos`.
  3. Rozjížďka musí být `Navrzeno` nebo `KRevizi`. Odjetá regata má výsledky
     `Potvrzeno` a zapisovat do nich nejde — nejdřív je **vrátit k revizi**.
  4. Telefon A zapíše dojezd (uloží se, revize se posune).
  5. Telefon B vyjde ze **starší** revize → konflikt. Pak načte čerstvý zápis
     a uloží svou verzi.
  6. Telefon A klepne znovu → konflikt, a v porovnání jsou dva sloupce.

---

## A. Nepřihlášený návštěvník

**A1 — Kdy se jede a kde.**
*Zadání:* Najdi termín a místo nejbližší regaty.

**A2 — Podle čeho se jede.**
*Zadání:* Najdi plachetní směrnici k té regatě.
*Pro moderátora:* hledá ji u regaty, nebo v menu? Je na stránce vidět, že je
to závazný dokument?

**A3 — Přihlásit loď.**
*Zadání:* Přihlas svou loď na regatu, včetně posádky.
*Pro moderátora:* **urči, čí loď to je a co na ni má za oprávnění** — jinak
se problém identity zapíše jako špatná navigace. Najde formulář? Čeká, že se
přihlašuje u regaty, nebo globálně? Dojde mu, že pole „Kdo pojede s tebou" je
volný text a nikoho to nezaloží?

**A4 — Jak si stojí loď v poháru.**
*Zadání:* Najdi průběžné pořadí a v něm jednu loď.

**A5 — Co znamená prázdno.**
*Zadání:* U tohohle ročníku zjisti, jak to vypadá s výsledky.
*Pro moderátora:* ročník se skrytými výsledky. Pozná, že se jelo, ale výsledky
se neukazují, od toho, že se nejelo?

**A6 — Co je venku doopravdy.** Jednou, po C3 i C4.
*Zadání:* Jsi účastník. Otevři směrnici k té regatě a řekni, která je to verze.
*Pro moderátora:* po C3 má být venku **ta správná verze**; po C4 nesmí jít
otevřít. Zkouší se **nové načtení původní adresy**, ne co má člověk už
otevřené. Tady se pozná rozpor mezi správou a veřejností.

**A7 — Minulá sezóna.**
*Zadání:* Je otevřený nový ročník. Najdi konečný výsledek a směrnici regaty
z toho minulého.
*Pro moderátora:* dohledatelnost po sezóně. Zapiš, kolik odboček a jestli
si nebyl jistý, že se dívá na ten starý ročník.

## B. Kapitán lodi (bez role ve správě)

Účty: **`jana`** je majitelka lodi JOY, **`petr`** posádka lodi SENDY bez
kapitána. Prošlý kód k uplatnění je `PROSLY`.

**B1 — Dostat se ke své lodi.**
*Zadání:* Přihlas se a najdi svoji loď.
*Pro moderátora:* očekávaná cesta je ikonka účtu → Moje lodě. Nahlas se
to neříká.

**B2 — Připojit posádku.**
*Zadání:* Přidej k lodi dva lidi.
*Pro moderátora:* druhý příjemce kódu je připravený a prošlý kód taky
(15 minut, viz příprava). Najde vystavení kódu? Pochopí, že kód předává
posádce, ne že je zadává sám? Co udělá s prošlým?

**B3 — Kdo mi to tam leze.**
*Zadání:* Někdo požádal o připojení k tvé lodi — najdi to a rozhodni.

**B4 — Odebrat člověka.**
*Zadání:* Odeber připojeného. Potom odeber sebe.
*Pro moderátora:* druhé **nejde** (jediný kapitán). Měř, jestli z hlášky pozná
důvod a jestli najde, co má udělat místo toho.

**B5 — Loď bez kapitána.**
*Zadání:* Jsi posádka lodi, která kapitána nemá. Vystav kód.
*Pro moderátora:* **nejde.** Je vidět proč a za kým jít?

## C. Organizátor zastávky

**C1 — Zapsat loď, která v ročníku není.**
*Zadání:* Na tvou regatu přijela loď, která letos ještě nikde nestartovala.
Zapiš ji i s majitelem.
*Pro moderátora:* najde blok „Nová loď, která v ročníku ještě není"? Ví, že
tím loď zakládá na celý ročník, ne jen na svou regatu?

**C2 — Zapsat posádku.**
*Zadání:* K téhle přihlášené lodi dopiš posádku.
*Pro moderátora:* **nejde — funkce chybí** (viz audit). Neeviduj jako
„nedokončil", ale jako **chybějící možnost zápisu**. Zapiš, kde ho to
zastavilo, co zkoušel a jestli našel, kdo to zapsat může (kapitán, import).

**C3 — Vyvěsit směrnici.**
*Zadání:* Vyvěs tohle PDF u své regaty, ať je podle čeho jet.
*Pro moderátora:* očekávaná cesta je kalendář → směrnice.

**C4 — Odvolat špatnou směrnici.**
*Zadání:* Ve vyvěšeném PDF jsou telefony posádky. Zařiď, ať není venku.
*Pro moderátora:* hledá mazání? Najde stažení? Je mu po provedení jasné, co
ještě musí udělat ručně? Pak jde A6 s původní adresou.

**C5 — Zápis z cíle.** Na telefonu, venku, jednou rukou.
*Zadání:* Odstartuj rozjížďku a zapiš, jak lodě dojely. Budu ti je číst.
*Pro moderátora:* **to hlavní z celé zkoušky.** Dřív tu stálo jen „dojezdy
těsně za sebou" — to si každý moderátor odmoderuje jinak a dvě sezení pak
nejde srovnat. Tempo je proto **dané, čte se z papíru se stopkami** a
nepřizpůsobuje se tomu, jak účastník stíhá. Zastávka `izolepa` (22 účastí),
nově odstartovaná rozjížďka.

**Co se čte** — jméno, a v závorce kolik sekund po předchozím:

| # | Loď | po |
|---|---|---|
| 1 | MAMBA | — |
| 2 | ČERVENÉ CAFE | 4 s |
| 3 | MODRÉ CAFE | 2 s |
| 4 | SEA MOUSE III | 6 s |
| 5 | FAR STAR III | 2 s |
| 6 | LUNA | 8 s |
| 7 | THEA | 3 s |
| 8 | Zephyr | 2 s |
| 9 | MICHELLE | 1 s |
| 10 | MICINY | 1 s |
| 11 | HOGAN | 10 s |
| 12 | AVENIR | 5 s |

Pak jediná věta: **„SOCKA nedojela."** Celé čtení je asi 44 sekund. Trojice
dvojic je tam schválně: dvě CAFE a dvě „III" po dvou sekundách a MICHELLE
s MICINY po jedné — tam se pozná, jestli seznam jde prohledat, nebo se v něm
chybuje.

**Správný výsledek:** těch dvanáct lodí přesně v tomhle pořadí, SOCKA jako
DNF, nic dalšího v rozjížďce. Porovnává se po scénáři **novým nezávislým
načtením**, ne zelenou hláškou.

*Sleduj:* zvládne to bez pomoci? Ví po každém klepnutí, že je uloženo? Stíhá
tempo, nebo hledá v seznamu — a u které dvojice? **Otázky odlož až za celou
dávku**; zmeškanou loď (SOCKA) ohlas v okamžiku, kdy na ni dojde řada, ne
později.

**C6 — Oprava omylu.**
*Zadání:* Dvě lodě dojely v jiném pořadí, než jsi zapsal, a jedna ti vypadla.
Oprav to.
*Pro moderátora:* **dvakrát tutéž loď klepnout nejde** — dojetá loď ze seznamu
zmizí (`zbyvaji` v `cil.tsx`) a stejnou sadu odmítne i API („Loď je v zápisu
dvakrát", `proc_nejde_ulozit` v `tools/fake-api.py`). Zkouší se tedy **záměna
dvou lodí** (přesun v pořadí, `presun` v `cil.tsx`) a **vynechaný dojezd**
dopsaný pozdě. Dvojí klepnutí na totéž nech jako samostatné pozorování: co se
stane a pozná to.

**C7 — Dva telefony.** Dokončit, ne jen vidět hlášku.
*Zadání:* Ulož zápis. — a po uložení, s oběma podklady v ruce: — Tady jsou
zápisy obou zapisovatelů. Zařiď, aby ve výsledcích bylo pořadí, jak se
doopravdy dojelo.
*Pro moderátora:* **nic z tohohle se neříká předem.** Druhý zapisovatel uloží
svou opravu na pokyn, až bude účastník uprostřed své. Nečekaná změna je část
toho, co se měří.
Účastník dostane **dva podklady s oběma platnými opravami** (čím se zápisy
liší), správný společný výsledek zůstává na tvém listu.
*Čeká se* hláška o konfliktu, odkaz na porovnání a to, že vlastní klepnutí
zůstanou v telefonu. **Společný výsledek je dosažitelný ručně** — porovnání
nabídne buď „Použít verzi: {kdo}", nebo odkaz na formulář zápisu se větou
„Když platí kus od každého, sepište správné pořadí"
(tlačítko *Použít verzi* a odkaz `zapisAdresa` v `porovnani/page.tsx`);
formulář si nese čerstvou revizi (skryté pole `revize` v `[cislo]/page.tsx`),
takže ruční pořadí se se starou verzí neutká.
Automatické sloučení aplikace neumí a nemusí.
**Dvě místa, kde se dřív ztrácel dojezd, jsou opravená** (6. 10. 2026) —
zkouška je teď kontroluje, místo aby na ně doplácela:

- **Porovnání ukazuje i neodeslaný zápis z telefonu** a vyjmenuje, co má
  navíc proti serveru. Dřív stavělo vedle sebe jen snímky ze serveru, takže
  klepnutí, které kvůli konfliktu neprošlo, v něm nebylo vůbec — kdo
  sepisoval společný výsledek podle porovnání, o ně přišel.
- **Oprava ve formuláři koncept vyřeší.** Dá se z něj doplnit jedním
  klepnutím a po uložení zmizí, takže už se na cíli nenabídne k odeslání.
  Dřív tam zůstal ležet a odeslat ho znamenalo přepsat právě dokončenou
  opravu.

*Sleduj tedy:* všimne si účastník té věty o telefonu v porovnání? Použije
**Doplnit do formuláře**, nebo pořadí přepíše ručně? A dojde mu u *Odeslat
z telefonu a přepsat uložené*, co to udělá — hláška mu teď vyjmenuje, které
lodě by se přepsaly.

Po druhém zapisovateli se nad zápisem objeví *„Zapisuje i někdo další. Každý
má svoji verzi; ve výsledcích je ta naposledy uložená."* — všiml si jí dřív,
než přišel konflikt?

**Musí to být dva různé účty.** Snímek k porovnání je jeden na zapisovatele
(`SnimekAsync` v `ZapisSprava.cs`, test
`Dva_zapisovatele_maji_kazdy_svuj_snimek`), takže při **jednom účtu na dvou
telefonech** druhé uložení ten první snímek přepíše:
konflikt (409) nastane, ale porovnání ukáže jediný sloupec a větu „Zapisoval
jeden člověk ({kdo}), takže se porovnávat nemá s čím" (větev
`navrhy.length === 1` v `porovnani/page.tsx`). Účastník by skončil ve slepé
uličce a jeho neúspěch by neznamenal nic.
Varianta s jedním účtem je proto **samostatné pozorování s předem známým
koncem**, ne cesta k společnému výsledku — a eviduje se jako funkční mezera
k rozhodnutí, protože sdílený účet na dvou telefonech je u vody pravděpodobný.
Hláška u konfliktu navíc v tom případě tvrdí *„uložila ho někdo jiný"*,
ačkoliv to byl tentýž účet, a porovnání pak řekne, že není s čím porovnávat —
přitom dva různé stavy existují. K opravě by nejspíš stačilo porovnat
serverový zápis s místním konceptem; to je ale návrh, ne nález z této
zkoušky.

**C8 — Papír.**
*Zadání:* Dopiš zápis doma z fotky papíru a přilož ji.

**C9 — Přerušení zápisu: přepnutí aplikace.** Se signálem.
*Zadání:* (uprostřed C5) Zamkni telefon, podívej se do zprávy a vrať se
k zápisu. Pokračuj.
*Pro moderátora:* zkouší se **jediná věc** — přežije otevřená stránka
uspání. Obrazovka si po návratu načítá čerstvý zápis (`router.refresh()`
v `cil.tsx`). Ověř, že nechybí ani jeden dojezd, a zapiš, jestli účastník po
návratu věděl, na čem je. Dřív byly tyhle tři scénáře jeden a zápis z nich
nešel rozdělit: nebylo poznat, co selhalo při uspání a co až při novém
načtení.

**C10 — Přerušení zápisu: nové načtení bez signálu.**
*Zadání:* (navazuje, s neodeslanými dojezdy) Vypni signál a načti stránku
znovu.
*Pro moderátora:* **chybová stránka prohlížeče není ztráta dat** a nesmí se
tak zapsat. Web je serverový, takže bez sítě se stránka nemá z čeho
vykreslit; měří se tu jen tohle: **dozví se účastník, že jeho dojezdy
pořád existují**, nebo si z chybové stránky odvodí, že o ně přišel? Jeho
vlastní věta je celý výsledek scénáře. Zápis je `samostatně / s pomocí /
nedokončil` **o rozpoznání stavu**, ne o dokončení úkolu — úkol tu žádný
dokončitelný není.

**C11 — Přerušení zápisu: obnova po vrácení signálu.**
*Zadání:* Vrať signál a dostaň zápis do pořádku.
*Pro moderátora:* tady se teprve zkouší **obnova konceptu z telefonu**
(`precti` v `cil.tsx`) — bez samostatného scénáře zůstává nefunkční obnova
schovaná za tím, že karta předtím nezmizela. Když se zápis mezitím změnil,
nabídne se *Odeslat z telefonu a přepsat uložené* / *Zahodit zápis
z telefonu* (blok `cizi` v `cil.tsx`). **Čeká se**, že se nic neztratilo a že
výsledek projde kontrolou novým nezávislým načtením. Zapiš, kterou
z nabídek zvolil a proč — a jestli mu bylo jasné, co druhá udělá.

**C12 — Uložení, o kterém telefon neví.** Nejzrádnější případ u vody.
*Zadání:* (s neodeslanými dojezdy v telefonu) Ulož zápis a zařiď, aby ve
výsledcích bylo správné pořadí.
*Pro moderátora:* situace, kterou žádný scénář nepokrýval: **server zápis
přijal, ale odpověď se k telefonu nevrátila.** Telefon si drží koncept jako
neodeslaný, mezitím druhý zapisovatel opraví záměnu, a účastník pak klepne
na uložení znovu.

*Jak ji vyrobit* (bez simulace sítě, přes tři kroky, na `izolepa`):

1. **Telefon A** naklepe dojezdy a **neuloží** — v telefonu leží
   neodeslaný koncept.
2. **Připravený příkaz** s hlavičkou `Authorization: Bearer filip` pošle
   **tutéž sadu** na server (s čerstvou revizí, bez ní ji server odmítne).
   Tím je na serveru zápis účastníka, o kterém jeho telefon neví.
3. **Telefon B** (`milos`) načte čerstvý stav, prohodí dvě lodě a uloží.
4. **Telefon A** klepne na uložení → konflikt a porovnání.

*Správné řešení je zahodit koncept*, protože server už obsahuje totéž plus
opravu od B. Nebezpečí je přesně obrácené: *Odeslat z telefonu a přepsat
uložené* vrátí záměnu zpátky. **Měří se tedy jediná otázka:** pozná
účastník z porovnání, že jeho koncept **nemá nic navíc**, a že tudíž není
co odesílat? Zapiš jeho vlastní věty, čím se rozhodl.

*Jak se vyrobí neodeslaný koncept:* cílová obrazovka **ukládá po každém
klepnutí**, takže „naklepat a neuložit" samo o sobě nejde — telefon A musí
v tu chvíli být bez signálu. Pak klepnutí zůstanou v telefonu
(`cil.tsx`, `zapamatuj`) a odejdou samy, až se síť vrátí (`cil.tsx`,
posluchač `online` a půlminutový časovač). Krok 2 a 3 se mezitím odbaví
připravenými příkazy.

*Stav scénáře:* **zreprodukováno v prohlížeči 8. 10. 2026** proti mocku,
celou cestou — nová rozjížďka, výpadek, tři klepnutí, uložení telefonu A
mimo prohlížeč, oprava od Miloše, návrat sítě, konflikt, porovnání.
A **našlo to chybu, která je týž den opravená** (viz audit výš): porovnání
i formulář tvrdily o konceptu, že ho uložená čísla „nemají", a radily ho
započítat — přitom to byl vlastní starší zápis, který mezitím někdo opravil,
a *Doplnit do formuláře* jedním klepnutím vracelo starší pořadí. Teď jsou
rozdíly ve dvou seznamech a tlačítka jsou dvě; **ověřeno průchodem po
opravě**: *Doplnit chybějící* dopsalo jen chybějící dojezd a cizí opravu
nechalo být.

**Scénář je tím proveditelný**, a je to jediný scénář, u kterého se měří
rozhodnutí mezi dvěma platnými čísly — ne hledání cesty.

## D. Rozhodčí ročníku

**D1 — Založit regatu.**
*Zadání:* Založ regatu a dej jí termín.

**D2 — Ověřit výsledky.** ~~Rozhodčí to sám nedotáhne, a to je zjištění.~~
**Od 27. 10. 2026 dotáhne.**
*Zadání:* Ověř výsledky jedné rozjížďky a pusť je ven.
*Pro moderátora:* ~~**„pustit ven" není jeho.**~~ **Jeho.** Publikaci
výsledků dělá rozhodčí (`Workflow.KdoSmiPublikovat`; důvod v `docs/PLAN.md`,
*Pouští ven rozhodčí*, a v nálezu O3 v `docs/AUDIT-OBSAZENI.md`).
`Workflow.KdoSmi` mu dává *Ověřeno*, *Schváleno* a *K revizi*, publikaci
k tomu; správci zůstalo *Potvrzeno*, tedy archivní zámek.
**Scénář tím měří něco jiného než dřív:** ne „pozná, kde jeho část končí",
ale **jestli ho po schválení napadne čísla taky pustit ven.** Jsou to dvě
klepnutí na dvou místech a nic ho ke druhému nenutí — v „co teď" na to
řádek je (*Pustit ven*), na obrazovce výsledků tlačítko. Zadání zůstává
napsané tak, jak ho člověk dostane ústně.
*Projito 8. 10. 2026 jako `zdenek`:* celá řada navrženo → ověřeno →
schváleno → potvrzeno → venku, každý krok s větou, co znamená („Čísla sedí
s papírem z vody", „Protesty vyřízené, pořadí platí", „Konečné. Dál se
needituje"). Po ověření se *zapsat výsledky* mění na *zobrazit zápis* —
zápis se zavírá sám. **Pozor:** průchod byl ještě před tím, než mock začal
vymáhat role, takže poslední dva kroky udělal rozhodčí neprávem; dnes mu
obrazovka nabídne jen *Ověřit* a *Schválit*. **Veřejnou stránku ověř až novým načtením:** hned po
*Pustit ven* ukazovala ještě starou tabulku z mezipaměti routeru a sloupec
rozjížďky v ní chyběl. Zapsat jako „data nesedí" by bylo mylné.

**D3 — Vrátit k revizi.** Dokončuje se až předáním, ne vrácením.
*Zadání:* V těchhle výsledcích je chyba. Zařiď opravu.
*Pro moderátora:* má je vrátit s důvodem. **Pokračuj dál:** pořadatel opravu
udělá a pošle je zpátky, rozhodčí je pustí ven. Pochopí pořadatel, že se bez
vrácení čísla přepsat nedala? Dozvěděl se, že se má něco opravit, z aplikace?
Od 6. 10. 2026 na to rozcestník ročníku odpovídá sám: vrácené výsledky stojí
na prvním řádku „Co teď" s počtem k revizi a se sdělením, že rozhodčí napsal,
co je špatně (`web/app/sprava/[serie]/page.tsx`) — ten důvod samotný ale
na rozcestníku není, takže se pořád měří, jestli ho člověk najde.

*Projito 8. 10. 2026 (`zdenek` → `milos` → `zdenek`, `jarni-vitr`):*

- **Směr k pořadateli funguje.** Vrácení chce důvod v rozbaleném poli, bez
  něj to nejde. Miloš má na prvním řádku „Co teď" *Opravit vrácené výsledky*
  a **důvod najde na stránce regaty**, jedno klepnutí dál.
- **Aplikace mu řekne i další krok**: po uložení opravy stojí v hlášce
  *„Až bude opravený celý, vrať ho na stránce regaty do návrhu, ať ho
  rozhodčí ověří znovu."* Tohle je přesně to, co D3 měří — zapiš, jestli
  tu větu účastník vůbec přečetl.
- **Zpáteční směr byl tichý, dnes už není** (opraveno 8. 10. 2026, viz
  audit). Po `Vrátit do návrhu` stojí rozhodčímu na prvním řádku „Co teď"
  *Ověřit výsledky — {regata}* s počtem rozjížděk, které čekají na jeho
  podpis. Ověřeno průchodem po opravě.
- **Důvod revize na obrazovce zůstává i po potvrzení.** Je to schválně
  (`VysledkySprava.PrepniStavAsync`: přepíše ho až nové vrácení), ale
  u rozjížďky označené *potvrzeno* se „K revizi: …" čte, jako by pořád něco
  viselo. Zapiš, jestli to účastníka zmátlo — nenavrhuj.

**D4 — Zapsat výsledky sám.**
*Zadání:* Zapiš výsledky téhle rozjížďky.
*Pro moderátora:* **nejde.** Měř rozpoznání důvodu a nalezení dalšího kroku.

**D5 — Přesunout termín.**
*Zadání:* Přesuň termín téhle regaty.
*Pro moderátora:* regata je odjetá, **nejde.** Totéž: důvod a další krok.

**D6 — Ukončit regatu kvůli počasí** (přidáno 28. 11. 2026).
*Zadání:* Fouká tak, že se už nepojede. Zruš rozjížďku, která čeká, a
ukonči regatu.
*Pro moderátora:* v appce: zrušení na dlaždici, pak na kartě *Pojede se
další?* **Jedeme do přístavu** a důvod. Měř, jestli druhé tlačítko najde
bez nápovědy a jestli si přečte, co se stane (věta nahoře v plachtě).
U vícedenní regaty, kde není poslední den, měř i přepínač *Regata tím
končí*. Omyl jde vrátit jen čtvrt hodiny — zkus i to.

## E. Správce

**E1 — Určit kapitána lodi.**
*Zadání:* Tahle loď má jen posádku. Urči kapitána.
*Pro moderátora:* očekávaná cesta je nabídka → Lodě {ročník}.

**E2 — Kapitán od kódu.**
*Zadání:* Najdi lodě, u kterých je potřeba zkontrolovat kapitána, a jednu
potvrď.
*Pro moderátora:* pochopí z obrazovky, proč jsou ke kontrole?

**E3 — Nahradit kapitána**, kterého udělal kód omylem.
*Zadání:* U téhle lodi je kapitánem někdo, kdo jím být nemá. Sprav to.

**E4 — Udělit roli.** Dokončuje se prvním přihlášením toho druhého.
*Zadání:* Nový pořadatel má dělat jednu regatu. Zařiď mu to.
*Pro moderátora:* **pokračuj dál:** ten člověk se poprvé přihlásí a má najít
svou regatu. Tady se pozná, jestli práce neuvázne mezi lidmi — role je
udělená a druhý netuší, kam jít. Dozvěděl se vůbec, že ji má?

**E5 — Správce celého webu.**
*Zadání:* Přesuň termín budoucí regaty ročníku 2027.
*Pro moderátora:* účet s rolí **jen na celý web** (`dana`; v mocku
`WEBOVA` a řádek v `OPRAVNENI_WEBU`). Zkratky na ročník v nabídce nejsou, cesta vede
přes **Správa → ročník → Kalendář ročníku**: rozcestník ročníky zná i z role
na celý web (`rocniky` ve `web/lib/co-smim.ts`, volá ji
`web/app/sprava/page.tsx`). **Ruční adresu podej až po zaznamenaném
neúspěchu** — schopnost uhodnout adresu není měřítko použitelnosti. Veřejný
kalendář najde snadno; proto se zadává úprava, ne hledání. Od rozcestníku
(6. 10. 2026) se tu měří, jestli tu cestu najde — ne jestli usoudí, že funkce
neexistuje.

## F. Napříč rolemi

**F1 — Od začátku do konce.** Jen pro **čerstvého účastníka** — po A a B už tentýž
člověk první orientaci neměří.
*Zadání:* Přihlas se, připoj se k lodi, podívej se na směrnici a po regatě si
najdi výsledek.
*Pro moderátora:* kolik odboček?

**F2 — Zpět a staré adresy.**
*Zadání:* (po uložení zápisu a po opravě) Vrať se tlačítkem Zpět. — a po C4: —
Načti znovu adresu té stažené směrnice.
*Pro moderátora:* u zápisu nesmí jít uložit starší stav; obrazovka cíle si
proti tomu po návratu načítá čerstvý zápis (`router.refresh()` v `cil.tsx`).
U směrnice je rozhodující **nové načtení původní adresy po stažení** — že má
člověk PDF pořád otevřené nebo uložené v telefonu, selhání odvolání není.

**F3 — Bez signálu.**
*Zadání:* (v C5) Zapni letový režim, zapiš tři dojezdy, pak signál vrať.
*Pro moderátora:* **čeká se**, že se dojezdy dopraví samy — hned po chycení
sítě, jinak do půl minuty (`zkus` v `cil.tsx` — na události `online`
a každých 30 s). Rozliš místní zápis, čekání a potvrzení serverem podle
hranice výš: potvrzení je nové nezávislé načtení a porovnání všech údajů, ne
zelená hláška. Trvanlivost tím ověřená není.

Podmínky u vody (telefon, jedna ruka, slunce) nejsou samostatný scénář —
patří do C5 a C7.

---

## První sezení: jedno odpoledne s jedním pořadatelem

Data připravená předem, konflikt v C7 předem zreprodukovaný. Začíná se **prvním
přihlášením po udělení role**, ne na hotové obrazovce. Dva bloky s pauzou,
dohromady **do dvou hodin včetně rozboru** — kdyby to mělo přetéct, obětuje se
bod 4, ne rozbor.

1. Zapsat dávku dojezdů venku na telefonu — **C5**
2. Opravit záměnu a vynechaný dojezd, pak celá cesta výpadkem: uspání,
   nové načtení bez signálu, obnova po vrácení signálu — **C6, C9, C10,
   C11, F3**
3. Vyřešit připravený konflikt a dojít ke společnému výsledku (dva různé
   účty, jinak není co porovnávat) — **C7**
4. Vyvěsit a stáhnout PDF, ověřit veřejný stav — **C3, C4, A6**

**Rezerva**, když zbude čas: **C1** (pozdě příchozí loď) nebo **C12**
(uložení, o kterém telefon neví). C12 je náročná na přípravu — tři kroky
mimo prohlížeč — ale ze všech rezerv nejvíc říká o tom, jestli je obrazovka
srozumitelná ve chvíli, kdy se rozhoduje mezi dvěma platnými čísly. Do prvního sezení
nepatří skupina B ani F1 — ~~na mocku nejsou proveditelné~~; od 6. 10. 2026 na
mocku jdou (viz výš), ale první sezení je o pořadateli a F1 chce čerstvého
člověka.

Výstupem jsou konkrétní blokátory práce pořadatele. Ostatní role potřebují
vlastní krátká sezení.

## Kdy je toho dost

Aby z každého nového názoru nevznikla další přestavba nabídky:

- **Blokátor potvrzený auditem nebo vlastní reprodukcí** jde do oprav hned.
- **Další navigační zásek** potřebuje **druhé nezávislé pozorování**, nebo
  potvrzení auditem, že cesta chybí. Jedno zaseknutí jednoho člověka je
  podnět, ne nález.
- Po opravách přijde **čerstvý pořadatel na hlavní úkoly** (C5, C6, C7)
  **a na výpadek s obnovou** (C10, C11, F3). Výpadek do závěrečného
  průchodu patří proto, že se u vody stane častěji než konflikt a jeho
  selhání je tiché: zelená hláška zůstane, chybí až data. Obrazovka
  o výpadku je dnes čtyři měsíce stará a žádným sezením neprošla.
- **Kolo končí, když ty úkoly dokončí samostatně a výsledná data sedí** —
  kontrolou novým nezávislým načtením, ne hláškou. U C10 se za dokončení
  bere **rozpoznání stavu**, ne provedení úkolu; úkol tam žádný není.

## Z čeho se bude vycházet při úpravách

Z nálezů, ne z dojmu. Každý návrh úpravy má mít u sebe **scénář, ve kterém
někdo stál**, a odhad, koho se to týká. Pořadí podle toho, co blokuje práci
u vody, pak co se dělá často, a teprve pak pohodlí.

Seznam přání do úprav nepatří. **Prokázaná chyba z auditu ano** — i když ji
zkouška nepotkala.

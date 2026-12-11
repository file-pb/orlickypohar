# Závěr konzilia — rozcestník a tři tečky appky (9. 12. 2026)

Osm oborů, čtyři kola, 32 posudků. Nesouhlas je zapsaný, ne zahlazený. Kde
shoda nevyšla, rozhodlo hlasování, nebo moderátor, a u bodu to stojí.

**Podklady:** `ZADANI.md`, posudky `<obor>-kolo{1,2,3,4}.md`, zadání kol
`KOLO2.md`–`KOLO4.md`, `docs/ROZCESTNIK.md`.

**Měřítko** jsou dvě věty zadavatele: *„člověk co dá sledování se octne
v řízení regaty"* a *„nabobtnalo… chtělo by to zeštíhlit"*. Žádné
rozhodnutí níž nepřidává do čtení víc, než ubírá. Panel startu, odpočet,
cíl, stavitel ani `HlavickaVelitele` se nemění (pravidlo 7). Mění se jen to,
**kdy a komu** se řízení ukáže.

## Příčina

Obrazovka regaty (`zavody/[zavod]/index.tsx:205`) se přepíná podle
`veliNekde(ja)`: stačí role `Rozhodci`, `Organizator` nebo `Spravce`
**kdekoliv**, případně správce webu. Kdo takovou roli má, dostane na
**každé** regatě (i cizí, loňské, březnové) hlavičku velitele a panel
s tlačítky. Výsledky regaty, i té vlastní, mu appka neukáže nikdy
(`1-ergonomie`: „nedosažitelné"). Druhá polovina příčiny je, že
o režimu nerozhoduje, odkud člověk přišel.

**Oprava moderátorského nálezu ze zadání:** `kamRovnou` velitele do řízení
nepošle. Kdo velí, má vždycky i *Stavím trať* (`role.ts:183–188`), takže
rozcestník vidí. Ověřil `1-ergonomie`.

## Co se mění — A. Sledování a řízení

1. ***Sledování* otevře regatu vždycky ve čtení**, i tomu, kdo velí.
   V tečkách přes `navigate`, ne `push` (`kebab.tsx:88`), aby gesto zpět
   nevracelo do řízení. *(Shoda všech osmi od kola 1.)*
2. **Řízení = jedna hodnota `ridim`** = `veliTady(ja, serie, zavod)` ∧ okno ∧
   vstup dlaždicí. Táž hodnota řídí hlavičku velitele i všechny funkce
   předané panelu. Dnes se `veliNekde` volá devatenáctkrát zvlášť
   (`2-design`). `veliTady` má stejné vstupy jako server (`SmiUVody`):
   pořadatele téhle zastávky, rozhodčího ročníku na **kterékoli** zastávce
   ročníku (kvůli zástupu za nemocného kolegu), pomocníka a správce.
   *(Shoda.)*
3. **Okno řízení = dny regaty**, `jeDenRegaty(datum, datumKonce)`, které už
   hlídá konec dne. Večer předem ne: nikdo nenašel úkon panelu startu, který
   by se večer dělal (`5-jachting`, kolo 3). *(Shoda po kole 3.)*
4. **Okno dostanou obě dlaždice velitele.** Dlaždice řízení platí ve dnech
   regaty, *Stavím trať* den předem a ve dnech regaty. Kdyby okno dostala
   jen jedna, pravidlo jediné možnosti pošle pořadatele v lednu rovnou do
   stavitele. Na tohle přišli `1`, `3`, `4` a `9` nezávisle na sobě. Mimo okno
   nemá velitel nad podlahou nic a appka mu otevře Sledování (0 klepnutí).
   Pravidlo jediné možnosti se tím zpřesňuje, neruší (rámec 2). *(Shoda.)*
5. **Ze čtení do řízení nevede nic, jen dlaždice** — hlasování H1, **7 : 1**
   pro (N). Řádka pod datem padla na měření, a to dvakrát nezávisle
   (`1`, `9`): při jménu regaty delším než ~17 znaků se nadpis zalomí
   a řádka o 13 pt překryje *Ohlásit rozjížďku*. Tlačítko dole (T)
   měřením prošlo a hlasoval pro něj jen `1-ergonomie`. Proti němu: čtení
   by vypadalo jako pult a tlačítko by trvale zakrylo konec výsledků.
   Cena varianty (N): velitel, který si v poledne otevře pořadí, se vrací
   přes *Domů → dlaždice*, tedy 2 klepnutí. Podle `5-jachting` je to na
   Orlíku vzácné. Do souboru-kotvy `index.tsx` tak nic nepřibude.
6. **Z řízení do čtení vede *Sledování* v tečkách.** Do řízení se nic
   nepřidává. *(Shoda.)*
7. **Žádný štítek režimu v `HlavickaVelitele`.** Znakem řízení se stane sama
   hlavička, protože ji uvidí jen ten, kdo řídí. `7-psycholog` ustoupil pod
   podmínkou úzkého okna (bod 3). Kdyby okno někdy zeširší, jeho výhrada
   se vrací.
8. **Ukázka otevře rozcestník**, ne rovnou řízení. Rozcestník je sám volbou
   divák / rozhodčí, a tak jde předvést pohled diváka (podmínka `8-pr`).
   **Ukázková regata musí mít dnešní datum při každém spuštění ukázky**,
   jinak dlaždice řízení v ukázce potichu zmizí.

## Co se mění — B. Tři tečky

Ze 14 řádků se stane **3–5 trvalých a 0–4 podmíněných**, podle stavu
telefonu, ne podle role. Měřeno na 390 × 844: dnes 617 pt (73 % výšky),
fanoušek po změně ~213 pt, přihlášený ~303 pt.

| Dnes | Po změně | Kdo / proč |
|---|---|---|
| Nová verze appky | **stavový řádek nahoře**, jen když je co dělat (H3) | viz B-3 |
| — | ***Ukončit ukázku*** první, jen když ukázka běží | únik z běžícího stavu |
| — | ***Vysílání polohy*** · *běží*, jen když telefon vysílá | cesta k vypnutí polohy; po regatě už *Jedu závod* na rozcestníku není (`5-jachting`) |
| Domů | nechat; řádek na právě otevřenou obrazovku se nezobrazí | fanouškovi tak splyne s Sledováním |
| Sledování | nechat | podlaha, cesta z řízení do čtení |
| Moje lodě a posádka | nechat, *Klíč k lodi* uvnitř | kapitán ráno u mola přidává náhradníka (`5-jachting`) |
| Klíč k lodi | **jen nepřihlášenému**, popis *QR nebo kód od kapitána* | posádka s pozvánkou bývá bez účtu (`3`, `9`) |
| Mám kód | **pryč** (obě varianty) | nepřihlášenému totéž dělá *Přihlásit*, přihlášenému Účet |
| Záznam trasy | pryč, je na Účtu | řádek výš ho nahrazuje při běžícím vysílání |
| Účet a nastavení | nechat, **popis = celý text `verzeKratce`** | verze bez hledání (Filipův důvod, `ROZCESTNIK.md:297`) |
| Ukázkový režim, Ukázka pro závodníka | **do Účtu jako jedna položka *Ukázka*** | otevře rozcestník (A-8) |
| orlickypohar.klihovka.cz | do Účtu jako ***Web poháru ↗*** | holá doména není jméno |
| řádek s verzí | pryč, převzal ho popis Účtu a stavový řádek | dva terče na jeden cíl |
| Zavřít | nechat, **ztlumit** na 16/400 `tlumeny` | dnes je nejtěžším prvkem nabídky (`2-design`) |

**B-1. Nabídka podle stavu, ne podle role.** Stavy jsou: přihlášen, ukázka
běží, poloha se vysílá, verze vyžaduje pozornost. Role řeší rozcestník.
Parametr `nabidka(_ja)` je na to připravený. *(Shoda.)*

**B-2. Posádka s pozvánkou k lodi.** V téhle změně dostane obrazovka za
*Přihlásit* nadpis ***Přihlášení kódem z webu*** (dnes *Mám kód*) a chyba
*Kód neplatí* (`mam-kod.tsx:93`) druhou větu: ***„Je to pozvánka od
kapitána? Ta patří do Klíče k lodi."*** Je to jen text. Dnes appka tvrdí
o platné pozvánce, že neplatí (`7-psycholog`). Jeden vstup pro oba druhy
kódu je navazující práce, viz níž.

**B-3. Verze** — hlasování H3, **7 : 1** pro (P+S). V běžném stavu je verze
v popisu Účtu a bere celý `verzeKratce` **beze změny**, včetně části za
tečkou, kde je stav JS. To je podmínka `9-rizika`. Při nenormálním stavu
(nouzové spuštění, chyba kontroly, odmítnutá aktualizace, nová verze čeká
na restart, novější balíček) se nahoře rozsvítí **jeden** stavový řádek
lidskou řečí, třeba *Appka jede na starší verzi* nebo *Nová verze čeká na
restart*. Nahradí dnešní *Nová verze appky*. Slova „otisk" a „balíček č."
z teček zmizí (`4-jazyk`); otisk patří dovnitř Účtu. `1-ergonomie` hlasoval
pro (P), stavový řádek mu přijde zbytečný, protože diagnostiku nese popis.

**B-4. Přepínač ukázky musí hlídat `prekazkyRestartu`**, oba směry: vstup
v Účtu i *Ukončit ukázku* v tečkách. Dnes zahodí zásobník i uprostřed
odpočtu nebo cíle (`kebab.tsx:237–244`, z `lib/restart.ts` nic
neimportuje). Potvrdilo pět oborů nezávisle na sobě. **K ověření při
stavbě** (`9-rizika`): zadržený úkon startu volí cíl až při odeslání podle
`ukazkaBezi()` (`lib/api.ts:27`). Mohl by tedy po zapnutí ukázky odejít do
ukázky a ztratit se.

## Jména

**H2 — dlaždice *Řídím regatu*, *velet / velení* jen pro žeton velitelského
času.** Hlasovali 4 pro (Ř+V), nikdo pro (V), 4 se zdrželi (`1`, `2`, `8`,
`9`). Vítězí tedy (Ř+V), ale jen většinou hlasujících. Kdo se zdržel, ten
proti nebyl.

- **Proč.** Dnes se klepne na *Velím regatě* a o obrazovku dál stojí *velí
  Novák* (`index.tsx:1412`). Dlaždici přitom dostane celá komise, žeton má
  jeden člověk. ČSJ říká *řídit závod* (`5-jachting`). `3-ux` a `7-psycholog`
  kvůli tomu v kole 4 změnili hlas.
- **Co se tím mění.** Kontext dlaždice *vyber regatu, kterou řídíš*, stejně
  tak nadpis výběru pro správce webu (dnes tam stojí *Sledování*,
  `rocniky.tsx:86`). Na *velíš ty*, *Převzít velení?* ani na nic jiného
  v kotvě se nesahá.
- **Kruhový ústup.** V kole 3 si `4-jazyk` a `5-jachting` vyměnili pozice.
  Rozhodlo hlasování kola 4, ne moderátor.
- **Kde řídit platí.** Slovo *řídit* platí jen na rozcestníku. Text
  „řízení" jako jméno režimu se do appky nedostane.

**Další jména se shodou:**
- *sledování* polohy lodi → ***vysílání polohy***, na všech pěti místech
  (`klic.tsx:120,134`, `lode/[lod].tsx:171,179`, `tracker/index.tsx:139,460`).
  *Sledování* od teď znamená jen koukání na regaty.
- **nadpis obrazovky = jméno, které na ni vedlo**: *Moje lodě a posádka*,
  *Účet a nastavení*, *Záznam trasy*, *Přihlášení kódem z webu*. Totéž platí
  pro řádky na Účtu (`ucet.tsx:143–146`).
- ukázka je jedno podstatné jméno: ***Ukázka***. *Vyzkoušet* odmítl
  `4-jazyk`, protože se plete se *Zkouškou startu*.

## Požadavky na API — vlastní úkol, ne „backend později"

Shoda `3`, `5`, `7`, `9`, nikdo proti. `5-jachting` a `9-rizika` bez nich
závěr **nepodepíšou**: ochrany v appce obejde druhý telefon, zastaralá
obrazovka i fronta po výpadku sítě.

- **8a — chyba, která je tam už dnes:** druhé *Spustit* nad běžícím
  odpočtem server přijme a **posune start** o tolik, kolik už odpočet běžel.
  `ProcNejde` odmítá jen stav `Probiha` (`Procedura.cs:151`), jenže odpočet
  nechává rozjížďku `Planovana` (`:211`). Komentář na `:149` slibuje opak.
  Test hlídá jen `Probiha` (`ProceduraTests.cs:166`). Ověřil `9-rizika`.
- **8b** — *Spustit* a *Pojede se další?* jen ve dnech regaty. Okno má
  být **totéž** jako v appce.
- **8c** — odložit a odvolat jen tomu, kdo drží velení. Převzetí velení už
  existuje i se záznamem (`VysledkyEndpoints.cs:466`), takže zástup za
  nemocného kolegu to neblokuje. Totéž zavře převzetí velení cizím
  rozhodčím ročníku, kterému dnes pilulka „velí X — převzít" na cizí
  regatě nabízí převzít start.

## Co rozhodne Filip

1. **Dlaždice *Řídím regatu*** (H2). Konzilium ji doporučuje většinou
   hlasujících, polovina se zdržela. Je to tvoje slovo z velitelského času.
2. ***Zkouška startu*** (`app/zkouska.tsx`) dnes nemá žádný vstup. Návrh
   `5-jachting`: řádek na Účtu u *Zvuku na startu*, protože rozhodčí ráno
   zkouší, jestli je telefon slyšet přes motor. Jinak smazat.
3. ***Přihlásit* obrysové místo plného** (`2`, `8`): místo se nemění, mění se
   váha. Proti tomu mluví, že jsi ho 26. 11. v hospodě hledal.
4. **Pilulka „velíš ty" v barvě `text` místo `tlumeny`** (`2-design`). Je to
   lehké přestylování v kotvě.
5. **Dlaždice rozcestníku zarovnat dolů k palci** (`1`, `2`, `3`).

**Rozhodnuto 10. 12. 2026 (Filip):**

1. Dlaždice zůstává ***Velím regatě***. *Řídím regatu* ne; *velet* drží
   souvislost s *velíš ty* a *Převzít velení?* v kotvě.
2. *Zkouška startu* dostala vstup v Účtu pod *Zvukem na startu*, řádek
   *Startovní procedura nanečisto* (`app/ucet.tsx`).
3. *Přihlásit* je obrysové: podklad `papir`, okraj a písmo `voda`
   (`components/kebab.tsx`).
4. Pilulka „velíš ty" je v barvě `text`. Jen barva písma, okraj a rozměr beze
   změny (`zavody/[zavod]/index.tsx`).
5. Dlaždice rozcestníku leží dole. Ve sloupci je hlavní nejníž nad
   *Sledováním*, mřížka 2×2 pořadí drží (`app/index.tsx`).

**Změna 11. 12. 2026 (Filip):** bod 2 je zrušený (*„Ok tak nanečisto
smázni"*). Obrazovka *Startovní procedura nanečisto* (`app/zkouska.tsx`)
i její řádek v Účtu jsou pryč. Zkoušku startu i se zvukem nabízí Ukázka
u regaty. Poslední kapkou byl rozbitý panel ve zkoušce: obrazovka se
od 7. 11. neudržovala a panel startu mezitím dorostl.

## Navazující práce — vlastní úkoly

- **Požadavky na API 8a–8c** (viz výš). 8a je chyba, kterou to celé
  odhalilo, a má přijít první.
- **Jeden vstup pro oba druhy kódu** (B-2). Obrazovka za *Přihlásit* pozná
  kód k účtu i pozvánku k lodi a pošle každý, kam patří. Abeceda je stejná,
  takže je musí rozlišit server. Až to bude hotové, *Klíč k lodi* z teček
  zmizí i nepřihlášenému.
- ***Sdílet*** u výsledků regaty a u pořadí seriálu (systémový `Share`
  s odkazem na web). Dnes v appce není jediné volání. Výsledky odcházejí
  screenshotem bez cesty zpátky (`8-pr`).
- ***Výsledky dnešní regaty*** na `/zavodnik` (z 3 klepnutí na 1, shoda). **Zrušeno 11. 12. 2026** (Filip: „v apce pro závodníka není tohle potřeba"); nevracet.
  Patří k téhle stavbě, pokud se vejde, jinak hned za ni.

## Co se při stavbě zapomene první

| Obor | Věta |
|---|---|
| ergonomie | Každá změna horní části čtení nebo hlavičky velitele znamená znovu změřit pásma *Ohlásit* (204–260) a *Spustit* (228–284). |
| design | Hlavičku i funkce panelu řídí **jedna** hodnota `ridim`, nikdy dvě podmínky. *Zavřít* ztlumit, jinak je zase nejtěžší. |
| UX | Test v `rozcestnik.test.ts`: pořadatel v lednu přistane na Sledování, ne ve staviteli. Gesto zpět z čtení nevrací do řízení. |
| jazyk | *Vysílání polohy* na všech pěti místech. U každé přejmenované položky se mění i nadpis cíle a řádek na Účtu. |
| jachting | `veliTady` pustí rozhodčího ročníku na kteroukoli zastávku. Ukázková regata dostane dnešek při každém spuštění. |
| psycholog | Proužek *UKÁZKA — NIC SE NEODESÍLÁ* zůstane na každé obrazovce, i v řízení. Věta v chybě *Kód neplatí* je součást téhle změny. |
| PR | *Sdílet* dostane vlastní úkol se jménem. Bez dnešní ukázkové regaty ukázka předvede prázdnou appku. |
| rizika | API 8a–8c je jiný řez a jiné nasazení, proto se odloží jako první — nesmí. `prekazkyRestartu` hlídají oba směry přepínače ukázky. |

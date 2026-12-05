# PR a marketing — kolo 2 (druhý běh)

## Kde ustupuju

- **S9, DNF při ukončení: ustupuji z „DNF s výčtem“ na variantu bez
  automatického DNF** (5-jachting, nález 2). DNF u lodi, která
  nestartovala, je veřejné tvrzení o konkrétní posádce a je nepravdivé.
  Prázdná buňka v *předběžných* výsledcích jen přiznává, že výsledek ještě
  není hotový. Pruh to už říká: „Po protestech se ještě mohou změnit.“
  Dokud Miloš nevypíše časové okno, je loď bez dojezdu veřejně „bez
  kódu“ a kód doplní rozhodčí večer, jedním klepnutím DNF / DNS / DNC
  u každé lodi.
- **R3, věta dosavadní posádce: ustupuji 3-ux.** V kole 1 jsem ji
  pochválil, ale nemá kde žít, protože předání vazby zruší
  (`VazbaKLodi.cs:138`) a loď zmizí i s větou. Beru návrh 3-ux: věta se
  bere z historie vazeb. Do té doby platí „posádka se nic nedozví, řekni
  jí to“, aby obrazovka nelhala.

## Kde držím

**S3, push po novém uznání jde všem odběratelům poháru** (spolu s 3-ux,
proti 7-psychologovi):
1. **Oprava jde stejnému publiku jako původní zpráva.** „Výsledky jsou
   uznané“ šlo na `serie:` (`UznaniSprava.cs:203`). Pokud opravu dostane
   menší okruh, zůstane fanouškovi v telefonu „počítají se do poháru“ u
   čísel, která už neplatí.
2. **Pořadí poháru se pohne i lodím, které regatu nejely.** R13-M-ZnovuUznat
   to ukazuje: „pořadí se pohne 2 lodím“, a ty nemusí být všechny na
   regatě. Kapitán lodi z jiné regaty, kterému klesla pozice, má právo
   vědět proč.
3. **„Jen kapitánům lodí regaty“ potřebuje kanál, který neexistuje.**
   Zařízení zná jen odběry (`Zarizeni.cs:48`), ne loď ani uživatele.
   Znamenalo by to nové API kvůli tomu, aby oprava došla méně lidem.
4. **K obavě 7-psychologa** (oprava všem zesiluje dojem omylu): dojem
   omylu nevzniká z počtu příjemců, ale z tónu zprávy. Věcná první věta
   „Opraveno: ve 3. rozjížďce prohozené plachty…“ působí jako pořádek.
   Nejhorší dojem udělá oprava, o které se člověk dozví od soupeře.
*Přesvědčilo by mě:* měření, že po opravách lidé odběr poháru vypínají
víc než po prvním uznání.

**S7, slovník poháru: souhlas, je to upřesnění bodu 9, ne jeho
otevření.** Kapitán, kterého rozhodčí schválil do poháru a v appce čte
*zapsaná*, si bude myslet, že je zapsaný na regatu. Ve frontě u stolu se
to pak vysvětluje. Pohár a regata jako dvě řady: *čeká na schválení · v
poháru · vrácená k doplnění · odmítnutá · deaktivovaná* a vedle toho
*čeká na zapsání · zapsaná · po prezenci*.

## Kde jsme se shodli

- **Pravidla 1–6 bez námitky.** Pravidlo 4 (tabulka zpráv) navrhuji níže.
- **S1:** syntéza (b), (c) a (d). Dvě znamení, která posádky uslyší, jsou
  hotový veřejný protest proti startu. Troubí jen potvrzený velitel na
  startovním člunu a starý telefon zavibruje.
- **S8:** přijímám. Text zprávy se řídí zvolenou vlajkou. Jen AP nad A
  a N nad A („dnes se už nestartuje“) jdou pushem, viz tabulka.
- **S2:** hlasuji až podle čísla. **S4, S5, S6, S10, S11:** nejsou můj
  obor. K S11 jen toto: upozornění „soudíš vlastní rozhodnutí“ zvyšuje
  důvěru ve výsledek, kdežto skrytý střet zájmů ji zničí, až vyjde najevo.
- **Nové scénáře od moderátora:** všechny patří k rozhodčímu. Za nejdůležitější
  z mého pohledu považuji *kapitán bez appky* a *regata zrušená ráno*.

## Tabulka zpráv navenek — návrh řádků (pravidlo 4)

Push jde jen na `serie:` (ročník) a `zavod:` (lodě na regatě a ti, kdo
ji v appce sledují; appka se přihlásí sama). Zpráva z fronty nese čas
rozhodnutí. Odklad, který dorazí po novém startu, se nepošle.

| Událost | Komu · kanál | Text | Proč |
|---|---|---|---|
| Přesun termínu | `serie:` push | „Termín se mění z {d1} na {d2}: {důvod}.“ | dnes jde, bez důvodu (`KalendarSprava.cs:455`) |
| Zrušení regaty | `serie:` push + řádek u regaty | „{regata} se nekoná: {důvod}.“ | dnes nejde nic (R01) |
| Čas 1. znamení po vypsání | `zavod:` push | „První znamení v {čas}, ne v {čas}.“ | R17, stejná váha jako termín |
| Nová / sundaná směrnice | `zavod:` push + vývěska | „Směrnice v{N}: {co se mění}.“ / „Verze {N} sundána: {důvod}. Platí {…}.“ | R18, bez zaškrtávátka |
| Odklad AP | `zavod:` spěšný | „{n}. rozjížďka: odklad v {čas}. Nový start {čas}.“ | dnes na `zavod:`, nikomu |
| Všeobecné odvolání | `zavod:` spěšný | dnešní text (`ZapisSprava.cs:824-827`) | dnes nikomu |
| AP nad A / N nad A | `zavod:` push | „Dnes se už nestartuje ({čas}): {důvod}.“ | potřebuje ho i břeh a rodina |
| N, N nad H, zkrácení, C, M | pokyn v appce posádky | — | ne push (3-ux), znamení je vlajka |
| Trest / vzetí zpět | pokyn jen dotčené posádce | „Trest 720° vzat zpět, {čas}, {rozhodčí}.“ | R25, 7-psycholog |
| Poznámka o protestu | pokyn dotčené posádce | „Rozhodčí si v {čas} poznamenal váš protest. Podejte ho na břehu do {lhůta}.“ | R27, 7-psycholog |
| Předběžné výsledky | web, bez pushe | — | uznání bod 6 |
| Sundání / oprava předběžné rozjížďky | řádek na webu s důvodem | „opraveno {čas}: {důvod}“ | R31 |
| Uznání | `serie:` push | „Výsledky jsou uznané. Počítají se do poháru.“ + „{n}. rozjížďka se nepočítá: {důvod}.“ | R32 slibuje, text to dnes nemá |
| Vzetí uznání zpět | pruh + pořadí s důvodem, bez pushe | — | bod 10 |
| Nové uznání | `serie:` push | „Opraveno: {důvod}. Výsledky znovu uznané.“ | S3, podstata jako první |
| Deaktivace nad uznanou | řádek v pruhu | „Pořadí upraveno {den}: {loď} vyřazena z poháru.“ | bod 10 |
| Vyloučení z regaty | kapitánova karta + web s důvodem | — | bod 10, nemá maketu |
| Vrácení, odmítnutí, zamítnuté předání | jen kapitánova karta | důvod + jméno a telefon rozhodčího | vzor 4 |

Za den regaty bez komplikací tedy dorazí 1 push (uznání). Při odkladu
a ukončení dne 3. Přesně to R33 slíbil, a ostatní makety to musí dodržet.

## Nové, co vylezlo z cizích posudků

1. **Trest vzatý zpět server dnes maže** (3-ux, `TrestyZaJizdySprava.cs:103`).
   Navenek to znamená, že posádka ve sporu ukazuje trest, který v datech
   už není, a rozhodčí vypadá, že něco zametl. Pokyn posádce „vzat zpět“
   (tabulka) má smysl jen se záznamem, ne se smazáním.
2. **„Zprávy neodešly“ v R31 platí až po stavbě bodu 6 uznání**
   (9-rizika, `VysledkySprava.cs:410-433`). Do té doby je to nepravdivá
   věta, tedy krok 0, stejně jako „kapitán uvidí důvod“ v prvním běhu.
3. **„Rozjížďka se nedá obnovit“** (4-jazyk, R24 proti R32). Pokud zpráva
   posádkám vyjde z téhle věty, oznámí veřejnosti něco, co rozhodčí večer
   sám vrátí. Text zprávy ať je z tabulky, ne z dialogu.

## Podmínka

Tabulka zpráv navenek je v závěru a hlídá ji test. Žádná maketa ani
obrazovka nesmí slíbit zprávu, která v tabulce není, a žádná veřejná
změna stavu nesmí jít ven bez věty proč (bod 10).

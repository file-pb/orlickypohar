# Závěr konzilia — ergonomie přihlašování do posádek (9. 12. 2026)

Osm oborů, čtyři kola, 3 190 řádků posudků. Tohle z toho platí.
Nesouhlas je zapsaný, ne zahlazený. Kde shoda nevyšla, rozhodlo hlasování
nebo moderátor a u bodu to stojí.

**Zadání (Filip):** *„zreviduj ergonomii přihlašování do posádek, aby to
bylo přehledné“*. Rámcem byl závěr `posadka-na-regatu` (regatový klíč,
dva sloty, trasu řídí jen klíč). Ten se znovu neotvíral.

**Podklady:** `ZADANI.md`, `KOLO2.md`–`KOLO4.md`, posudky
`<obor>-kolo{1..4}.md`.

## Co konzilium našlo jako první

Šest oborů z osmi nezávisle zjistilo, že **zadání se mýlilo**: kód do
posádky v appce zadat nejde. `mam-kod.tsx` napojuje telefon na účet
(8 znaků). Kdo do něj opíše šestiznakový kód od kapitána, dostane
nepravdivé „Kód neplatí. Vystav si na webu nový“ (ř. 93). QR s kódem do
posádky hledáček appky přeskočí, aniž by cokoli řekl. Z toho vyrostla
většina rozhodnutí níž.

Druhý nález: **komentář v `web/app/menu.tsx` ř. 59–61 (moderátor, 8. 12.)
navádí kapitána, který jede na cizí lodi, ke špatnému výsledku.** Dostane
trvalou roli `Posadka` u lodi B i s právem vydávat klíče, a jeho telefon
přitom dál posílá za loď A.

## Co se mění

### 1. Stálá posádka nedostane jeden QR, ale tlačítko „Posílat polohu za loď X z tohohle telefonu“

Na telefonu, kde má člověk účet a roli u lodi, appka jedním klepnutím
vystaví a uplatní klíč (`pozviKlicem` v `api.ts` ř. 980, `uplatni`
v `klic.ts` ř. 81). Server se nemění, model práv taky ne, odhad 3–6 h.
Pod kódem do posádky na webu bude „Otevřít v appce“ a pod ním QR pro
jiný telefon. QR na vlastním displeji se naskenovat nedá.
**Shoda všech osmi** (kolo 2). Návrh „jeden QR pro roli i klíč“ padl:
podle 6-byznys by to znamenalo sloučit dva modely práv za 20–40 h.
Vazba telefon → osoba (`DrzitelUcetId`) vznikne jen z tohoto tlačítka,
nikdy podle jména. Filip 9. 12.: tlačítko jen pro vlastní telefon, předání jinému je QR nebo krátký kód.

### 2. Appka má jednu čtečku a žádný hledáček nemlčí

Jedna čtečka slouží pro *Účet* i *Klíč k lodi*. Je vidět vždy, i když
telefon už má stálý klíč, protože dnes ji `klic.tsx` ř. 104–155 schová.
Každý druh QR dostane větu. Na neznámý QR appka odpoví „tohle není kód
Orlického poháru“.
**α1, 5 : 0, tři se zdrželi:** appka napojená na účet kód do posádky
**uplatní** sama přes `/ja/pripojeni` a hned nabídne tlačítko z bodu 1.
Appka bez účtu otevře `/pripojeni#kod=…` s předvyplněným kódem.
Ergonomie (1), UX (3) a PR (8) spočítali kroky nezávisle na sobě:
uplatnění znamená 2–4 kroky, přesměrování 8–13 včetně nového přihlášení
na webu. Přesměrování navíc ubere místo ve stropu nových účtů
(`KodySprava.cs` ř. 123–125, ověřil moderátor). Cena varianty: 4–6 h.

### 3. Dialog předem, když sken přepíše stálý klíč jiné lodi

*„Telefon teď posílá polohu za loď A. Posílat místo toho za loď B? Za A
pak přestane a zpátky to půjde jen přes novou pozvánku.“*, s volbami
*Posílat za B* a *Nechat A* (znění 7). Dialog přidá jedno klepnutí ve
vzácném případě. Klíč na regatu, tatáž loď a první klíč projdou bez něj.
Věta až potom s možností vrátit nejde, protože sken staré tajemství smaže
(`klic.ts` ř. 95). **Shoda 1, 3, 6, 7** (kolo 2–3). **Staví se v kroku 0,
ve stejném vydání jako nový text `/pripojeni`**, protože ten posílá hosty
právě k tomuhle skenu. Na Filipově odpovědi k bodu 1 nezávisí.

### 4. Menu a `/pripojeni` dělí cestu podle času, ne podle osoby

Položka *Přidat se do posádky* v menu zůstává a znamená jen stálou
posádku. Komentář v `menu.tsx` se smaže.
- **Dnes:** „Jezdíš s lodí pravidelně? Zadej kód od kapitána. Jedeš jen
  na jednu regatu? Kód nezadávej. Řekni si kapitánovi té lodi o QR pro
  telefon.“
- **Po klíči na regatu:** „Jedeš jen na regatu {regata}? Naskenuj QR od
  kapitána té lodi nebo u prezence. Účet nepotřebuješ.“

**Shoda 1, 3, 5, 6, 8** (kolo 2).

### 5. Slovník: jedna věc, jedno jméno

**Shoda kola 2, tabulka 4-jazyk** (`4-jazyk-kolo2.md`):

| Dnes | Nově |
|---|---|
| holé „kód“ (čtyři významy) | nepíše se. Vždy *kód do posádky* nebo *Účet* |
| pozvánka / odkaz / kód / klíč / QR | nadpis **Telefon na loď**, tlačítko **Ukázat QR pro telefon**, *klíč* jen ve správě telefonů |
| „Poslat odkaz do telefonu“ (nic neposílá) | **Ukázat QR pro telefon** |
| *Mám kód* v appce | **Účet** (jako na webu) |
| sledování / vysílání / odepnout / pozastavit | **posílat polohu za loď X**, *vypnout / zapnout posílání polohy*, nevratně **odebrat telefon** |
| „posílají se téhle lodi“ | „posílá polohu **za loď** X“ |
| *připojit / připojený* | **přidat (se) do posádky**, „jsi v posádce lodi X“ |
| „Kdo se mnou jezdí“ | **Posádka a telefony** |
| *host* | **nikde** (Filip 9. 12.). Loď mimo pohár: „Jedeš jen tuhle regatu a do poháru nechceš?“ |

Jméno lodi a název regaty se nikdy neskloňují, pád nese slovo *loď* nebo
*regatu*. Den ve větě „odkdy“ se píše celý.

### 6. Člověk na cizí lodi: „Dnes jedeš na lodi B“, v seznamu „Stálá posádka“ a „Na regatu“

Podstatné jméno pro člověka se nepoužije. Jachting i psycholog se shodli,
že „host“ i „výpomoc“ zní jako degradace kormidelníka jiné lodi.
Kapitánův seznam zůstává v dnešní sekci lodi, nevzniká nová obrazovka.
Má tři skupiny:
**Stálá posádka**, **Na regatu {název}** (jen v okně regaty) a
**Telefony na lodi**. Jméno osoby na regatu má barvu `--text`, stejnou
váhu jako stálá posádka a štítek „na regatu“ bez barvy.
**δ2, 6 : 1** (proti: 3-ux): datum konce stojí **jednou vpravo na řádce
návěští**, „Na regatu Radavská regata“ · „do ne 13. 12.“. Vejde se do
~293 pt z 358 a název se nezkracuje. Měřil 2-design proti `globals.css`.

### 7. QR na regatu je jednorázový a každý QR má pruh

**ε1, 7 : 0, jeden se zdržel.** UX ustoupil od N telefonů, protože N
jednorázových QR se od sebe nedá rozeznat. Pod QR je *Další QR pro
telefon*. Druhý sken téhož QR dostane větu „Tenhle QR už použil jiný
telefon. Řekni si kapitánovi lodi B o nový.“ K tomu musí server rozlišit
spotřebovanou pozvánku od vymyšlené, což dnes neumí (`KliceSprava.cs`
ř. 105–118).

**Pruh uvnitř rámečku každého QR** (shoda 2, 5, 8) má tři řádky:
1. loď a číslo plachty;
2. co sken udělá;
3. platnost, například „pro 1 telefon · do ne 13. 12.“.

Pruh nemá barvu a vejde se do ~30 znaků na řádek. Patří do všech tvarů
QR: v appce kapitána, v náhledu 96 px na kartě i v QR přes celou
obrazovku. **Věta po skenu** jmenuje obě lodě a konec: „Dnes jedeš na
lodi B. Po regatě zase posíláš za loď A.“

### 8. Klíč na regatu se vydává hlavně z appky kapitána B, karta prezence je záloha

**Shoda 1, 2, 5, 6** (kolo 2). Kormidelník chodí k zápisu sám a posádku
shání předem, takže host u stolu většinou nestojí (5-jachting, odhad
praxe). Na kartě prezence zůstává QR v rozbalovači, na místě dnešního
*Kódu do posádky*. Po klepnutí se zvětší na celou obrazovku (312 px
místo 96). Druhé tlačítko vedle *Na místě* by jménu lodi ubralo ~50 px
a rozbilo řádek 56 px (měřil 2-design, `globals.css` ř. 7847–7863,
ergonomie uznala). Na řádku **nikdy nebudou dvě tlačítka s ikonou QR**.

### 9. *Kód do posádky* na kartě prezence — hlasování 4 : 3 s kruhovým ústupem

Tlačítko vzniklo **pro kapitána u stolu**, aby si loď dostal do appky
(`karta.tsx` ř. 664–665, Filip 4. 10. 2026). Proto rozhoduje Filip:
- **kapitán ho nepotřebuje:** zmizí v kroku 0;
- **potřebuje:** zůstane s textem **„Kód do stálé posádky“**.
  **β2, 4 : 3** (3, 5, 6, 8 proti 1, 2, 7): QR na regatu ho nahradí až
  v kroku 3b, na tomtéž místě karty.

Mezi kolem 3 a 4 si **6-byznys a 2-design vyměnili pozice**. Byznys
ustoupil k 3b, protože cena je stejná. Design ustoupil k náhradě v kroku 3,
protože podle byznysu by kód sváděl hosty celý krok 3. Hlasování platí.
Moderátor ho potvrzuje, protože text „Kód do stálé posádky“ ono svádění
zmírní. **Do Filipovy odpovědi platí, že kód zůstává s novým textem**,
protože to je vratné.

### 10. „Skončit na lodi B“ na obrazovce telefonu — hlasování 4 : 3, ve znění s návratem

**ζ1, 4 : 3** (3, 5, 6, 7 proti 1, 4, 8, design se zdržel). Pohár 2027 má
dvoudenní okruhovou regatu **FxCK Cancer 14.–15. 8.**
(`data/2027-kalendar.json`, ověřil moderátor). Klíč na regatu má v okně
přednost a stálý klíč mlčí. Kdo jede jen sobotu, ten by v neděli za svou
loď neposílal vůbec. Psycholog kvůli tomu v kole 4 změnil hlas.

**Platí jen ve znění, které ukončí slot regaty a vrátí telefon na stálý
klíč** (výhrada 5-jachting). Pouhé vypnutí posílání to nesplní. Sedí na
obrazovce telefonu, ne na kartě závodníka, a končí větou „Zase posíláš
za loď A.“ **Jméno tlačítka určuje moderátor:** „Skončit na lodi B“
(návrh 4-jazyk). Námitka jazyka, že „Ukončit dnešek“ lže na vícedenní
regatě, tím odpadá. Cena 2–4 h, krok 3.

### 11. Karta závodníka rozliší dva prázdné stavy

Bez klíče: „Telefon za žádnou loď neposílá. Naskenuj QR od kapitána lodi,
se kterou dnes jedeš.“ S klíčem, když loď nejede: „Posíláš za loď A
(číslo plachty). A dnes nejede.“ Dnešní „Dnes tvoje loď nikde nejede“
(`zavodnik.tsx` ř. 116–124) lže členovi posádky, který klíč nemá. Oprava
sahá i do `api.ts` ř. 892–897, kde se 401 a 204 slévají do jednoho
`null`. Velký řádek ukazuje vždy loď, za kterou telefon posílá **teď**.
Klíč vydaný večer předem patří do tlumené řádky „Od so 13. 12. za loď B“.
**Shoda 3, 7** a nikdo nenamítal.

## Pořadí stavby

**η1, 8 : 0.** Pořadí 6-byznys z kola 3 s doplňky z kola 4. Každý krok je
samostatné vydání.

| Krok | Co | Odhad |
|---|---|---|
| **0** | Dialog F + `/pripojeni` „dnes“ (vždy spolu), komentář v menu pryč, dva prázdné stavy karty (i `api.ts`), slovník a opravy textů, kotva `#` u pozvánky, `hranicePole`, typografie *Klíče k lodi*, návěští karty, β podle Filipa. V nápovědě oddíly `#prihlasit-lod`, `#moje-lod`, `#posadka`, `#klice`. Tabulka v `#klice` má na telefonu 711 px a posouvá se do strany, nahradit seznamem `dl.udaje` (zjistila session revize webu, 9. 12.). Server se nemění. | 13–23 h |
| **1** | Jedna čtečka (α1: kód do posádky uplatní), krátký kód pod každým QR pro telefon s limitem pokusů, tlačítko z bodu 1 pro vlastní telefon. | 18–35 h |
| **2** | Závěr `posadka-na-regatu` body 1 a 2: důvod ze serveru, dvojí poloha. | 16–32 h |
| **3** | Klíč na regatu z appky kapitána B : server `ZavodId` a dva sloty, věta po skenu i „odkdy“, pruh pod **každým** QR, věta pro použitý QR, „Skončit na lodi B“, `/pripojeni` „po“. | 21–35 h |
| **3b** | QR na regatu na kartě prezence s právem pořadatele, celoobrazovkový QR. | 6–10 h |
| **4** | Přihláška: počet osob a posádka na regatu jménem (jméno z kroku 0), tři skupiny v seznamu kapitána, `DrzitelUcetId`, telefony posádce na webu ke čtení. | 18–30 h |
| **5** | *(přesunuto do kroku 1: krátký kód pro telefon s limitem pokusů, 6–10 h)* | — |

**Celkem 92–165 h.** **Kroky 0 a 1 (31–58 h) samy odstraní všechno, co
rozhraní dnes tvrdí nepravdivě.** Proto je nesmí předběhnout klíč na
regatu (6-byznys).

**Nestavět:** jeden QR pro roli i klíč, zakládání účtu v appce, párování
volného jména s osobou, obrazovku hostů, QR na regatu pro víc telefonů.

## Co se nemění

- **Rámec `posadka-na-regatu`**: trasu řídí jen klíč, regatový klíč
  zaniká sám, host nedostane trvalé právo vydávat klíče.
- **Odladěné obrazovky** (AGENTS.md pravidlo 7): žádný návrh na ně
  nesahá.
- **Řádek prezence 56 px** a barvy stavu rozjížďky. Žádný nový stav
  nedostane barvu, která už něco znamená.
- **Model práv**: žádné rozhodnutí ho nerozšiřuje.

## Rozhodl Filip 9. 12. 2026

1. **QR i krátký kód, obojí.** Předání QR nebo krátkého kódu je pro lidi
   nejlepší. Krátký kód pro telefon se proto přesouvá z kroku 5 do
   kroku 1, ke čtečce. Každé QR pro telefon má pod sebou opisovatelný kód
   ve stejné abecedě jako kód do posádky. Tlačítko „Posílat polohu za loď
   X z tohohle telefonu“ zůstává jen pro případ, kdy si člověk páruje
   telefon, který drží v ruce, protože QR na vlastním displeji se
   naskenovat nedá. Práva nerozšiřuje.
2. **Slovo *host* zmizí z rozhraní úplně.** Pohár počítá lodě, ne lidi,
   a „host“ v nápovědě i přihlášce (loď, která jede jen jednu regatu
   a do poháru se nehlásí) tím mate. Loď se popíše větou: „Jedeš jen
   tuhle regatu a do poháru nechceš?“ Člověk na cizí lodi je „Dnes jedeš
   na lodi B“. Gate pro kroky 3 a 4 tím padá.
3. **„Kód do posádky“ z karty prezence zmizí v kroku 0.** Moderátor
   prošel scénáře v kódu (níž). Kapitánovi u stolu tlačítko od 5. 10.
   kapitánství nedá, protože kód dává jen roli posádky
   (`Kody.RoleProNoveho`). Pořadatelův kód navíc nezaloží účet
   (`StropUctu` 0, `KodySprava.cs` ř. 119). Každý kapitán má lepší cestu.
4. **Data místo analýzy.** Produkce 9. 12. 2026 (dotaz jen ke čtení):
   8 účtů, 1 vazba k lodi (kapitán, spárovaný e-mailem), 0 klíčů.
   Nepravdivou větu „loď nejede“ dnes nečte nikdo, ostrý provoz začne se
   sezónou 2027. Pořadí kroků se tím nemění, jen nic nehoří.
5. **Commit dokumentů obou konzilií:** až bude jasno. Je, tímto závěrem.

6. **„Skončit na lodi B“ zůstává** (10. 12. 2026, bod 10). Filip si nechal
   vysvětlit případ dvoudenní regaty a řekl „nechat".

### Krok 3 postavený 10. 12. 2026 (55ff0a4f, 389cc305)

- Server: `KlicLodi.ZavodId`, `PlatiOd` (pražská půlnoc prvního dne),
  `PlatiDo` (poledne dne po regatě, kvůli dvacetičtyřhodinovce). QR na regatu
  vydá jen majitel nebo kapitán a jen na regatu, na kterou je loď přihlášená;
  pozvánka nepřežije regatu. Zaniklý klíč z výpisu kapitána zmizí.
- Appka: druhý slot, v době regaty má přednost. Záznam trasy jde klíčem podle
  svého začátku, takže body z lodi B neodejdou pod lodí A ani po „Skončit".
  Věta po skenu, „Od soboty … za loď B" na kartě i v *Klíči k lodi*, pruh
  uvnitř rámečku QR, „Další QR na regatu", štítek „na regatu X" u telefonu.
- **Neudělané a proč:** zápis hosta jménem do přihlášky lodi B patří ke
  kroku 4 (posádka jako seznam osob; dnes je volný text). QR na regatu na
  kartě prezence a právo pořadatele jsou krok 3b. Web QR na regatu
  nevystavuje, vydává se z appky kapitána (bod 8).



| Kdo | Jak dnes dostane loď | Co dělá u stolu |
|---|---|---|
| **Nový kapitán, nová loď** | registrace lodi na webu, je majitelem (`RegistraceLodi.cs` ř. 132–139) | nic, loď už v appce má |
| **Známý kapitán, e-mail sedí s přihláškou** | přihlásí se a vazbu má sám (`Parovani.cs`) | nic |
| **Známý kapitán, e-mail nesedí** | řekne si o loď (nárok), potvrdí správce (`PrevzetiLodi.cs`) | kód od stolu mu dá jen posádku, ne kapitánství |
| **Stálá posádka** | QR nebo krátký kód do posádky od kapitána | nic |
| **Kapitán jede na cizí lodi** | QR nebo krátký kód klíče na regatu od kapitána té lodi (krok 3), do té doby QR pro telefon | nic, záloha je QR na regatu na kartě (3b) |
| **Telefon bez účtu** | QR nebo krátký kód pro telefon | nic |

## Krok 4 postavený 10. 12. 2026 (3ff682dd, af1fbe07, a976a0d2)

**Server.** Účast nese `PocetOsob` a posádku na regatu jménem
(`ClenPosadky`: jméno, účet, odkud se tam vzal). Telefon si pamatuje
**držitele** (`KlicLodi.DrzitelUcetId`): účet přihlášený v appce, když
pozvánku uplatnil, nikdy podle jména. Sken QR na regatu zapíše člověka do
posádky lodi B (jméno z pozvánky, jinak z účtu). Pravidlo **jedné role**
z 9. 12. stojí ve třech místech:

1. kapitán jiné lodi téže regaty QR na regatu neuplatní, pozvánka zůstane
   pro jiný telefon;
2. kapitán, který přihlásí svou loď, z posádek jiných lodí téže regaty
   vypadne;
3. co se sejde jinak (třeba když ho zapsal pořadatel), vidí správa jako
   konflikt a rozhodne rozhodčí nebo pořadatel: vyřadit z posádky
   (`DELETE …/lode/posadka/{clen}`), nebo odhlásit loď.

Konflikt pozná systém **jen u účtu**. Člověk zapsaný jen jménem žádný
konflikt nevyvolá. Je to schválně, protože jmenovec by se přilepil na
cizí loď.

**Web.** V přihlášce je pole *Počet osob na palubě*, předvyplněné
z poslední přihlášky lodi. Kormidelník je pod rozbalovačem *Kormidluje
někdo jiný než ty?*. Na kartě přihlášek najdeš počet osob, posádku na
regatu, odznak *dvě role* ve sbaleném řádku a v detailu volbu *Jede na své
lodi…* na druhé klepnutí.

**Appka.** Telefony lodi jsou po skupinách: *Stálá posádka*, *Na regatu
X* i se jmény těch, kdo jedou.

## Krok 3b postavený 10. 12. 2026 (2a94d984)

**Server.** `POST /sprava/serie/{serie}/zastavky/{zavod}/klice/qr-na-regatu`
vydá QR na regatu **od stolu**. Smí pořadatel té regaty a rozhodčí, ne
pořadatel jiné regaty ani posádka (403). Funguje jen pro loď, která tu
regatu jede. U jiné lodi vrátí 409 s větou proč. Pozvánka je stejná jako
ta od kapitána: jeden telefon, platí do konce regaty.

**Web.** V detailu zapsané lodi na kartě přihlášek je rozbalovač *QR na
regatu…*, jméno toho, kdo pojede, je nepovinné. Po vydání se stránka vrátí
na loď (`#lod-{id}`) a ukáže QR s pruhem uvnitř rámečku: loď, regata,
„pro 1 telefon · do …". Pod ním je krátký kód po trojicích. Klepnutím se
QR zvětší přes celou obrazovku (`:target`, bez javascriptu, na 390 px
měří 345 px). Další telefon dostane QR pod rozbalovačem *Další QR na
regatu…*.

**Co zbývá:**

- Krok 2b: který telefon má pravdu. Teď už má podklad, kapitánův telefon
  se pozná přes `DrzitelUcetId` a kormidelníka účasti.
- Ověřit kroky 3, 3b a 4 na telefonu proti regatě s přihlášenou lodí, protože
  produkce takovou zatím nemá. Karta i formulář jsou ověřené v náhledu
  proti mocku.

## Co se při stavbě zapomene první

- **1-ergonomie:** **čtečka na *Klíči k lodi* musí být vidět i se
  stálým klíčem.** Dnes ji obrazovka schová a host by přes ni na loď B
  nepřešel.
- **2-design:** **pruh patří do všech tří tvarů QR** (appka, náhled
  96 px, celá obrazovka). Jméno osoby na regatu nesmí být šedé, protože
  `--tlumeny` v seznamu znamená vedlejší údaj.
- **3-ux:** **uplatnění zamluvení existujícím účtem nesmí ubrat místo ve
  stropu nových účtů.** Sken bez signálu potřebuje „Zkusit znovu“, protože
  pojistka v `klic.tsx` ř. 93–98 druhý pokus nepustí.
- **4-jazyk:** **jméno lodi a regaty se nikdy neskloňuje** a den ve větě
  „odkdy“ se píše celý, například „Od pátku 9. 7. do soboty 10. 7.“.
- **5-jachting:** **počet osob na palubě musí být ten den vidět na kartě
  prezence**, nestačí ho uložit. „Předák“ se nepíše pro vedoucího.
- **6-byznys:** **kroky 0 a 1 nesmí předběhnout zajímavější klíč na
  regatu** a před krokem 0 se pustí dotaz, kolik členů posádky nemá klíč.
- **7-psycholog:** **dokud je klíč na regatu aktivní, žádné
  *Zapomenout / Odebrat* na telefonu nesmí být bez jména lodi.** Holé
  „Zapomenout klíč“ smaže hostovi stálý klíč A.
- **8-pr:** **server musí rozlišit použitou pozvánku od vymyšlené**
  a řádka „pro 1 telefon · do …“ patří dovnitř rámečku QR, jinak se na
  snímek do skupiny nedostane.

## Zapsané nesouhlasy

- **5-jachting k bodu 10:** hlas pro ζ1 platí jen ve znění, které ukončí
  slot regaty a vrátí telefon na stálý klíč A. Kapitán lodi A s jediným
  telefonem lodi by jinak na druhý den FxCK Cancer neměl trasu, a trasa je
  podklad k protestu. **Přijato celé**, bod 10 je napsaný v tomto znění.
- **1-ergonomie, 4-jazyk, 8-pr k bodu 10:** hlasovali pro „jen vypnout
  posílání“, což v kole 3 navrhl psycholog. Psycholog ve stejném kole 4
  ukázal, že vypnutí telefon na loď A nevrátí, a změnil hlas. Oni to při
  hlasování vidět nemohli. Ergonomie navíc dala ζ2 jen s podmínkou, že
  u vypnutí bude jméno lodi B, a to návrat na A neřeší.
- **3-ux k bodu 6:** chtěl datum konce u každé osoby. Přehlasován 6 : 1,
  protože datum se týká celé skupiny, ne jednoho člověka (2-design).

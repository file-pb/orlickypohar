# Názvosloví a čeština — kolo 3

## A3

Tvar a místo nechám měření. Jazykově: **jestli vstup bude, nese totéž
sloveso jako dlaždice** (A9).

## A9

**Měním stanovisko: *Řídím regatu* na dlaždici, *velení* zůstává v kotvě.**
Plyne to z mého vlastního pravidla, které jsem v kole 2 použil špatně.

V appce dnes *velet* znamená **dvě různé věci**:

1. **Mít oprávnění k vodě na téhle regatě.** To je dlaždice *Velím regatě*
   (`rozcestnik.ts:76`), kterou dostane každý `Rozhodci`, `Organizator`
   a správce. Po shodě (`ridim` = `veliTady` jako `SmiUVody`) i pomocník
   a rozhodčí ročníku na kterékoli zastávce.
2. **Držet velitelský čas.** To je pilulka *velíš ty* / *velí {jméno}*
   a *Převzít velení?* (`index.tsx:1412, 1439`) s větou *„Hlavní je vždycky
   jeden; server to hlídá"* (`:1446`). Jde o žeton, který má v jednu chvíli
   jen jeden člověk. Je to Filipův pojem z velitelského času
   (`OPONENTURA-ROZHODCI.md`).

Kdo z komise není hlavní startér, klepne na *Velím regatě* a první, co na
další obrazovce přečte, je *velí Novák*. Jméno dlaždice tedy popírá obrazovka,
na kterou vede, a to hned po jednom klepnutí. Právě takový případ jsem v kole 1
vytkl *Sledování*.

Rozdělit to jde levně a bez zásahu do kotvy:

- **dlaždice *Řídím regatu*.** Řízení závodu je v ČSJ věc závodní komise
  jako celku (`5-jachting`, kolo 2: „signály dává závodní komise jako
  celek"). Přesně to dlaždice pouští: komisi, ne jednoho startéra. Rozhodčí
  to slovo použije sám, *velet* jen pochopí (`5-jachting`). Na rozcestníku je
  to tvar první osoby jako *Stavím trať* a *Jedu závod*;
- ***velet / velení* jen pro žeton** v `HlavickaVelitele`. Na `velíš ty` se
  **nesahá**: to slovo nese správný význam a kotva zůstane netknutá.
  Pravidlo 7 tak nepotřebuje výjimku;
- kontext dlaždice *vyber regatu, které velíš* (`rozcestnik.ts:81`) se změní
  na **vyber regatu, kterou řídíš**. Stejně tak nadpis výběru pro správce
  z A8 (e) — **Vyber regatu, kterou řídíš**;
- vstup ze čtení, pokud ho Filip pustí (A3): ***Řídit regatu***. Jeho jméno
  se kryje s dlaždicí, s ničím jiným se netluče a sedí i s tvarem
  `1-ergonomie`/`3-ux`.

Výsledek: dvě slovesa pro **dvě** věci. Na `velíš ty` v kotvě se nesahá,
přejmenuje se jen to, co kotvou není. Podmínka z kola 2 se upřesňuje na
**jeden pojem, jedno sloveso**: komise *řídí*, startér *velí*. Kdyby Filip
chtěl *velet* i na dlaždici, říká tím, že „velí" i ti, kdo velitelský čas
nedrží. Pak ale přestane platit věta *Hlavní je vždycky jeden*.

## B6

K argumentu se `stavJs`: **ne, popis *Účtu* chybový stav neunese.** Popis
je šedá druhá řádka pod položkou s jiným jménem (`2-design`, kolo 1: „čte
se pak popis místo jména", resp. se nečte vůbec). Věta *nouzové spuštění*
nebo *aktualizace odmítnuta* (`lib/aktualizace.ts:84–96`) pod jménem *Účet
a nastavení* vypadá jako vlastnost účtu, ne jako poplach.

Návrh, který spojí obě strany:

- **v běžném stavu** jde verze do popisu *Účtu*, česky: *verze 19 ·
  nejnovější*. Ne *balíček č.* a ne *otisk* (`lib/verze.ts:308–320`).
  Otisk patří dovnitř Účtu;
- **při chybě** (`nouzove`, `odmitnuta`, chyba kontroly) se rozsvítí
  **vlastní řádek nahoře**, vedle *Nové verze*, s větou, která říká
  následek, ne stav: **„Appka jede na starší verzi"**. Pod tím jedna
  řádka proč: *nouzové spuštění* / *aktualizace se nepovedla* /
  *nedá se ověřit*. `9-rizika` tím dostane místo, které nehledá, a ostatní
  řádek navíc, jen když je důvod. Je to tentýž princip jako *Nová verze*
  a *Ukončit ukázku*: nabídka podle stavu (shoda, bod 7).

## B7

**(K) v téhle změně, (J) navazující.** Jazykově k (K) dvě věci:

- řádek nepřihlášenému zůstává ***Klíč k lodi*** (nadpis obrazovky je
  tentýž, `klic.tsx:102`, takže platí nadpis = jméno). Posádka ale drží
  v ruce **pozvánku**, ne klíč. Proto popis: ***QR nebo kód od kapitána***.
  Je to přesně ten případ, kdy samotné jméno nestačí, a popis je tu tedy
  oprávněný;
- **věta v chybě patří do téhle změny bez ohledu na (J).** Obrazovka za
  *Přihlásit* odpoví posádce *Kód neplatí* (`mam-kod.tsx:93`), přestože
  pozvánka platí. Druhá věta: ***„Je to pozvánka od kapitána? Ta patří do
  Klíče k lodi."*** Navrhli ji `3-ux` i já a jde jen o text, ne o logiku.
  Spolu s tím nadpis ***Přihlášení kódem z webu*** místo *Mám kód*
  (`mam-kod.tsx:192`): po zrušení řádku *Mám kód* by obrazovka nesla jméno,
  které už nic nevolá.

## B8

Jestli řádek zůstane (jen při vysílání), **jmenuje se *Vysílání polohy***
a vpravo má stav *běží*. Jmenovat ho *Záznam trasy* nejde: zobrazuje se kvůli
vysílání a slouží k jeho vypnutí. Po shodě 10 (d) je to taky jediné jméno,
které appka pro polohu bude mít. Pokud řádek odejde (`5`, `9`), jazykový
problém nevznikne. Na cílové obrazovce se sekce *Sledování*
(`tracker/index.tsx:460`) a tlačítko *Pozastavit sledování* (`:139`)
přejmenují tak jako tak (shoda 10 d).

## B9

Pro Účet ***Web poháru*** s **↗**, bez domény. Dnes je jméno serveru
v roli názvu a druh v roli hodnoty (`ucet.tsx:146`). Totéž pro patičku.

## B10

- (d) Vstup ***Zkouška startu*** jako titulek obrazovky (`zkouska.tsx:50`),
  ne *Vyzkoušet* ani nic s „ukázkou".
- (e) Pro: řádek na stránku, kde člověk už je, slibuje pohyb, který nenastane.

## Co nesmí spadnout pod stůl

Přejmenování *sledování* na *vysílání polohy* je na pěti místech ve třech
souborech (`klic.tsx:120,134`, `lode/[lod].tsx:171,179`,
`tracker/index.tsx:139,460`). Stačí jedno přehlédnuté a slib *Sledování =
koukání* zase neplatí. U každé přejmenované položky (*Řídím regatu*, *Moje
lodě a posádka*, *Přihlášení kódem z webu*, *Web poháru*) se musí změnit
i nadpis cílové obrazovky a řádek na Účtu (`ucet.tsx:143–146`), jinak
vzniknou zase dvě jména.

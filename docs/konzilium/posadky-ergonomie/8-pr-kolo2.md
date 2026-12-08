# 8-pr — kolo 2

Body B, E, H a opravy. Měřítko: první dojem z kódu nebo QR a co jde poslat dál.

## Kde ustupuju

- **Pořadí důležitosti (6-byznys, nález 2).** Host na regatě je podle odhadu
  0–20 lidí za sezónu, otázku „za koho posílám“ si klade 115–230 telefonů.
  Tu první obrazovku, kterou nejvíc lidí vidí a fotí, má karta závodníka,
  ne vstupní cesta. Můj nález 6 (účet na `/pripojeni`) proto patří až na
  konec a nesmí předběhnout větu „Dnes posíláš za A“.
- **H: host nahoře na `/pripojeni` (můj nález 6, 3-ux 3).** Beru dělení
  5-jachting podle času, protože je lepší než moje. Dvě rovnocenné řádky
  („pravidelně“ / „jen na tuhle regatu“) se dají říct jednou větou. Moje
  „Jedeš jen dnes?“ nahoře by **dnes** slibovalo cestu, která ještě
  neexistuje (viz H níž).
- **Platnost v pruhu (můj nález 5).** Pruh 2-design má nejvýš asi 34 znaků
  na řádek. Platnost se tam nevejde a vejít nemusí: „Platí do …“ stojí hned
  nad QR (`moje-lode/page.tsx` ř. 538, 554) a na snímku obrazovky je s ním.
  V pruhu stačí loď a výsledek skenu.
- **E: slovo *klíč* před příjemcem (můj nález 3).** Netrvám na tom, že
  zmizí úplně. Obrazovka stavu telefonu v appce se smí jmenovat *Klíč
  k lodi*. Trvám jen na tom, že **věta po skenu** a **pruh pod QR** slovo
  *klíč* nepotřebují: pojmenují loď a co telefon dělá.

## Kde držím

### B. Jedna čtečka, kód do posádky přesměruje s předvyplněným kódem
- **Držím jednu čtečku.** Dvě čtečky (*Mám kód* a *Klíč k lodi*) jsou přesně
  ta past, kterou našlo šest oborů: člověk sáhne po té, jejíž jméno sedí
  na to, co drží v ruce, a ta mlčí (`mam-kod.tsx` ř. 110–118). S jedním
  tlačítkem *Naskenovat QR* se nedá vybrat špatně.
- **Uplatnit, nebo přesměrovat:** pro kód do posádky **přesměrovat**, a to
  na `/pripojeni#kod=…` s předvyplněným kódem, ne holým odkazem na web.
  Věta před přechodem: *„Tohle je kód do posádky lodi. Dokončí se na webu,
  otevřu ti ho.“* Důvod z mého oboru: člověk bez účtu stejně musí na web
  (účet vzniká jen tam, `pripojeni/page.tsx` ř. 175–207), takže uplatnění
  v appce by mu nic neušetřilo. První dojem kazí ticho a nepravdivé „Kód
  neplatí“ (`mam-kod.tsx` ř. 93), ne přechod na web. Odhad 6-byznys 3–5 h
  platí právě pro tohle.
- **Pozvánku ke klíči a kód k účtu** čtečka uplatní sama. Obojí patří appce.
- Uplatnění kódu do posádky v appce až podle dat (6-byznys, H).

### H. Co říct dnes a co po regatovém klíči
Dnes regatový klíč není a host nemá správnou cestu. Stránka nesmí
slibovat, co neumí, a nesmí hosta dál posílat k trvalé roli.

- **Dnes**, první řádka pod nadpisem místo dnešní poznámky (ř. 55–58):
  > *Jezdíš s lodí pravidelně? Zadej kód od kapitána.*
  > *Jedeš jen na jednu regatu? Kód nezadávej. Řekni si kapitánovi té lodi
  > o QR pro telefon.*

  Druhá věta je pravdivá i dnes: pozvánka ke klíči trasu za B opravdu
  zařídí. Cenu (přepíše stálý klíč A) řeší body F a 3-ux 5, ne tahle
  stránka. Hlavně ale host nedostane roli `Posadka` u B.
- **Po regatovém klíči** se druhá věta změní na:
  > *Jedeš jen na regatu {regata}? Naskenuj QR od kapitána té lodi nebo
  > u prezence. Účet nepotřebuješ.*
- **Menu:** položku nechávám (6-byznys), jméno *Přidat se do posádky*
  je pro stálou posádku správné. Mění se jen to, co stránka řekne nahoře.

## Kde jsme se shodli

- **E, nadpis podle příjemce:** 5-jachting navrhuje pro pozvánku nadpis
  *Telefon na loď*. Je to doslova můj návrh z kola 1 (nález 2). Beru ho
  a k tabulce 4-jazyk dávám jednu větu: **nadpis i pruh říkají, co se
  stane tomu, kdo skenuje, tlačítko kapitána smí říkat, co dělá kapitán**
  („Vystavit pozvánku“, jak navrhuje 4-jazyk 3).
- **Sloveso *posílat polohu za loď X*** (4: 6, 7: 5). Beru ho beze změny.
- **Jméno pro *Mám kód*** zatím nikdo nenavrhl. Navrhuji **„Účet v appce“**
  s tlačítkem **„Napojit appku na účet“**. *Účet* je podle slovníku
  podstatné jméno vstupu (`slovnik-kapitana.ts`, `UCET`) a slovo *kód*
  v názvu položky tím zmizí. Holé „kód“ pak na obrazovce nezůstane
  (4-jazyk 2).
- **Pruh pod QR, řádka 2 (výsledek skenu), návrh do 34 znaků** pro 2-design:
  - kód do posádky: *Přidá tě ke stálé posádce* (25)
  - pozvánka ke klíči: *Telefon bude posílat polohu za loď* (34)
  - regatový klíč: *Telefon posílá za loď jen na regatu* (35, o znak přes,
    zkrátí 4-jazyk)
  - kód k účtu: *Napojí appku na tvůj účet* (25)

  Řádka 1 je jméno lodi s číslem plachty. Tím se slovo *host* do pruhu
  vůbec nedostane, takže se nepere s bodem D.

## Nové, co vylezlo z cizích posudků

- **Pozvánka má 43 znaků Base64** (1-ergonomie 3, 3-ux 9). Pro můj obor to
  znamená víc než neopsatelnost: kód přepsaný z fotky do zprávy se nedá
  poslat dál po telefonu ani nadiktovat. Krátký tvar ve stejné abecedě
  jako kód do posádky je zároveň oprava sdílení.
- **„Uvidíš to jenom teď“ neplatí** (3-ux 9: obnovení stránky QR ukáže
  znovu). Věta, kterou rozhraní tvrdí a člověk ji vyvrátí klávesou F5,
  ubírá důvěru celé obrazovce (dojem).
- **Na otázku, jestli jde regatový QR poslat do skupiny pro víc lidí**,
  nikdo neodpověděl (moje otázka na 3-ux z kola 1). Rámec píše „jeden
  sken“, o počtu telefonů na jeden QR mlčí. Zůstává otevřené pro kolo 3,
  protože na tom stojí, jestli fotka ve skupině posádky funguje.
- **Kapitán bez posádky na místě** je zkušený jachtař (5-jachting 2).
  Věta „Dnes jedeš na lodi B“ ho nedegraduje. Pruh pod QR ani věta po
  skenu ho nikde nemusí pojmenovat. Pro první dojem je to nejbezpečnější
  řešení bodu D.

## Opravy

Souhlasím se všemi. Doplňky:

- **Pruh pod QR** (2: 1, 8: 5): beru tvar 2-design (loď s číslem, výsledek
  skenu, bez barvy). Platnost zůstane nad QR, na stejném snímku obrazovky.
- **„Poslat odkaz do telefonu“** → *Ukázat QR pro telefon* (7: 6). Do opravy
  „Pod kódem do posádky se nabídne QR klíče“ (6: 3) patří tentýž text,
  jinak se lež přenese na nové místo.

## Podmínka

**Regatový QR nesmí vyjít bez pruhu se jménem lodi a výsledkem skenu
a bez věty po skenu, která jmenuje obě lodě a konec** (*„Dnes jedeš na
lodi B. Po regatě zase posíláš za loď A.“*). Regatový QR je první z našich
QR, který budou lidé fotit a posílat dál. Anonymní čtvereček bez popisu
v cizí skupině je přesně ta chvíle, kdy první dojem rozhodne, jestli ho
někdo naskenuje. Bez toho se nemá stavět.

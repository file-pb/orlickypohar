# Vizuální design — kolo 3

## A3

**Měření** (390 × 844, bez proužku ukázky; ten posune obě podoby stejně).
Výška řádku textu bez `lineHeight` je odhad podle výchozí výšky v iOS, tedy
asi 1,2násobek velikosti písma (14 pt → 17, 26 pt → 31). Všechno ostatní
je ze stylů.

Obsah začíná na y = 59 (`_layout.tsx:68`, `okraje.top`) + 16 (padding
`ScrollView`, `index.tsx:639`) = **75**.

*Čtení, řádka pod datem:*
- nadpis 26/700 ≈ 31 + `marginBottom: 16` (`ui.tsx:103`) → 122;
- datum `marginTop: -8`, ≈ 17, `marginBottom: 8` (`index.tsx:668`) → 139;
- **řádka 44 pt: y 139–183.** Když se jméno regaty zalomí na dva řádky
  (`flexWrap`, `index.tsx:662`, šířka 358 − 44 pro tečky), je to **y 170–214**.

*Řízení, po přepnutí:*
- `HlavickaVelitele` `marginTop: -2`, pilulka 44, `marginBottom: 12`
  (`index.tsx:1346–1350`) → panel začíná na 129;
- panel padding 16 (`odpocet.tsx:2020`), řádek 14/600 ≈ 17, `vetaVelka`
  3 + 24 (`:2088`);
- ***Pojede se další?***: tlačítko `marginTop: 14`, 56 pt (`:2111`) →
  **y 203–259**;
- ***Spustit*** u rozjížďky s časem (`ceka`, navíc řádka `pripominka`
  8 + 16) → **y 227–283**.

| Jméno regaty | řádka | *Pojede se další?* | rozestup |
|---|---|---|---|
| jeden řádek | 139–183 | 203–259 | **20 pt** |
| dva řádky | 170–214 | 203–259 | **překryv 11 pt** |
| dva řádky | 170–214 | *Spustit* 227–283 | 13 pt |

Na 20 pt nepovažuji palec za oddělený, a s delším jménem se pásma překrývají.
**(Ř) tím padá a ustupuji od ní.** Po přepnutí na téže obrazovce se navíc
nic nepohne, takže dvojí klepnutí z nervozity přistane do jednoho pásma
o 30–60 ms později. To je obecná znalost o dvojím klepnutí, ne zdejší
měření.

**Zůstávám u (N) — do řízení jen dlaždice *Velím*.** Je to čisté ubrání
a znak režimu, který jsme v kole 2 shodou nechali stát na hlavičce, nejlíp
funguje, když do řízení vede jediný vchod. Kdyby Filip vstup ze čtení
chtěl, pak jen **(T)**: konec řízení je daleko od místa, kde se po přepnutí
objeví *Spustit* (dole proti 203–283). Má to ale podmínku tvaru: **obrys,
ne výplň** — okraj a text `voda` na `pozadi`, 48 pt. Plné tlačítko dole by
bylo nejtěžším prvkem čtenářské obrazovky a čtení by zase vypadalo jako
pult. Plovoucí prvek také zakrývá 48 pt výsledků (`1-ergonomie`), což
je cena (T), kterou musí zaplatit Filip, ne my.

## B6

Argument se `stavJs` beru: řádek nese i stav, který *Nová verze* neukáže
(`kebab.tsx:67–78`). Popis *Účtu* ho ale unese, když bude mít **dvě
podoby**:

- **běžně** verze 13 pt v `tlumeny` (5,84:1 světle, 6,48:1 tmavě), jak
  se shodlo kolo 2;
- **při nouzovém spuštění, chybě kontroly nebo odmítnuté aktualizaci**
  popis přepne na `vystraha` (6,51:1 / 6,03:1) s větou o stavu, třeba
  „verze 19 · aktualizace se nepovedla". `vystraha` je v appce už barva
  „něco nesedí" (pilulka cizího velení, `index.tsx:1391`), takže se
  nezavádí nic nového.

Tím se splní obojí: běžně žádný řádek navíc a při chybě signál, který
z dálky čte jinak než šedá. Řádek, který se rozsvítí jen při chybě
(`9-rizika`), je přijatelná záloha za 45 pt. Pak ale ve `vystraha`
a nahoře pod *Novou verzí*, ne dole, kde dnes stojí řádek s verzí.

## B7

**(K) v téhle změně, (J) jako navazující práce.** (K) mění jen nabídku,
(J) logiku přihlášení, a ta do zeštíhlení teček nepatří. Vizuálně je (K)
levná: nepřihlášenému zbyde nahoře *Přihlásit* a v nabídce *Klíč k lodi*.
Jsou to dvě různé věci, které nevypadají stejně: tlačítko v hlavičce
proti řádku v seznamu.

## B8

Jen když telefon vysílá (`1`, `3`, `7`), a **týmž vzorem jako *Ukončit
ukázku***. Běžící stav má v tečkách vlastní místo i vzhled: řádek **nahoře**
pod *Novou verzí*, s hodnotou „vysílá" nebo „běží" ve `voda` vpravo
(dnes `barvaHodnoty`, `kebab.tsx:224`). Dva běžící stavy, jeden vzor.
Kdo ho jednou pochopí u ukázky, pozná ho i u polohy. Jméno řádku podle
toho, co se tam vypíná, ať určí `4-jazyk` (*Vysílání polohy*).

Nejdelší možná nabídka tak bude: Nová verze, Ukončit ukázku, Vysílání
polohy, Domů, Sledování, Moje lodě, Účet, Zavřít → 59 + 8 + 7 × 45 + 48 + 8
= **438 pt (52 %)**. Běžně jsou to 4 položky, **303 pt (36 %)**.

## B9

Zrušit, je v Účtu. K patičce se nevracím.

## B10

- (b) *Přihlásit* obrysové: držím jako návrh. Rozhodující je pro mě to, co
  Filip zažil v hospodě; když chce plné, nechat plné.
- (c) „velíš ty" v `text`: po (N) a okně je hlavička vidět jen tehdy, když
  člověk opravdu velí. Tím přínos klesá a beru to jako drobnost, ne jako
  podmínku.
- (e) řádek na právě otevřenou obrazovku neukazovat: pro. Z hlediska
  hierarchie je to řádek, který nic nedělá.

## Co nesmí spadnout pod stůl

Hlavičku i funkce panelu řídí **jedna** hodnota `ridim`. Běžící stavy
v tečkách (ukázka, vysílání polohy) a chybový stav verze mají jeden vzhled
a jedno místo nahoře, jinak se z nabídky znovu stane nečtená zeď.

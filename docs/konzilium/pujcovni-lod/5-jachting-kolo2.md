# 5-jachting — kolo 2

## Kde ustupuju

- **Kolo 1, bod 1 („možná vzácný případ“) — stahuju.** Filip: 5–7 půjčovních
  lodí v poháru. Při 37 lodích ročníku (sešit rozhodčího) je to šestina
  pole. Půjčovní loď je běžný stav, ne výjimka.
- **B — „Kapitán na tuhle regatu“ jako hlavní úkon (můj bod 6) — ustupuju
  1-ergonomii a 7-psychologovi.** Hlavní úkon řádku je **QR na regatu**.
  Důvod je jachtařský a stojí v odpovědi na A: kapitána v systému pro
  regatu nepotřebujeme. Úkon „kapitán“ by tedy zakládal roli bez úlohy.
  Počet klepnutí Miloše u posádky o třech telefonech (odhad podle popisu
  karty od 1-ergonomie, neměřeno): *Na místě* → *QR na regatu* → *Další QR*
  → *Další QR* = **4**. Dnes jich je 9. Vydá-li další QR kormidelník ze
  svého telefonu (viz A), Miloš klepne **2×**.

## Kde držím

### A. Kapitán u půjčovní lodi — za (b): žádný kapitán, úzké právo v okně regaty

Přizván jsem k otázce, jestli odpovědná osoba podle ZPJ 46 potřebuje
v systému víc než telefon s klíčem na regatu. **Nepotřebuje.** Prošel jsem,
co role `Kapitan` v kódu dnes otvírá:

| Právo | Kde | Potřebuje ho posádka na regatě? |
|---|---|---|
| zápis protestu | `VysledkyEndpoints.cs` ř. 745 — jen `JeRozhodciAsync` | ne, protest zapisuje rozhodčí |
| start, dojezdy, zápis z vody | zapisovatel a rozhodčí, ne posádka | ne |
| přihlásit loď na regatu | `PrihlaskySprava.cs` ř. 486–489 | **ano, jediné** — viz níž |
| vydávat a odepínat klíče | `KliceSprava.cs` ř. 199–200, 220 | ano, ale jen na regatu |
| „pravdu má kapitán“ (2b) | `ZavodnikSprava.cs` ř. 228–252 | kormidelník už stačí — viz níž |
| přihláška do dalšího ročníku | `ObnovaPrihlasky.cs` ř. 54 | **nesmí** |
| push o odmítnutí přihlášky | `PrihlaskySprava.cs` ř. 402 | ne |

ZPJ 46 je povinnost **na palubě**: loď má mít osobu, která za ni odpovídá.
Neukládá pořadateli ji evidovat jinak než přihláškou. Ve výsledkové listině
se v praxi uvádí kormidelník — a ten už je v `Ucast.KormidelnikId`. Kód to
navíc umí sám: `ZavodnikSprava.cs` ř. 224–227 a 249–250 označí telefon
s účtem kormidelníka účasti rolí `Kormidelnik` bez jakékoliv vazby k lodi.
Pravidlo 2b tak má u půjčovní lodi čí telefon vybrat.

Protestní lhůta je 2 h po dojezdu poslední lodi (ZPJ 60.3(b), `Protesty.cs`),
žádost o znovuotevření do 24 h od rozhodnutí (ZPJ 66). Nic z toho se v appce
nepodává posádkou. **Odpověď na 9-rizika z kola 1:** klíč na regatu do poledne
dalšího dne stačí; vazba kvůli protestu žít déle nemusí.

**Jediná díra (b) je přihláška na regatu předem.** Nájemce lodi podává
přihlášku před regatou (ZPJ 75, termín ve vypsání). Bez kapitána ji za
půjčovní loď z webu nepodá nikdo. **Návrh:** přihlášku půjčovní lodi na
regatu podává kdokoliv veřejným formulářem a jmenuje kormidelníka;
potvrdí ji pořadatel jako u každé jiné. Ověří 3-ux, jestli to formulář dnes
umí bez vazby k lodi.

Proti (a) mluví i jachtařsky: kapitán s koncem by stejně potřeboval
převést ~15 kontrol (9-rizika, bod 1) a každá zapomenutá je chyba, která
dá cizí lodi práva z jiné regaty. U (b) zapomenout nejde, protože nic
nevzniká.

**Kdyby se rozhodlo (a):** trvám aspoň na tom, že vazba končí s klíčem na
regatu (`KonecKliceNaRegatu`) a `ObnovaPrihlasky` ji nepočítá nikdy.

### C. Řádek seriálu: loď a půjčovna, kormidelníci ne

Držím s 2-design a 9-rizika proti 7-psychologovi. **Není to spor o místo,
ale o význam**, takže platí, i kdyby se pět příjmení na 390 pt vešlo.

- V seriálech, kde se boduje loď (keelboatové seriály, ORC, Miloš na
  Orlíku), stojí v řádku loď, plachta a majitel nebo přihlašovatel.
  Kormidelník patří k regatě. Sešit rozhodčího nevede ani majitele, ani
  kormidelníka.
- Pět jmen v řádku čte okolí jako „tým, který seriál vyhrál“ (9-rizika,
  bod 8). Přesně opačný klam, než se kterým 7 bojuje.
- Obavu 7, že se vítězná posádka nenajde, řeší hlavička zastávky. Už dnes
  vede do výsledků té regaty (`poradi/page.tsx` ř. 144–147), kde je
  kormidelník.

**Nabízím 7-psychologovi:** seznam *„jeli: …“* po regatách (tvar 4-jazyk)
na **stránce lodi** v Lodích ročníku (`serie/[slug]/lode/page.tsx`), kde je
místo a nic se nepřerovná. Posádka se tam najde u lodi, ne v pořadí.

**Kdyby se rozhodlo proti mně:** jména jen s popiskem *„jeli:“* a jen ve
druhé řádce, nikdy místo půjčovny.

### D. Půjčovna v evidenci

Držím: `Osoba` bez účtu. **Pole navíc pro zobrazení netřeba.** Seriál
nebere jméno z `Osoba`, ale z `Prihlaska.MajitelJmeno` (`Serie.cs` ř. 121,
`PoradiEndpoints.cs` ř. 164). Do něj se zapíše *„půjčovna {jméno}“* a firma
se nebude tvářit jako člověk (2-design a 4-jazyk tím dostanou svůj tvar).
`Osoba` drží jen povinný `Lod.MajitelId`. Jediná past: veřejný formulář chce
jméno i příjmení (`Prihlasky.cs` ř. 200), takže půjčovnu zakládá správce,
ne formulář.

Podmíněně:
- **Bez účtu** — platí výše a stůl je otevřený sám.
- **S účtem jen pro čtení** (3-ux, 7) — souhlasím, ale **ne rolí `Majitel`**.
  Ta „smí všechno, co kapitán“ (`VazbaKLodi.cs` ř. 8–9), tedy přihlásit loď
  na regatu cizí posádce před nosem (9-rizika, bod 1). Buď nová role pro
  čtení, nebo shoda 2 rozšířená i na práva, nejen na test u stolu.

## Kde jsme se shodli

- Shody 1–7 moderátora beru všechny, bez výhrady.
- Kapitán u stolu dnes dává kapitánství natrvalo, bod 2 návrhu nemá oporu
  v kódu (všichni).
- Náhradní loď: výchozí stav je, že body jdou lodi, která jela. Převod by
  šel jen rozhodnutím rozhodčího. Samostatné zadání (2, 3, 7, 9 a já).

## Nové, co vylezlo z cizích posudků

- **Vracející se nájemce (1 bod 2, 3 bod 2, 7 bod 2)** vychází jachtařsky
  jako běžná věc: na Orlíku si tutéž půjčovní loď berou opakovaně tytéž
  party. Varianta (b) ho řeší sama. QR na regatu uplatněný přihlášeným
  účtem jen nastaví `DrzitelUcetId`, žádné `UzZnamy` nevznikne.
- **Kormidelník bez účtu** nedostane v (b) roli `Kormidelnik` u klíče
  (`ZavodnikSprava.cs` ř. 249 porovnává `DrzitelUcetId`). Pro 2b tedy
  u posádky bez účtů rozhoduje **první QR vydané od stolu**. Navrhuju
  to zapsat jako pravidlo: první klíč na regatu od stolu je klíč
  kormidelníka a jen on smí vydat další.

## Podmínka

1. **Nic, co vznikne u půjčovní lodi, nepřežije okno regaty**, ani při
   variantě (a). Kontrolou je test: po konci okna nesmí předchozí posádka
   přihlásit loď, vydat klíč ani poslat trasu.
2. **Komu jde cena za seriál, musí stát ve vypsání dřív, než se postaví
   řádek seriálu** (ZPJ 89–90). Nerozhodnuté se rozhodne na molu.

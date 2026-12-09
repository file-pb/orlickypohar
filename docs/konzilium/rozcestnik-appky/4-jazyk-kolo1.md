# Názvosloví a čeština — kolo 1

Měřítko: **jedna věc jedno jméno** a **jméno slibuje, co za ním je**. Čtu
řetězce v kódu (`app/src`), ne návrh. Pravidlo 7 dodržuji tak, že na
obrazovce velitele (`zavody/[zavod]/index.tsx` ve větvi velitele), v panelu
startu, cíli ani staviteli nenavrhuji jediné slovo; všechno níž míří na
dlaždice, nabídku a čtenářské obrazovky.

## A. Sledování vs. řízení

### Co je dobře
- **Dlaždice jsou slovesa v první osobě** — *Velím regatě*, *Stavím trať*,
  *Jedu závod* (`lib/rozcestnik.ts:76,98,121`). Odpovídají na „co teď budeš
  dělat" a navzájem se nepletou. Tenhle vzor bych držel.
- **Sledování místo „Ročníky"** (`lib/nabidka.ts:27–31`) — jedno jméno na
  dlaždici i v tečkách, komentář to říká výslovně. Správně.
- Kontext pod dlaždicí je věcný a krátký (*start, cíl, rozjížďky*;
  *pípni značky z lodi*).

### Co je špatně
- **Nález — *Sledování* slibuje koukání, dodá řízení.** Dlaždice vede na
  `/rocniky` a odtud na tutéž obrazovku regaty, která se podle `veliNekde`
  přepne na velitelskou (`rocniky.tsx:102`, `index.tsx:205`).
- **Proč to vadí** — jméno je slib. Kdo klepl na *Sledování*, nečeká
  hodiny, baterii a tlačítko startu. Jazykově je to nejhorší možný případ:
  slovo pro pasivní činnost otevře aktivní. Filipova stížnost je přesně
  tohle.
- **Návrh** — *Sledování* = vždy čtenářská podoba regaty (ta, která už
  existuje: nadpis, datum, výsledky). Řízení otevírá **jen** *Velím regatě*.
  Jméno pak určuje režim, ne globální role. Jak to technicky (parametr
  cesty, původ), nechám UX a rizikům; z mého oboru plyne jen: **kudy jsi
  přišel, tak se ta obrazovka jmenuje.**

- **Nález — *Velím regatě* správci webu vede na *Sledování*.** Bez ročníku
  je cíl `/rocniky` (`rozcestnik.ts:86`), obrazovka s nadpisem *Sledování*
  (`rocniky.tsx:86`).
- **Proč to vadí** — dvě jména, jedna obrazovka; a navíc obráceně než výš:
  klepl na řízení, nadpis mu říká koukání.
- **Návrh** — když `/rocniky` slouží jako výběr pro velení, nadpis
  *Vyber regatu, které velíš* (věta už je v kontextu dlaždice,
  `rozcestnik.ts:81`). Jinak cílem velení ten seznam být nemá.

- **Nález — *Sledování* znamená v appce dvě různé věci.** Divácké sledování
  regat (dlaždice) a **vysílání polohy lodi**: sekce *Sledování* na klíči
  k lodi (`klic.tsx:120`, tlačítko *Odepnout se ze sledování* `:134`),
  *Sleduje se / Vypnout sledování* u posádky (`lode/[lod].tsx:171,179`),
  sekce *Sledování* a *Pozastavit sledování* v záznamu trasy
  (`tracker/index.tsx:139,460`).
- **Proč to vadí** — závodník, který si v tečkách přečte *Sledování* a
  o dvě obrazovky dál *Vypnout sledování*, nemá jak poznat, že spolu nesouvisí.
  Hůř: „vypnout sledování" u lodi zní jako „přestat koukat", ve skutečnosti
  loď zmizí z mapy ostatním.
- **Návrh** — *Sledování* rezervovat divákovi. Pro polohu lodi vzít slovo,
  které appka už sama používá na obrazovce závodníka: **vysílání polohy**
  (`zavodnik.tsx:458` *Vysílání pozastaveno*, `:520` *Poloha se
  neodesílá*). Tedy *Vysílá polohu / Nevysílá*, *Vypnout vysílání*,
  sekce *Vysílání polohy*. Mimo kotvy pravidla 7.

- **Nález — po `kamRovnou` vede *Domů* do řízení.** Pořadateli jedné regaty
  se rozcestník přeskočí a kořen ho pošle rovnou na velitelskou obrazovku
  (`rozcestnik.ts:150`, `nabidka.ts:19–24`).
- **Proč to vadí** — *Domů* slibuje klidné výchozí místo. Komentář to
  obhajuje u závodníka („jeho domov je jeho regata") a tam to sedí; u velitele
  je „domov" panel se startem, a to už slib porušuje.
- **Návrh** — velitel (kdokoliv s dlaždicí *Velím regatě*) vidí rozcestník
  vždy, i s jedinou dlaždicí nad podlahou; *Sledování* je pro něj druhá
  skutečná volba, ne podlaha. Je to zpřesnění pravidla jediné možnosti
  (rámec 2), ne jeho zrušení: má dvě věci na práci, koukat a velet.

- **Nález — ukázkový režim nese neutrální jméno, ale je velitelský.**
  *Ukázkový režim* jede za `Organizator` a vede na obrazovku rozhodčího
  (`kebab.tsx:205–216`); vedle stojí *Ukázka pro závodníka* (`:257`).
- **Proč to vadí** — dvojice jmen je nesouměrná: jedno říká pro koho,
  druhé ne, takže to první vypadá jako „ukázka všeho". Kdo chce ukázat
  divákovi výsledky, skončí v řízení.
- **Návrh** — *Ukázka pro velitele* a *Ukázka pro závodníka*; ukončení
  zůstává *Ukončit ukázku*.

## B. Tři tečky

| Řádek | Verdikt | Proč (jazykově) |
|---|---|---|
| *Přihlásit* (tlačítko) | nechat | sloveso, sedí; *Přihlásit znovu* po vypršení správně odlišené (`kebab.tsx:117`) |
| *Nová verze appky* | nechat | říká, co je; jen když je |
| *Domů* | nechat | pro velitele viz A — oprava je v rozcestníku, ne v jménu |
| *Sledování* | nechat | jediná cesta k výsledkům tomu, komu se rozcestník přeskočí; jméno musí znamenat jen koukání (A) |
| *Moje lodě a posádka* | nechat, sjednotit | obrazovka se jmenuje *Moje lodě* (`lode/index.tsx:59`), detail *Klíče posádky*; nadpis obrazovky = řádek nabídky |
| *Mám kód* | zrušit z nabídky | nepřihlášený má *Přihlásit*, přihlášený cestu z *Účtu* (obrazovka sama píše *Napojit na jiný účet*, `mam-kod.tsx:211`). Viz bod 1 níž |
| *Klíč k lodi* | sloučit pod *Moje lodě a posádka* | dvě položky o lodích vedle sebe; posádka do lodě vstupuje pozvánkou, tedy z téže oblasti |
| *Záznam trasy* | nechat, sjednotit | obrazovka se jmenuje *Trasa* (`tracker/index.tsx:414`); nadpis *Záznam trasy* |
| *Účet a nastavení* | nechat | nadpis obrazovky je jen *Účet* (`ucet.tsx:76`); buď nadpis *Účet a nastavení*, nebo řádek *Účet* — volím první, zvuk na startu účet není |
| *Ukázkový režim* | přejmenovat | *Ukázka pro velitele* (A); odejdou spolu s druhou, až doslouží |
| *Ukázka pro závodníka* | nechat | jméno přesné |
| *orlickypohar.klihovka.cz* | přejmenovat | adresa není jméno; *Web poháru*, adresa jako popis pod ním |
| řádek s verzí | zrušit | verze je v *Účtu a nastavení* a jeho popis to slibuje (`nabidka.ts:41`); dvě cesty k jedné věci |
| *Zavřít* | nechat | |

**Co je na nabídce špatně mimo řádky:**

1. **Kód má v appce dvě významy a obrazovka *Mám kód* jen jeden.** Kód
   k účtu (z webu) i pozvánka k lodi (od kapitána) jsou osm znaků z téže
   abecedy (`docs/ROZCESTNIK.md`, *Tvar kódu*) a obojí se skenuje z QR.
   Posádka, které kapitán dal QR, „má kód" — klepne na *Mám kód* a dostane
   *Kód neplatí* (`mam-kod.tsx:93`), přestože platí. Jméno slibuje víc, než
   umí. Návrh: obrazovku nazvat podle cíle, ne podle předmětu —
   **Přihlásit kódem z webu** (věta už je v `ucet.tsx:23` i v popisku
   tlačítka `kebab.tsx:110`), a pozvánku k lodi nechat pod *Moje lodě*.
2. **Jedno přihlášení, tři jména:** tlačítko *Přihlásit*, obrazovka *Mám
   kód*, akce v účtu *Přihlásit se kódem z webu*. Sjednotit na
   *Přihlásit* (tlačítko) → nadpis *Přihlášení kódem z webu*.
3. **Nadpisy obrazovek nesedí s položkami, které na ně vedou**: *Moje lodě*
   × *Moje lodě a posádka*, *Trasa* × *Záznam trasy*, *Účet* × *Účet
   a nastavení*, a dlaždice *Jedu závod* × nadpis *Moje regata*
   (`zavodnik.tsx:105`). Kdo klepl, má nahoře přečíst totéž slovo. Pravidlo:
   **nadpis obrazovky = jméno, které na ni vedlo.**
4. **Smíšený slovní druh.** Dlaždice jsou slovesa v 1. osobě, nabídka
   podstatná jména, mezi nimi *Mám kód* (věta). V režii jsou podstatná
   jména v pořádku (je to seznam míst), ale *Mám kód* do ní nepatří ani
   tvarem — další důvod k bodu 1.
5. **Po zeštíhlení** (zrušit *Mám kód* a verzi, sloučit klíč): Domů,
   Sledování, Moje lodě a posádka, Záznam trasy, Účet a nastavení, dvě
   ukázky, Web poháru, Zavřít — devět řádků místo čtrnácti, s *Novou verzí*
   deset.

## Co bych potřeboval vědět

- **Filip** — smí se poloha lodi přejmenovat na *vysílání*? Je to slovo
  ze zápisu kapitána/posádky, nebo jsi „sledování" u lodi zavedl schválně
  (sledovat loď na mapě)?
- **5-jachting** — jak tomu na Orlíku říkají sami jachtaři: *sledovat
  závod*, *koukat na výsledky*, *tracking*? A je *velet regatě* slovo,
  které použije rozhodčí ČSJ, nebo spíš *řídit závod*?
- **3-ux** — rozlišení režimu podle cesty (odkud přišel) vs. podle role:
  potřebuju vědět, jestli to unesete, protože z toho vychází celý můj
  návrh k *Sledování*.
- **9-rizika** — souhlasíte, že velitel má vidět rozcestník vždy (ať *Domů*
  nevede do panelu startu)?
- **1-ergonomie** — sloučení *Klíče k lodi* pod *Moje lodě* přidá posádce
  jedno klepnutí jednou za sezónu; je to pro vás přijatelné?

## Čeho se nedotýkám

- Obrazovka velitele, panel startu, odpočet, cíl s dojezdy, stavitel trati
  a jejich řetězce (pravidlo 7). Nenavrhuji ani štítek režimu do hlavičky
  velitele — rozlišení má nést vstup a čtenářská podoba, ne zásah do kotvy.
- Jak se režim technicky předá (parametr, kontext, původ cesty), práva na
  serveru, počty klepnutí.
- Web a texty správy.

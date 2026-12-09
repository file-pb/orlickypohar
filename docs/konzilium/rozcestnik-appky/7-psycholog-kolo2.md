# psycholog — kolo 2

## Kde ustupuju

- **Bod 1 zápisu: `kamRovnou` velitele do řízení nepošle.** Měl jsem to špatně.
  Kdo velí, má i *Stavím trať* (`role.ts:183–188`), takže vidí rozcestník.
  Můj argument „pořadatel v lednu po spuštění přistane v řízení" proto
  dnes neplatí. Zůstává jen slabší verze téhož (A2 níž).
- **A5: štítek „Řídíš: {regata}" v `HlavickaVelitele` beru zpět.** Pravidlo 7
  a bod 4 zápisu jsou tvrdé a já pro štítek rozhodnutí nemám. `2-design` má
  pravdu: když se do hlavičky nedostane nikdo, kdo neřídí, je její podoba
  znakem sama. **Funguje to ale jen tehdy, když je řízení vzácné a vždycky
  úmyslné.** Signál, který stojí na tom, že něco chybí, si člověk vyloží jen
  podle zkušenosti. Když hlavičku uvidí jen v den regaty a jen po klepnutí
  na *Velím regatě*, naučí se ji jako „tady řídím". Když ji uvidí kdykoliv,
  naučí se ji jako „takhle appka vypadá". Proto u A1 držím úzké okno a je to
  i moje podmínka.
- **Mám kód pro nepřihlášeného**: ustupuji, zrušit. Totéž dělá *Přihlásit*.
  Dvě položky na tutéž věc vedle sebe nutí člověka rozhodovat, mezi čím se
  vybírá, i když volba žádná není.
- **Klíč k lodi**: ustupuji, patří pod *Moje lodě a posádka* (většina u stolu).
  Plést se mi dva řádky s „kódem". Až *Mám kód* z teček odejde, zmizí
  i tohle.
- **Řádek s verzí (bod 2 zápisu)**: ze „zrušit" ustupuji na sloučení do popisu
  *Účtu* (`9-rizika`): „Účet a nastavení · balíček 19". Filip ten řádek chtěl,
  „aby se to nemuselo odhadovat" (`ROZCESTNIK.md:285–296`). Ten důvod zůstane
  splněný: verzi člověk přečte bez klepnutí. Kdy je potřeba jednat, hlásí
  řádek *Nová verze* nahoře. Ubude jen klepací poznámka 12 pt, která
  vypadá jako text a přitom vede tam, kam vede Účet o řádek výš.
- **Web**: ustupuji, do Účtu nebo zrušit; patička je pořád řádek navíc.
- **B2, členění 12 pt**: u 4–6 řádků zbytečné, ustupuji. Ztlumit *Zavřít*
  podporuji: nejsilnější váha nemá ležet na prvku, který nikam nevede.

## Kde držím

- **A1: řízení jen ve dnech regaty** (`datum`…`datumKonce`, `jeDenRegaty`
  už existuje, `index.tsx:429`). Večer předem ne. Protiargumenty z kola 1
  řízení nepotřebují:
  - ranní stavba je *Stavím trať*, jiná obrazovka;
  - uznávání a pořadí po regatě jsou ve čtení (pruh uznání, výsledky);
  - přihlášky večer předem jsou čtení nebo web (rámec 7).

  Řízení tak nezevšední: otevře se jen ve dnech, kdy na něm záleží.
- **A2: *Velím regatě* jen ve dnech regaty.** Po opravě (bod 1 zápisu)
  argument slábne: rozcestník velícímu zůstane kvůli *Stavím trať*. Pořád
  ale platí, že dlaždice, za kterou mimo den regaty nic není, slibuje práci,
  která ten den neexistuje. A „hlavní" (zvýrazněnou, `rozcestnik.ts:133`)
  dlaždici, která celý rok nic neznamená, se lidé naučí přehlížet. Je to
  zpřesnění pravidla jediné možnosti (rámec 2), ne jeho zrušení.
  Jestli má *Stavím trať* být na rozcestníku celý rok, nechávám
  `5-jachting` a Filipovi.
- **A4: z řízení do čtení vede *Sledování* v tečkách** (`3-ux`). Do řízení
  nic nepřidávat (bod 4 zápisu). Řádek „Výsledky a pořadí" v řízení
  (`5-jachting`) i *Jen sledovat* v hlavičce (`9-rizika`) jsou prvky v kotvě
  a rozhodnutí pro ně nevidím.
- **B1: nabídka podle stavu, ne podle role.** Rozhoduje přihlášení,
  běžící ukázka a nově i to, jestli telefon vysílá polohu (B-Záznam trasy).
  Každý řádek, který „není pro mě", učí lidi nabídku nečíst. Pak přehlédnou
  i ten, který pro ně je, třeba *Nová verze*.

## Jinak

- **A3: vstup do řízení ze čtení.** Doporučuji **nejdřív nic**. Do řízení se
  vstupuje jen dlaždicí *Velím regatě*, stejně jako počítá `4-jazyk`:
  - je to čisté ubrání a do kotvového `index.tsx` nic nepřibude;
  - vstup do řízení je pak vždycky vědomá volba na místě, které se jmenuje
    podle práce;
  - velitel na své regatě to má o dvě klepnutí dál (Domů → Velím), ne o nic
    víc než přes řádku, kterou by musel najít.

  Kdyby Filip řádku ve čtení chtěl, tak pod nadpisem (`3-ux`), ne pruh nahoře
  ani tlačítko dole. Přepínač režimu má stát vedle toho, co říká, kde
  člověk je (nadpis, datum), ne soupeřit s obsahem. Jako sloveso s předmětem
  („Řídit tuhle regatu") a jen při `veliTady` ve dnech regaty.
- **Záznam trasy v tečkách jen tehdy, když telefon vysílá.** `9-rizika` má
  pravdu, že cesta k **vypnutí** polohy nesmí být hluboko. Pocit, že mě
  appka sleduje a já to nemůžu zastavit, podkopává důvěru víc než cokoliv
  v nabídce. Zapíná se z *Jedu závod* (`5-jachting`). Když běží, řádek
  v tečkách s větou „vysílá polohu", jinak pryč. Je to tentýž vzor jako
  *Ukončit ukázku*: běžící stav dostane únik na dosah.
- **A6: ukázka.** Má hned na začátku říct, čí pohled ukazuje. Podporuji jednu
  položku s volbou uvnitř (divák / posádka / rozhodčí; `8-pr`, `1`, `3`).
  Volba pak vede tam, co slíbila: divák do Sledování, rozhodčí na rozcestník
  s *Velím regatě*. Kdo ukazuje výsledky a dostane řízení, je přesně
  Filipova stížnost, jen v ukázce.

## Kde jsme se shodli
- *Sledování* je vždycky čtení. Řízení jen při `veliTady`, jedno `ridim`
  pro hlavičku i funkce. Z teček odchází *Mám kód* (přihlášenému) a vstupy
  do ukázky, *Ukončit ukázku* zůstává, dokud běží.

## Nové, co vylezlo z cizích posudků
- **Obava „nespustím něco?" je oprávněná, ne přehnaná** (`9-rizika`, nálezy
  1–2). Rozhodčí ročníku má na serveru právo na každou zastávku a *Spustit*
  nemá časové okno. Kdo si v březnu prohlíží červnovou regatu, drží skutečné
  tlačítko. Psychologicky je horší, že člověk to nemá podle čeho poznat.
  A7 jako požadavek na API proto podporuji.
- **Oranžová pilulka „velí X — převzít"** (`2-design`, `index.tsx:1376–1390`)
  je pro toho, kdo přišel koukat, nejsilnější lákadlo na obrazovce.
  Výstražná barva přitahuje oko i palec. Odejde spolu s `ridim`; uvádím to,
  aby to v závěru nezapadlo.
- **Appka veliteli tají výsledky jeho vlastní regaty** (`1-ergonomie`:
  „nedosažitelné"). Naučí se chodit pro ně na web a appku brát jen jako startér.
- **B4 potvrzuji.** `kebab.tsx:232–244` a `:263–264` volají `dismissAll`
  a `replace` a `lib/restart.ts` se v souboru nevolá vůbec (grep 9. 12.).
  *Ukončit ukázku* v tečkách zůstává, takže tohle riziko zeštíhlení neodstraní.
  Potřebuje tutéž kontrolu překážek jako `nabidniAktualizaci`.
- **B3: „Kód neplatí" u platného kódu** (`mam-kod.tsx:93`) nejvíc podkopává
  důvěru z celé nabídky. Appka tvrdí nepravdu o něčem, co člověk drží
  v ruce. Obrazovka za *Přihlásit* má pozvánku k lodi poznat a říct to:
  „Tohle je pozvánka k lodi — přidat". Neodmítat ji.
- **A8:** (b) držím s `1-ergonomie`: „jak jsme dojeli" je otázka číslo jedna
  po doplutí. (d) silně držím: „Vypnout sledování" zní jako „přestat koukat",
  ve skutečnosti mizí loď z mapy. (e) držím. (a), (c) mimo obor.

## Podmínka
**Řízení se ukáže jen ve dnech regaty, jen tomu, kdo velí téhle regatě,
a jen po vědomém vstupu (dlaždice).** Bez okna dne regaty se hlavička velitele
podle mého oboru jako znak režimu neosvědčí a štítek, který jsem pustil,
by se musel vrátit.

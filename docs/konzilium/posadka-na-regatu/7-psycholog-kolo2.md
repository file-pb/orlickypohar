# 7-psycholog — kolo 2

## Kde ustupuju

- **A, model telefonu: ustupuji ve prospěch regatového klíče (1-ergonomie,
  9-rizika).** Moje „Dnes jedu jinde“ potřebuje, aby server věděl, kdo
  telefon drží. U telefonu bez účtu to neví (Filip 1, `KlicLodi.cs:33–55`),
  takže otázka by se objevila jen části lidí a zbytek by ji nedostal, aniž
  by o tom věděl. Regatový klíč splňuje to, o co mi šlo: **telefon nemění
  loď sám**. Změnu udělá člověk tím, že naskenuje QR od kapitána B, tedy
  viditelný úkon, který si pamatuje a za kterým stojí někdo z lodi. Po
  okně regaty klíč zanikne sám, takže host nemusí na nic myslet zpátky.
  To je nejmenší zátěž pro pracovní paměť ze všech variant.
- **C, pravidlo 1: ustupuji 5-jachting ve znění.** Po Filipovi 4 je věta
  „na regatě jedna loď“ nepravda. Pravidlo, které pořadatel ví, že může
  porušit, mu důvěru v nástroj nebere, ale pravidlo, které porušit **musí**,
  ano. Pro systém volím **„nesmí zablokovat“, ne „umí zapsat“** (viz Kde
  držím, C).
- **B: ustupuji 3-ux v jednom bodě.** Když u lodi A rozhodl rozhodčí,
  pořadatel osobu nepřesune (`Prihlasky.cs:71`). Prezence B ale projde
  a přesun zůstane viditelně otevřený pro rozhodčího, ne jako blok fronty.

## Kde držím

- **A, které jméno je na kartě závodníka pravdivé.** 2-design navrhuje velké
  jméno z přihlášky a řádek se spárovanou lodí pod ním. Držím: **velké jméno
  je loď, za kterou telefon právě posílá**, tedy loď aktivního klíče
  (regatového v okně, jinak stálého). Telefon bez účtu přihlášku člověka
  nezná, takže „loď z přihlášky“ by u něj byla odhad. Obrazovka, která
  ukazuje odhad tam, kde dnes ukazuje fakt (`klic.tsx:111`, `zavodnik.tsx`
  ř. 273), je přesně ta lež, kvůli které se tracker přestane brát vážně.
  Při dvou klíčích pod velkým jménem jedna tlumená řádka „Stálý klíč: A, po
  regatě se vrátí.“ Pokud se rozhodne proti mně, karta u hosta bez účtu
  ukáže loď, za kterou jeho telefon neposílá.
- **A, proti variantě 3-ux (klíč nese účet, server odmítne).** Chrání jen
  lidi s účtem a kontrolu dvojí polohy (E) dělá podruhé. Dva mechanismy
  na jednu obavu znamenají dva různé důvody, proč telefon neposílá, a člověk
  na molu je nerozliší. E kryje i telefony bez účtu. Proti mně: host s účtem
  dostane dvě vysvětlení ke stejnému jevu.
- **B, potvrzení osobou (9-rizika).** Při regatovém klíči zápis do posádky
  **žádný telefon nepřesměruje** a prezenci nezastaví (shoda, pravidlo 5
  padlo). Soupeř, který zapíše soupeře, tedy vyrobí jméno na cizí listině
  a viditelný konflikt, nic víc. Předchozí souhlas by naproti tomu chtěl,
  aby člověk u stolu vytáhl telefon a klepl, zatímco fronta čeká, a lidé
  pod tlakem obejdou krok, který nic nechrání (ověřený vzor z kola 1:
  zábrana bez užitku vyrábí prázdná data). Návrh: **pořadatel přesune
  jedním klepnutím, osoba s účtem to pak uvidí v appce a může se odhlásit**
  (3-ux, kolo 1, otázka na Filipa). Kontrola po, ne souhlas před. Když se
  rozhodne proti mně, přesun člověka s účtem u stolu stojí jeho telefon
  a čas všech lodí ve frontě.
- **C, „umí zapsat“ přestup s časem.** Mezi rozjížďkami u stolu nikdo
  nesedí a pořadatel je na vodě. Pole, které nikdo nevyplní, vyrábí falešný
  dojem, že záznam je úplný, a rozhodčí mu pak u protestu věří. Pravdu
  o trase nese klíč, který člověk fyzicky nosí, a pojistka E, ne zápis
  osoby. Proti mně: zápis posádky po přestupu bude nepřesný, a návrh to
  má říct nahlas.
- **D, co přihláška nese.** Držím: **počet osob a jménem jen ti, kdo nejsou
  stálá posádka.** Pak se nemá z čeho opisovat ze zvyku a předvyplnění
  (1-ergonomie) není potřeba. Zapsat hosta jménem je pro kapitána
  smysluplný úkon, protože tím říká „ručím za něj“ (`KlicLodi.cs:52`, stejná
  logika jako u vydání klíče). Opsat seznam z minula smysl nemá. Když se
  rozhodne pro celý seznam s předvyplněním, konflikty budou hlavně ze zvyku
  a pořadatel bude opravovat cizí nepozornost.

## Kde jsme se shodli

- Pravidlo 4 a 5 v původním znění padají. Prezence lodi projde vždy.
- F1 až F7 beru všechny. F1 a F4 odpovídají mým nálezům z kola 1, F6 je pro
  důvěru hosta podstatné: jméno na cizí veřejné listině by bylo právě to,
  čeho se Filip ve výchozí otázce bál.
- E je podmínka (Filip 3). Navrhuji text pro odmítnutý telefon:
  > **„Za loď A teď posílá polohu i jiný telefon, asi 2 km odsud, proto se
  > tvoje poloha neukládá. Pořadatel to vidí; jedeš-li dnes na jiné lodi,
  > řekni si jejímu kapitánovi o klíč na regatu.“**

  Proč takhle: řekne, co se stalo, a nedělá z člověka viníka, protože
  odmítnutý může být i ten, kdo je na lodi A právem (viz Nové). Řekne, že
  o tom ví i někdo další, takže člověk nezačne telefon párovat znovu. A dá
  jednu akci pro nejčastější příčinu.

## Nové, co vylezlo z cizích posudků

- **E rozhoduje „kdo dřív, ten vyhrál“, tedy stejnou chybou, kvůli které
  padlo pravidlo 5.** Návrh 9-rizik odmítne telefon, který se ozve
  **druhý** (`9-rizika-kolo1.md`, nález 1). Když se kapitánův telefon
  s klíčem A zapne ráno na molu B dřív než telefony posádky na skutečné A,
  ukládá se poloha lodi B pod jménem A a pravá A je odmítnutá. Text
  odmítnutí proto nesmí tvrdit „jedeš jinde“ a přehled pořadatele musí
  ukázat **oba** telefony se jménem z klíče, aby se dalo poznat, který je
  ten špatný. Bez toho dostane pořadatel hlášku, ze které nepozná, koho
  odpojit.
- **Dva stavy telefonu, které člověk nerozliší** (1-ergonomie: prázdný stav
  `zavodnik.tsx:116–125`; 9-rizika, nález 7: `MimoOkno`). „Nemám klíč“,
  „moje loď dnes nejede“ a „odmítnuto kvůli dvojí poloze“ vypadají dnes
  stejně nebo vůbec. Kdo nerozumí, proč telefon neposílá, udělá jedinou věc,
  kterou zná: spáruje znovu, a tím přepíše stálý klíč (`klic.ts`, jeden
  slot). Každý z těch tří stavů potřebuje vlastní větu.

## Podmínka

1. **Telefon ukazuje loď, za kterou opravdu posílá, a každé neposílání má
   větu.** Žádný stav, ve kterém telefon mlčky nic neukládá.
2. **Kde systém volí mezi dvěma telefony nebo dvěma loděmi, rozhodne člověk
   s oběma stranami před očima.** Pořadí příchodu nesmí rozhodovat potichu,
   ani v E, ani při přesunu osoby.

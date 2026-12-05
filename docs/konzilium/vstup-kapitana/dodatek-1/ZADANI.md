# Dodatečné konzilium — kapitán v klubovně a v appce (5. 12. 2026)

Stejných osm odborníků jako v hlavním běhu (`../ZADANI.md`), tři kola, na
konci dodatek k závěru. Každý mluví za svůj obor a **nikdo nepřepisuje kód**.
Hlavní závěr `../ZAVER.md` platí; tady se jen doplňuje.

## Co se posuzuje

Filip po hlavním běhu položil dvě otázky, na které závěr neodpovídá:

1. *„Když je kapitán zatím jen nepřihlášený a poprvé přijde na stránky, nebo
   na appku — jak ho přitáhneme do přihlášky? A jsou tyto use cases připravené
   i v prostředí appky?“*
2. *„Další scénář je v případě, že ten člověk, aniž by cokoli dělal na webu
   nebo v appce, přijde rovnou do klubovny. To bude asi use case pro
   rozhodčího, ale jsou tam i kroky od kapitána?“*

Posuzuje se tedy:

- **UC7 — nováček přijde rovnou do klubovny.** Plán: `docs/VSTUP-LODI.md`,
  *Cesta B — prezence v klubovně* a *Nová loď u stolu* (průvodce o pěti
  krocích, Filip 2. 12.). V kódu průvodce **není**. Posuzuj **kroky kapitána**
  (údaje u stolu, QR → heslo na vlastním telefonu, appka a spárování,
  souhlas, co dokončí doma) a to, kde se potkávají s pořadatelem. Celý
  průvodce pořadatele patří budoucí roli rozhodčí/pořadatel — tam jen
  pojmenuj, co z kapitánova pohledu musí umět.
- **Kapitán v appce** (dnes: `app/src/app/index.tsx`, `lib/rozcestnik.ts`,
  `ucet.tsx`, `mam-kod.tsx`): nepřihlášený vidí jen dlaždici *Sledování*
  a *Přihlásit se kódem z webu*; pozvánka do poháru tam není; účet se
  v appce nezakládá (páruje se kódem z webu); přihlášený kapitán čte „Zatím
  nic… vidíš totéž co nepřihlášený“. Tři průchody:
  - **A1 nováček poprvé v appce** (stáhl ji dřív, než byl na webu),
  - **A2 přihlášený kapitán čeká / je schválený** (stav, Co teď),
  - **A3 přihláška na regatu z appky**.
- **Návrh dělby web × appka** (moderátor, neposouzeno):
  - registrace a převzetí jen na webu; appka pro nepřihlášeného dlaždice
    „Jezdím pohár: přihlásit loď“ → `/prihlaska` v prohlížeči uvnitř appky,
    na konci registrace web nabídne „Spárovat appku“ (kód/QR), návrat do
    appky přihlášený;
  - přihlášený kapitán: dlaždice „Moje loď“ se stavem a „Co teď“;
    **přihláška na regatu přímo v appce** (loď vybraná, kormidelník
    předvyplněný, souhlas = 3 klepnutí);
  - vrácení, posádka, správa lodi: v appce stav + „Otevřít na webu“.

**Přečti první:** `../ZAVER.md`, `../USE-CASES-KAPITAN.md`,
`../navrh/PRIPOMINKY-ZADAVATELE.md` (body 5–6 jsou nové), *Cesta B* ve
`docs/VSTUP-LODI.md`.

Makety webových průchodů (UC1, UC2a, UC3, UC5, UC6) jsou zdrojové soubory
v `navrh/makety/*.dc.html` (HTML, čti jako zdroj; `canvas.json` = rozložení).

## Hlavní měřítko pro UC7 — fofr u stolu (Filip, 5. 12. 2026)

*„U stolu v klubovně to musí totálně rychle odsýpat, bude tam fronta lidí
a musí se odbavovat fofrem.“*

- Čas jednoho kapitána **u stolu** je nejdražší veličina celého UC7: každá
  vteřina se násobí délkou fronty. Měř ji (odhad v sekundách a klepnutích
  pořadatele na kapitána) a navrhuj tak, aby byla co nejkratší.
- Plánovaný průvodce (*Nová loď u stolu*: pořadatel zapisuje loď i kapitána,
  QR, heslo, appka, čekání na polohu) je **psaný bez fronty** — posuď ho
  proti tomuhle měřítku, nepřebírej ho.
- Hledej, co jde udělat **ve frontě na kapitánově vlastním telefonu**
  (samoobsluha z QR na stole / na zdi klubovny) a co **mimo stůl** (čekání
  na polohu, stažení appky), aby u stolu zbylo jen to, co bez pořadatele
  nejde (podívat se na člověka a loď, schválit, vybrat kategorii,
  startovné).
- Neplatí jen pro novou loď: i známá schválená loď a loď přihlášená předem
  musí u stolu projít bez psaní.

## Rámec — rozhodnuté, nediskutuje se

1. Vše z hlavního závěru (`../ZAVER.md`, body 1–14).
2. Filip po závěru: **poznávací znak lodi** (blok „Jak loď poznáme na vodě“,
   stačí jedno: číslo plachty / výrazný znak); **fotka lodi** jen
   k identifikaci v závodě — vidí ji rozhodčí, pořadatel, pomocník v cíli
   a správce, **není to veřejná prezentace**; rozhodčí ji může doplnit,
   změnit, odstranit; **heslo se v mezikroku „Je to tvoje loď?“ píše znovu**.
3. Loď zapsaná u stolu rozhodčím nebo pořadatelem je tím schválená
   (VSTUP-LODI, Nová loď u stolu). Heslo zná jen kapitán (píše ho sám na
   svém telefonu).
4. Appka je React Native / Expo; má vlastní adresu `orlickypohar://`
   (`app/app.json`) a párování kódem z webu (`KlicUctu`).

## Kdo sedí u stolu
Stejně jako hlavní běh: `1-ergonomie`, `2-design`, `3-ux`, `4-jazyk`,
`5-jachting`, `7-psycholog`, `8-pr`, `9-rizika`.

## Jak se píše posudek
Do `docs/konzilium/vstup-kapitana/dodatek-1/<session>-kolo1.md`, kostra jako
v hlavním běhu (Co je dobře / Co je špatně: nález–proč–návrh / Co bych
potřeboval vědět / Čeho se nedotýkám), **do 120 řádků**. Měř na 390 pt.
U každého průchodu (UC7, A1, A2, A3) navrhni podle čtyř měřítek, jak má
vypadat — klepnutí a obrazovky. Necommituj, nesahej na cizí soubory,
prohlížeč ani simulátor neovládej.

## Jak poběží kola
1. Kolo 1 — každý sám (120 ř.). 2. Kolo 2 — sporné body (100 ř.).
3. Kolo 3 — **poslední**, hlasování + „Co nesmí spadnout pod stůl“ (50 ř.).
Výsledek: `ZAVER-dodatek.md`.

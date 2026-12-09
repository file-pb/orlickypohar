# UX — kolo 2

## Kde ustupuju

- **`kamRovnou` velitele nepřeskakuje** (zápis, bod 1; ověřeno
  `role.ts:183–188`). Nález 4 z kola 1 („pořadatel jedné regaty skončí
  rovnou v řízení, *Domů* ho tam vrací") **stahuju**. Do řízení ho dnes pošle
  teprve *Sledování*. Jádro návrhu to nemění.
- **Řádek s verzí** — k `9-rizika`: verze do popisu *Účet a nastavení*
  („verze …, zvuk, oprávnění"). Filipův důvod (`ROZCESTNIK.md:297`, „aby se
  to nemuselo odhadovat") drží dál: verze je pod tečkami vidět bez
  klepnutí, jen bez vlastního řádku, který vede tamtéž co *Účet*
  (`kebab.tsx:280`).
- **Záznam trasy** — částečně k `9-rizika`. Vstup do záznamu je sezónní,
  ale **běžící záznam je stav** a jeho vypnutí musí být na jedno klepnutí
  (soukromí, baterie). V tečkách tedy **jen když běží**, jinak v Účtu
  (`ucet.tsx:145`), stejně jako *Ukončit ukázku*.
- **A3, tvar** — beru tvar `1-ergonomie`: *Řídit regatu*, 48 pt, dole
  v dosahu palce, ne řádku pod nadpisem. Podmínky držím.
- **Lodě a klíč** — většina chce lodě v tečkách nechat. Ustupuju na
  **jeden řádek podle stavu**. Nepřihlášený vidí *Klíč k lodi* (posádka
  s QR od kapitána účet nemá). Přihlášený vidí *Moje lodě a posádka*
  a klíč až pod ním (`2`, `4`, `5`, `8`, `9`). Fanoušek tak nevidí nic
  lodního (`8-pr`).

## Kde držím

- **A1, okno řízení = dny regaty** (`datum`…`datumKonce`), bez večera
  předem. Stavba je zvlášť (rámec 4) a konec dne už platí jen v den regaty
  (`index.tsx:437`). Uznávání po regatě je výsledek, tedy čtení. **Jedno
  okno pro dlaždici *Velím*, tlačítko *Řídit* i hodnotu `ridim`.** Jinak
  vznikne dlaždice vedoucí do čtení, nebo tlačítko, které nic neotevře.
- **A2, *Velím regatě* jen v okně** — souhlas s `5-jachting`
  a `7-psycholog` (habituace; mimo regatu není co řídit, správa je na webu,
  rámec 7). Důsledek pro rozcestník je v *Nové*.
- **A3, vstup ze čtení ano, jen s `veliTady` a v okně.** Je v zadání.
  Rámec 5 dovoluje rozhodnout *kdy a komu* a tlačítko leží ve čtenářské
  podobě, ne v hlavičce, panelu ani cíli. Na cizí, loňské a mimosezónní
  regatě se do čtení nepřidá nic (zápis, bod 3). Bez tlačítka jde velitel
  z poledních výsledků zpět přes tečky → *Domů* → *Velím*: tři klepnutí,
  z toho první z nejhoršího rohu (`1-ergonomie`). Variantu „nic" (`2`, `4`)
  beru jako zálohu, když ji Filip zvolí; pak ale *Velím* musí v okně
  svítit vždycky.
- **A4, z řízení zpět přes *Sledování* v tečkách; v řízení nic nového.**
  „Výsledky a pořadí" (`5-jachting`) i *Jen sledovat* v hlavičce
  (`9-rizika`) jsou prvky v kotvě bez krytí (zápis, bod 4). *Jen sledovat*
  v tečkách by byl druhý řádek pro totéž. Cena: tečky → *Sledování* →
  dnešní regata, která je tam první kartou (`rocniky.tsx:99–103`).
  Podmínka: *Sledování* z teček musí dělat `navigate`, ne `push`
  (`kebab.tsx:88`, nález `1-ergonomie`), jinak gesto zpět vrací do řízení.
- **A5, žádný štítek v `HlavickaVelitele`** — s `2-design`: kdo neřídí, do
  hlavičky se nedostane, a hlavička je pak znakem sama.
- ***Mám kód* z teček pryč i pro přihlášeného.** Výměna účtu na molu
  (`9-rizika`) je vzácná a patří do Účtu. **Ověřit**, že vstup na Účtu
  (`ucet.tsx:92`) vidí i přihlášený; *Mám kód* sám nabízí *Napojit na
  jiný účet* (`mam-kod.tsx:211`).
- **B1, nabídka podle stavu ano, podle role ne.** Stavy jsou čtyři:
  přihlášen, ukázka běží, záznam běží, nová verze. Fanoušek uvidí *Domů,
  Sledování, Účet a nastavení, Zavřít*. Nejdelší možná nabídka má sedm
  řádků (dnes čtrnáct).
- **B3** — posádku na *Mám kód* vyřeší *Klíč k lodi* pro nepřihlášeného.
  K tomu jedna věta v chybě `mam-kod.tsx:93`: „Je to pozvánka k lodi? →
  Klíč k lodi". Chybový text kotva není.
- **A6, jinak: ukázka otevře rozcestník**, ne Sledování ani regatu.
  Identita `Organizator` mu dá *Velím*, *Stavím* i *Sledování* (s `dnes`
  k lodi i *Jedu závod*). **Rozcestník je ta volba divák / posádka /
  rozhodčí**, kterou `1` a `8` chtěli stavět zvlášť. V Účtu tak stačí
  jeden řádek *Ukázka*. Podmínka: ukázkový závod datovaný na dnešek
  (`5-jachting`). Výloha v prázdném Sledování (`8-pr`) nahrazuje prázdný
  stav, nic nepřidává, a proti ní nic nemám.
- **A8:** (a) souhlas; (b) souhlas, posádce 3 → 1 klepnutí; (c) souhlas,
  ale mimo zadání, ať závěr odloží; (d) souhlas, *Vypnout sledování*
  (`lode/[lod].tsx:179`) dnes čte jako „přestat koukat"; (e) souhlas.
- **B2** je věc `2-design`; po zeštíhlení na 3–7 řádků je členění skoro
  zbytečné. **B5 trvá:** `app/zkouska.tsx` nemá vstup, rozhodne Filip.
- **B4 potvrzuji:** `kebab.tsx` z `lib/restart.ts` nic neimportuje (grep
  9. 12.), přepínač ukázky volá `dismissAll` a `replace` bez
  `prekazkyRestartu`. Přesun do Účtu riziko jen zmenší: *Ukončit ukázku*
  zůstává v tečkách a nad cílem v ukázce stav taky ztratí. Kontrolu
  potřebují oba směry.

## Kde jsme se shodli

*Sledování* je vždycky čtení. Řízení dostane jen `veliTady` (vstupy jako
`SmiUVody`) a jedna hodnota `ridim` řídí hlavičku i funkce panelu. Panel
startu, odpočet, cíl a stavitel zůstávají beze změny. *Mám kód* a obě
ukázky z teček odcházejí, *Ukončit ukázku* zůstává, dokud ukázka běží.

## Nové, co vylezlo z cizích posudků

- **Co A2 udělá s rozcestníkem.** Mimo okno zbude velícímu *Stavím trať*
  + *Sledování* a pravidlo jediné možnosti ho pošle rovnou do stavitele
  (`rozcestnik.ts:157`), **v lednu**. Je to táž chyba o dlaždici vedle.
  Návrh: *Stavím trať* dostane totéž okno plus den předem. Mimo něj
  pořadatel nemá nad podlahou nic a otevře se mu Sledování. Je to
  zpřesnění rámce 2. Ptám se `5-jachting`, jestli den předem stačí.
- **`veliTady` musí znát pomocníka** (`9-rizika`: `SmiUVody` ho pustí).
  Jinak obrazovka zatají cestu, kterou server dovolí, a to je přesně
  chyba popsaná v `role.ts:34–36`.
- **Správce webu po *Velím* skončí na *Sledování*** (`4-jazyk`,
  `rocniky.tsx:86`). S A3 už to není jen slovo: ze Sledování se otevře
  čtení a správce musí klepnout ještě na *Řídit*. Výběr regaty pro
  velení musí vstup nést dál.
- **Server bez okna** (`9-rizika`, A7): z UX jen požadavek, aby okno na
  serveru bylo **totéž** jako v appce.

## Podmínka

**Ze *Sledování* se nikdy neotevře řízení. O řízení rozhoduje jediná
hodnota: `veliTady` ∧ okno ∧ vstup (dlaždice nebo *Řídit regatu*), a okno
je jedno pro dlaždici, tlačítko i obrazovku.** Bez toho UX závěr
nepodepíše, protože právě to je Filipova stížnost.

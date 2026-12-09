# Jachting na Orlíku a ČSJ — kolo 2

Praxe, ze které soudím, je v kole 1. Co je praxe a ne kód, píšu jako praxi.

## Kde ustupuju

- **A3 — vstup ze čtení do řízení: ustupuji z pruhu, navrhuji nic.** Řízení
  jen dlaždicí (případně `kamRovnou`), jako `2-design` a `4-jazyk`. Z praxe:
  velitel začíná ráno dlaždicí *Velím* (1 klepnutí) a do čtení odchází
  nanejvýš jednou, po poslední rozjížďce před vyhlášením. Zpátky už nejde;
  kdyby přece, *Domů → Velím* = 2 klepnutí. Kvůli tomu nestojí za to přidat
  prvek do `index.tsx` (kotva pravidla 7) ani do čtení (bod 3 zápisu).
  Odpadá tím i otázka `4-jazyk` *Řídit* vedle *Velím*.
- **A4 — návrat z řízení do čtení: ustupuji z řádku v řízení.** Byl by to
  prvek uvnitř řízení a bod 4 zápisu ho nekryje. Zpátky přes *Sledování*
  v tečkách (`3-ux`): tečky → Sledování → karta *Dnes* = 3 klepnutí, jednou
  za den. Odpověď pro `1-ergonomie`: **ano, velitel se v den regaty dívá na
  předběžné výsledky své regaty** (protesty, vyhlášení). Proto musí
  *Sledování* i velícímu vést do čtení.
- **Web (B): ustupuji z patičky na Účet** (`9-rizika`). Zadání chce ubrat;
  na web se chodí pro články, ne pro výsledky.
- **Řádek s verzí: ustupuji ze „zrušit" na sloučení do popisu *Účet
  a nastavení*** (`9`, `1`). Důvod vzniku (`ROZCESTNIK.md:285–297`): nehádat,
  na čem appka jede. Platí i u vody (má rozhodčí slíbenou opravu?). Popis
  „verze …" pod *Účet a nastavení* to splní bez řádku navíc.
- **Záznam trasy: ustupuji z „na *Jedu závod*" na „do Účtu"** (`1`, `3`).
  `/zavodnik` vysílání polohy už má, i s pozastavením (`zavodnik.tsx:397–426`).
  V tečkách je to druhá cesta k téže věci; výhrada `9-rizika` (cesta
  k vypnutí) je splněná na `/zavodnik`.

## Kde držím

- **A1 — okno řízení = den regaty, u vícedenní každý její den
  (`jeDenRegaty`, už existuje).** Večer předem ne, kdykoliv ne. K námitkám:
  - *ranní stavba* není řízení — je to dlaždice *Stavím trať* a rámec
    bod 4 (stavba nepatří do obrazovky startu);
  - *večer předem* se nestartuje; přihlášky a směrnice jsou správa na webu
    (rámec 7);
  - *uznávání po regatě* (protesty, žádosti o nápravu, revize) je workflow
    výsledků na webu, ne panel startu; tresty z vody se zapisují ten den
    a vrácení konce dne má lhůtu 15 min (`KonecDne.LhutaVraceni`);
  - náhradní termín má nové datum na serveru; přes půlnoc se nejezdí.
- **A2 — *Velím regatě* jen v den regaty. Držím a rozšiřuji na *Stavím
  trať*: den regaty a den předem** (bod 1 zápisu). Bóje se kladou ráno,
  u větší regaty den předem, nikdy v lednu. `kdeStavi` hlídá datum jen
  u pomocníka, proto mají velící role dvě dlaždice celý rok. S oknem na
  obou má pořadatel mimo sezónu nad podlahou nic a pravidlo jediné
  možnosti ho pošle na Sledování — to tou dobou chce. V den regaty uvidí
  *Velím / Stavím / Sledování*: ten den má opravdu dvě práce.
  `rozcestnik.ts` ani `role.ts` nejsou kotvou pravidla 7.
- **A6 — ukázka vede na rozcestník, ne do řízení ani na Sledování.**
  Ukázkový pořadatel s dnešní regatou uvidí *Velím / Stavím / Sledování*
  jako skutečný; divák (`8-pr`) i nový rozhodčí si vyberou sami. Jméno
  *Ukázka*, volba uvnitř (`1`, `3`).
- **Moje lodě a posádka: nechat v tečkách** (proti `1`, `3`). Kapitán to
  nedělá jednou za sezónu: **ráno u mola přidává náhradníka za nemocného
  nebo nedorazivšího člena.** Posádky se na Orlíku mění skoro každou
  zastávku (praxe, ne měření). V Účtu to pod časovým tlakem hledat nebude.

## Kde jsme se shodli

*Sledování* vždycky do čtení; řízení jen při `veliTady` (jako `SmiUVody`);
jedna hodnota `ridim` pro hlavičku i funkce panelu; panel startu, odpočet,
cíl a stavitel beze změny. Z teček odchází *Mám kód* a vstupy do ukázky,
*Ukončit ukázku* zůstává, dokud běží.

## Nové, co vylezlo z cizích posudků

- **A7 — pro `9-rizika`: ano, proceduru v praxi drží i někdo jiný.**
  Za nemocného kolegu, když startérovi umře telefon uprostřed sekvence,
  nebo když rozhodčí ročníku zaskočí na cizí zastávce. Signály dává závodní
  komise jako celek (RRS) a odložení (AP) i odvolání (N) jsou
  **bezpečnostní** — nesmí čekat na jediný telefon. Do závěru jako
  požadavek na API:
  1. *Spustit* a *Pojede se další?* jen v den regaty (okno na serveru);
  2. odložit a odvolat smí jiný oprávněný, **ale až po výslovném převzetí
     velení** — server vynutí velitelský čas i u `ProceduraAsync`, ne jen
     u ručního zápisu startu. Převzetí v appce už je (pilulka), panel se
     nemění.
  Z toho: `veliTady` musí pustit rozhodčího ročníku na **kteroukoli**
  zastávku ročníku, jinak zástup nejde.
- **A8:** (b) *Výsledky dnešní regaty* na `/zavodnik` — **podporuji**,
  „jak jsme dojeli" je první věta posádky po doplutí a `/zavodnik` není
  kotva. (c) *Poslat* — dobré (WhatsApp skupiny posádek), ale mimo zadání,
  samostatná změna. (d) *vysílání polohy* — **podporuji**; jachtaři říkají
  „tracker", „posílat polohu", nikdo „sledování lodi". (a), (e) mimo obor.
- **Pro `4-jazyk`:** ČSJ říká *řídit závod*, *závodní komise*, *hlavní
  rozhodčí*, *startér*. „Velet" je Filipovo slovo z velitelského času;
  rozhodčí mu rozumí, sám ho neřekne. Neotvírám to, ale kdyby se
  přejmenovávalo, tak na *Řídím regatu*.
- **Pro `2-design`:** cizí start živě nikdo nesleduje, na Orlíku se jede
  jedna regata za den; odpočet bez funkcí divákům na břehu stačí.
  **Pro `8-pr`:** ano, pořadatel appku na břehu ukazuje (dojem).
- **B3 — jinak: jeden vstup pro oba kódy.** Náhradník dostane od kapitána
  QR k lodi, bývá bez účtu a do odplutí má pár minut — nesmí volit mezi
  *Přihlásit*, *Mám kód* a *Klíč k lodi*. Obrazovka za *Přihlásit* ať pozná
  oba druhy (účet i pozvánku k lodi) a pošle každý, kam patří. Pak *Klíč
  k lodi* z teček odejde i nepřihlášenému; přihlášený ho má pod *Moje lodě
  a posádka*. Jde-li to (stejná abeceda, `ROZCESTNIK.md`, *Tvar kódu*),
  řekne vývoj; z mé strany je to potřeba.
- **B4 — potvrzuji.** Přepínač ukázky volá `dismissAll` a `replace` bez
  `lib/restart.ts` (`kebab.tsx:224–245`). Uprostřed odpočtu je to na vodě
  ztracená procedura, tedy obecné odvolání a nový start celého pole.
  *Ukončit ukázku* v tečkách zůstává, kontrola zámků proto patří i tam.
- **B5 — *Zkouška startu*: nemazat, vstup na Účet k *Zvuku na startu*.**
  Rozhodčí ráno na komisní lodi zkouší, jestli je telefon slyšet přes vítr
  a motor; `zkouska.tsx` popisuje právě tohle. Do teček to nepatří.
- **B1:** stav ano, role ne (shoda s `9-rizika`).

## Podmínka

Řízení (hlavička i funkce panelu) jen při **`veliTady` a zároveň dni
regaty**, a na serveru totéž okno pro *Spustit* a *Pojede se další?*
a převzetí velení jako podmínka odložení a odvolání. Bez toho jde skutečný
start spustit z obrazovky, kam člověk přišel koukat — a na Orlíku to
znamená obecné odvolání.

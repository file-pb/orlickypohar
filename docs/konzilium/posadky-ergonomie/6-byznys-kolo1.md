# 6-byznys — kolo 1

Počty, ze kterých počítám (změřeno v `data/2026-nanecisto.json`): ročník
má 37 lodí a 8 zastávek, ze 7 odjetých 11–22 lodí na regatu, celkem
115 účastí, tedy průměrně 16 lodí na regatu. Posádky, telefony a hosty
v datech nejsou. Kde s nimi počítám, je to **odhad** a stojí to u čísla.

## Co je dobře

- **Závěr `posadka-na-regatu` už rozhodl, že QR regatového klíče
  *nahradí* *Kód do posádky* na kartě prezence** (ZAVER bod 2). Nová
  funkce tak jednu cestu ubere, místo aby přidala čtvrtou. Je to jediný
  krok v celém tématu, který zlepší přehlednost bez stavby navíc:
  regatový klíč se staví tak jako tak.
- **Telefon posádky nepotřebuje účet** (`KliceSprava.cs` ř. 50–57,
  `klic.tsx` ř. 24–25). Nejčastější úkon (telefon k lodi) má nejmenší
  vstupní cenu. Tohle se při sjednocování nesmí ztratit.
- **Kapitán má už dnes jedno místo s jednou otázkou** (*Přidat do
  posádky*, `moje-lode/page.tsx` ř. 504–600): dvě tlačítka podle toho,
  co člověk potřebuje. Přehlednost se tu dá dodělat, nestavět znovu.
- **Kód a klíč mají krátkou platnost** (15 min, `PripojovaciKod.cs`
  ř. 116; pozvánka ke klíči 48 h). Žádná údržba propadlých pozvánek,
  žádný úklid. Provozní cena nula.

## Co je špatně

- **Nález** — Zadání počítá tři cesty, ale **kódů, které člověk na webu
  potká, je taky tři a jiné**. Appka vůbec neumí zadat kód *Přidat se do
  posádky*: `app/src/app/mam-kod.tsx` je napojení telefonu **na účet**
  (`klic-uctu`, ř. 26 a 33–44, „Kód nebo QR si vystav na webu, ve svém
  účtu“, ř. 189), ne vstup do posádky; v `app/src` žádný odkaz na
  připojovací kód není (grep `pripoj`). Cesta 1 a cesta 3 jsou přitom
  **tentýž mechanismus** (`PripojovaciKod`, jen jiný vydavatel:
  `akce.ts` ř. 204–216 volá `vystavKodPoradatel`). Skutečně jsou to tři
  mechanismy: **kód do posádky** (role k lodi, web), **pozvánka ke klíči**
  (telefon k lodi), **kód k účtu** (telefon k účtu, appka *Mám kód*).
  - **Proč to vadí** — konzilium by mohlo sjednocovat cesty, které
    v appce neexistují, a přehlédnout tu, která v ní je. Člověk, který
    dostane od kapitána kód a otevře appku, najde jen *Mám kód*, zadá ho
    tam a dostane „Kód neplatí“ (`mam-kod.tsx` ř. 93). To je nejlevnější
    zdroj zmatku a nejlevnější oprava v celém tématu.
  - **Návrh** — první krok stavby je slovník, ne kód: každý ze tří
    mechanismů jedno jméno, které se nepřekrývá (4-jazyk určí jaké),
    a *Mám kód* v appce pozná připojovací kód a pošle člověka na web
    jednou větou místo „Kód neplatí“. **Odhad:** 3–5 hodin.

- **Nález** — Frekvence úkonů je obrácená proti tomu, kolik místa
  dostávají. Odhad na sezónu: *kód do posádky* použije každý stálý člen
  jednou za život lodi, při 37 lodích a 1–2 lidech s účtem na loď
  **40–70 použití celkem a pak skoro nula**. Pozvánku ke klíči jednou za
  telefon a sezónu, **40–60** (odhad). Hosta na regatě **0–3 na regatu,
  tedy 0–20 za sezónu** (odhad, Filipův případ „kapitán bez posádky“).
  Kdežto otázku „za koho můj telefon posílá“ si klade **každý telefon
  na každé regatě: 115 lodních účastí, se 1–2 telefony na loď 115–230
  krát za sezónu** (počet účastí změřený, telefony odhad).
  - **Proč to vadí** — rozprava o jménech a počtu cest řeší úkony, které
    proběhnou desítkykrát za život projektu. Chyba v kartě závodníka se
    projeví stokrát za sezónu a končí špatnou trasou, tedy chybou ve
    výsledku a podkladu k protestu.
  - **Návrh** — přehlednost měřit na kartě závodníka (`zavodnik.tsx`)
    a věta „Dnes posíláš za A“ (ZAVER bod 8) má přednost před jakoukoli
    úpravou vstupních cest. Je už v pořadí závěru jako bod 3; tady jen
    žádám, aby ji úprava jmen nepředběhla v kapacitě.

- **Nález** — Sloučit připojení do posádky a spárování telefonu do
  **jednoho úkonu** znamená sloučit dva modely práv: role k lodi s účtem
  (`VazbaKLodi`, `SmiVydavatAsync` v `KliceSprava.cs` ř. 59–72) a klíč
  bez účtu (`KlicLodi`).
  - **Proč to vadí** — odhad **20–40 hodin** stavby plus migrace, testy
    práv a riziko, že host nebo člen bez účtu dostane právo vydávat klíče
    (přesně to závěr výslovně zakázal: „Host z jedné jízdy už nedostane
    trvalé právo vydávat klíče“). Přínos: ušetří jeden sken 40–70 lidem
    **jednou**.
  - **Návrh** — **nestavět.** Místo toho po úspěšném kódu do posádky na
    webu nabídnout hned pod tím QR klíče pro telefon, který poveze
    (jedna obrazovka, dva výsledky, žádná změna modelu). **Odhad:**
    2–4 hodiny.

- **Nález** — *Přidat se do posádky* je v hlavním menu webu pro každého
  návštěvníka (`menu.tsx` ř. 61), přestože ho za sezónu použije pár
  desítek lidí jednou.
  - **Proč to vadí** — dojem: menu nese úkon s nejnižší frekvencí na
    stejné úrovni jako výsledky. Kdo kód dostane, má QR s adresou; menu
    potřebuje jen ten, kdo kód opisuje.
  - **Návrh** — nechat, dokud nejsou ostrá data o tom, kolik lidí přijde
    přes menu a kolik přes QR. Nic se neodstraňuje naslepo; rozhodne se
    po první sezóně 2027.

- **Nález** — Jedno místo kapitána pro „stálá posádka, dnešní hosté,
  telefony“ hrozí stát se novou obrazovkou.
  - **Proč to vadí** — host je 0–3 na regatu (odhad) a existuje jen
    v okně jedné regaty. Samostatná obrazovka pro hosty by byla prázdná
    po většinu roku a stála by údržbu i místo v navigaci.
  - **Návrh** — žádná nová obrazovka. Hosté dne se ukážou jako
    řádek v dnešní sekci lodi v `moje-lode/page.tsx` a na kartě prezence,
    jen v okně regaty, a zmizí sami. Stálá posádka a telefony zůstanou,
    kde jsou.

## Pořadí stavby (můj návrh)

Závěr `posadka-na-regatu` bod 9 platí beze změny. Vkládám jen dvě věci
a jednu škrtám:

0. **Slovník a slepá ulička *Mám kód*** (nález 1). Hodiny, ne dny; dá se
   udělat hned a nezávisí na ničem. **Odhad 3–5 h.**
1.–2. Body 1 a 2 závěru (důvod ze serveru, dvojí poloha) beze změny.
3. **Regatový klíč** s větou „Dnes posíláš za A“ **v témže kroku**
   odstraní *Kód do posádky* z karty prezence. Nesmí nastat stav, kdy na
   kartě jsou obě tlačítka, ani na jednu regatu.
4. QR klíče hned po kódu do posádky (nález 3), hosté jako řádek
   v dnešní sekci lodi (nález 5). **Odhad 4–8 h** dohromady.
5. **Nestavět:** sloučení role a klíče do jednoho úkonu, samostatnou
   obrazovku hostů, odebrání položky z menu bez dat.

## Co bych potřeboval vědět

- **Filip:** kolik kapitánů ročníku 2027 je v situaci „nemám posádku na
  místě, svezu se jinde“, aspoň řádově (jednou za sezónu, nebo na každé
  regatě)? Na tom stojí, jestli host vůbec patří do kapitánova místa,
  nebo jen na kartu prezence.
- **Filip:** k čemu dnes stálé posádce slouží účet a role `Posadka`
  kromě vydávání klíčů? Pokud k ničemu, kód do posádky je úkon pro
  menšinu a dá se odsunout dál od hlavních cest.
- **1-ergonomie, 3-ux:** potvrdíte, že *Mám kód* s připojovacím kódem
  skončí na „Kód neplatí“? Čtu to z kódu (`mam-kod.tsx` ř. 79–93),
  v appce jsem to nezkoušel.
- **4-jazyk:** stačí tři jména na tři mechanismy, nebo se dá jeden
  z nich před člověkem úplně schovat?

## Čeho se nedotýkám

- Konkrétní jména a skloňování (4-jazyk), vzhled řádků a kontrast
  (2-design), toky a chybové stavy po rolích (3-ux), počty kroků a sken
  jednou rukou (1-ergonomie), jak se posádce říká v praxi (5-jachting),
  důvěra a co člověk udělá, když neví (7-psycholog), první dojem (8-pr).
- Šířku 390 pt jsem neměřil; můj obor obrazovky neposuzuje.
- Rámec `posadka-na-regatu` nezpochybňuji, jen řadím stavbu.

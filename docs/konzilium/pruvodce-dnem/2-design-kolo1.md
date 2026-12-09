# 2-design — kolo 1

Otázka za design: **je z obrazu hned vidět, kde v dni jsem a co je na mně?**
Měřeno z `globals.css` (390 pt; 1280 px = `--sirka` 1 216 px, ř. 151–153),
za běhu ne.

## Co je dobře

1. **Gramatika osy už existuje a je dvoukanálová.** `.rz-osa` (`globals.css`
   ř. 7310–7330): hotovo = plný kruh + ikona, „teď" = větší kruh (36 proti
   30 px) s prstencem a tučným popiskem, čeká = obrys. Stav nese **velikost,
   výplň a tloušťka písma**, barva je až třetí kanál. Průvodce nemusí
   vymýšlet nový jazyk — jen ho použít v jiném měřítku.
2. **Brána uznání má tři úrovně kontroly se znakem.** `.rz-pd.ok / .ceka /
   .ne` (ř. 7532–7536) a `rz-zn` s textem „splněno / čeká / nesplněno"
   (`brana.tsx` ř. 95). To je hotový tvar pro „legislativně držím":
   **brání** a **upozorní** se dají rozlišit znakem, ne jen barvou.
3. **Karta rozjížďky dává jediné tlačítko tahu** a kroužek „na koho se čeká"
   (`karta-rozjizdky.ts` ř. 30–60, `Kdo`: ty / voda / klid / hotovo…).
   Přesně to Filip chce od průvodce v měřítku dne: „rozsvítit další část".
4. **Sprite má skoro všechno, co osa dne potřebuje** (`ikony.tsx`): `papir`
   (směrnice), `lod` / `souhlas` (přihlášky), `trat`, `plachta` (na vodě),
   `cil`, `vysledky`, `kladivko` (protesty), `zamek`, `pohar`. Chybí jen
   piktogram pro **rozpravu** (viz níž).
5. **Maketa Lodí na vodě** (`lode-na-vode.html` ř. 174–177): osa nahoře,
   verdikt pod ní, tah pod verdiktem — vejde se do 390 pt. Princip přenést.

## Co je špatně

- **Nález** — **Den nemá hlavní obraz; os je pět a žádná není nadřazená.**
  Dnes kreslí osu karta rozjížďky (5 zastávek), karta přihlášek (3), brána
  (lhůta jako pás), karta trati (3) a maketa Lodí na vodě (3: Nastaveno →
  Den běží → Uzavření). Každá na své obrazovce, ve stejném měřítku
  a stejném tvaru kroužků (`PODKLADY.md`, *Přehledové prvky*).
  **Proč to vadí** — šestá osa stejného vzhledu a oko nepozná, která říká
  „kde je den" a která „kde je jedna rozjížďka". Soupis, ne průvodce.
  **Návrh** — **osa dne je jediný prvek ve větším měřítku**: kroužky
  44 px (`--dotyk`), popisky `--pismo-nadpis`, přes celou šířku nahoře.
  Osy rozjížďky, přihlášek a trati zůstanou v dnešních 30 px **uvnitř
  rozsvícené fáze** jako její detail. Stejná gramatika, dvě měřítka:
  den je mapa, karta je výřez.

- **Nález** — **Zastávka „čeká" je na slunci neviditelná.** Obrys kruhu
  i spojnice mají `--linka` (ř. 7312, 7317): **1,32 : 1** ve světlém,
  1,28 : 1 v tmavém režimu (WCAG 1.4.11 chce 3 : 1). Čitelná zůstane jen
  ikona uvnitř v `--tlumeny` (5,84 : 1).
  **Proč to vadí** — průvodce má ukázat **i cestu před sebou** („postupně
  mě to navede"); budoucí fáze musí být čitelné, ne tušené.
  **Návrh** — obrys čekající zastávky v osě dne `--tlumeny` (5,84 / 6,48),
  spojnice čárkovaná v `--tlumeny`; plná zelená jen za hotovým úsekem.
  Dnešní `.rz-osa` karet se nemění.

- **Nález** — **Pruh úkonů je navigace bez stavu a stojí nad vším**
  (`pruh-ukonu.tsx` ř. 33; snímek `lode-zive/navrh/dnes-390-hlava.jpg`:
  šest dlaždic po ~44 px, dvě řady, ~110 px při 390 pt). Každá dlaždice má
  vlastní barvu úkonu (`--ukon-*`, ř. 75–84).
  **Proč to vadí** — dvě barevné soustavy vedle sebe: `--ukon-vysledky`
  #4a7f91 a `--voda` #1f6f8b, `--ukon-trat` #4a8a80 a `--stav-vypsany`
  #1c7d4d jsou si blízko (dojem, neměřený rozdíl odstínu). Kdyby osa dne
  kreslila fáze barvami úkonů, „Trať" by vypadala jako „hotovo". A 110 px
  pruhu odsouvá osu dne pod polovinu první obrazovky telefonu.
  **Návrh** — **fáze osy dne nesou jen stavové barvy** (hotovo / teď /
  jede / oprava / čeká), nikdy `--ukon-*`. Pruh úkonů se v průvodci
  stáhne do jednoho řádku pod osu, každá dlaždice s **tečkou stavu**
  (✓ / • na tahu / nic).

- **Nález** — **Fáze „Na vodě" nemá na webu obraz pro „tah má appka".**
  Web tu nic neřídí (`cil.tsx` ř. 52, Z1), ale dnešní tvary znají jen
  „ty" (tlačítko) nebo „klid" (šedá).
  **Proč to vadí** — pořadatel u počítače má poznat, že den **běží jinde**
  a on nemá co dělat; šedá vypadá jako „nedostupné".
  **Návrh** — rozsvícená fáze „Na vodě" v gramatice `.rz-z.ted.jede`
  (plná `--pozor`, písmo `#1a1d21`, 6,79 : 1), ikona `plachta`, pod ní
  **jméno velitele a „řídí appka"** místo tlačítka. Žádné tlačítko —
  absence tlačítka je informace, ne chyba.

- **Nález** — **Kontroly před rozpravou nemají kam se nakreslit**
  (`PODKLADY.md`, *Mezery* 3: rozprava jde bez směrnice, trati, listiny).
  **Proč to vadí** — skončí jako věty pod tlačítkem, které nikdo nečte.
  **Návrh** — fáze „Příprava" dostane **řadu dlaždic jako brána uznání**
  (`rz-pd`), jednu na kontrolu: `papir` směrnice · `trat` trať přijatá ·
  `lod` listina · `souhlas` souhlasy · `telefon` telefony. Znak vpravo:
  **✓** splněno, **…** upozorní (jde dál), **✕** brání (tlačítko tahu
  šedé s větou proč). Klepnutí na dlaždici vede na obrazovku, kde se to
  spraví — a zpátky. Kolik je brání a kolik upozorní, rozhodne 5-jachting.

- **Nález** — **Rozprava nemá piktogram ani vlastní zastávku v datech**
  (`PODKLADY.md` krok 3: rozprava = otevření okna).
  **Proč to vadí** — Filip ji jmenuje jako „další část, která se rozsvítí".
  Zastávka bez vlastní ikony a bez času pod popiskem se dá jen napsat.
  **Návrh** — nový piktogram do `ikony.tsx` (lidé u stolu / mluvící
  bublina) a pod zastávkou čas otevření okna (`otevrenoV` už existuje).
  Vlastní stav v API kvůli obrazu nepotřebuju.

- **Nález** — **„Hotovo dne" nemá tvar.** Uzavření dnes končí hláškou
  („Závodní den uzavřený"); osa rozjížďky končí `zamek`.
  **Proč to vadí** — zámek říká „nejde to změnit", ne „jsi hotový"; Filip
  chce konec, po kterém „se jde na pivko".
  **Návrh** — poslední zastávka `pohar`, a po uzavření celá osa plná
  s jednou větou pod ní („Den uzavřený 18:40 · výsledky uznané").

- **Start z počítače (Z1, rámec 4)** — nerozhoduji; kdyby vznikl, nesmí
  mít tvar tlačítka tahu jako „Otevřít den": velitelský úkon ≠ krok správy.

## Můj návrh průvodce

Bydlí v **okně regaty** (`sprava/[serie]/zavod/[zavod]`, dnes jen
přesměruje): nepřibude obrazovka, naplní se prázdná.

**Osa dne, pět zastávek, ve velkém měřítku nahoře:**
`papir` Příprava → `rozprava` Rozprava → `plachta` Na vodě →
`vysledky` Výsledky → `pohar` Uzavření.
Při 390 pt: 5 × ~71 px, popisky `--pismo-popisek` se vejdou (nejdelší
„Uzavření" ~8 znaků). Pod každou hotovou zastávkou čas, pod rozsvícenou
jedno slovo stavu.

Pod osou **karta rozsvícené fáze**, stejná kostra jako `rz-karta`:
- *Příprava* — řada dlaždic kontrol (✓ / … / ✕), tlačítko tahu
  „Otevřít den" (šedé, dokud něco brání). Tah: pořadatel.
- *Rozprava* — souhrn uzamčeného nastavení se `zamek`, odpočet do
  prvního startu, jakmile ho appka zapíše. Tah: nikdo / appka.
- *Na vodě* — plná `--pozor`, velitel, „řídí appka"; pod tím verdikt
  a flotila z Lodí na vodě (odkaz na celou obrazovku) a miniatury os
  rozjížděk. Bez tlačítka.
- *Výsledky* — brána uznání tak, jak je (`brana.tsx`), s lhůtou.
  Tah: rozhodčí, tlačítko „Uznat".
- *Uzavření* — věta z dat (kolik na vodě, `zbylo`), druhé klepnutí.

**Na 1280 px**: osa přes celou šířku (zastávky ~240 px), pod ní vlevo karta
fáze s tahem (~60 %), vpravo miniatury os rozjížděk a přihlášek. Na telefonu
pod sebou, tah první.

**Jeden průvodce pro všechny role**; tah (`tah-na-tobe`, ř. 7236) jen tomu,
na koho se čeká.

## Co bych potřeboval vědět

- **5-jachting:** které kontroly před rozpravou **brání** (✕) a které
  jen **upozorní** (…)?
- **3-ux:** má fáze „Výsledky" začít samočinně po „Jedeme do přístavu"
  (stav v appce), nebo až když první rozjížďka dojela? Rozhoduje, kdy se
  zastávka rozsvítí.
- **1-ergonomie:** vejde se při 390 pt nad ohyb osa (~80 px) + karta + tah?
- **4-jazyk:** jména pěti zastávek do ~9 znaků (kroužek 71 px).

## Čeho se nedotýkám

- Fáze a data — 3-ux, 5-jachting; klepnutí a přechody — 1-ergonomie;
  jména — 4-jazyk; pocit „hotovo" — 7-psycholog; nevratné úkony a start
  z počítače — 9-rizika a Filip. Appka a tabule beze změny (pravidla 7, 8).

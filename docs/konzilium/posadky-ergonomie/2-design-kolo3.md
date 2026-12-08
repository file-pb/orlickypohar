# 2-design — kolo 3

## Kde ustupuju

### ζ. Barva vypnutého posílání sedí, můj nález z kola 2 byl mylný

- `vysila` neznamená „posílání zapnuté“, ale **„server má od telefonu
  čerstvé hlášení“**. Počítá se jako `PosledniPouzitiV` mladší než
  `JesteCerstve` (`ZavodnikSprava.cs` ř. 204–205). `JesteCerstve` je
  10 minut (`Hlaseni.cs` ř. 95).
- Telefon s vypnutým posíláním do seznamu vůbec nevstoupí. Dotaz bere jen
  `k.Sleduje` (`ZavodnikSprava.cs` ř. 197).
- `vystraha` na ř. 509 a 772 tedy dostane telefon, který posílat má,
  a 10 minut se neozval. To je porucha a výstražná barva je správně.
  Vypnuté posílání na vlastním telefonu jde jinou větví, `pozastaveno`,
  a ta dává `tlumeny` (`zavodnik.tsx` ř. 446–452). Komentář na ř. 502
  i kód říkají totéž.

Zbývá jedna věc, kterou nechávám 3-ux, jen ji pojmenuju: kapitán, který
telefonu posílání vypne, ho v kartě *Telefony na lodi* neuvidí vůbec.
Počet „2 ze 3 vysílají“ ho nezapočítá. Je to důsledek filtru na ř. 197,
ne barvy.

### β. Kód do posádky na kartě prezence klidně pryč dřív

V kole 2 jsem chtěl, aby zmizel až ve stejném vydání jako QR na regatu,
protože se místo na kartě nemá měnit dvakrát. Odebrání ale místo nemění,
jen ho uvolní. QR na regatu pak přijde na uvolněné místo v `.rp-ukony`
(`karta.tsx` ř. 663–681). Z hlediska vzhledu mi stačí jediná pevná
podmínka: **dvě tlačítka s ikonou `qr` na jednom řádku nikdy.** Ta platí
v obou variantách níž, proto proti dřívějšímu odebrání nic nemám.

Jedna věc ke třetí cestě 6-byznysu („nechat s textem *jen pro stálou
posádku*“): text nepatří do tlačítka. To má `width: auto` v řadě úkonů
(`globals.css` ř. 7918) a delší popisek by řadu zalomil. Patří do řádky
`small` ve výsledku `.rp-kod` (`karta.tsx` ř. 821, dnes „kód do posádky ·
platí do …“). Tlačítko zůstane *Kód do posádky*.

## Kde držím

### γ. QR na regatu na kartě: v rozbalovači, po klepnutí přes celou obrazovku

1-ergonomie v kole 2 přijal měření a mimo rozbalovač netrvá. Navrhl ale
vlastní věc: QR po klepnutí vyplní obrazovku. Beru to a pokládám za
shodu. Nehlasuje se o tom. Rozměry z kódu:

- Řádek se nemění. Tlačítko je v `.rp-ukony` v rozbalovači a `min-height
  56px` i `padding-right 132px` zůstanou (`globals.css` ř. 7847–7852).
- Malý QR v `.rp-kod` zůstane na 96 px, je to náhled. Klepnutím se
  otevře celoobrazovkový pohled: QR `min(80vw, 60vh)`, na 390 × 844 tedy
  **312 px** místo 96. Pozadí bude #fdfbf7 jako u dnešního `.qr svg`
  (`globals.css` ř. 974) a pod QR pruh o třech řádcích. *Zavřít* má cíl
  aspoň 44 px. Barva tu nic nenese.
- Bez celoobrazovkového pohledu by pruh v `.rp-kod` měl jen asi 232 px
  vedle QR o 96 px (kolo 2). Sken přes stůl by byl na hraně, jak odhadl
  1-ergonomie: 16 mm.

### δ. Návěští skupiny: jeden řetězec

**„Na regatu Radavská regata“ — 25 znaků.**

Je to nejdelší název regaty v `data/2026-nanecisto.json` (15 znaků)
a řetězec dodržuje pravidlo, že jméno stojí za slovem. Delší je jen název
série, „Orlický pohár 2026 (nanečisto)“, a ten do návěští nejde.

Datum konce, které chce 7-psycholog, do řetězce **nedávám**. „Na regatu
Radavská regata · do ne 13. 12.“ má 41 znaků a strop je 30. Datum proto
stojí **vpravo na téže řádce** jako samostatná hodnota: **„do ne 13. 12.“,
13 znaků**. Je to vzor, který appka už má: *TELEFONY NA LODI* vlevo,
„2 ze 3 vysílají“ vpravo (`zavodnik.tsx` ř. 750–762). Návěští má 11 pt,
caps a proklad 0,8, takže znak vyjde asi na 8,3 pt (odhad). 25 znaků
je tedy asi 208 pt, datum ve 13 pt asi 85 pt, dohromady asi 293 pt
z 358. Vejde se na jednu řádku na webu i v appce.

„Posádka na regatu Radavská regata“ (5) má 33 znaků, nad stropem,
a „posádka“ už nese nadpis sekce.

### Pruh pod QR na regatu

Rámec kola 3 chce v pruhu u QR na regatu datum konce. Vejde se do řádku
3, platnosti: „platí do ne 13. 12.“ má 19 znaků. Řádek 2 navrhl 8-pr:
„Telefon posílá za loď jen na regatu“ (35 znaků) je přes strop.
4-jazyk dal „posílá za ni do konce regaty“ (28) a to se vejde. Beru
4-jazyk, protože konec už je na řádku 3. Slovo „jen“ navíc bralo
7-psycholog jako degradaci.

## Varianty k hlasování

### β. Kód do posádky na kartě prezence (podle Filipovy odpovědi)

1. **Kapitán přes něj loď v appce nedostává, nebo ho nepotřebuje:**
   tlačítko zmizí v kroku 0. Místo zůstane prázdné, dokud nepřijde
   QR na regatu v kroku 3b. Cena z mé strany je 0 h, jde jen o odebrání.
2. **Kapitán ho u stolu potřebuje:** tlačítko zůstane do kroku 3b. Ve
   výsledku `.rp-kod` se v řádce `small` objeví „jen pro stálou posádku“
   (asi 0,5 h). V kroku 3b ho QR na regatu nahradí na tomtéž místě, nebo
   se kód přestěhuje do správy lodi v ročníku (3-ux kolo 2). Na řádku
   nikdy nebudou dvě tlačítka `qr`.

Mezi nimi je mi jedno, rozhoduje Filip.

## Podmínka

### η. Pořadí 6-byznysu z kola 2

Moje podmínka v něm sedí: pruh je v kroku 3 spolu s klíčem na regatu.
Doplňuju dvě věci, žádnou novou:

- **Krok 3b, tedy QR na kartě prezence, potřebuje celoobrazovkový pohled
  z bodu γ.** Bez něj je QR přes stůl 96 px. Odhad 1–2 h, protože jde
  o tutéž komponentu jako pruh.
- **Typografie *Klíče k lodi* a návěští nad lodí na kartě závodníka**
  jsou podle 6-byznysu v kroku 0. Věta po skenu klíče na regatu (rámec
  kola 3) se do nich sází, takže krok 0 musí předejít krok 3. V pořadí
  to tak je a sedí to.

Bez čeho se nestaví: **pruh pod QR nejpozději s prvním QR na regatu**,
v appce kapitána i na kartě prezence. Na kartě musí být spolu s pruhem
i celoobrazovkový pohled.

# 5-jachting — kolo 1

Měřeno z kódu, ne v prohlížeči. Obrazovky na 390 pt neměřím, to je obor
1 a 2. Co je odhad praxe na klubových regatách, je tak označené.

## Co je dobře

1. **„Odepnutí je ‚tuhle regatu nejedu‘, ne odchod z posádky“**
   (`app/src/app/klic.tsx` ř. 130–131). Přesně tak to v praxi je: stálá
   posádka nejede každou regatu celá a nikdo z ní kvůli tomu nevystupuje.
   Tahle věta je vzor pro všechno, co přibude: odliší „dnes“ od „patřím k lodi“.
2. **Kód „může použít víc lidí“** (`web/app/moje-lode/page.tsx`, karta
   *Přidat do posádky*, a nápověda ř. 139–143). Stálá posádka se schází na
   molu naráz a kapitán nemá čas obcházet lidi jednoho po druhém.
3. **Číslo plachty velké vedle jména** (`app/src/app/zavodnik.tsx`
   ř. 267–290). Na vodě se loď pozná po čísle, ne po jménu. Dvě Luny na
   Orlíku jsou běžné.
4. **Rámec zapisuje u stolu kormidelníka a počet osob na palubě**
   (`posadka-na-regatu/ZAVER.md` bod 5). Odpovídá to tomu, co se na
   klubové regatě u zápisu opravdu píše. Jména celé posádky se nesbírají
   (odhad praxe, Filip to potvrdil 8. 12.).
5. **V rozhraní není „předák“, „skipper“ ani „háčkař“.** Dobře, že ne. Viz
   bod 2 níž: „předák“ v jachtingu neznamená vedoucího.

## Co je špatně

### 1. Kdo jede jednou, „se přidá do posádky“ a zůstane v ní napořád
- **Nález** — Jediná viditelná cesta pro člověka, který s lodí jede, je
  *Přidat se do posádky* (`web/app/menu.tsx` ř. 61,
  `web/app/moje-lode/page.tsx` ř. 145: „Jedeš v posádce? Přidat se do
  posádky s kódem od kapitána“). Komentář u menu (ř. 59–60) výslovně
  počítá s Filipovým případem: kapitán jedné lodi jede občas jinde
  a zadá kód. Kód dá trvalou roli `Posadka`. Ta podle
  `app/src/app/lode/index.tsx` ř. 25 a 52 smí vydávat klíče k cizí lodi.
- **Proč to vadí** — V praxi „přidat se do posádky“ znamená stát se
  stálým členem. Kdo jednou zaskočí, tak o sobě nemluví: „jel jsem s nimi“,
  „vzali mě na palubu“ (odhad praxe). Text tvrdí něco, co ten člověk
  nemyslí. Systém mu pak dá právo, které po jedné jízdě mít nemá (rámec to
  zakazuje, „Co se nemění“, 3. odrážka). Dnes je to jediná cesta, takže to
  tak bude dělat každý.
- **Návrh** — U každého vstupu rozdělit cestu podle času, ne podle
  osoby: *„S lodí jezdíš pravidelně? → kód od kapitána. Jedeš jen na
  tuhle regatu? → QR od kapitána té lodi.“* Hosta tak `Posadka` nikdy
  nedostane.

### 2. „Host“ není to, co ten člověk na lodi dělá
- **Nález** — Zadání i rámec mu říkají *host*. Ve Filipově případě je to
  kapitán jiné lodi, tedy zkušený jachtař, který na B normálně pracuje.
- **Proč to vadí** — „Host na lodi“ se v češtině čte jako pasažér, který
  se veze a nesahá na otěže (odhad). Kormidelník lodi A s cedulkou „host“
  na B to bude brát jako degradaci. *Výpomoc* a *záskok* nejsou lepší.
  Záskok tvrdí, že někoho nahrazuje, a to často neplatí. Výpomoc je
  hovorová a v seznamu působí jako druhá kategorie lidí.
- **Návrh** — Na obrazovce člověka podstatné jméno nedávat, jen sloveso
  a čas: **„Dnes jedeš na B“**. V kapitánově seznamu dvě skupiny:
  **„Stálá posádka“** a **„Jen na {regata}“**. V přihlášce pole **„Na
  palubě navíc, mimo stálou posádku“**. Slovo *host* nechat v kódu
  a v tom, co vidí pořadatel.
  *Stálá posádka* je běžný výraz, ten přežije.
  **„Předák“ nikde nepoužívat** pro vedoucího ani pro hlavního člena
  posádky. Na kajutových lodích je předák ten, kdo pracuje na přídi
  (bowman). Kdo by podle zadání psal „předák posádky“, napíše nesmysl.

### 3. „Kapitána lodi určuje správce ročníku“ tvrdí nepravdu o lodi
- **Nález** — `web/app/pripojeni/page.tsx` ř. 101–102, nápověda ř. 133–134
  a ř. 146–147, tooltip na kartě prezence (`karta.tsx` ř. 678): „Kdo ho
  zadá, je posádka; kapitána určuje správce ročníku.“
- **Proč to vadí** — Pro jachtaře je kapitán ten, kdo na lodi velí. Na
  regatě je to kormidelník nebo majitel na palubě a za loď odpovídá podle
  ZPJ (pravidlo 46, odpovědná osoba). Že by ho „určoval správce“, je
  pro jachtaře nesmysl. Kapitán v appce je ale role správy lodi v poháru,
  ne velitel. Když se teď vedle něj objeví *kormidelník* z přihlášky
  a lidé „jen na regatu“, budou na jedné obrazovce tři různé „hlavy“ lodi.
  Navíc „ročník“ zakazuje slovník (`slovnik-kapitana.ts`, „rok místo
  ročníku“). Test ho chytí jen ve spojení „do ročníku“
  (`slovnik.test.ts` ř. 119), proto tu přežil.
- **Návrh** — Kde se o roli mluví, psát **„kapitán lodi v poháru“**
  a v textech pro jachtaře nikdy netvrdit, že jde o toho, kdo velí na
  vodě. Větu přepsat na: *„Kdo zadá kód, patří ke stálé posádce. Kdo je
  kapitán lodi v poháru, nastaví pořadatel.“* (přesné znění je na 4-jazyk).

### 4. Pozvánka ke klíči má nadpis „Přidat do posádky“, ale nikoho nepřidá
- **Nález** — `web/app/moje-lode/page.tsx` ř. 548–551: nadpis *Přidat do
  posádky* nad QR, které jen páruje telefon („Jen poveze telefon“,
  ř. 590). Člověk v seznamu posádky nepřibude.
- **Proč to vadí** — V praxi je telefon na lodi jeden, nejvýš dva, a vozí
  ho kdokoli z posádky (odhad). Je to věc lodi, ne člověka. Nadpis
  tvrdí změnu posádky, a ta se nestane. Kapitán pak hledá člověka
  v seznamu a nenajde ho.
- **Návrh** — Telefon pojmenovat jako věc lodi: **„Telefon na loď“**.
  Totéž platí pro *Telefony posádky* a *Klíče posádky*
  (`lode/index.tsx` ř. 126, `lode/[lod].tsx` ř. 103). Jednotně
  **„Telefony na lodi“**, jak už se jmenuje karta v `zavodnik.tsx`
  (`TelefonyNaLodi`). Regatový klíč hosta do toho seznamu pak zapadne
  sám a nepředstírá, že host je stálá posádka.

### 5. Regatový klíč od pořadatele u stolu je záloha, ne hlavní cesta
- **Nález** — Rámec dává QR regatového klíče na kartu prezence místo
  *Kódu do posádky* (`karta.tsx` ř. 663–681).
- **Proč to vadí** — K zápisu u stolu chodí na klubové regatě obvykle
  kormidelník sám, posádka mezitím chystá loď (odhad praxe). Host u stolu
  většinou nestojí. Posádku shání kormidelník po telefonu dny předem
  a ještě ráno na molu (odhad). Kdo staví od karty prezence, staví cestu,
  kterou půjde menšina.
- **Návrh** — Za hlavní cestu brát **kapitána lodi B na molu nebo večer
  předem**: regatový klíč vydaný z lodi v appce. QR na kartě prezence
  stavět až po ní, jako zálohu.

## Co bych potřeboval vědět

- **Filip:** Jaké lodě v poháru jedou (kajutové, nebo i malé lodě
  s háčkařem)? Podle toho se liší výrazy pro posádku: na kajutovkách
  předák, kokpit, na malých lodích háčkař. Neověřoval jsem to.
- **Filip:** Chodí u vás k zápisu posádka celá, nebo kormidelník sám?
  Bod 5 stojí na mém odhadu.
- **3-ux, 6-byznys:** Jde regatový klíč vydat **večer před regatou**?
  Rámec říká „v okně regaty“, okno začíná `Prihlasena`. Je to tak
  i v praxi stavby, nebo až ráno?
- **4-jazyk:** Bereš „Jen na {regata}“ a „Dnes jedeš na B“ místo
  „host“? A dá se slovník rozšířit o holé „ročník“?

## Čeho se nedotýkám

Kroků, měření na 390 pt a skenu jednou rukou (1-ergonomie). Barev
a tokenů (2-design). Práv na serveru a toků rolí (3-ux). Pořadí stavby
rozhoduje 6-byznys, bod 5 je jen jachtařský podklad. Zda je spárování
jeden úkon, nebo dva, nechávám 1 a 3. Z jachtingu k tomu jen tolik, že
telefon patří lodi, ne člověku.

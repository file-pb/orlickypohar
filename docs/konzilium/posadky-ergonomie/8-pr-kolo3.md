# 8-pr — kolo 3

Moje body jsou α, ε a η. Měřítko zůstává: první dojem a co jde poslat dál.

## Kde ustupuju

### α. Appka napojená na účet kód do posádky uplatní
V kole 2 jsem chtěl přesměrovat i člověka s účtem. Ustupuju k 1, 3 a 7.
Rozhodl argument, který jsem v kole 2 neviděl: appka nepřihlašuje heslem
(`mam-kod.tsx` ř. 35–38) a prohlížeč v telefonu přihlášený být nemusí
(3-ux B, 1-ergonomie B). Přesměrování tedy člověka, kterého appka už zná,
pošle na web, kde po něm chce e-mail a heslo, a potom zpátky do appky kvůli
telefonu (bod A).

Kroky pro člověka s účtem v appce, nepřihlášeného na webu, počítané z kódu:
- **přesměrovat:** sken (1) → přechod na web s větou (2) → *Přihlas se*
  (3) → e-mail a heslo (4) → odeslat (5) → *Přidat se do posádky* (6) →
  zpět do appky (7) → *Posílat polohu za loď* (8). Osm kroků a dvě aplikace.
- **uplatnit:** sken (1) → věta s výsledkem a pod ní *Posílat polohu za loď
  B z tohohle telefonu* (2). Dva kroky.

Z pohledu mého oboru je horší dojem než cena: appka, která o mně ví, mi
řekne „přihlas se“. To člověk čte jako chybu appky, ne jako krok (dojem).
Můj argument z kola 2 („bez účtu musí na web tak jako tak“) platí jen pro
člověka bez účtu, a tam přesměrování zůstává (shoda všech).

Výsledná věta po uplatnění musí přiznat, co se nestalo (7-psycholog A):
*„Jsi ve stálé posádce lodi B. Tenhle telefon za ni zatím polohu
neposílá.“* a pod ní tlačítko.

### Platnost v pruhu
V kole 2 jsem chtěl platnost nad QR. 2-design (kolo 2, ř. 103–106) ukázal,
že dnes stojí v poznámce pod QR a na oříznutý snímek se nedostane.
Moderátor to uzavřel třemi řádky pruhu. Beru to.

## Kde držím

### ε. QR na regatu je jednorázový: shoda s 3-ux
Od QR pro víc telefonů ustupuju, držím ale pruh a větu pro druhý sken.
Spor se tím uzavírá. Důvod 3-ux je silnější než můj: trasu řídí klíč (rámec bod 1).
Vícenásobný QR ve skupině by dovolil komukoli z fotky posílat polohu za B.
Pro dojem je to horší než nepohodlí, protože se to ukáže veřejně na mapě
jako cizí loď na cizím místě. Strop počtu (jako u kódu do posádky, „Kolik
z nich…“, `moje-lode/page.tsx` ř. 575) ochranu nedá: je to jen N
jednorázových QR, které nejdou od sebe rozeznat.

**Co dělá kapitán B se dvěma lidmi na regatu:**
- vystaví dva QR. Pod prvním je tlačítko *Další QR pro telefon*, ať druhý
  stojí jedno klepnutí a ne cestu znovu (1-ergonomie: 3 kroky dnes);
- každý pošle **tomu člověku**, ne do skupiny. Pruh to řekne sám, řádka 3:
  *„pro 1 telefon · do ne 13. 12.“* (25 znaků).

**Co s fotkou ve skupině:**
- Když se QR do skupiny přece dostane, naskenuje ho první. Druhý nesmí
  dostat holé „Pozvánka neplatí“. Věta pro už použitý QR:
  *„Tenhle QR už použil jiný telefon. Řekni si kapitánovi lodi B o vlastní.“*
  Řekne, co se stalo i za kým jít, a nikoho neobviňuje.
- Pro kapitána to znamená, že se fotka do skupiny **dá poslat** pro
  jednoho člověka („pro Honzu“). Pruh s lodí, výsledkem a „pro 1 telefon“
  vysvětlí i v cizí skupině, k čemu QR je. To byl můj původní požadavek
  z kola 1 (nález 5) a zůstává splněný.

### Podmínka z kola 2 platí
Regatový QR nevyjde bez pruhu a bez věty po skenu, která jmenuje obě lodě
a konec. Obojí kolo 2 uzavřelo.

## η. Pořadí stavby (jen kde moje podmínka nesedí)

Pořadí 6-byznys (kolo 2, „Pořadí po kole 2“) mou podmínku skoro pokrývá.
Pruh pod QR je v kroku 3 s klíčem na regatu, `/pripojeni` „dnes“ v kroku 0.
**Nesedí jedna věc:** krok 3 jmenuje „Dnes posíláš za A“ a pruh, ale ne
**větu po skenu s oběma loďmi a koncem** ani **větu pro už použitý QR**
(ε). Obě patří do kroku 3, ne později.

Jednou větou k α: zvolí-li se uplatnění, patří do kroku 0 k jedné čtečce.
Jinak by čtečka v kroku 0 přesměrovávala a v pozdějším kroku by se
chování měnilo podruhé.

## Varianty k hlasování

### α. Kód do posádky v appce napojené na účet
1. **Uplatnit** (`/ja/pripojeni`) a hned nabídnout tlačítko z bodu A.
   Bez účtu přesměrovat s kódem v kotvě. Dva kroky proti osmi. Cenu nad
   variantou 2 dá 6-byznys. Můj odhad je, že jde o jedno volání a jednu
   větu, tedy jednotky hodin (dojem, ne měření).
2. **Přesměrovat vždy** na `/pripojeni#kod=…`. Kód do posádky proběhne za
   život lodi 40–70krát (6-byznys). Osm kroků pro člověka s účtem.

Budu hlasovat pro 1.

### ε
Bez variant. Shoda 3 a 8: QR na regatu je jednorázový, pod ním *Další QR
pro telefon*, v pruhu „pro 1 telefon“, věta pro už použitý QR. 5-jachting
ať potvrdí, že kapitán B pošle QR jednotlivě (odhad praxe).

## Podmínka

Bez téhle podmínky se nestaví: **každý QR, který lidé posílají dál (QR na
regatu, QR pro telefon), nese v pruhu loď s číslem plachty, výsledek skenu
a „pro 1 telefon · do …“, a druhý sken téhož QR dostane větu, za kým jít.**
Fotka QR se dřív nebo později dostane do skupiny posádky. Pak rozhodne,
jestli z ní je jeden spárovaný telefon a jedna jasná věta, nebo jeden
spárovaný telefon a čtyři lidé s „Pozvánka neplatí“.

# 6-byznys — kolo 3

Hodiny jsou **odhad** (jeden člověk s AI, s testy). Frekvence z kola 1.

## Kde ustupuju

**α. Kód do posádky v appce s účtem uplatnit.** V kole 2 jsem psal
„nestavět“, protože jsem počítal se zakládáním účtu v appce. To nikdo
nenavrhuje. Cena varianty 1 nad variantou 2:
- **varianta 2** (přesměrovat s kotvou): **1 h** nad jednu čtečku;
- **varianta 1** (uplatnit): navíc volání `/ja/pripojeni`
  (`KodyEndpoints.cs` ř. 70), převedení chybových vět z webu do appky
  (`web/lib/limit-vstupu.ts` ř. 75–79, k tomu „už jsi v posádce“),
  výsledek s tlačítkem z A a obnovení seznamu lodí. **+3–5 h.**

Ušetří čtyři kroky (1-ergonomie, kolo 2), jenže jen podmnožině 40–70
použití za život lodi. Rozhodlo, že varianta 1 končí přímo u tlačítka
„Posílat polohu za loď X“: kdo kód uplatní, spáruje telefon týmž
pohybem. A právě párování je úkon, na kterém závisí trasa. Za 3–5 h
jednou to beru, ale až po čtečce s větou, spolu s tlačítkem z A.

**β. Svou třetí cestu („do kroku 3b s textem“) ruším.** Tlačítko na
kartě vzniklo pro kapitána u stolu (zápis moderátora). Kdyby zůstalo až
do QR na kartě, nabízelo by hostům špatnou cestu i po celý krok 3.
Zůstávají dvě varianty podle Filipa (níž).

## Kde držím

**ζ. „Ukončit dnešek na lodi B“ (7-psycholog) se bere, v kroku 3.**
Auto-zánik řeší konec regaty, ne hosta, který odjede v půlce. Ten dnes
sáhne po *Zapomenout klíč* a smaže si stálý klíč. Náprava stojí druhého
člověka a další den. Tlačítko smaže slot regaty v telefonu a vypne
posílání. Vypnutí telefon umí bez účtu už dnes (`KliceEndpoints.cs`
ř. 57–66). **Odhad 2–4 h**, pojistka levnější než den práce. Údaj
„odkdy posílá za B“ u klíče vydaného večer předem je jen text ve větě
po skenu: 0–1 h, znění dá 4-jazyk.

## Varianty k hlasování

**α. Kód do posádky naskenovaný v appce napojené na účet**
1. **Uplatnit** a hned nabídnout tlačítko z A: 4–6 h celkem. *(Podporuji.)*
2. **Přesměrovat** na `/pripojeni#kod=…`: 1 h. (Bez účtu přesměrují obě.)

**β. *Kód do posádky* na kartě prezence, podle [Filip]**
1. **Kapitán ho k lodi v appce nepotřebuje:** zmizí v kroku 0, 0,5 h.
2. **Potřebuje:** zůstane do prvního vydání klíče na regatu (krok 3,
   z appky, ne 3b) s textem „jen pro stálou posádku“. Pak se vystavení
   pro loď bez kapitána přestěhuje do správy lodi v ročníku (3-ux,
   kolo 2). 0,5 h text, 2–3 h stěhování. Dvě QR tlačítka nikdy.

## η. Pořadí stavby se všemi podmínkami

Každý krok je samostatné vydání. Podmínky: F hned; F nejpozději s textem
H „dnes“ (3-ux); jedna čtečka s větou před klíčem na regatu (1, 3);
dva prázdné stavy karty před ním (7); věta s oběma loděmi a pruh pod QR
nejpozději s prvním QR na regatu (2, 7, 8); rozhodnutí o *hostovi* před
QR na regatu (4); jména osob před polem v přihlášce (5).

**Krok 0: pojistky a pravdivé texty, server beze změny (13–23 h)**
- dialog F (1–2 h), **ve stejném vydání jako text H „dnes“**, protože
  H posílá hosty na pozvánku, která stálý klíč přepíše;
- `/pripojeni` podle času „dnes“, komentář v `menu.tsx` pryč (1–2 h);
- dva prázdné stavy karty závodníka (1–2 h);
- slovník a opravy textů z KOLO2 (*Účet*, jedno sloveso, „Telefon na
  loď“, „Ukázat QR pro telefon“, pád za „loď“) (6–10 h);
- kotva `#` u pozvánky (1–2 h), `hranicePole`, typografie a návěští
  (2–4 h);
- β varianta 1, pokud tak Filip odpoví (0,5 h).

**Krok 1: jedna čtečka a telefon bez druhé obrazovky (9–20 h)**
- jedna čtečka s větou pro každý QR, na *Klíči k lodi* vždy, i se
  stálým klíčem. Klíč uplatní, kód do posádky přesměruje s kotvou
  (5–8 h);
- tlačítko z A, na webu „Otevřít v appce“ a pod ním QR pro jiný telefon
  (3–6 h). **Gate: [Filip] k A**; když řekne ne, zůstane jen QR;
- α: varianta 1 +3–5 h, varianta 2 1 h.

**Krok 2: závěr `posadka-na-regatu` body 1 a 2 (16–32 h, hrubě):**
důvod ze serveru (6–12 h), dvojí poloha (10–20 h).

**Krok 3: klíč na regatu z appky kapitána B (21–35 h).** **Gate:
[Filip] k *hostovi*.**
- server: `ZavodId`, dva sloty, odmítnutí po `TvrdyKonec` (10–16 h);
- vydání z appky kapitána B, nejvýš tři kroky (3–5 h);
- věta po skenu s oběma loděmi, koncem a „odkdy“, karta „Dnes jedeš na
  lodi B“ (3–5 h);
- **pruh pod každým QR**, ne jen pod tím na regatu (3–5 h);
- „Ukončit dnešek“ (2–4 h), `/pripojeni` „po“ (1 h), β varianta 2
  (2–3 h).

**Krok 3b: QR na regatu na kartě prezence** s právem pořadatele,
umístění podle γ (6–10 h).

**Krok 4: přihláška a seznam kapitána (18–30 h)**
- závěr bod 4: počet osob a posádka na regatu jménem v přihlášce a na
  kartě (10–16 h). **Gate:** jména z D potvrzená dřív, protože jde
  o bezpečnostní údaj (5-jachting);
- tři skupiny v sekci lodi (2–4 h), `DrzitelUcetId` z tlačítka A
  (4–7 h, odpadá při Filipově ne), telefony posádce na webu (2–3 h).

**Krok 5: krátký kód pro telefon s limitem pokusů (6–10 h).**

**Celkem 89–160 h.** Kroky 0 a 1 (22–43 h) samy odstraní všechno, co
rozhraní dnes tvrdí nepravdivě, a hostovi dají pravdivou, i když horší
cestu. Kdyby kapacita došla po kroku 1, je přehlednost, kterou Filip
zadal, z větší části hotová. Klíč na regatu pak přidá pohodlí hosta
a ochrání jeho stálý klíč.

**Nestavět:** jeden QR pro roli i klíč, zakládání účtu v appce, párování
volného jména s osobou, obrazovku hostů, vícenásobný QR na regatu (3-ux:
trasu řídí klíč).

## Podmínka

- **[Filip] k A** blokuje jen tlačítko v kroku 1 a `DrzitelUcetId`
  v kroku 4.
- **[Filip] k *hostovi*:** bez odpovědi se nestaví krok 3 ani krok 4.
- **[Filip] k β:** do jeho odpovědi platí varianta 2, protože je vratná.
- **Dialog F nesmí vyjít později než text H „dnes“.** Jinak web sám
  pošle hosty k tichému přepsání stálého klíče.

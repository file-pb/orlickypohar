# 7-psycholog — kolo 3

Body α, δ, ζ a η. Z kódu a z posudků kola 2.

## Kde ustupuju

**ζ-1. „Ukončit dnešek na lodi B“: ustupuju, nové tlačítko netřeba.** Můj
důvod byl, že host, který odjede v půlce, sáhne po jediném tlačítku, které
zná. Je to *Zapomenout klíč* (`klic.tsx` ř. 142–153) a tím si smaže stálý
klíč A. Vratné vypnutí ale už existuje. Server ho drží pro každý klíč zvlášť
(`/klice/sledovani`, `klic.ts` ř. 108–131), takže vypnutí klíče na regatu
nesáhne na klíč A. Po zániku okna se telefon vrátí na A a ten posílá dál.
Stačí tedy dvě věci v zobrazení, žádný nový úkon:
- u slotu na regatu stojí *„Vypnout posílání polohy za loď B“*, jméno lodi
  je v tlačítku;
- dokud je klíč na regatu aktivní, *Odebrat telefon / Zapomenout* jmenuje
  loď, které se týká. Pro A musí platit *„… za loď A (stálá)“*, ne holé
  „zapomenout klíč“.
Auto-zánik z rámce pak stačí. Pokud 3, 5 a 6 chtějí tlačítko i tak,
nebráním, ale nežádám ho.

**α. Uplatnit, nebo přesměrovat: přesměrování neblokuju.** V kole 2 jsem
chtěl uplatnění (variantu 1). Psychologicky na přesměrování vadilo jen to,
že se ztratí nit. Člověk dokončí kód na webu, výsledek mu řekne „hotovo“
a k telefonu se už nevrátí. Tohle uzavřel bod A, protože pod kódem na webu
bude tlačítko pro telefon a žádný výsledek nesmí tvrdit „hotovo“. Zbývá
rozdíl, který spočítala 1-ergonomie: přihlášení na webu, nejméně čtyři kroky
navíc (1-kolo2 ř. 58–61). To je cena, ne past. A týká se 40–70 lidí za život
lodi (6-byznys). Hlasovat budu pro 1, ale 2 s kódem v kotvě a s tlačítkem
pro telefon na výsledku považuju za přijatelnou.

## Kde držím

**δ. Návěští skupiny musí nést datum konce. Název regaty je navíc.** Beru
řetězec, na kterém se shodnou 4 a 2, s jedinou podmínkou, že v něm bude
**konec**. Kapitán ví, na které regatě je, protože skupina je vidět jen
v jejím okně (2-design kolo 2). Nevidí ale, že to skončí samo, a proto by
hosta odebral ručně, nebo mu QR ze strachu nevydal (můj bod 7 z kola 1).
Když se název a datum do 30 znaků nevejdou, má ustoupit název, ne datum.
Příklad bez názvu: *„Posádka na regatu · do ne 13. 12.“* má 32 znaků, ať to
2-design přepočítá. Kratší *„Na regatu · do ne 13. 12.“* má 25. Štítek
u osoby zůstává *„na regatu“* (9).

**ζ-2. Klíč na regatu vydaný večer předem: věta 3-ux a 4 stačí s jednou
podmínkou.** Velký řádek je vždy **teď**, tedy loď, za kterou server
zakládá trasu v tu chvíli. Budoucnost patří do tlumené řádky pod ním.
Takhle: *„Posíláš za loď A“* a pod tím *„Od so 13. 12. za loď B, po regatě
zase za loď A.“* Opačné pořadí (velké „loď B“ večer předem) by kartu
přistihlo při nepravdě, a o tu se opírá celá ochrana z bodu 8 rámce. Kdo
kartu jednou chytí na lži, přestane jí věřit i druhý den. Přesné znění
nechávám 4-jazyku.

## Varianty k hlasování

**α. Kód do posádky naskenovaný v appce napojené na účet**
1. **Uplatnit** (`/ja/pripojeni`) a hned nabídnout tlačítko z A. Cenu nad
   variantou 2 má dát 6-byznys. V kole 2 ji nedal. Uvedl jen 5–8 h za
   celou čtečku, z toho kód do posádky „nestavět“.
2. **Přesměrovat** na `/pripojeni#kod=…` s větou před přechodem
   a s tlačítkem pro telefon na výsledku. Člověk s účtem v appce, který
   nemá přihlášený prohlížeč, tím zaplatí přihlášení na webu.

Já hlasuju pro 1. Varianta 2 je bez kotvy nebo bez tlačítka pro telefon na
výsledku nepřijatelná.

**δ, ζ:** spor nevidím, viz výš.

## η. Pořadí stavby: kde moje podmínky v pořadí 6-byznys nesedí

- **Dialog F visí v kroku 1 na Filipově odpovědi.** 6-byznys ho počítá
  do tlačítka z A (6-kolo2 ř. 257) a krok 1 odpadá, když Filip řekne „ne“
  (ř. 354–357). Dialog ale chrání sken **jakékoli** pozvánky přes stálý
  klíč jiné lodi, ne jen tlačítko. Patří do **kroku 0**. Nezávisle na
  Filipovi. Je to jedno místní porovnání `klic().lodId` v `klic.tsx` před
  `uplatni`.
- **Krok 0 posílá hosty přímo do pasti, kterou F zavírá.** Text
  `/pripojeni` „dnes“ (H) radí hostovi QR pro telefon od lodi B. Bez F mu
  ten sken mlčky smaže klíč A (`klic.ts` ř. 92–96). Text H a dialog F
  proto musí vyjít **ve stejném vydání**. Totéž chtěl 3-ux (podmínka 2).
- **Dva prázdné stavy karty závodníka nejsou jen text.** Appka dnes 401
  a 204 schválně slévá do jednoho `null` (`api.ts` ř. 892–897), takže
  oprava sahá do `nactiDnesniRegatu` i do `zavodnik.tsx` ř. 111–124. Ať je
  v kroku 0 vidět jako samostatná položka s odhadem, ne schovaná v „textech
  6–10 h“. Musí být hotová dřív než krok 3 (QR na regatu).

## Podmínka

**Text pro hosta na `/pripojeni` („řekni si o QR pro telefon“) nevyjde bez
dialogu F.** Jinak web sám pošle stálou posádku lodi A ke skenu, který jí
bez varování smaže klíč A, a nikdo, ani kapitán A, to neuvidí. F proto
patří do kroku 0 a nesmí záviset na Filipově odpovědi k bodu A.

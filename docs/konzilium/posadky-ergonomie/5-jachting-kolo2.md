# 5-jachting — kolo 2

Co je odhad praxe, je tak označené. Kód jsem v tomto kole znovu nečetl,
odkazy na řádky jsou z kola 1 a z cizích posudků.

## Kde ustupuju

**D. Slovo pro člověka na jednu regatu: ustupuju 4-jazyku, beru „posádka
na regatu“.**
- 4-jazyk (1) ukázal, že *host* už v rozhraní znamená **loď** mimo pohár
  (`napoveda/page.tsx` ř. 109, přihláška ř. 211). Můj návrh nechat *host*
  pořadateli by na kartě prezence postavil vedle sebe hostující loď
  a hostujícího člověka. To je horší chyba než ta, kterou jsem hlídal.
- Moje „Jen na {regata}“ má v sobě *jen*. Kormidelník lodi A, který jde na
  B pracovat, to přečte jako nižší kategorii (odpovídám i na otázku pro
  7-psycholog, dojem). *Posádka na regatu* říká, že **je posádka**, a liší
  se jen časem. Přesně takhle to řekl i Filip: „dočasně na regatu přidán
  do posádky“. V praxi se říká „jede s námi na regatu“ (odhad praxe). Tvar
  „posádka na regatu“ s tím sedí.
- **Výpomoc** nedoporučuju (odpověď 4-jazyku). Je hovorová, v seznamu zní
  jako druhá třída a *záskok* tvrdí, že někoho nahrazuje. Obojí je
  v praxi často nepravda (odhad).

**Jedna sada jmen** (odpověď na bod D):

| Místo | Text |
|---|---|
| štítek u osoby | **na regatu** (s datem konce: „na regatu, do ne 13. 12.“, 7-psycholog 7) |
| návěští skupiny v kapitánově seznamu | **Stálá posádka** / **Posádka na regatu {regata}** |
| pole v přihlášce | **Posádka na regatu**, pod ním: „jen kdo nepatří ke stálé posádce“ |
| slovo pro pořadatele | **posádka na regatu** (žádný *host*, ten zůstává lodi) |
| obrazovka toho člověka | žádné podstatné jméno, sloveso: **„Dnes jedeš na lodi B“** |

Délky (počítáno ručně, 2-design ať potvrdí 34 znaků): „Posádka na regatu
Orlík 13. 12.“ má 31 znaků, „na regatu, do ne 13. 12.“ 24.

Podmíněně podle **[Filip]**: je-li *host* jen lodi, platí tabulka. Chce-li
Filip *hosta* pro člověka, musí se přejmenovat loď mimo pohár („loď mimo
pohár“). Na obrazovce toho člověka bych ani pak *host* nepsal. Stavbu to
nezastaví.

## Kde držím

**C. První cesta regatového klíče je kapitán lodi B, karta prezence je
záloha. Držím, s jednou změnou.**
- Důvod z praxe zůstává (odhad): posádku shání kormidelník po telefonu dny
  předem a ráno na molu. K zápisu u stolu chodí často sám, posádka chystá
  loď. 8-pr (5) to nezávisle podpírá: kapitán pošle večer před regatou
  fotku do skupiny posádky.
- Odpověď 1-ergonomii: QR dává hostovi **kapitán na molu nebo předem**,
  u stolu jen tam, kde se to nestihlo.
- **Pořadí:** appka a správa lodi kapitána B jako první, karta prezence
  hned po ní. Umístění na kartě mimo rozbalovač (1-ergonomie 6) nerozporuju,
  to je obor 1 a 2.
- **Co s *Kódem do posádky* na kartě, když vyhraje appka:** zmizí z karty
  **hned, ne až s regatovým QR**. U stolu dnes nevede k trase nikoho
  (3-ux 4: strop účtů 0, host bez účtu skončí, host s účtem dostane jen
  roli). Hostovi z jedné jízdy navíc dává trvalou roli, kterou rámec
  zakazuje. Stálá posádka ho dostane od kapitána ve správě lodi, jak říká
  rámec. Tady jdu **jinak** než 3-ux a 6-byznys („v tomtéž vydání“).
  Jejich podmínka, že nikdy nesmí být dvě QR naráz, tím platí taky, jen
  dřív.

**H. Rozdělit vstup podle času, ne podle osoby. Držím, shoda s 1, 3, 8.**
- **Dnes** (bez regatového klíče) musí stránka říct hostovi pravdu, i když
  není hezká. Návrh věty nahoře na `/pripojeni`:
  *„Jedeš jen na jednu regatu na cizí lodi? Kód do posádky nezadávej,
  udělal by z tebe stálou posádku a telefon by dál posílal za tvou loď.
  Řekni si kapitánovi té lodi o QR pro telefon. Po regatě ti tvůj kapitán
  vystaví nový.“* Je to dnešní stav: pozvánka přepíše stálý klíč
  (`klic.ts` ř. 92–96). Znění dotáhne 4-jazyk.
- **Po regatovém klíči:** *„Jedeš jen na tuhle regatu? Naskenuj QR od
  kapitána té lodi nebo u prezence. Účet nepotřebuješ.“* Pod tím kód pro
  stálou posádku.
- Položka v menu může zůstat (6-byznys 4). Musí ale znamenat jen stálou
  posádku a komentář v `menu.tsx` ř. 59–61 padá (oprava moderátora).

**„Předák“ držím jako zákaz.** Nikdo z ostatních ho nepoužil, ale zadání
ho mezi výrazy praxe má. Předák je člen posádky na přídi kajutové lodi,
ne vedoucí. Do slovníkového testu bych ho nedával, stačí, že se nepíše.

## Kde jsme se shodli

- **E.** Každý ke 4-jazyku jednou větou:
  - **Pozvánka / klíč k lodi:** pozvánku beru jako jméno mechanismu.
    Nadpis výsledku ale nese to, co se stane, tedy **„Telefon na loď“**,
    shodně s 8-pr (2). Telefon je v praxi věc lodi, ne člověka (odhad:
    jeden, nejvýš dva telefony na loď).
  - **„Posádka a telefony“** jako kapitánův oddíl sedí.
  - **„Posílat polohu za loď X“**: jachtařsky v pořádku. „Za loď“ se čte
    jako „za koho jedu“, tak se o regatě mluví i jinak („jede za klub“).
  - **„Regatový“** (4-jazyk 8 píše, že ho člověk jinde neslyší): v jachtingu
    je to běžné slovo (regatová loď, regatová plachta). Nevadí, ale
    „klíč na regatu {regata}“ beru, protože nese, **na kterou**.
- **Opravy bez sporu:** souhlasím se všemi. Ke mně patří „kapitána určuje
  správce ročníku“ (můj bod 3). Navrhuju: *„Kdo zadá kód, patří ke stálé
  posádce. Kdo je kapitán lodi v poháru, nastaví pořadatel.“* (*Ročník*
  navíc zakazuje slovník.)
- **Rámec bod 4** platí dál. Žádná z navržených vět netvrdí, že se na dvou
  lodích jet nesmí. Hlídal jsem to i u své věty pro `/pripojeni`: říká
  „telefon by posílal za tvou loď“, ne „nesmíš“.

## Nové, co vylezlo z cizích posudků

- **Fotka QR do skupiny posádky** (8-pr 5) je v praxi nejpravděpodobnější
  způsob, jak se QR dostane k hostovi (odhad). Proto je pruh se jménem lodi,
  číslem plachty a regatou (2-design 1, 8-pr 5) z jachtařského pohledu
  nutný, ne kosmetika. Na vodě se loď pozná po čísle.
- **Odhad 6-byznys 0–3 lidí z cizích posádek na regatu** je podle mě reálný
  (odhad). Na klubových regatách se lidé mezi loděmi mění, ale jednotky,
  ne desítky. Kapitánův seznam proto potřebuje skupinu, ne obrazovku
  (shoda s 6-byznys 5).
- **Datum konce u člověka na regatu** (7-psycholog 7) odpovídá praxi.
  Kapitán B se ptá „do kdy s námi jedeš“, ne „jsi host“.
- **1-ergonomie 7 „Dnes navíc“** jako návěští by se s tabulkou bilo. Beru
  „Posádka na regatu {regata}“, aby byla jedna sada.

## Podmínka

Bez téhle podmínky se nemá stavět **pole v přihlášce ani řádek na kartě
prezence**: jméno musí být rozhodnuté (tabulka výš, nebo Filipova odpověď
k *hostovi*) **dřív**, než pořadatel uvidí první přihlášku s posádkou na
regatu. U stolu stojí vedle sebe hostující lodě a lidé z cizích posádek,
a kdyby obojí neslo stejné slovo, pořadatel zapíše špatný počet osob na
palubě. To je bezpečnostní údaj (rámec bod 5).

# Ergonomie ovládání — kolo 3

## Rozhodnutí a hlas

**H1: β, *nová přihláška*.** Na 390 pt se štítek musí vejít na jeden řádek
vedle jména a plachty. *Nová přihláška* se dá zkrátit na *nová*,
*čeká na zapsání* je o slovo delší a zalomí se. Kdo je na tahu, v seznamu
rozhodčího řekne už skupina „Čeká na schválení“ nad kartou.

**H2: β, kapitáni a klíče pryč, posádka zůstane.** Při α musí nový majitel
každého člena posádky pozvat znovu (na člena K + P a čekání na přijetí).
Při β stojí odebrání jen toho, kdo odejít má, 2 K. Méně práce připadne
tam, kde je méně změn.

**H3: β, potvrzení v obrazovce.** Držím, co jsem uvedl v kole 2:
`window.confirm` je synchronní a po dobu otevření zastaví překreslování
hodin, a jde právě o odložení a odvolání startu (`cil.tsx:388,422`).
Potvrzení v obrazovce stojí stejné 2 K a hodiny běží dál. Data se
neztratí ani při α (9-rizika), proto je to hlas s nízkou prioritou.

**H4: α, schválit před uznáním.** Host se objeví mezi podmínkami v bloku
Uznání, takže se o něm rozhoduje na cestě, kterou rozhodčí večer stejně
jde (1 K navíc tam, kde už je). Při β zůstane úkol volný, bez místa
v cestě, a vrátí se jako pozdější návrat nebo telefonát.

**H5: α, do zpětné revize uznání.** Lhůta pro celý den znamená jedno
zkrácení za den místo jednoho za každou rozjížďku (dnes 3× totéž,
`Protesty.cs:55-66`).

## Co nesmí spadnout pod stůl
Kotva po úkonu a pole „loď, plachta nebo kapitán“ platí i na
**přihláškách regaty** (`prihlasky/[zavod]/akce.ts:25-31` kotvu nemá).
Tam stojí fronta u stolu, a právě to se zapomene, protože shoda
v zápisu jmenuje hlavně přihlášky ročníku. Spolu s tím dotykové cíle
v `.stavy` na 44 px a mezery aspoň 8 px.

## Výhrada
Podepisuji s jednou výhradou: cesty R2 (fronta lodí), R7 (prezence)
a R12 (uznání) se změří v K/P/S před stavbou a po ní stejnou cestou.
Změna, po které číslo vzroste, se nestaví, leda by bez ní průchod nešel
(měřítko 3, vzor 10).

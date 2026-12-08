# 3-ux — kolo 3

## Rozhodnutí

- **α — hlas 3 (přijmout obě, nikdy nesloučit).** Ustupuji od vlastní
  možnosti 2. U dvou telefonů server většinu nepozná a zahodit pravou trasu
  je horší než loď, která na mapě chvíli chybí, protože trasa je podklad
  k protestu (Filip 3). Platí to s jednou podmínkou. „Nedostupná“ musí být
  veřejně viditelný stav s větou, ne prázdné místo. Oba telefony musí na
  trackeru vidět, že za jejich loď posílá ještě jiný telefon. Ta věta má
  informovat, ne odmítat, a body se dál posílají.
- **γ — hlas 3 (obojí).** Větu „Dnes posíláš za A“ stavět hned. Heuristika
  blízkosti přijde až z ostrých dat, a i pak jen jako upozornění
  pořadateli v přehledu klíčů, stejně jako výsledek α. Loď A veřejně
  skrývat sama nebude, protože stejná falešná shoda by skryla i dvě lodě,
  které jedou bok po boku.
- **δ — souhlas s pořadím 1–4. Bod 5 odložit.** Kontrola konfliktu osob
  trasu neovlivní, protože trasu řídí jen klíč (shoda A). Postavená spolu
  s ostatními by přidala pořadateli u stolu úkon, který na jádro zadání
  nemá vliv. Vrátit se k ní, až bude první ostrá sezóna s hosty jménem (D)
  a bude vidět, jestli konflikty vůbec nastávají.

## Co nesmí spadnout pod stůl

Bod δ1 nesmí skončit u textu. Každý stav neposílání (mimo okno, druhý
telefon, odebraný klíč, propadlý regatový klíč) potřebuje vlastní stav
v `nahravani.ts`, nejen vlastní větu. Dnešní `mimo-okno` drží body ve
frontě a zkouší je donekonečna (`nahravani.ts` ř. 120–122).
Když regatový klíč po okně zanikne, telefon se musí bez zásahu vrátit na
stálý klíč a na kartě závodníka to musí být vidět. Jinak host druhý den
ráno uvidí „bez klíče k lodi“ (`tracker/stav.ts` ř. 86–87) a začne se
párovat znovu.

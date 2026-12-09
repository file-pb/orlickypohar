# 2-design — kolo 3

## Rozhodnutí

- **H1 — (b) „mlčí na vodě · 7 min · naposled u 3".** Jediný výstražný řádek
  nese sloveso, stáří i místo, kde hledat. Je to zároveň řádek fronty, takže
  H4 nepotřebuje další prvek. Při 390 pt a písmu těla se ~34 znaků vejde
  na jeden řádek (~270 px z ~358).
- **H2 — (a) telefon.** Sprite má piktogram `telefon` (`ikony.tsx`) a žádný
  „tracker". Slovo a obrázek tak říkají totéž, a obrazovka, oddíl Telefony
  i appka mluví jedním slovem.
- **H3 — (b) jedno klepnutí a u něj řádek uloženého nastavení.** Řádek se
  stavem a ikonou `zamek` je tentýž tvar jako sbalené nastavení. Rozbalovač
  s živým formulářem by nad mapu vrátil tři ovládací prvky, které jsme
  z první obrazovky právě vyhodili. (Odpovědnost, o kterou jde 7-psycholog,
  posoudí jiní; já hlasuju o tvaru.)
- **H4 — (a) jen u lodí, na které se čeká, vůči trati a se stářím.** U zdravé
  lodi ukazuje místo mapa. „Kde" na každém řádku by znovu vyrobilo tabulku.
- **H5 — (a) nahradí verdikt. Ustupuji 1-ergonomie, práh (x) 2 obnovy, 10 s.**
  Rozpočet ~350 px ze ~370 nad ohybem (1-ergonomie, kolo 2) další pruh
  neunese: tlačítko tahu by spadlo pod ohyb právě při výpadku. Tvar podle
  mého kola 2: plná plocha `--pozor`, písmo `#1a1d21` (6,79 : 1 / 7,84 : 1),
  lodičky přejdou na čárkovaný obrys `--tlumeny`, zelená zmizí. Moje
  patnáctka neměla měření, deset sekund je dvakrát interval obnovy.
- **H6 — (b) počty po stavech, jen nenulové, tvar „štítek číslo".** Pás je
  legenda flotily: u každého počtu stojí lodička svého tvaru, takže se tvar
  naučí sám, bez vysvětlivky. V (a) by „čeká se" slilo výstražný tvar
  s klidným „bez telefonu" a jediná červená by ztratila smysl. Nenulové
  stavy bývají dva až čtyři, takže pás zabere jeden, nejvýš dva řádky.
- **H7 — (a) Lodě na vodě.** Obrazovka po revizi ukazuje pole, ne body
  na mapě. Do úzké dlaždice se jméno vejde (12 znaků proti dnešním 10).

## Co nesmí spadnout pod stůl

Tah lodičky „stárne" ve světlém režimu musí být `--pozor-pismo`, ne `--pozor`
(ten má na `--papir` 2,49 : 1, pod 3 : 1). A stav „neznámo" musí zrušit
zelenou i červenou: obrazovka, která při výpadku zůstane barevná, lže tvarem,
i kdyby text mluvil pravdu.

## Výhrada

**Klidné stavy ztlumit barvou tokenu, ne `opacity`.** 7-psycholog (kolo 2)
chce klidné mlčení nechat „ztlumené jako dnes" (`globals.css` ř. 5238,
`opacity: .6`). To dává tělu textu 4,48 : 1 a `--tlumeny` 2,54 : 1, tedy pod
AA. Stejný dojem ustoupení dá text v `--tlumeny` při plné krytí: 5,84 : 1
světlý a 6,48 : 1 tmavý. Nesouhlasím se ztlumením, které na slunci zmizí,
i kdyby výsledek hlasování dopadl jinak.
Druhá výhrada, slabší: obrys řádku jako nositel stáří (1,38 : 1) nemá
v nové podobě co dělat. Kdyby přežil jako „ladění", zapisuji nesouhlas.

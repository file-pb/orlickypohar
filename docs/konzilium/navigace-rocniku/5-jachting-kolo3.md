# 5-jachting — kolo 3

## Rozhodnutí

- **H1: (b) pata okna regaty.** Termín odjeté regaty je v oboru fakt
  o tom, co se jelo. Jeho změna je oprava záznamu, ne kalendářní práce.
  Patří proto tam, kde leží ostatní výjimky („Stav regaty"), ne do
  seznamu. Proti (c): zadání nedovoluje, aby funkce zmizela, a chybné
  datum v záznamu se opravit musí dát.
- **H2: (a) obrysové tlačítko na řádku v Regatách.** Termíny se v zimě
  potvrzují hromadně nad celým kalendářem. Jednotlivě v okně každé regaty
  je to 32 klepnutí místo 8.
- **H3: (a).** Pro navigaci stačí přesun do dlaždice *Vypsání závodu*.
  Svázat stav s vydáním dokumentu podle 89.2(a) považuju v oboru dál za
  správné, ale je to změna modelu mimo toto zadání. Patří k Filipovu bodu
  o popisu `Vypsany`, po sezóně, jak navrhuje 6-byznys.
- **H4: (b) zůstává v patě, krok Dne regaty na ni odkáže kotvou.** Ustupuju
  kvůli faktu z kola 2, který jsem v kole 1 neznal: server regatu po dvou
  dnech uzavře sám (`uzavrenoAutomatemV`, 3-ux). *Odjeto* je tím spíš
  oprava zapomnění než krok dne. Místo zůstává jedno a pořadatel na něj
  dojde z Dne regaty, kde večer stojí.
- **H5: (b) *Lodě ročníku*, krátce *Lodě*.** „V poháru" je v oboru jen loď,
  která boduje, takže to slovo patří do nadpisů oddílů uvnitř. Proti (a)
  nic zásadního nemám. (b) jen drží shodu s veřejným tabem a s titulkem
  stránky.
- **H6: (a) Co teď.** Rozhodčí hledá výsledky podle regaty a ve chvíli, kdy
  na něm něco visí. To je fronta v *Co teď*, ne seznam regat. Platí to ale
  jen s podmínkou níž.

## Co nesmí spadnout pod stůl

Odjetá a neuznaná regata musí zůstat úkolem v *Co teď*, dokud nejsou
konečné výsledky, i když už není „dnes" a i když je druhá téhož víkendu.
Dnes úkol „Zapsat dojezdy" s *Odjeto* zmizí (3-ux, `page.tsx:271–274`,
`:300–301`), a regata přitom podle oboru žije až do konečných výsledků.

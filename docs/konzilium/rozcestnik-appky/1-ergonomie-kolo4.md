# Ergonomie ovládání — kolo 4

## Hlasování

**H1: T.** Velitel se ze čtení dostane do řízení jedním klepnutím, s (N)
potřebuje tři (tečky → Domů → Velím) a první z nich míří do pravého horního
rohu (x 356, y 97). Tlačítko na y 750–798 má od *Spustit* a *Ohlásit*
v každém stavu asi 370 pt rezervu (`1-ergonomie-kolo3`, `9-rizika-kolo3`).
Pokud se Filip rozhodne pro (N), jsou tři klepnutí jednou za den únosná.

**H2: zdržuji se.** Ergonomii je jedno, které sloveso padne: *Velím regatě*
i *Řídím regatu* se na 390 pt vejdou na dlaždici na jeden řádek a počet
klepnutí se nezmění.

**H3: P.** Za normálního stavu vyjdou obě varianty stejně dlouhé. Při
chybě (P) ušetří 45 pt a nepřidá klepnutí, protože tečky ukážou popis
*Účtu* hned po otevření. Chybový stav ať popis přepne do `vystraha`
(`2-design-kolo3`, B6), aby se nečetl jako šedá poznámka.

## Co nesmí spadnout pod stůl

Pokud vyhraje (T), potřebuje čtení `paddingBottom` aspoň 48 + 16 + spodní
okraj. Dnes je tam 48 (`index.tsx:639`), takže by tlačítko zakrylo poslední
loď ve výsledcích. Každá změna horní části čtení nebo `HlavickaVelitele`
znamená znovu změřit, jestli vstup nesjede do pásma *Ohlásit* (204–260)
a *Spustit* (228–284).

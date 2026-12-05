# Vizuální design a grafika — kolo 3

## Rozhodnutí

- **α — hlas 2 (jeden formulář, loď nahoře, mezikrok jen při shodě).** K dvoukroku
  jsem v kole 2 přešel jen kvůli tomu, aby převzetí mělo plné tlačítko bez hesel
  pod ním; to splní i mezikrok, pokud je to **samostatná obrazovka** s jediným plným
  *Je moje, požádat o převzetí* a obrysovým *Moje loď je jiná*, ne rámeček nad
  formulářem (dnešní `registrace/page.tsx:138–157`) — a ostatním nepřidá krok.

## Co nesmí spadnout pod stůl

Hierarchii ověřovat na vykreslené stránce, ne podle třídy v JSX: `.stavy button`
dnes potichu přebíjí `.tlacitko` a hlavní úkon schvalování vypadá slaběji než
*Zamítnout* — kontrola má hlídat nejvýš jedno plné tlačítko na kartu a že je to
hlavní úkon. Štítek stavu postavit jako jeden komponent dřív než obrazovky, jinak
si každá vymyslí barvu sama a „barva = význam" se rozpadne hned při stavbě.

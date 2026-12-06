# Vizuální design — kolo 3

## Rozhodnutí

- **α — hlas 1** (textový řádek nad formulářem, spodní blok zrušit).
  Lišta na `/prihlaseni` je podle F pryč, takže o tlačítku pod formulářem
  už číslo nerozhoduje. Rozhoduje pořadí: řádek nad formulářem
  zabere ~46 px a *Přihlásit se* posune z y 429 na ~475. Je to pořád první
  okno, takže člověka s účtem to stojí jeden pohled. Kdo účet nemá, přestane
  vidět jako první formulář, který vyplnit nemůže.
- **β tvar — hlas 1** (jedno obrysové tlačítko pod živou větou). Měřeno
  v kole 2: tlačítko je jeden řádek 44 px, dvě textové cesty dva řádky
  88 px. Cestu fanouška nese živá věta a pořadí hned pod hero.
- **β den regaty — hlas za 8: v den regaty výzva ustoupí.** Hero ten den
  patří živé větě („právě se jede“, mapa), a ta má být jediný akcent nad
  pořadím. Druhotné obrysové tlačítko by vedle ní pořád bylo jediný
  ohraničený prvek, takže by se stejně četlo jako hlavní úkon. V ostatní
  dny se výzva řídí stavem ročníku, jak uzavřelo C.
- **ζ bez námitky.** K ζ4 jen upřesnění, ne námitka: „jeden komponent“
  je `.tlacitko.druhotne` všude kromě hero. Tam je to tentýž tvar v bílém
  obrysu na závoji, protože modrý obrys `--voda` by na tmavé fotce nebyl
  vidět.

## Co nesmí spadnout pod stůl

Bílý obrys v hero leží na třech prolínajících se fotkách. Kontrast proti
nejsvětlejšímu místu závoje je potřeba změřit na všech třech, ve světlém
i tmavém vzhledu, a ve stejném měření (ζ6) ověřit, že *Přihlásit se* je
na každé obrazovce jediná plná plocha.

## Výhrada

Žádná.

# 2-design — kolo 3

## Rozhodnutí

- **A — (b), žádný kapitán.** Bez kapitána nemá řádek půjčovní lodi
  v listině další stav „kapitán ano/ne“ a nikde se neukáže slovo, které by
  po regatě přestalo platit. Řádek pak ukazuje jediný fakt navíc, a to ten,
  který odpovídá hlavnímu úkonu *QR na regatu* (kolo 2, *Nové*).
- **A2 — (b2), další klíče vydává klíč kormidelníka.** U stolu pak stačí
  jedno QR a fakt v řádku listiny („QR na regatu: n“) může započítat i klíče,
  které vydal kormidelník. Pořadatel tak vidí, že posádka je kompletní, i když
  další QR neukazoval sám. Hlavní úkon na řádku se tím nemění.
- **E — (e1), značku nastaví i sundá jen správce.** U (e2) by vznikl stav
  „značka navržená, úklid čeká na správce“, a ten by se musel nakreslit
  v listině i na kartě Lodě jako třetí podoba lodi. Pro takový mezistav nemá
  paleta volný kanál (shoda 5: žádná barva, žádný token). Podnět správci
  žádný nový vizuální stav nepotřebuje.
- **G** — vynechávám, je pro 4 a 7.

## Co nesmí spadnout pod stůl

Buňka zastávky u půjčovní lodi musí dostat `title` a `aria-label`
s kormidelníkem. Je to jediná náhrada za jména, která se do řádku seriálu
nevešla, a nikde jinde nebude vidět, když se vynechá. Druhou řádku
„půjčovna {jméno}“ je potřeba při stavbě změřit na 390 pt proti
nejdelšímu názvu půjčovny v evidenci: smí mít nejvýš 126 px, delší název
se zkrátí výpustkem a celý bude v `title`, jinak ho po posuvu překryjí body.

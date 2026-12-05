# UX (toky po rolích) — dodatek 1, kolo 3

## Rozhodnutí

**α — hlas 1, párování vždy začíná v appce.**
- Typický nováček z UC7 appku ještě nemá. Ověřený odkaz *Otevřít v appce*
  (varianta 2) by ho bez appky poslal na `/napojeni`, tedy ke kódu k opsání.
  To je přesně slepá ulička, kterou chceme zrušit, a nakonec stejně skončí
  u cesty 1.
- Jedna cesta znamená jednu větu na konci přihlášky (*„Stáhni appku a v ní
  klepni Přihlásit se“*), jednu věc k vysvětlení u stolu a jednu věc
  k testování.
- Klepnutí, které varianta 2 ušetří, padá mimo stůl, takže frontu
  nezrychlí.

**β — ustupuji: u stolu se majitel nemění, ani u S4.**
- „Dosavadní majitel stojí vedle nebo zvedne telefon“ se pod tlakem fronty
  nedá ověřit a předání je nevratné vůči výsledkům té regaty.
- Kupec přitom nic neztratí. Loď se zapíše tak, jak je v evidenci, kupec
  jede jako kormidelník a převzetí rozhodne rozhodčí mimo stůl.
- Podmínka toku: kupec to musí vědět, ne tušit. Lístek a karta lodi ukážou
  *„Dnes jedeš na {loď} jako kormidelník. Předání lodi na tebe čeká na
  rozhodčího.“*

## Co nesmí spadnout pod stůl
Řádek nad *Potvrdit prezenci* i věta *„rozhoduje rozhodčí“* musí pocházet ze
serveru, ze stejného pravidla, kterým API úkon pustí nebo odmítne. Jinak
pořadatel dostane chybu před frontou. Lístek na kapitánově telefonu je táž
karta lodi a týž štítek stavu jako v *Moje lodě* a v appce. Po potvrzení
prezence se musí přepnout sám, aby kapitán nemusel čekat na slovo od stolu.

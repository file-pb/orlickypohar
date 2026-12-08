# 8-pr — kolo 4

## Rozhodnutí a hlas

- **α — 1.** Appka, která člověka zná, po něm nesmí na webu chtít e-mail
  a heslo. Lidé to čtou jako chybu appky, ne jako krok (dojem). Navíc jsou to
  2–4 kroky proti 8–13.
- **β — 2.** Organizátor u stolu má mít na jednom místě vždy jeden QR
  a ten se vymění jednou. Do té doby text „Kód do stálé posádky“ hostovi
  pravdivě řekne, že kód není pro něj.
- **δ — 2.** Název regaty i konec se přečtou jednou v návěští a datum se
  neopakuje u každé osoby. Na snímku obrazovky je to jedna řádka, která
  vysvětlí celou skupinu.
- **ε — 1.** Text „pro 1 telefon“ se dá říct jednou větou a fotka ve skupině
  posádky funguje pro toho, komu je určená. Počet volený kapitánem by do
  pruhu přidal číslo, které se musí vysvětlovat.
- **ζ — 2.** Nové tlačítko přinese nový pojem. *Vypnout posílání polohy za
  loď B* se jménem lodi v tlačítku udělá totéž a slovník zůstane jeden
  (7-psycholog, kolo 3).
- **η — 1.** Moje podmínka v něm sedí: v kroku 3 je pruh, věta po skenu
  s oběma loďmi i věta pro už použitý QR.

## Co nesmí spadnout pod stůl

Věta pro už použitý QR potřebuje, aby server rozlišil spotřebovanou
pozvánku od vymyšlené. Dnes to neumí (`KliceSprava.cs` ř. 105–118, 3-ux
kolo 3). Bez toho dostane druhý člověk z fotky ve skupině zase holé
„Pozvánka neplatí“. A třetí řádka pruhu, *„pro 1 telefon · do ne 13. 12.“*,
musí být uvnitř rámečku QR, ne v poznámce pod ním. Jinak se na snímek, který
kapitán pošle dál, nedostane.

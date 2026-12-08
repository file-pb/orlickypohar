# 2-design — kolo 4

## Rozhodnutí a hlas

- **α — zdržuji se.** Jde o kroky a o cenu. Vzhled je v obou variantách
  stejný.
- **β — 1.** Přecházím od dvojky. 6-byznys v kole 3 ukázal, že kód by
  na kartě sváděl hosty i po celý krok 3, kdy už mají správnou cestu.
  Vzhledu stačí, aby na řádku nikdy nebyla dvě tlačítka `qr`, a to
  splňují obě varianty. Prázdné místo mezi kroky 3 a 3b nic nerozbije.
- **δ — 2.** Všichni na regatu mají tentýž konec. Datum je tedy údaj
  o skupině, ne o osobě, a patří jednou na řádek návěští, jako „2 ze 3
  vysílají“ (`zavodnik.tsx` ř. 750–762). Varianta 1 by ho opakovala
  u každé osoby. Varianta 3 by usekla název, který kapitán čte jako
  první. Návěští s datem měří asi 293 pt z 358.
- **ε — 1.** Do řádku 3 pruhu se vejde „do ne 13. 12. · pro 1 telefon“
  (29 znaků, strop je 30). Jednorázový QR tedy dostane pruh beze změny
  jeho tvaru.
- **ζ — zdržuji se.** Je to věc trasy a praxe. Ze svého oboru jen tolik:
  ať to na kartě závodníka je jako řádek v kartě stavu telefonu, ne jako
  barevné tlačítko. Barvy na té kartě patří stavu rozjížďky
  (`zavodnik.tsx` ř. 141–151).
- **η — 1.** Moje podmínka je v pořadí splněná: pruh je v kroku 3
  a celoobrazovkový QR v kroku 3b.

## Co nesmí spadnout pod stůl

Jméno osoby na regatu se píše barvou `--text` a stejnou vahou jako
stálá posádka a její štítek je bez barvy. `--tlumeny` v tom seznamu
znamená vedlejší údaj (`moje-lode/page.tsx` ř. 337), takže šedé jméno
by z člověka udělalo vedlejšího. Pruh pod QR patří do všech tří tvarů
QR, které ten úkon má: QR z appky kapitána, náhled 96 px na kartě
prezence i celoobrazovkový QR. Jinak se na molu ukáže zrovna ten
čtvereček, který pruh nemá.

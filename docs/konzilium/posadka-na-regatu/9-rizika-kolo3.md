# 9-rizika — kolo 3

## Rozhodnutí

- **α — hlas 3.** Obě trasy přijmout, nikdy je nesloučit a každou nechat
  označenou svým klíčem. Pořadí příchodu ani „většina“ ze dvou telefonů
  nepoznají, který telefon je pravý. Každé odmítnutí proto může zahodit
  pravou trasu, a ta je podle Filipa 3 podkladem k protestu.
  Cenu přiznávám: loď chybí na mapě, dokud pořadatel nezasáhne. Chybějící
  loď ale nikoho neuvede v omyl, kdežto loď, která skáče, nebo trasa jiné
  lodi omyl způsobí.
- **β — mez neměním, jen ji zbavuji natvrdo zadaného čísla.** Číslo
  od 5-jachting jsem v jeho posudcích nenašel, takže 150 m zůstává jako
  odhad. Mez se má počítat jako `15 s × vmax + 2 × p95(PresnostM) + rezerva`
  a mají to být parametry regaty, ne konstanta. Stejně se k tomu došlo
  u délky procedury (`PolohySprava.cs`, `Procedura`, nález R12).
  **Ověření z prvních ostrých dat:** vezmu lodě, které mají legitimně dva
  telefony na téže palubě, a v párech bodů do 15 s změřím rozdělení
  vzdáleností mezi oběma telefony. Mez musí ležet nad jeho maximem, jinak
  vzniká falešný spor. Druhá kontrola: nad tím rozdělením nesmí být žádný
  pár, u kterého pořadatel dvě lodě nepotvrdil. Kdyby maximum vyšlo nad
  150 m, mez se zvedne. Snížit ji jde jen tehdy, když ani jedna kontrola
  nespadne.
- **γ — hlas 3.** Větu „Dnes posíláš za A“ dát hned, protože stojí jednu
  řádku a jen ona zabere na případ jediného špatného telefonu. Heuristiku
  blízkosti stavět až z ostrých dat, a to nejdřív jako upozornění pro
  pořadatele, ne jako automatické skrytí. Je to dojem 3-ux, neověřený,
  a skrytí podle něj by mohlo schovat pravou loď, která jede těsně vedle B.
- **δ — souhlas s pořadím, jedna změna.** Body F3 (osoba bez účtu se nesmí
  slít podle jména) a F6 (jména hostů jen pro pořadatele a rozhodčího)
  patří do **bodu 4**, ne do bodu 5. Bod 4 hosty jménem zakládá, takže
  bez F3 a F6 by od prvního dne vznikali slití jmenovci a veřejná jména lidí,
  kteří nic nepodepsali (`PrihlaskySprava.cs` ř. 470–472, 485–487).
  **Bod 5: odložit.** Seznam osob trasu neřídí (shoda „trasu řídí jen
  klíč“), takže jeho riziko na stavbu počká.

## Co nesmí spadnout pod stůl

Regatový klíč musí po `TvrdyKonec` a mimo `NaZavode` lodi odmítat **server**
a nesmí v tom spoléhat na přepnutí slotu v appce. Pořadatelovo nové právo
musí na serveru končit u regatových klíčů, protože jinak role na jedné
regatě otevře cizí loď natrvalo (`KliceEndpoints.cs` ř. 145–148, komentář
`NaRegateAsync` ř. 318–322).

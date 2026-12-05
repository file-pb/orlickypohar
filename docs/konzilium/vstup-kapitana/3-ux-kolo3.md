# UX (toky po rolích) — kolo 3

## Rozhodnutí
- **α — hlas 2.** Ustupuji od dvoukroku k jednomu formuláři s lodí nahoře.
  Mezikrok „je to tvoje?“ se ukáže jen při shodě. Většina lidí shodu mít
  nebude, takže cenu zaplatí jen ten, koho se týká. Cookie na rozdělanou loď
  už existuje (`odeslat/route.ts:123`).
- **β — souhlas se syntézou.** Jednu věc přidávám: odeslaná oprava musí
  rozhodčímu ukázat, co kapitán změnil a jaký vzkaz napsal. Jinak bude znovu
  číst celou přihlášku.
- **γ — hlas 1.** Varianta 2 bez změny modelu **nejde (ne)**. Klíč lodi dnes
  vydává jen majitel nebo kapitán (`Klice/KliceSprava.cs:62, 74`). Aby si
  pozvaný z jednoho QR vybral „jen telefon“, musel by si klíč vydat sám na
  základě kódu účtu. To je nové právo a nový endpoint. Tabulky možná zůstanou,
  ale práva a tok se změní.
- **δ — hlas 2 (držím).** Podle B jde nově vzít loď člověku, který má účet,
  bez jeho souhlasu a bez lhůty. To je silnější úkon než schválení. U S4
  (majitel bez účtu) proto smí oba, u S5 jen rozhodčí, který prodávajícímu
  zavolá.
- **ε — ano, výjimka stačí.** Během čekání jde připojit posádku kódem (role
  posádka nedává klíče ani přihlášky). Klíče a pozvánky telefonů až po
  schválení. Odmítnutí nové lodi zruší i připojení, která během čekání
  vznikla.
- **ζ — kormidelník: později.** Pořadatel ho opraví u prezence a průchod
  kapitána projde i bez pole.
- **ζ — přejmenování a plachta rozhodčím: teď**, v nejmenší podobě: úprava
  názvu a plachty ve správě s historií. β posílá změnu názvu a plachty vzkazem
  rozhodčímu, takže bez tohoto úkonu je D slepá ulička. Slučování lodí počká.

## Co nesmí spadnout pod stůl
Každý úkon, který karta lodi, *Co teď* nebo správa nabídne, musí brát z téhož
pravidla jako server. Odmítnutá loď nesmí nabízet *Přidat člověka*, čekající
převzetí samostatné *Schválit*, pořadatel u S5 *Předat* a schovaný *Vrátit*
se nesmí vrátit dřív než oprava. Každá hláška „ozvi se“ (`PrihlaskaKapitana.cs`,
`PrihlaskyRocniku.cs`, `PrevzetiLodi.cs`, `PrihlaskySprava.cs:392`) musí dostat
jméno a kontakt, protože se rozesetým textům v API nejsnáz zapomene.

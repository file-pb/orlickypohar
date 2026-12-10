# 4-jazyk — kolo 3

Bez prohlížeče, podklad je kód a posudky kola 2.

## Rozhodnutí

- **H1: (b) pata okna regaty.** U odjeté regaty už termín není plán, ale
  fakt (5-jachting). Úprava navíc pošle telefonům zprávu o přesunu závodu,
  který se už jel (9-rizika, `KalendarSprava.cs:440–467`), a ta zpráva lže.
  Úprava proto patří tam, kde nad tlačítkem stojí věta následku. Ta má
  push výslovně jmenovat: *„Telefony sledujících dostanou zprávu
  o změně termínu."*
- **H2: (a) na řádku plánované regaty.** Sloveso *Potvrdit termín* stojí
  u údaje, o kterém mluví. Řádek termín ukazuje, pata okna regaty ne.
- **H3: (a).** Tlačítko *Vypsat závod* v dlaždici *Vypsání závodu* je jméno
  na svém místě: úkon i dlaždice mají stejný kořen. Varianta (b) mění
  model a to není otázka jména. Popis stavu `Vypsany`, který slibuje
  i směrnice (5-jachting), je ale lživý text a opravit se má tak jako tak.
- **H4: zdržuji se.** Obě místa unesou stejné sloveso. Jde o tok, ne
  o jméno.
- **H5: (a) *Lodě*.** Na 390 px je to shoda tak jako tak, protože *Lodě*
  je krátká podoba i u varianty (b) (7-psycholog). Rozdíl je jen v h1.
  U (b) vyjde *„Orlický pohár 2026 — Lodě ročníku"*, kde „ročník" opakuje
  levou stranu apozice a podle 5-jachtinga je to slovo pro rok, ne pro
  lodě. Jedno jméno pro dlaždici i nadpis je přesně pravidlo, kvůli
  kterému jsme 28. 10. rušili zkratky (ZAVER bod 5).
- **H6: (b) *Regaty*. Ustupuji 3-ux a 7-psychologovi.** Můj argument stál
  na tom, že slovo „výsledky" nesou nadpisy úkolů v *Co teď*. Tyhle úkoly
  ale vznikají jen kolem závodního dne (`[serie]/page.tsx:271–274`, `[0]`)
  a zbytek roku je tam *„Teď nic nečeká"* (`:449–455`). Kdo přijde ze
  záložky *„Výsledky — správa"*, přečte tu větu jako „výsledky zmizely".
  Věta je pravdivá, ale čte se jako ztráta. *Regaty* cíl obsahují vždycky.
  Proužek pro starou záložku zůstává: *„Výsledky se zapisují v okně
  regaty."* Z *Regat* je okno regaty na jedno klepnutí, takže věta tam
  sedí líp než v *Co teď*.

## Co nesmí spadnout pod stůl

Jedna sada jmen oddílů lodí, po jedné ose stavu, ve všech místech: v h2,
v počítadle v podtitulku i ve štítku řádku. *Vyndané z poháru*
(5-jachting) mezi oddíly být nesmí, protože vyndaná loď ze seznamu zmizí,
*„jako by tu loď nikdy nebyla"* (`prihlasky/page.tsx:423`). Přežívají
jen *Čeká na schválení do poháru · Vráceno k doplnění · V poháru (n) ·
Deaktivované*. Dalších 14 textů, které posílají „do kalendáře", se musí
přepsat v témže commitu, který tab ruší.

## Výhrada

**Ke shodě 2: nadpis „Uznané a zrušené regaty (n)" po výjimce z G lže.**
Do oddílu jde i odjetá regata bez jediné rozjížďky (`Uznani.cs:253`). Ta
není uznaná ani zrušená, uznat ji nejde nikdy. Nadpis by tedy tvrdil
o jednom řádku něco nepravdivého. 7-psycholog připomíná, že nadpis se čte
jako tvrzení o každém řádku pod ním. Návrh: **„Vyřízené regaty (n)"**.
Slovo popisuje, co mají všechny tři stavy společné: nic dalšího na ně
nečeká. Je pravdivé o každém řádku a přesně opačné k horní části, kde je
to, na co se čeká. *„Uzavřené"* nedoporučuji. V kódu už znamená, že
server regatu sám přepne na odjetou (`uzavrenoAutomatemV`,
`kalendar/page.tsx:523–526`, štítek *„uzavřeno samo"*), ne že je vyřízená.

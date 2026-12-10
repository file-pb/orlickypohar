# 3-ux — kolo 3

Bez prohlížeče, z kódu. Shody 1–7 podepisuju beze změny.

## Rozhodnutí

- **H1: (a)** řádek v zavřeném oddílu Regat. Termín a údaje mají podle
  shody 3 jediné místo, řádek v Regatách. Dělit ho podle stavu regaty
  (nejetá na řádku, odjetá v patě) by z jednoho úkonu udělalo dva a člověk
  by hádal, kde ho hledat. Push sledujícím (`KalendarSprava.cs:440–467`)
  se přesunem tlačítka nevyřeší, je to otázka serveru a ta patří Filipovi.
- **H2: (a)** obrysové tlačítko na řádku plánované regaty, pata okna ho
  přestane nabízet. Potvrzuje jen rozhodčí (`Kalendar.KdoSmi`) a dělá to
  v dávce nad seznamem. Pořadatel jedné regaty o nic nepřijde, protože
  potvrdit nesmí.
- **H3: (a)** dlaždice *Vypsání závodu*, pata ho přestane nabízet, model
  zůstane. Jedno místo pro úkon je cíl zadání. Svázat stav s dokumentem
  mění chování, ne navigaci, a nemá jít do téhož commitu.
- **H4: (b)** zůstává v patě, krok Dne na ni odkáže kotvou `#stav-regaty`.
  Nový důvod z toku: den regaty se otevírá jen ve dnech konání
  (`zavod/[zavod]/page.tsx:267–276`, `procNeotevrit`). Krok přivázaný
  k průběhu dne proto riskuje, že ho ten, kdo zapomněl a vrátí se druhý
  den, nenajde. Pata je dostupná z každé dlaždice okna v kterýkoliv den.
- **H5: (a)** *Lodě*. Nadpis okna už nese ročník („Orlický pohár 2026 —
  Lodě"), takže „Lodě ročníku" by ročník opakovalo dvakrát. Jméno nic
  neslibuje o stavu přihlášky, a proto nelže o čekajících lodích.
- **H6: (b)** *Regaty*. Co teď mimo závodní den vydá výsledkový úkol jen
  tehdy, když něco visí k revizi nebo k uznání, jinak ukáže „Teď nic
  nečeká" (`page.tsx:449–455`). *Regaty* mají neuznanou regatu nahoře
  vždycky (shoda 2).
  Přesměrování má vést tam, kde cíl leží každý den, ne jen někdy. K otázce
  z KOLO3: **ano, nález s „Zapsat dojezdy" je vada Co teď bez ohledu na
  H6.** Opravit se má, i kdyby vyhrálo (a), a pak by (a) bylo slabší jen
  mimo závodní den.

## Co nesmí spadnout pod stůl

Co teď dává „Zapsat dojezdy" jen první vypsané regatě od dneška
(`page.tsx:271–274`, `[0]`, jen `Vypsany`), takže druhá regata víkendu úkol
nedostane a po *Odjeto* zmizí i u první; to se má opravit, ať vyhraje H6
kterákoliv varianta. Zkouška ve `web/testy/` má hlídat, že `polozkyRocniku`
nedá žádné roli tab, který API odmítne, a že každý úkon z tabulky A má
aspoň jednu roli s cestou.

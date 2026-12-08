# 3-ux — kolo 4

## Rozhodnutí a hlas

- **α — 1.** Člověk s účtem v appce má roli i telefon za 3 kroky místo 11–13, appka zůstane
  pořád otevřená a místo ve stropu nových účtů zůstane volné tomu, kdo účet opravdu
  zakládá (`KodySprava.cs` ř. 184 proti ř. 123–125).
- **β — 2.** Kód zůstane jen jako „Kód do stálé posádky“, dokud ho na tomtéž místě nevystřídá
  QR na regatu. Dvě tlačítka s QR nebudou na řádku ani na jednu regatu a místo se změní
  jen jednou.
- **δ — 1.** Datum patří k osobě. Kdo na dvoudenní regatě jede jen sobotu a klepne
  „Skončit na lodi B“ (ζ), má jiný konec než ostatní a společné datum v návěští by o něm lhalo.
- **ε — 1.** Ustupuji od N telefonů. 8-pr má pravdu, že N jednorázových QR od sebe nikdo
  nerozezná. Jednorázový QR s *Další QR pro telefon* a s vlastní větou pro už použitý QR
  chrání trasu nejlíp.
- **ζ — 1.** Moderátor potvrdil, že FxCK Cancer trvá dva dny (14.–15. 8.). Kdo jede v sobotu na B
  a v neděli na své A, musí to umět ukončit sám, jinak v neděli pošle trasu A za B.
  Přechod na stálý klíč A ať ukáže větu „Posíláš zase za loď A.“
- **η — 1.** Dialog F i dva prázdné stavy karty jsou teď v kroku 0, takže obě moje podmínky
  z kola 3 v pořadí sedí.

## Co nesmí spadnout pod stůl

I s α1 zůstává cesta přes web „Už máš účet? Přihlas se“, která člověku s účtem spotřebuje
místo ve stropu nových účtů. Uplatnění zamluvení existujícím účtem proto nemá počítat do
stropu, jinak druhý člen bez účtu dostane nepravdivé „Kód už použil někdo jiný“. A sken bez
signálu potřebuje větu a tlačítko „Zkusit znovu“: dnešní pojistka v `klic.tsx` ř. 93–98
druhý pokus z téhož odkazu nepustí a telefon se stálým klíčem ruční pole nemá (ř. 156).

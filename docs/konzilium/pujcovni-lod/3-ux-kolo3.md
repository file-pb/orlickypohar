# UX — kolo 3

## Rozhodnutí

- **A — (b).** Když nic trvalého nevznikne, druhá regata nemá do čeho
  narazit. Zmizí i odmítnutí `UzZnamy` u stolu
  (`KapitanUStolu.cs` ř. 76–77) a prázdný stav po regatě bude pravdivý.
- **A2 — (b2), od (b3) ustupuji.** 9-rizika v kole 2 svázal klíč
  kormidelníka čtyřmi mezemi: první koleno, tatáž regata, strop počtu
  a kontrola na serveru. Za celým řetězcem tak stojí účet pořadatele.
  Důvod, kvůli kterému jsem chtěl účet, tím padá. (b3) by navíc posádky
  bez účtu, tedy ty nejčastější, vrátil ke stolu, takže by tok měl dvě
  podoby podle toho, jestli kormidelník účet má.
- **E — (e1).** Nastavení značky v téže transakci uklidí cizí klíče
  a vazby (rozhodnuto, bod 4). To je nevratný zásah, a ten do fronty
  u prezence nepatří. (e2) by navíc vyrobil mezistav: loď by měla značku,
  ale stálé klíče by dál posílaly, dokud správce nepotvrdí. Rozhraní by
  pak tvrdilo něco, co server nedělá.
- **G — nehlasuji** (otázka je jen pro 4 a 7).

## Co nesmí spadnout pod stůl

Přihláška na regatu hledá loď jen podle přesné shody názvu
(`PrihlaskySprava.cs` ř. 703). Nájemce, který jméno napíše jinak, proto
tiše založí druhou loď. Body se pak rozdělí na dva řádky seriálu dřív, než
kdokoli značku uvidí. Veřejná přihláška proto musí nabídnout lodě se
značkou jako výběr a stůl musí upozornit na novou loď s plachtou lodi se
značkou.

Na telefonu kormidelníka musí stát výslovně, že další QR smí vydávat jen
do konce regaty a kolik jich ještě zbývá ze stropu. Jinak zjistí strop
nebo konec až odmítnutím na molu.

## Výhrada

Výběr lodi se značkou v přihlášce (můj nový bod 1 z kola 2) v seznamu
rozhodnutých bodů chybí a nikdo ho nerozporoval. Chci ho mít v závěru
jako podmínku stavby značky. Bez něj padne rozhodnutí „body na loď“ na
první překlep, a to bez chybové hlášky.

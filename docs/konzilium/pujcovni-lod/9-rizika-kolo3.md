# 9-rizika — kolo 3

## Rozhodnutí

- **A — (b), žádný kapitán.** U (a) by vypršení muselo platit na nejméně
  15 místech, kde se dnes čte „majitel nebo kapitán“. Jedno zapomenuté
  místo, třeba `ObnovaPrihlasky.cs` ř. 54, by mlčky nechalo bývalého
  kapitána přihlásit loď. U (b) nic nevzniká, takže nemá co vypršet ani na
  co zapomenout.
- **A2 — (b2), klíč kormidelníka od stolu.** Škoda je omezená stejně jako
  u dnešního QR od stolu: jedna loď, jedna regata, strop počtu. Za řetězem
  stojí účet pořadatele (`VydalUcetId`) a server ho ukončí s `PlatiDo`
  (`KliceSprava.cs` ř. 455). Proto se pravidlo ZAVER ř. 40–41 smí u
  půjčovní lodi změnit. Varianta (b3) je přísnější a z pohledu rizik taky
  přijatelná. Kormidelník bez účtu ale u ní spadne zpátky na stůl, (b1).
- **E — (e1), značku nastaví i sundá jen správce ročníku.** Nastavení
  odebere klíče a ty „zanikají a nedají se oživit“ (`KlicLodi.cs` ř. 127).
  Nevratný zásah do cizí lodi nepatří do pověření k jedné regatě. Jako
  druhou volbu snesu (e2), ale jen pokud úklid opravdu čeká na potvrzení
  správce.
- **G** — nehlasuji.

## Co nesmí spadnout pod stůl

Na každou ze sedmi cest, kterými vzniká vazba (`KapitanUStolu`,
`Kapitanstvi.UrciKapitana`, `NarokNaLod`, zamluvení kódu, `Parovani`,
`RegistraceLodi`, `PrevzetiLodi`), patří test sabotáží: u lodi se značkou
zkusit vazbu založit a ověřit, že neprojde. K tomu databázová pojistka. Při
nastavení značky se musí uklidit i **dnešní** trvalé kapitány a posádky
půjčovních lodí. Zápis `Nova = null` přitom zabrání tomu, aby je párování
při dalším přihlášení vrátilo (`Parovani.cs` ř. 128).

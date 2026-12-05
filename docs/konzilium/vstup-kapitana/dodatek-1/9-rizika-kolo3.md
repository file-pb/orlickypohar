# Bezpečnost a rizika — dodatek 1, kolo 3

## Rozhodnutí

- **α — hlas 1 (vždy začíná v appce).** Jedna cesta znamená jedno místo, kde se párování dá
  pokazit. Kód se navíc nedostane do adresy, historie prohlížeče ani na obrazovku, kterou
  kapitán ukazuje frontě. Ověřené odkazy z varianty 2 přidávají konfiguraci domény a druhou
  cestu, a to za jediné klepnutí. Platí jen tehdy, když se kód váže na tajemství appky (jako
  u PKCE), jinak se Android vrací k odchytitelnému `orlickypohar://`.
- **β — u stolu se majitel nikdy nemění.** Loď se zapíše na dnešní regatu tak, jak je
  v evidenci, kupec jede jako kormidelník a převzetí (S4 i S5) rozhodne rozhodčí mimo stůl.
  Telefonát dosavadnímu majiteli stojí 30–60 s u stolu, a předání je jediný úkon, který tlak
  fronty dělá nevratným. Výsledky přitom patří lodi, takže na pozdějším rozhodnutí kupec nic
  neztratí.

## Co nesmí spadnout pod stůl

Na lístku *Ukaž u stolu* ani nikde na téže obrazovce nesmí být kód k přihlášení appky, jako
text ani jako QR, protože fotka lístku by byla klíčem k účtu. Zápis bez telefonu založí jen
osobu bez účtu: nikdy nepárovat jménem na osobu s účtem a pořadatel nikdy nezakládá účet
za kapitána.

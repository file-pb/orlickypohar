# ergonomie ovládání — kolo 3

## Rozhodnutí

- **A — (b).** Kapitán na regatu znamená u stolu účet, e-mail a hlášku
  `UzZnamy` (`KapitanUStolu.cs` ř. 76–77). Nic z toho nepřidá klepnutí
  posádce, jen čas Milošovi. 5-jachting v kole 2 prošel role v kódu
  a právo, které by posádka na regatě bez kapitána postrádala, nenašel.
- **A2 — (b2), se čtyřmi mezemi 9-rizik** (kolo 2: jen klíč od stolu,
  jen tatáž regata a zděděné `PlatiDo`, strop `PocetOsob`, kontrola na
  serveru). U stolu to dělá 2 klepnutí místo 4 i u posádky, kde účet nemá
  nikdo. Na Orlíku je to u půjčovní lodi nejčastější případ, a (b3)
  by ho nechal na stole.
- **E — (e1), ustupuji 3-ux a 9-rizikům.** Argument 9 platí: odebraný klíč
  se nedá oživit (`KlicLodi.cs` ř. 127). Omyl ve frontě by tak připravil
  o telefony celou cizí stálou posádku. Můj důvod pro (e2) byl, že první
  posádka dostane trvalého kapitána. Ten padl, protože ve (b) se u lodi
  bez značky dá *QR na regatu* a nic trvalého nevznikne.
- **G — vynechávám** (patří 4 a 7).

## Co nesmí spadnout pod stůl

1. *QR na regatu* se musí **vytáhnout z obou rozbalovačů**. Dnes je uvnitř
   detailu (`karta.tsx` ř. 773) a sám je `<details>` (ř. 1239–1258).
   Klepnutí v hlavním slotu vydá klíč rovnou, bez formuláře se jménem,
   a *Další QR* stojí pod QR jako tlačítko. Kdyby jedno z toho zůstalo
   jako dnes, z dohodnutých 4 klepnutí jich bude zase 8.
2. U **lodi bez značky** stojí v hlavním slotu dál *Do appky*
   (`karta.tsx` ř. 598–608), a ten trvalého kapitána založí
   (`KapitanUStolu.cs` ř. 91–101). Při (e1) proto musí řádek lodi, jejíž
   majitel není nikdo z přihlášky, vést pořadatele na *QR na regatu*
   a podnět správci. Spoléhat na to, že Miloš půjčovní loď pozná sám,
   nestačí.

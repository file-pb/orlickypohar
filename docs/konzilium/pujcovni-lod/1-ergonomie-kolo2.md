# ergonomie ovládání — kolo 2

## Kde ustupuju

- **A — od varianty (a), kterou jsem v kole 1 bod 1 navrhl spolu s 3 a 9.**
  Ustupuji 7-psychologovi k **(b) žádný kapitán, jen úzké právo v okně
  regaty**. Důvod je ergonomický, ne obecný: (a) u stolu pořád zakládá
  účet. Panel *Kapitán do appky* chce e-mail (`karta.tsx` ř. 1136–1145)
  a vracejícího se nájemce odmítne (`KapitanUStolu.cs` ř. 76–77). Žádná
  vazba s `PlatiDo` tohle nezkrátí. Navíc 9 počítá ~15 ručně opsaných
  kontrol „majitel nebo kapitán“ (9-rizika bod 1). Při (a) se každá z nich
  musí naučit konec platnosti, jinak u stolu zase vyskočí `MaKapitana`
  (`KapitanUStolu.cs` ř. 72–74). Při (b) se jich nikdo nedotkne, protože
  žádná vazba nevznikne.
  **Výhrada:** padá to, jestli 5-jachting ukáže v kódu konkrétní právo,
  které smí jen `Kapitan` a které posádka na regatě opravdu potřebuje
  (protest, zápis, start). Pak (a), ale bez zakládání účtu u stolu.
- **E — od „řádky pod formulářem *Do appky*“ (kolo 1 bod 5).** Při (b)
  se půjčovní lodi *Do appky* vůbec nenabízí, takže pod něj nic nepatří.
  Problém ale zůstává: loď bez značky dostane na první regatě cestu
  vlastní lodi. Návrh je v *Kde držím*, bod E.
- **Oprava čísla v KOLO2 bod B:** „devět“ bylo v kole 1 pro **čtyři**
  telefony (3 + 2 + 2 + 2). Při třech telefonech je to dnes 7 klepnutí
  na QR a k tomu *Na místě*, tedy **8**.

## Kde držím

### B — hlavní úkon řádku půjčovní lodi: **QR na regatu**
- Proti 3-ux (bod 2, 5) a 5-jachting (bod 6), kteří chtějí *Kapitána na
  regatu*. Při (b) ta varianta padá sama. Kdyby padlo (a), držím i tak:
  kapitán znamená účet a s ním e-mail, potvrzovací odkaz a heslo
  (`karta.tsx` ř. 1123–1126). To je nejdelší úkon karty, a u lodi, kde
  se opakuje pětkrát do roka.
- **Jeden úkon:** po *Na místě* se v hlavním slotu řádku
  (`karta.tsx` ř. 584–614, dnes tam stojí *Do appky*) ukáže
  **QR na regatu**. Klepnutí rovnou vydá klíč a ukáže QR. Pole „jméno“
  je nepovinné (ř. 1214–1217), takže formulář před QR odpadá. *Další QR*
  stojí jedním klepnutím pod QR, ne v rozbalovači (dnes ř. 1230–1233).
- **Posádka o třech telefonech:** *Na místě* 1 + QR 1 + *Další QR* 2 =
  **4 klepnutí**, nic se nepíše a nic se nerozbaluje. Dnes je to 8.
- **3-ux se ptal, jestli se to vejde vedle *Na místě*:** nemusí. Slot
  nese jedno tlačítko po sobě (`hlavni`, ř. 326–332). *Na místě* zůstane
  jedním klepnutím a QR přijde až po něm. Šířku jsem na 390 pt neměřil,
  mění se jen popisek a piktogram, rozměr ne.
- **Když se rozhodne proti mně** (hlavní úkon = kapitán s účtem), Miloš
  u každé půjčovní lodi píše e-mail. Vracející se parta skončí na
  `UzZnamy` a posádka odjede bez appky. Psycholog to v kole 1 bod 2
  nazval trestem za věrnost. Ergonomicky je to slepá ulička u stolu.

### A — upřesnění (b), aby nestálo na účtu
- Psycholog dává právo vydávat QR „kormidelníkovi účasti“. Kormidelník
  bez účtu ale v appce nemá čím se prokázat, takže by vydával zase jen
  stůl. Navrhuji vázat právo na **klíč**: první QR od stolu je klíč
  kormidelníka. Jen v okně té regaty smí z appky vydat další klíče na
  regatu téže lodi a sám zaniká s `PlatiDo` (`KlicLodi.cs` ř. 59–65,
  `PlatnyV` ř. 148). U stolu by pak byla **2 klepnutí** a zbytek posádky
  si QR vezme na molu od kormidelníka.
- Tohle **mění** rozhodnutí ze `posadka-na-regatu/ZAVER.md` ř. 40–41
  („držitel klíče bez účtu ho nevydá“). Proto to dávám jen jako variantu
  pro **9-rizika**. Když ji odmítne, platí bod B: 4 klepnutí od stolu,
  a to stačí.

### E — kdo nastaví značku a co u první regaty
- **Zapnout smí i pořadatel u stolu**, a to jen lodi přihlášené na tuhle
  regatu. Vypnout smí **jen správce ročníku** (tady souhlasím s 9). Zapnutí
  práva zužuje (odebere stálé klíče, shoda 1), vypnutí je vrací.
  Nebezpečný je jen ten druhý směr.
- **Kde:** v rozbalovači řádku (detail, `karta.tsx` ř. 626 a dál), ne
  v hlavním slotu. Stává se to jednou za život lodi. Úkon je
  `druhe-klepnuti.tsx` s větou následku, protože odebere stálé klíče,
  a zapíše se, kdo a kdy.
- **Proč ne jen správce:** chybějící značka se pozná u stolu, ve frontě,
  a správce tam nesedí. Bez téhle cesty první posádka dostane *Do appky*,
  z toho trvalého kapitána (`KapitanUStolu.cs` ř. 91–101), a druhou
  regatu zavře. To je přesně nález, na kterém jsme se v kole 1 shodli
  všichni.
- **Když se rozhodne proti mně** (jen správce): pak musí *Do appky*
  u lodi, jejíž majitel není nikdo z přihlášky, aspoň **nezakládat
  trvalou vazbu**, dokud správce neodpoví. Jinak se chyba pozná až na
  druhé regatě.

## Kde jsme se shodli

- Shoda 1–7 z KOLO2.md platí, nesouhlas nemám.
- Bod 2 návrhu („sám vyprší“) dnes v kódu není (1, 3, 4, 7, 9).
- Značka rozhoduje o tom, co řádek nabídne. Volba u stolu nepřibude
  (shoda 4). Závěr posádky na regatu se nemění.
- Náhradní loď je samostatné zadání. Za ergonomii: u stolu to je výměna
  lodi v účasti, ne kapitánství.

## Nové, co vylezlo z cizích posudků

- **Jméno půjčovny na účtu kapitána** (3-ux bod 3b, `karta.tsx` ř. 1102:
  `kdo = l.kapitan ?? l.majitel`). Ergonomicky je to horší, než to vypadá.
  Pořadatel jméno nevidí, je ve skrytém poli (ř. 1131), takže chybu
  u stolu nemá jak chytit. Při (b) a bodu B odpadá, protože se účet
  nezakládá. Při (a) musí panel jméno ukázat a nechat ho přepsat.
- **Rizika bod 1: zablokovaná přihláška.** Starý kapitán přihlásí loď
  dřív a nová posádka dostane „Loď už je na regatu přihlášená.“
  (`PrihlaskySprava.cs` ř. 459). U stolu to Miloš nerozplete, protože
  řádek patří lodi, ne posádce. Další důvod pro (b).

## Podmínka

1. **Druhá regata půjčovní lodi stojí u stolu stejně klepnutí jako
   první** a žádný úkon od stolu na lodi nenechá trvalou vazbu. Zkouška:
   dvě regaty po sobě, dvě různé posádky, stejný sled klepnutí, žádná
   hláška `MaKapitana` ani `UzZnamy`.
2. **Výchozí cesta půjčovní lodi u stolu nezakládá účet a nechce psát.**
   QR na regatu v hlavním slotu, *Další QR* bez rozbalovače.

# ergonomie ovládání — kolo 1

## Co je dobře

1. **Značka se nastaví jednou a ne u stolu.** Správce ji dá jednou za rok,
   takže u prezence se nic nevybírá a nevznikne nová volba v hlavní nabídce.
   Přesně to chtěl Filip u dočasného kapitána: nic, co „svítí na rozhodčího
   jako standardní volba“ (`posadka-na-regatu/ZAVER.md` ř. 243–252). Značka
   je data o lodi, ne otázka na Miloše.
2. **Body na loď = žádný úkon navíc.** Přihláška do ročníku zůstane
   jedna, Miloš u stolu nezakládá novou loď ani přihlášku pro každou
   posádku. Kdyby body šly za posádku, byla by každá regata půjčovny
   nová přihláška do ročníku — u stolu nejdražší úkon, jaký existuje.
3. **Sešit rozhodčího vede jen loď.** `data/2026-poradi-rozhodci.json`
   má v kategoriích jen `lod` a body po zastávkách, žádného kormidelníka
   ani majitele (37 lodí, žádný klíč `kormidelnik`/`majitel`). Miloš si
   kormidelníky v pořadí seriálu nikdy nevedl; návrh nic, co by musel
   zapisovat navíc, nepřidává.
4. **Regatový klíč už existuje a zaniká sám.** `KlicLodi.PlatiDo`
   (`Features/Klice/KlicLodi.cs` ř. 59–65, `PlatnyV` ř. 148) a panel
   *QR na regatu* na kartě prezence (`karta.tsx` ř. 1164–1259). Pro
   posádku, která loď jede jednou, je to hotová cesta bez účtu, bez
   e-mailu a bez úklidu po regatě.
5. **Hlavní úkon řádku zůstává jeden a mimo rozbalovač** (`karta.tsx`
   ř. 529–531, 584–614). Na tom se dá stavět i pro půjčovní loď.

## Co je špatně

### 1. Druhá regata půjčovní lodi u stolu neprojde vůbec
- **Nález** — *Kapitán u stolu* odmítne loď, která už má kapitána
  (`KapitanUStolu.cs` ř. 72–74, hláška `MaKapitana` ř. 43–44), a tlačítko
  *Do appky* se ukáže jen lodi `bezKapitana` (`karta.tsx` ř. 280–281).
  Vazba kapitána ale **nemá konec platnosti** (`VazbaKLodi.cs` ř. 68–101,
  žádné `PlatiDo`). Kapitán z června je tedy v srpnu pořád kapitán.
  Bod 2 návrhu („po regatě sám vyprší“) dnes v kódu nemá oporu.
- **Proč to vadí** — při pěti regatách za rok projde u stolu jen první.
  Na druhé Miloš tlačítko nenajde, nebo dostane „změnit ho smí jen
  správce ročníku“ — a správce u stolu nesedí. Fronta u prezence stojí
  na telefonu Filipovi. Na častém jevu je to nejhorší možný stav:
  slepá ulička bez cesty ven z místa, kde se to děje.
- **Návrh** — kapitánství půjčovní lodi zakládat jako vazbu s
  `ZavodId`/`PlatiDo` stejně jako regatový klíč; podmínku „loď nesmí
  mít odpovědného“ u půjčovní lodi počítat jen z vazeb **bez** konce
  platnosti a z vazeb téže regaty.

### 2. Vracející se nájemce nedostane kapitána u stolu
- **Nález** — účet musí být nový: známá dvojice `(iss, sub)` vrátí
  `UzZnamy` (`KapitanUStolu.cs` ř. 76–77, text ř. 40–41).
- **Proč to vadí** — u půjčovny je běžné, že táž parta jede znovu
  (na jaře jednu regatu, na podzim další). Podruhé už účet má a u stolu
  jí kapitána nikdo dát nesmí. Miloš musí vysvětlovat „Můj účet“
  a správce ročníku — přesně to psaní a vysvětlování, které měřítko
  Milošovy rychlosti vylučuje.
- **Návrh** — u půjčovní lodi nechat pořadatele vybrat kapitána na
  regatu z osob přihlášky (kormidelník z `Ucast.KormidelnikId`), ať má
  účet, nebo ne; s účtem stačí potvrzení, bez účtu dnešní cesta
  s e-mailem.

### 3. Kapitán u stolu je pro jednu regatu zbytečně dlouhý
- **Nález** — dnešní sled pro loď bez kapitána: *Na místě* (klepnutí,
  překreslení, `hlavni` ř. 329–330) → teprve pak se v hlavním slotu
  objeví *Do appky* (ř. 598–608, další překreslení) → zkontrolovat nebo
  **napsat e-mail** (ř. 1136–1145) → *Založit a ukázat QR* → kapitán
  skenuje → doma potvrzuje e-mail a nastavuje heslo (ř. 1123–1126).
  Tři klepnutí, dvě načtení stránky, psaní e-mailu na telefonu, účet
  u poskytovatele identity. Posádce pak QR vydává až kapitán z appky.
- **Proč to vadí** — pro posádku, která loď jede jednou, zakládá trvalý
  účet a e-mailovou pozvánku, kterou nikdy nedokončí. Na Orlíku jsou
  přitom u prezence lidé, kteří na půjčovní lodi jedou poprvé — nejvíc
  dotazů, nejmíň času. Dojem z dnešní karty: tohle je nejdelší úkon,
  jaký prezence má.
- **Návrh** — u lodi se značkou nabídnout v hlavním slotu po *Na místě*
  místo *Do appky* tlačítko **QR na regatu** (hotový panel ř. 1164–1259,
  dnes schovaný ve dvou rozbalovačích). Kapitána na regatu s účtem jen
  pod rozbalovačem pro posádku, která o něj stojí.

### 4. QR na regatu je pro častý případ schované
- **Nález** — panel je uvnitř detailu řádku (`karta.tsx` ř. 773)
  a sám je další `<details>` (ř. 1239–1258). Cesta: rozbalit řádek →
  rozbalit *QR na regatu…* → *Ukázat QR na regatu*; každý další telefon
  *Další QR na regatu…* → *Ukázat další QR* (ř. 1230–1233).
- **Proč to vadí** — pro vlastní loď je to správně záloha (kapitán
  vydává sám). U půjčovní lodi nikdo jiný QR nevydá, takže záloha je
  jediná cesta a vede přes dva rozbalovače pro každý telefon. Při
  čtyřech telefonech posádky je to devět klepnutí.
- **Návrh** — značka „půjčovní loď“ přesune *QR na regatu* do hlavního
  slotu řádku (po *Na místě*); po vydání zůstane *Další QR* jedním
  klepnutím pod zvětšeným QR. Ostatní lodím se řádek nemění.

### 5. Značka nesmí znamenat volbu u stolu, a nesmí chybět
- **Nález** — návrh počítá, že značku nastaví správce předem. Co když
  půjčovní loď přijde k prezenci poprvé a značku nemá? Pak dostane cestu
  vlastní lodi (bod 3 výš) a první posádka se stane trvalým kapitánem —
  a zavře cestu všem dalším (bod 1).
- **Proč to vadí** — chybějící značka se pozná až na druhé regatě, kdy
  už je pozdě a oprava jde jen přes správce.
- **Návrh** — první *Do appky* u lodi, jejíž majitel není nikdo z
  přihlášky, ukáže pod formulářem jednu řádku *Půjčená loď? Kapitán jen
  na dnešek* (rozbalovač, ne volba v hlavní nabídce).

### 6. Přechod „ZÁVĚR říká výjimka“ vs. „půjčovní loď je častá“
- **Nález** — dočasný kapitán je výjimka pod rozbalovačem
  (`posadka-na-regatu/ZAVER.md` ř. 243–248). Půjčovní loď je podle
  Filipa častá (ZADANI ř. 8–10).
- **Proč to vadí** — kdyby se půjčovní loď řešila jako dočasný kapitán,
  častý případ by žil pod rozbalovačem; kdyby dostala volbu v hlavní
  nabídce, zamotá formulář všem.
- **Návrh** — závěr se nemění, jen se upřesní: o tom, co řádek nabídne,
  rozhoduje **značka lodi**, ne Miloš. Půjčovní loď má jiný hlavní
  úkon, vlastní loď dál ten dnešní. Volba nepřibude nikde.

## Co bych potřeboval vědět

- **5-jachting:** potřebuje posádka půjčovní lodi na regatě něco, co
  smí jen kapitán (role `Kapitan`), a co regatový klíč nedá? Pokud ne,
  kapitána na regatu u stolu vůbec není třeba zakládat (bod 3).
- **3-ux:** jak se půjčovní loď přihlásí na regatu z webu? Pozná
  formulář existující loď půjčovny podle jména a plachty, nebo vznikne
  druhá loď stejného jména a Miloš je bude u stolu slučovat?
- **9-rizika:** přežije vazba kapitána po regatě, když se kapitánství
  zakládá s `PlatiDo` — a kdo uklidí stávající trvalé vazby půjčovních
  lodí z letošní sezóny?
- **Filip:** zakládá se u stolu pro posádku půjčovní lodi účet vůbec,
  nebo jí stačí QR na regatu?
- **Náhradní loď** (bod 5 návrhu): za mě **jiný problém**. U stolu to
  není „kdo je kapitán“, ale „pod kterou lodí ta účast jede“ —
  posádka i kapitán jsou známí, mění se trup. Úkon je výměna lodi
  v účasti, ne kapitánství. Komu body, nechávám 5-jachting.

## Čeho se nedotýkám

- Bodování na loď (rozhodnuto Filipem).
- Jak se půjčovní loď pozná v listině, výsledcích a seriálu (2-design),
  jméno značky a texty tlačítek (4-jazyk).
- Práva, úklid vazeb a klíčů po regatě (9-rizika) — beru jen to, že
  slepá ulička u stolu je ergonomický následek.
- Obrazovky appky a tabule (AGENTS.md pravidla 7 a 8): nic z návrhů
  výš na ně nesahá.
- Rozměry na 390 pt jsem neměřil — hlavní slot nese jedno tlačítko jako
  dnes, takže se jen mění popisek; ověřit při maketě.

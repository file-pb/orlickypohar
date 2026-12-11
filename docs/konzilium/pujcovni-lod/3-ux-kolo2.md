# UX — kolo 2

## Kde ustupuju

**A — ustupuji 7-psychologovi k (b): žádný kapitán, jen úzké právo
v okně regaty.** V kole 1 jsem navrhl kapitána na regatu jako vazbu
s koncem (bod 1). K tomu sken QR přihlášeným účtem, aby stůl neodmítal
lidi, kteří už účet mají (bod 2). Varianta (b) řeší oba nálezy levněji:
- **Odmítnutí `UzZnamy` zmizí samo.** Žádný účet se nezakládá, takže
  není co odmítnout (`KapitanUStolu.cs` ř. 40–41, 76–77). Účet, který
  člověk už má, se k věci připojí tím, že QR načte přihlášený.
  `DrzitelUcetId` na to existuje (`KlicLodi.cs` ř. 56).
- **Na druhé regatě nic nezbude.** Žádná vazba tu nebude, takže není
  co nechat vypršet ani na co zapomenout v ~15 ručně opsaných kontrolách
  (9-rizika bod 1). Nepotřebujeme ani výjimku z pravidla posledního
  odpovědného (9-rizika bod 5).
- **Prázdný stav po regatě je pravdivý.** Bývalý kormidelník nemá v
  „Moje lodě“ nic, co by mu zmizelo. Můj bod 6 z kola 1 se tím zužuje
  na telefon s propadlým klíčem. Ten má hotovou větu z
  `posadka-na-regatu/ZAVER.md` ř. 302–305.

Co (b) potřebuje, aby to nebyla druhá cesta k témuž: **právo vydat další
QR na regatu má jen telefon kormidelníka a jen s účtem.** Přesně: má ho
klíč na regatu, jehož `DrzitelUcetId` patří kormidelníkovi té účasti,
a jen do `PlatiDo`. Telefon bez účtu klíč nevyrobí, to drží
`KliceSprava.cs` ř. 190–193. Kormidelník bez účtu proto nic nevydává
a další telefony dostanou QR od stolu (bod B).

**Můj bod 2 z kola 1 (QR „kapitán na tuhle regatu“) stahuji.** Ve (b)
nemá co udělit.

**B — ustupuji 1-ergonomii a 7-psychologovi: hlavní úkon je *QR na
regatu*.** „Kapitán na regatu“ ve (b) padá. Jeden úkon: na řádku lodi se
značkou stojí po *Na místě* v hlavním slotu **QR na regatu**, tam, kde
jinde je *Do appky* (`karta.tsx` ř. 601–609). Panel `QrNaRegatu`
(ř. 1164–1259) se vytáhne z obou rozbalovačů. **První QR je
kormidelníkovo.** Pruh pod ním to řekne a ten klíč ponese právo
z bodu A.

Klepnutí pořadatele pro posádku o třech telefonech:
- **kormidelník s účtem:** *Na místě* 1 + *QR na regatu* 1 = **2**.
  Další dva telefony vydá kormidelník z appky.
- **nikdo s účtem:** 2 + *Další QR* × 2 = **4**. Dnes je to podle
  1-ergonomie 9.

## Kde držím

**D — půjčovna nedostane vazbu `Majitel`, ani když bude mít účet.**
- *Bez účtu* (výchozí): stačí `Osoba` s celým názvem firmy v `Jmeno`
  a prázdným `Prijmeni`. Pole navíc netřeba. Výpis skládá
  `Jmeno + " " + Prijmeni` (`PrihlaskySprava.cs` ř. 840) a tvar
  „půjčovna {jméno}“ obstará značka lodi, ne osoba (souhlasím
  s 2-design a 4-jazykem).
- *S účtem jen pro čtení*: vazba **`Fanousek`**, role „jen sleduje“,
  už existuje (`VazbaKLodi.cs` ř. 17–18). Párování e-mailem dnes dá
  majiteli lodi roli `Majitel` (`Parovani.cs` ř. 75–89). Ta smí všechno
  jako kapitán: vydávat i odebírat klíče (`KliceSprava.cs` ř. 196–219)
  a přihlašovat loď na regaty. U lodi se značkou proto musí párování
  majitele dát `Fanousek`.
- **Protiargument** (5-jachting bod 4): stačí, že půjčovna účet mít
  nebude. **Nestačí.** Účet si založí kdokoli s e-mailem z přihlášky
  a párování proběhne samo.
- **Když se rozhodne proti mně**, má půjčovna s účtem plná práva lodi.
  Každá posádka pak jede pod cizím dohledem, který může odepnout její
  telefony uprostřed regaty.

**E — značku nastaví a sundá jen správce ročníku, se záznamem. Pořadatel
u stolu ne.** Nastavení značky odebere stálé klíče lodi (shoda 1), takže
je nevratné. Nevratný úkon nepatří do fronty u prezence.
- **První regata lodi bez značky:** u lodi, jejíž majitel není nikdo
  z přihlášky, nabídne *Do appky* pod formulářem řádku 1-ergonomie.
  Moje úprava: řádka nezakládá kapitána na dnešek, ale **otevře *QR na
  regatu*** a správci pošle upozornění „{loď} vypadá jako půjčovní“.
  Ve (b) nic trvalého nevznikne, a tak chybějící značka už nic nezavře.
- **Když se rozhodne proti mně** (smí pořadatel): pořadatel u stolu
  smaže cizí stálé klíče lodi, kterou nezná. Výsledkem je stejná
  slepá ulička, jen naopak.

## Kde jsme se shodli

- Shody 1–7 z `KOLO2.md` beru všechny bez výhrady.
- **C** je spor o řádek seriálu. Nechávám ho 2-design, 5-jachtingu
  a 7-psychologovi. Z UX jedna podmínka: kdo jel, musí být **nejvýš
  o jedno klepnutí** od řádku lodi. Kormidelník je dnes v buňce zastávky
  (5-jachting bod 3), a ta podmínka tím je splněná.
- **F** kartu přihlášek nerozbije. Kormidelník se tam nevybírá ze
  seznamu, píše se jako text a dělí se na jméno a příjmení
  (`PrihlaskySprava.cs` ř. 527–541). Oprava změní jen to, co se pod
  textem založí. Rozhraní se nemění. Daň za opravu: tentýž člověk bez účtu
  bude mít víc `Osoba`. Na veřejném webu to nevadí, protože stránka osoby
  neexistuje (`web/app` žádnou cestu osoby nemá). Řadit opravu před
  značku podporuji.

## Nové, co vylezlo z cizích posudků

**1. Nájemce, který napíše jméno lodi jinak, založí druhou loď a body se
rozdělí.** Odpověď na otázky 1-ergonomie a 5-jachtingu.
`PrihlaskaNoveLodiAsync` hledá loď podle **přesné shody názvu**
(`PrihlaskySprava.cs` ř. 703). Jakýkoli překlep, například „Racek“ místo
„Racek II“ nebo jiná velikost písmen, založí nový `Lod`. Majitelem bude
nájemce z formuláře (ř. 717–730) a loď dostane vlastní přihlášku do
ročníku. U lodi, kde jdou body na loď, je to tichá chyba: body jedné lodi
leží na dvou řádcích seriálu. **Návrh:** veřejná přihláška na regatu nabídne
lodě se značkou jako **výběr** („Jedu na lodi z půjčovny: …“), ne jako
volné pole. Pořadatel u stolu uvidí upozornění, když nová loď nese plachtu
lodi se značkou.

**2. Bez kormidelníka, který má účet, nemá pravidlo „pravdu má kapitán“
(2b) u půjčovní lodi kotvu.** Telefon kormidelníka se dnes pozná jen podle
`DrzitelUcetId == kormidelník` (`ZavodnikSprava.cs` ř. 250–252), a to
jen když má kormidelník účet. Ve (b) proto pravidlo 2b u půjčovní lodi
stojí na tom, že **první QR od stolu je kormidelníkovo** (bod B). Klíč to
musí nést i bez účtu, jinak při sporu dvou telefonů nemá kdo vyhrát.

**3. Kormidelník přihlášky z účtu se doplní majitelem lodi.**
`osoba = …UserId == uzivatelId ?? lod.Majitel` (`PrihlaskySprava.cs`
ř. 520). Když se na regatu přihlásí z účtu člověk, který nemá `Osobu`, a
kormidelníka nevyplní, stane se kormidelníkem **půjčovna**. Ve výsledcích
regaty pak jede firma. U lodi se značkou musí být kormidelník povinný.

## Podmínka

1. **(b) bez vazby a bez `Majitel` pro půjčovnu.** Žádná cesta nesmí
   u lodi se značkou založit `VazbaKLodi` s rolí, která vydává nebo
   odebírá klíče: ani stůl, ani párování majitele, ani párování
   kormidelníka. Jinak se vrátí slepá ulička z kola 1, bod 1.
2. **Přihláška na regatu vybírá loď se značkou ze seznamu** (nový bod 1).
   Bez toho se body tiše rozdělí dřív, než kdokoli značku uvidí.

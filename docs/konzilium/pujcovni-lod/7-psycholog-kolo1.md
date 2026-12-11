# psycholog — kolo 1

Tři lidé, tři různé důvěry. **Posádka, která loď jede jednou**, má nejnižší
toleranci k chybě: první zádrhel u stolu nebo v appce je pro ni zároveň
poslední zkušenost. **Majitel půjčovny** chce vědět, kdo má jeho loď, a jistotu,
že včerejší posádka už k ní nemá klíč, a nechce kvůli tomu nic spravovat.
**Pořadatel u prezence** potřebuje, aby úkon u téhle lodi byl stejně rychlý jako
u každé jiné. Posuzuji, jestli obrazovka slíbí to, co model doopravdy dodá.

## Co je dobře

1. **Body na loď uzavírají spor dřív, než vznikne.** Bez pravidla by se u stolu
   vyjednávalo, „čí“ jsou body z půjčené lodi. Takové vyjednávání pořadatele
   staví do role soudce mezi dvěma stranami, které obě něco chtějí.
2. **Značku nastaví správce jednou.** Miloš u stolu nemusí poznávat, že je loď
   půjčená. Rozpoznání je zátěž, kterou nese správce v klidu, ne pořadatel ve
   frontě.
3. **Výsledky regaty nesou kormidelníka té regaty** (`Ucast.KormidelnikId`).
   Posádka, která jede jednou, dostane uznání tam, kde ho hledá. Její jméno je
   u jejího výsledku, ne rozpuštěné v názvu firmy.
4. **Klíč na regatu umí říct pravdu o čase.** Pruh u QR od stolu hlásí „pro
   1 telefon · do …“ (`karta.tsx`, `QrNaRegatu`) a server klíč sám ukončí
   (`KliceSprava.cs` ř. 131, `KonecKliceNaRegatu`). Co obrazovka slíbí, to se
   stane. Na tom se dá postavit důvěra obou stran.
5. **„Předchozí posádka k lodi nemá přístup“ je správný cíl.** Na tom jediném
   slibu stojí ochota půjčovny loď do systému vůbec dát.

## Co je špatně

**1. Slib „kapitán po regatě sám vyprší“ model nedodá. Už u druhé regaty to
zavře dveře další posádce.**
- **Nález** — *Kapitán u stolu* zakládá trvalou `VazbaKLodi` s rolí `Kapitan`
  (`KapitanUStolu.cs` ř. 104–114). Vazba konec platnosti nemá (rámec bod 3).
  Po první regatě má půjčovní loď kapitána navždy. Na druhé regatě karta
  prezence tlačítko *Do appky* vůbec nenabídne (`karta.tsx` ř. 279–280,
  `bezKapitana`). API by stejně odpovědělo `MaKapitana`: „Loď už kapitána má.
  Změnit ho smí jen správce ročníku.“ (`KapitanUStolu.cs` ř. 49–50, 84–86)
- **Proč to vadí** — Scénář: druhá regata sezóny, nová posádka stojí u stolu,
  Miloš hledá tlačítko, které minule měl, a ono tam není. Správce ročníku u stolu
  nestojí. Posádka odjede bez appky, tedy bez upozornění na start a bez trasy.
  Předchozí kapitán mezitím v appce dál vidí „svou“ loď i její den
  (`ZavodnikSprava.cs` ř. 228–252 bere kapitána z vazby) a může k ní vydávat
  klíče (`KliceSprava.cs` ř. 199). Slib selže přesně ve chvíli, kdy se z výjimky
  stane rutina, a selže na obou stranách najednou: nová posádka se nedostane
  dovnitř, stará se nedostane ven.
- **Návrh** — U půjčovní lodi kapitánství nevzniká. Kormidelník účasti na regatě
  dostane **na dobu okna regaty** jediné právo: vydávat klíče na regatu své
  posádce. Je to stejně úzké jako nové právo pořadatele z
  `posadka-na-regatu/ZAVER.md` bod 2. Po okně nezbude nic, co by se muselo
  „odebrat“, a další posádka začíná doopravdy načisto.

**2. Účet je pro posádku, která jede jednou, závazek, o který nežádala. Kdo se
vrací, dopadne hůř než nováček.**
- **Nález** — *Do appky* vždycky založí účet: e-mail, potvrzovací odkaz a heslo
  přes „Zapomenuté heslo“ (`karta.tsx`, `DoAppky`, text pod QR). Kdo už účet má,
  třeba z loňské půjčky nebo jako člen jiné posádky, je odmítnut hláškou
  `UzZnamy` (`KapitanUStolu.cs` ř. 46–47): „kapitánem ho udělá správce ročníku“.
- **Proč to vadí** — Za jedno odpoledne na vodě přijde člověku e-mail od systému,
  který příště nepoužije, a účet, který po regatě nic neukáže. To je pocit
  byrokracie, ne služby. Stálý zákazník půjčovny, tedy přesně ten, koho chce
  pohár udržet, dostane u stolu „u nás už jste, nejde to“. **Trest za věrnost**
  je nejrychlejší cesta, jak ztratit důvěru. (Dojem z obecné zkušenosti
  s registracemi, neměřeno na Orlíku.)
- **Návrh** — Výchozí cesta u půjčovní lodi je **QR na regatu bez účtu**
  (`QrNaRegatu`, už existuje). Kdo účet má, uplatní QR přihlášený a klíč se mu
  přiřadí (`DrzitelUcetId`). Odmítnutí `UzZnamy` u půjčovní lodi nenastane,
  protože se žádný účet nezakládá.

**3. Na řádku půjčovní lodi je potřebná věc schovaná v rozbalovači.**
- **Nález** — *QR na regatu od stolu* je záměrně v rozbalovači, „ať se řádek
  nezmění“ (`karta.tsx`, komentář nad `QrNaRegatu`). Závěr posádky na regatu
  dává výjimky pod rozbalovač kvůli Milošově rychlosti.
- **Proč to vadí** — U půjčovní lodi to výjimka není, je to normální stav té
  lodi. Rozbalovač u stolu znamená „zapomenu“. Zapomenutý QR vidí posádka až na
  vodě, kdy se nedá nic opravit, a to u lidí, kteří druhou šanci nedají.
  Milošova rychlost se neměří počtem prvků na řádku, ale tím, jestli úkon
  proběhne napoprvé.
- **Návrh** — Na řádku se značkou půjčovní lodi stojí **QR na regatu přímo na
  místě, kde jinde je *Do appky***. Ostatní řádky se nemění. Odpověď na rámec
  bod 6: četnost závěr nemění, mění jen to, **kterému řádku** se věc ukáže.
  Pořád platí, že výjimka se ukazuje jen tam, kde se jí to týká.

**4. Stálý klíč předchozí posádky pošle trasu pod novou posádkou.**
- **Nález** — Kapitán z bodu 1 smí vydávat **stálé** klíče (`KliceSprava.cs`
  ř. 182–199). Stálý klíč platí trvale (`KlicLodi.cs`, „Platí k lodi trvale“).
  Zbytkové riziko z `posadka-na-regatu/ZAVER.md` bod 8 tu nastává **pravidelně**,
  ne výjimečně: telefon loňského člena posádky, který je na regatě na jiné lodi,
  posílá polohu za půjčovní loď.
- **Proč to vadí** — Nová posádka vidí, že „její“ loď skáče po mapě, a podezírá
  systém nebo cizí lidi. Starý člen posádky dostane větu „Dnes posíláš za X“ za
  loď, kterou už dávno vrátil, a cítí se jako viník něčeho, o čem nevěděl.
  Zahanbeni jsou oba, přestože nikdo nic neprovedl.
- **Návrh** — K lodi se značkou půjčovní server **vydá jen klíč na regatu**,
  stálý ne. Při nastavení značky se stávající stálé klíče odepnou. Technickou
  stránku nechávám 9-rizika.

**5. Majitel půjčovny si musí vybrat mezi přehledem a hladkou prezencí.**
- **Nález** — Kdo má k lodi vazbu `Majitel`, zavírá cestu u stolu
  (`KapitanUStolu.cs` ř. 84–85, rámec bod 4).
- **Proč to vadí** — Půjčovna, která chce vidět, kdo má její loď na vodě, si
  založí účet, a tím každé příští posádce zablokuje vstup. Za zájem o vlastní loď
  by ji systém trestal. Půjčovna to nepozná, pozná to až Miloš.
- **Návrh** — U půjčovní lodi majitel s účtem cestu posádky nezavírá a v appce
  i na webu vidí jen čtením, kdo loď na které regatě kormidloval. Tedy totéž, co
  je veřejně ve výsledcích, jen pohromadě u jeho lodi.

**6. Řádek seriálu bez jmen slibuje tým, který neexistuje.**
- **Nález** — V seriálu se ukazuje loď s majitelem (`PLAN.md`, *Doménový model*).
  U půjčovní lodi by tedy stálo „Charlotte · Půjčovna X“ a body. Sešit rozhodčího
  (`data/2026-poradi-rozhodci.json`) vede jen jméno lodi a body, bez osob.
  Precedent pro zobrazení osob v něm není, je to tedy volba obrazovky.
- **Proč to vadí** — Ostatní posádky čtou řádek seriálu jako výkon týmu. „Porazila
  nás firma“ je pocit nespravedlnosti, který se nedá vyvrátit, když obrazovka
  neřekne, co ten řádek znamená. A posádka, která na lodi jednou vyhrála, se ve
  výsledcích seriálu nenajde. Model bodování neotevírám, jde jen o to, co řádek
  tvrdí.
- **Návrh** — Pod řádkem půjčovní lodi tlumeně **kormidelníci po zastávkách**,
  převzatí z výsledků regaty, kde už veřejně jsou. K tomu značka *půjčovní*.
  Řádek pak poctivě říká „tohle je loď“, každá posádka má jméno u svého výsledku
  a nikdo si nedomýšlí tým. Vzhled nechávám 2-design.

**7. Náhradní loď je jiný problém, ne tentýž.**
- **Nález** — U půjčovní lodi se střídají posádky na jedné lodi. U náhradní lodi
  je to naopak, jedna posádka jede na jiné lodi. Podle rozhodnutí „body na loď“
  půjdou body té regaty půjčené lodi a vlastní loď posádky dostane neúčast.
- **Proč to vadí** — Posádka se svou lodí žije celou sezónu. Neúčast kvůli
  opravě, kterou nezavinila, prožije jako trest za smůlu. Takový pocit odvádí
  lidi od seriálu silněji než prohraná rozjížďka. (Dojem, podložený jen tím, jak
  se seriál prožívá jako celoroční příběh lodi.)
- **Návrh** — Řešit to zvlášť a samostatným rozhodnutím Filipa. Nemíchat to se
  značkou půjčovní lodi, protože by se tím zamlžil slib z bodu 1.

## Co bych potřeboval vědět

- **Filip:** Kolik půjčovních lodí jede v ročníku a jezdí někdo z půjčovny na
  regatu osobně? Na tom závisí, jestli bod 5 řeší skutečného člověka.
- **9-rizika:** Drží právo kormidelníka na dobu okna regaty (bod 1) bez díry?
  A jde stálé klíče při nastavení značky odepnout tak, aby se to telefonu dalo
  říct větou, ne tichem?
- **1-ergonomie:** QR na regatu je „pro 1 telefon“. Posádka o třech telefonech
  znamená tři QR u stolu, pokud kormidelník nevydá zbytek sám. Kolik to stojí
  Miloše?
- **5-jachting:** Připouští zvyk nebo předpis ČSJ u náhradní lodi převod
  výsledku na vlastní loď posádky? Bez toho bod 7 nemá oporu.
- **2-design:** Unese řádek seriálu na 390 pt jména kormidelníků po zastávkách,
  aniž by se rozpadl?

## Čeho se nedotýkám

- Model bodování (rozhodl Filip).
- Technický tvar klíčů, vazeb a odepnutí (9-rizika). Zde jen důsledek pro důvěru.
- Názvosloví značky a texty u prezence (4-jazyk). Výrazy výše jsou pracovní.
- Vzhled značky a řádku seriálu (2-design) a počet kroků u stolu (1-ergonomie).
- Jak se půjčené lodě vedou ve výsledcích podle ČSJ (5-jachting).

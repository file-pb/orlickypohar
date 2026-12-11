# psycholog — kolo 2

## Kde ustupuju

**A. Varianta (a), kapitán na regatu jako vazba s koncem. Ustupuji 9-rizika,
3-ux a 1-ergonomie.** V kole 1 jsem chtěl jen úzké právo kormidelníka, protože
po regatě by pak nezbylo nic k odebrání. Z hlediska důvěry je to totéž, co
nabízí (a), pokud (a) platí na serveru všude. Pro (a) mluví tři věci, které
moje varianta nemá:
- ZPJ 46 chce odpovědnou osobu (5-jachting, bod 1 Co je dobře) a člověk, který
  loď na den převezme, se za kapitána sám považuje. Slovo na obrazovce se
  potká s tím, jak se vnímá.
- Rozhodnutí 2b („pravdu má kapitán“) potřebuje vědět, který telefon je
  kapitánův. Vazba s `DrzitelUcetId` to umí, holé právo vydávat klíče ne.
- Úzké právo „kormidelníka“ by u kormidelníka bez účtu nemělo na koho
  ukázat. Dát ho držiteli klíče zakazuje `posadka-na-regatu/ZAVER.md` bod 2
  („držitel klíče bez účtu ho nevydá“).

Ustupuji jen pod podmínkou níž (jeden predikát platnosti). Bez ní (a) vyrobí
přesně to, čeho jsem se v kole 1 bál: jedno zapomenuté místo, kde bývalý
kapitán pořád smí. 9-rizika těch míst napočítal nejméně 15.

**C. Řádek seriálu: kormidelníci po zastávkách tam být nemusí. Ustupuji
2-design, 5-jachting a 9-rizika.** Moje výtka z kola 1 měla dvě části. Ta
první, že řádek „slibuje tým“, padá, když druhá řádka slovem řekne, že jde
o půjčovní loď (shoda 5). Čtenář pak řádek nečte jako výkon party, ale jako
výsledek lodi, a právě to rozhodl Filip. Druhá část, že vítězná posádka se
nenajde, padá, protože hlavička zastávky vede rovnou do výsledků regaty
s kormidelníkem (`poradi/page.tsx` ř. 144–147, podle 2-design). Jedno
klepnutí je pro člověka, který hledá sám sebe, dost. Měření 2-design na 390 pt
tím pro mě přestává rozhodovat. Trvám jen na tom, aby štítek byl **slovo**
a stál v druhé řádce **vždy**, nejen když se vejde.

## Kde držím

**B. Na řádku půjčovní lodi je jeden úkon: *QR na regatu*. Účet se u stolu
nezakládá.** Navrhuji to jinak než 1-ergonomie i 3-ux, protože jejich návrhy
skládám do jednoho QR:
- Pořadatel klepne na *QR na regatu* a appka ho načte. Je-li v appce
  přihlášený účet, vznikne mu tím **kapitán na regatu**, tedy vazba s koncem
  podle bodu A, a k tomu klíč na regatu. Bez přihlášení dostane telefon jen
  klíč na regatu. Úkon je v obou případech stejný a pořadatel nic nevolí.
- Nezakládá se účet, nechodí e-mail a nikdo nenastavuje heslo. Odpadá
  i odmítnutí `UzZnamy`, které v kole 1 našli 1, 3 i já. Stálý zákazník
  půjčovny je teď na tom lépe než nováček, ne hůř.
- Klepnutí pro posádku o třech telefonech: *Na místě* 1, *QR na regatu* 1,
  *Další QR* 2, celkem **4** (dnes podle 1-ergonomie 9). Má-li kapitán účet,
  stačí u stolu 2 klepnutí a zbylé QR vydá kapitán sám z appky.
- Dnešní *Do appky*, tedy zakládání účtu, z řádku půjčovní lodi zmizí úplně,
  nezůstane ani pod rozbalovačem. Zakládá totiž trvalý účet, který po regatě
  nic neukáže, a pro člověka, který jede jednou, je to byrokracie, ne služba.

**Co když se rozhodne proti mně** (hlavní úkon „Kapitán na regatu“ se
zakládáním účtu): posádka bez účtu odjede s e-mailovou pozvánkou, kterou
nedokončí (1-ergonomie bod 3), a u každého telefonu dalšího člena čeká, až
kapitán dokončí registraci. To je přesně ta zkušenost, po které appku na
příští půjčovní lodi nikdo neinstaluje. Bezpečnost sjednoceného QR posoudí
9-rizika. Účet, který QR načte, je ten, kterému pořadatel QR ukázal, takže jde
o tutéž delegovanou důvěru jako u klíče (`KlicLodi.cs`, „Je to delegovaná
důvěra“). Cizí `sub` pořadatel nezadává (3-ux bod 2).

**D. Čím je půjčovna, rozhodnuto podmíněně:**
- **Bez účtu.** `Osoba` s názvem firmy a bez účtu (5-jachting bod 4). Pole
  navíc nepotřebuje. O tom, jak se půjčovna ukáže, rozhoduje značka lodi:
  u lodi se značkou se majitel vykreslí jako *půjčovna {jméno}* (4-jazyk,
  shoda 7), takže se firma netváří jako člověk.
- **S účtem jen pro čtení.** Půjčovna uvidí svou loď, kdo ji na které regatě
  kormidloval a výsledky. Všechno je to veřejné, jen pohromadě. Na regatě
  nemá práva kapitána a cestu u stolu nezavírá (shoda 2). Důvod: majitel chce
  vědět, kde jeho loď je, ne do ní mluvit cizí posádce (3-ux bod 7).
  Pravomoc, kterou nevyužije, jí jen přidělá výčitky, že ji měl použít.

## Kde jsme se shodli

Shody 1–7 z `KOLO2.md` beru beze změny. K bodu A dodávám, že shoda 1 (jen klíč
na regatu) a varianta (a) spolu sedí: kapitán na regatu vydává posádce jen
klíče na regatu (3-ux bod 4).

**G (přizván). Věta „s koncem regaty u ní tvoje role skončila“ zní odmítavě,
ale ne kvůli slovům, kvůli načasování.** Konec, který člověk předem neslyšel,
působí jako vyhazov. Konec, o kterém věděl, jen potvrdí, co čekal. Zbytek je
v podmínce 2. Úprava věty: důvod dát na loď, ne na člověka, a přidat cestu
zpátky.

> *Na Izolepě jsi jel jako kapitán lodi Ťuk. Ťuk je půjčovní loď, kapitána
> má na každou regatu nového. Tvoje výsledky zůstávají. Pojedeš ji znovu?
> Kapitánem tě udělá pořadatel u prezence.*

Bez „role skončila“: to je jazyk úřadu, který člověku něco bere. Poslední
věta říká stálému zákazníkovi, že dveře jsou otevřené.

## Nové, co vylezlo z cizích posudků

- **Bývalý kapitán zablokuje další posádku a neví o tom** (9-rizika bod 1:
  přihlásí loď na srpnovou regatu, Dvořák dostane „Loď už je na regatu
  přihlášená“). Z hlediska důvěry je to nejhorší scénář v celé sadě: viníka
  uvidí nová posádka v půjčovně nebo v pořadateli, ne v systému, a ten, kdo
  blokuje, je nevinný. Kód nepřináší nic nového, ale podle mě je to nejlepší
  zkouška pro predikát z podmínky 1: přihlásit loď po `PlatiDo` nesmí projít.

## Podmínka

1. **Jeden predikát platnosti vazby před první funkcí pro půjčovní loď**
   (9-rizika bod 1). K tomu test pro každé právo, které má kapitán: po
   `PlatiDo` přihlásit, vydat klíč, číst posádku i přihlásit do dalšího
   ročníku neprojde. Slib „předchozí posádka k lodi nemá přístup“ je jádro
   důvěry půjčovny. Selže-li potichu na jednom místě, je pryč celý.
2. **Konec role zazní předem a po konci nezmizí potichu.** Na pruhu QR a v appce
   při vzniku: *„Kapitánem lodi Ťuk jsi do konce regaty Izolepa.“* Po konci
   zůstane v appce a v *Můj účet* řádek s větou z bodu G a odkazem na výsledky
   (3-ux bod 6). Tichý zánik vede k opakovanému párování, nebo k telefonu
   pořadateli.

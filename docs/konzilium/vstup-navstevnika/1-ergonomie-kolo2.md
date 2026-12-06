# Ergonomie ovládání — kolo 2

Změřeno znovu 7. 12. 2026 na produkci, `/verze` = `a5de9cbc`, 390 × 844 pt.
Varianty jsem zkoušel **jen vložením do DOM v prohlížeči**, nic se neodeslalo.
Svislé polohy jsou v okně při `scrollY = 0`.

**Spor C, přihlašovací stránka, změřeno:** *Přihlásit se* 384–429, poznámka
o heslu 470–539, blok `.bez-uctu` 563–813, **tlačítko *Přihlásit loď
a založit účet* 768–813**. Lišta partnerů (`fixed`) začíná na 780, takže
**z tlačítka je vidět 12 pt ze 45**. Můj odhad z kola 1 (763–808) seděl
na 5 pt.

## Kde ustupuju

- **C, úvod: jedno tlačítko místo řádku cest, komu: 2-design.** Hero je
  vysoký pevně 200 pt (169–369) a vložený obsah roste nahoru přes fotku.
  Pořadí zůstává na y 409. Změřil jsem tři varianty pod *Další: Jarní vítr*:
  jedna cesta zabere 305–349 (44 pt), dvě 261–349 (88 pt, vedle sebe se
  nevejdou: 169 + 245 pt > 350) a tři 217–349 (132 pt, tedy dvě třetiny
  fotky). Řádek *Chci fandit* nic neušetří, protože fanouškův cíl je
  na obrazovce s cenou 0 (pořadí y 409, kalendář y 671). *Mám kód* na úvodu
  taky nic neušetří: posádka z QR přistane rovnou na `/pripojeni` a úvod
  nevidí. Zůstane tedy **jedna cesta**, obrys podle 2-design. Ergonomicky
  stačí, že má 44 pt a leží nad y 400.
- **C, celoročně proti „jen v době přihlášek", komu: 2, 5, 8.** Ustupuju
  s jednou úpravou. Tlačítko ať svítí podle **stavu ročníku** (přijímá
  přihlášky), ne podle data v kalendáři. Dnes `/serie/2027/prihlaska`
  přihlášky přijímá a přijímal by je i nováček v červnu. Kdyby se tlačítko
  řídilo měsícem, spadla by mu cena z 1 zpátky na 3 klepnutí, přestože
  formulář je otevřený.

## Kde držím

**A. Platný kód zakládá účet: držím, ale cestu rozděluje kapitán, ne posádka.**
- Protiargument 5-jachting: přibraný účet nepotřebuje a QR má vést na
  pozvánku telefonu. Souhlasím, že přibraný účet nemá dostat. Jenže pozvánka
  telefonu jde **do appky**, a appka je jen pro Android a jen pro pozvané
  testery (8-pr bod 6, `/appka`). Pro majitele iPhonu tahle cesta dnes
  neexistuje; pro majitele Androidu stojí instalaci z Obchodu Play navíc.
- Rozdělení už rozhodl závěr *vstup-kapitana*, bod 8: kapitán klepne buď
  **„Bude loď vidět u sebe"** (kód), nebo **„Jen poveze telefon"**
  (pozvánka). Rozhoduje ten, kdo ví, kdo je stálý a kdo přibraný, a každý
  QR pak dělá jedinou věc. Posádka na první obrazovce nevolí nic.
- **QR z papíru u prezence je kód**, tedy cesta 2 z `PLAN.md`, *Jak se
  z přihlášení stane…*. Otevře `/pripojeni` s předvyplněným kódem
  a nepřihlášenému pod ním čtyři pole (jméno, příjmení, e-mail, heslo; bez
  druhého hesla) a jedno tlačítko. **Cena: 1 obrazovka, 1 odeslání.** Pole
  mají po 86 pt jako na přihlášce lodi (měřeno), takže formulář vyjde
  ~430 pt a tlačítko se vejde nad lištu.
- Pro 7-psycholog k 15 minutám: při čtyřech polích a správci hesel trvá
  vyplnění desítky vteřin (dojem, neměřeno). Ve hře je ale **jen tehdy**,
  když kód uplatní tentýž požadavek a ověřovací mail přijde až potom
  (viz podmínka).
- Když se rozhodne proti mně a QR povede jen na pozvánku telefonu: posádka
  s iPhonem nemá žádnou cestu a stálé jádro zůstane ve slepé uličce
  z kola 1 (bod 1).

**C. Přihlašovací stránka: řádek nad formulářem. Držím a beru k tomu pořadí
od 2-design.**
- Varianta 2-design, blok `.bez-uctu` nad poznámkou o heslu, změřená
  vložením: tlačítko 675–719, tedy **61 pt nad lištou** při 844. V reálném
  Safari je ale okno o 80–180 pt nižší podle stavu jeho lišt (odhad podle
  mobilního Safari, neměřeno) a tlačítko pod lištou zmizí znovu.
- Moje varianta, odkazový řádek 44 pt pod `h1`: řádek 201–245, *Přihlásit
  se* se posune na 449–494. **V prvním okně je v obou velikostech.**
  Řádek je odkaz, ne tlačítko, takže námitka 2-design platí: plné *Přihlásit
  se* zůstane nejtěžší.
- **Návrh na shodu:** řádek nad formulářem nese dvě cesty (*fandit* ·
  *přihlásit loď*). Vysvětlující blok zůstane pod formulářem, přesunutý
  **nad** poznámku o heslu, jak chce 2-design. Totéž cíl dvakrát na jedné
  stránce nevadí, když první výskyt je klepací a druhý vysvětluje.
- Když se rozhodne jen pro variantu 2-design: na 390 × 844 projde, v Safari
  s lištami ne. Kdo přišel bez účtu, uvidí zase jen formulář.

**C. Kolik identit: nejvýš dvě v obecném rozcestníku.** Třetí (posádka)
ukázat jen **podle `?kam=`**: kdo přišel z `/pripojeni`, uvidí nahoře větu
pro sebe (7-psycholog bod 2) místo třetí volby pro všechny. Hosta (5, bod 4)
dávám k přihlášce na regatu, ne na úvod ani na přihlášení. Každá další
volba v řádku je další čtení pro všechny, kteří ji nepotřebují.

**F. Lišty na formulářích: držím. Pokud 8-pr odmítne, pak jinak.** Nové
měření ukazuje, co přesně lišta zakrývá: na přihlášení **33 ze 45 pt
jediného tlačítka pro člověka bez účtu**. Když slib partnerům vyžaduje,
aby byli vidět, ať na třech formulářích lišta **není `fixed`** a stojí
na konci stránky. Partneři zůstanou vidět, jen pole a tlačítka nebudou
zakrývat.

## Kde jsme se shodli

- **G1** potvrzuji, s upřesněním: z úvodu (kde není `kam`) vede přihlášení
  na *Moje lodě*, má-li účet loď; na správu, má-li roli ve správě; jinak
  zpátky na úvod. Vracející se kapitán zaplatí 2 klepnutí místo 4.
- **G2** potvrzuji. Odpověď pro 2-design: tlačítko v hero je **ušetření**
  (z 3 klepnutí na 1, odpadne hledání pod *Fandím*), ne zdvojení. Položka
  v ⋮ zůstane, protože ⋮ je na každé stránce a hero jen na úvodu.
- **G3, G4, G6, G9** bez námitky. U G9 navíc: 429 jsem v kole 1 dostal
  po zhruba pěti načteních za minutu. Kdo opakovaně klepne na rozbitou
  cestu (posádka, bod 1), dojde k 429 nejdřív.
- Pro 3-ux: rozcestník pod hero vyjde bez posunu ve všech třech variantách
  (nejníž y 349). Rozhodla tedy plocha fotky, ne posun.

## Nové, co vylezlo z cizích posudků

- **Pozvánka telefonu stojí na appce, kterou polovina posádky nemá**
  (5-jachting bod 3 proti 8-pr bodu 6). Žádný z nich to nedal dohromady.
  Dokud appka není pro iPhone, není „QR → pozvánka telefonu" cesta pro
  přibraného, ale jen pro přibraného s Androidem a s pozvánkou testera.
- **Hero roste nahoru, ne dolů** (měřeno výš). Každý řádek navíc v hero
  nestojí posun, ale plochu fotky. Spor mezi jednou a třemi cestami je
  proto spor o fotku (2-design, 8-pr), ne o klepnutí.

## Podmínka

1. **Účet posádky s kódem: připojení v témže odeslání, ověřovací mail až
   potom a nesmí ho blokovat.** Kdyby připojení čekalo na klepnutí v mailu,
   15 minut kódu se nevejde a cesta má cenu přepnutí do pošty a zpět,
   tedy přesně to, před čím varuje 7-psycholog.
2. **Rozcestník na přihlášení se staví až s ověřením v okně o 664 pt výšky**
   (Safari s lištami), ne jen v 844. Dnešní záplata prošla v hlavě, ale
   neprošla na telefonu.

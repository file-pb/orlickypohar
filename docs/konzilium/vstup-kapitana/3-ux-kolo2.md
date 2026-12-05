# UX (toky po rolích) — kolo 2

## Kde ustupuju
- **D — vrácená přihláška.** Stahuji návrh *Vrátit* schovat a jsem pro opravu
  (1, 5, 7): bez ní S9 nejde projít. Než bude, platí pravdivá věta 4-jazyka.
  **Co kapitán v opravě smí:**
  loď, která nikdy nejela, celou (i název a plachtu); loď s historií jen
  kategorii, typ a poznámku, název a plachtu mění rozhodčí (5-jachting 4).
  Odesláním přejde zpět mezi čekající; ten přechod dnes chybí
  (`PrihlaskyRocniku.cs:54`).
- **B (2) — staré vazby.** Moje „prodávající spadne na posádku“ stahuji ve
  prospěch 9-rizik: cizí vazby Majitel a Kapitán se zruší **samy** a klíče se
  zneplatní. Proti 5-jachting 11 („nabídnout“): to je pro rozhodčího další
  rozhodnutí, a kdyby nabídku přehlédl, mohli by loď dál přihlašovat lidé
  prodávajícího (`PrihlaskySprava.cs:412–414`). Posádka zůstane a nový majitel
  ji uvidí s poznámkou *„z doby předchozího majitele“*.

## Kde držím
- **A — jedna stránka *Moje lodě*, ne „Moje přihlášky“.** Stav patří lodi
  a druhá stránka by přidala pojem i místo, kde hledat. Kostra podle úkolů,
  shora dolů:
  1. **Co teď**, jen když má kapitán něco udělat. Jedna věta a jedno tlačítko,
     např. *„Rozhodčí ti vrátil Modrou Lagunu: chybí typ. [Opravit]“* nebo
     *„Modrá Laguna je v poháru. [Přihlásit na Jarní vítr 14. 6.]“*.
  2. **Karta lodi.** Řádek *Pohár 2027* má štítek v paletě 2-designu, větu,
     datum a kdo rozhoduje: *„Čeká na rozhodčího od 5. 12. Nic nemusíš.“*
     Řádek nejbližší regaty říká *čeká na zapsání* / *ve startovní listině*.
     Převzetí je na kartě hned od žádosti: *„předání na tebe čeká na
     rozhodčího“*. *Moje žádosti* zůstanou jen pro žádosti posádky o cizí lodě.
  3. **Kdo se mnou jezdí:** jeden seznam lidí i telefonů. U člověka role
     a *appka · poloha naposledy …*. Jedno tlačítko *Přidat člověka* a za ním
     jedna otázka: *má vlastní účet* (kód) / *jen telefon na palubě*
     (pozvánka). Zmizí dvojice *Vystavit kód* / *pozvánku*.
  4. **Výjimky** (odebrat, vypnout sledování) až u člověka v *Další…*.

  Slova z modelu (*nárok, vazba, klíč*) na stránku nepatří.
- **C — jeden úkon *Předat a schválit*.** Plné tlačítko mimo `.stavy`
  (2-design). Druhé klepnutí ukáže větu následku s kategorií uvnitř:
  *„Modrá Laguna přejde na Jana Nováka (e-mail nepotvrzený, tel. …) a pojede
  pohár 2027 v [Nad7m▾]. Petr Svoboda (tel. …) k ní ztratí přístup, jeho
  telefony přestanou posílat polohu.“* Kontakt prodávajícího bere z
  `KontaktOsoby` (9-rizika 2).
  *Zamítnout převzetí* chce důvod a zamítne i přihlášku vzniklou jen kvůli
  němu; *Vrátit předání* v historii smí jen rozhodčí. **Kdo smí:** S4 (majitel bez účtu) rozhodčí i pořadatel celého ročníku,
    s vyšší mocí rozhodčího (9-rizika 4). S5 (majitel s účtem) **jen
    rozhodčí**. Převzetí se počítá do *Co teď*.
- **B (1) — lhůtu ani souhlas prodávajícího do systému nedávat.** Pojistky
  jsou tři: rozhodčí vidí telefon prodávajícího, u tlačítka stojí věta
  následku a předání jde vrátit. Prodávající to uvidí v Moje lodě, po poště
  i v e-mailu. Lhůta by kupce nechala čekat na člověka, kterému je to jedno.
  **Podmíněně:** trvá-li Filip na souhlasu, smí rozhodčí předat hned po
  telefonátu s prodávajícím, jinak po 7 dnech bez odpovědi.
- **H — potvrzovací věta jen u převzetí** (bere loď jinému), u nové lodi ne.

## Kde jsme se shodli
- **Body 1–4 moderátora. J 1–17 souhlasím** (J7 je můj nález 3). K J14:
  strop 3 čekajících lodí potřebuje hlášku s kontaktem, jinak vznikne nová
  slepá ulička.
- **E — dvoukrok podle 1-ergonomie.**
  *Krok 1 Loď* s větou pro kupce nahoře (8-pr 5) a kritérii kategorie; pak
  podobnost, plné *Je moje, požádat o předání*, obrys *Moje loď je jiná*
  (2-design 5); *Krok 2 O tobě* přihlášený přeskočí, hesla se neztrácejí.
  **Pro 9-rizika:** s B vedou S4 i S5 stejnou cestou, nabídka nemusí
  prozradit „majitel má účet“ a otázka úniku odpadá.
- **G — výzva podle stavu, na čtyřech místech:** hero úvodu, pod podtitulkem
  ročníku, první v menu *Závodím*, prázdný stav Lodí.
  Nepřihlášený *Přihlas loď do poháru 2027*; loňský *Přihlas {loď} do poháru
  2027*; čekající *{loď}: čeká na rozhodčího* / *vráceno, oprav* → Moje lodě;
  v poháru *Přihlásit {loď} na {regata}*. Zmizí s koncem ročníku, v hero po
  první regatě jen obrys.
  - **Leden:** `rocnikSkoncil` vrací pro ročník bez regat `false`
    (`lib/registrace-lodi.ts:19–24`). Stačí zveřejnit prázdný ročník 2027.
    Jinak `/registrace` (8-pr 2) řekne *„otevřeme s kalendářem“* a dá
    kontakt.
- **H — do pošty:** kapitánovi e-mail nezmiňovat (7, 4); ve správě telefon
  jako `tel:` a místo štítku u každé lodi jedna věta nad frontou *„Pošta
  zatím nechodí, kdo tě nezná, tomu zavolej“*; heslo *„Napiš rozhodčímu“*,
  ten ověří telefonem, reset udělá Filip (9-rizika 9). **Po poště:** *Poslat
  znovu* a *Opravit adresu*, změna stavu e-mailem s odkazem do Moje lodě,
  schválení jen s potvrzeným e-mailem, kromě zápisu u stolu.
- **I — z pohledu toku:** majitel a jméno ve výsledcích pro ročník jsou nutné
  spolu s B, jinak předání přepisují historii (`PrevzetiLodi.cs:198`).
  Přejmenování a plachtu rozhodčím s historií potřebuje D. Kritéria kategorie
  a povinný typ jsou levné a ubírají vrácení. **Později:** slučování,
  kormidelník (opraví pořadatel u prezence), *moje / půjčená* (řeší B).

## Nové, co vylezlo z cizích posudků
- **Registrace zapomene regatu** (1-ergonomie 3). Plán slibuje jeden krok,
  kód dělá dva s hledáním mezi nimi. Nést `?zavod=` a po schválení založit
  i přihlášku na regatu.
- **Visící převzetí** (9-rizika 4): spáruje-li se dosavadní majitel e-mailem,
  žádost už nejde rozhodnout. B a C to odstraní.
- **Odmítnutý registrant má dál práva majitele** (9-rizika 8). Karta musí
  ukázat *„Neprošla: důvod“* a nenabízet *Přidat člověka*, aby nabídka seděla
  s právy.

## Use case kapitána z mého oboru
**UC1 — Nový kapitán, nová loď, lednová výzva (S1, S2, S7).**
*Start:* `/registrace` z WhatsAppu, nepřihlášený. *Kroky:* Krok 1 Loď →
Krok 2 O tobě (*Založit účet a přihlásit loď*) → *„Hotovo. Modrá Laguna čeká
na rozhodčího (obvykle do X dnů). Stav najdeš v Moje lodě.“* → později
*Závodím › Moje lodě*: *čeká od 5. 12.*, pak *v poháru* → *Co teď: Přihlásit
na Jarní vítr* → souhlas → *Přihlásit* → karta *čeká na zapsání*, pak *ve
startovní listině*. *Konec:* je na startovce a ví to, nikomu nevolal.
*Měřítka:* jedno místo, žádný pojem navíc, 2 obrazovky a 3 K na regatu, datum
a kdo rozhoduje.

**UC2 — Kupec ojeté lodi, prodávající má účet (S5).**
*Start:* regata → *Přihlásit loď* → *Přihlas loď do poháru*. *Kroky:* napíše
„Far Star 3“ → nabídka *FAR STAR III*, plné *Je moje, požádat o předání* →
Krok 2 → *„Rozhodčí ti loď předá a zařadí, obvykle do X dnů“* → karta
*předání čeká na rozhodčího od 5. 12.* → rozhodčí v *Co teď* vidí oba
telefony, zavolá, *Předat a schválit…* s větou následku → kupec *v poháru ·
Přihlásit na …*, prodávající *„FAR STAR III předána 5. 12.“*. *Konec:* loď
patří kupci, lidé prodávajícího k ní nemají přístup.

## Podmínka
1. **Žádný úkon bez toku pod ním:** *Vrátit* jen s opravou (D), *Předat* jen
   se zrušením cizích vazeb a klíčů (B).
2. **Karta lodi se stavem (A) dřív než e-maily** — všechny kanály vedou na ni.

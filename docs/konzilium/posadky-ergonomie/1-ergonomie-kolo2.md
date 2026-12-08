# 1-ergonomie — kolo 2

Měřeno z kódu, ne v prohlížeči. Krok = klepnutí, sken nebo opsání.

## Kde ustupuju

**A. Jeden QR pro roli i klíč: ustupuju k 3-ux (2).** Můj QR by musel u člověka
bez účtu nést roli, kterou nemá komu dát, takže by spojil dva modely práv. Tady
má 6-byznys pravdu. Varianta 3-ux model nemění, protože `SmiVydavatAsync` dovolí
pozvánku i roli `Posadka` už dnes (`KliceSprava.cs` ř. 59–63). Spočítané kroky
člena s účtem: kód (1) → *Přidat se* (2) → *Posílat polohu za B z tohohle
telefonu* (3). Dnes jich je osm a jsou u toho dva lidé. Jedno řešení pro
každého:
- **s účtem:** tlačítko 3-ux u lodi, kde mám roli. V appce napojené na účet
  je to jedno klepnutí. Na webu tlačítko otevře `orlickypohar://klic?kod=`,
  takže přibude klepnutí a systémový dotaz (2 kroky);
- **bez účtu:** QR klíče jako dnes, ale s krátkým kódem (viz Opravy).

Návrhu 6-byznys (3) „pod kódem nabídnout QR klíče“ vadí jedna věc: kód se
nejčastěji zadává **na telefonu, který pak poveze**, a QR na vlastním displeji
se naskenovat nedá. Na tomtéž telefonu musí být hlavní tlačítko *Spárovat
tenhle telefon* (odkaz do appky) a QR až pod ním, pro jiný telefon. QR jako
jediná nabídka tu stojí druhé zařízení nebo druhého člověka. **[Filip]** Je-li
klíč bez QR dovolený, staví se varianta 3-ux. Jinak se staví 6-byznys
s tlačítkem *Spárovat tenhle telefon* nahoře. Stavět se dá obojí.

**C. Pořadí: ustupuju k 5-jachting.** Proti odhadu, že host u stolu nestojí,
nemám data. Když nestojí, odpadá můj argument s frontou. QR mimo rozbalovač
proto **netrvám**. Hlavní je vydání z appky kapitána B a karta prezence je
záloha. 2-design se ptal na velikost: na kartě má QR **96 px**, ne 144
(`.rp-kod .qr svg` 96 px, `globals.css` ř. 7937; `.kod-u-lodi` z ř. 973 žádný
`.tsx` nepoužívá). Při 390 css px na zhruba 64 mm displeje to dělá asi 16 mm.
Odhaduju, že přes stůl je to na hraně. Místo zvětšení v řádku navrhuju, aby
QR po klepnutí vyplnilo obrazovku. To je jeden krok a řádek laděný na 56 px
se nemění.
Když vyhraje appka: *Kód do posádky* **zmizí z karty prezence ve stejném
vydání**, ve kterém přibude vydání z appky, ne až s regatovým QR na kartě.
Pořadatelův kód má strop nových účtů 0 (3-ux 4, `KodySprava.cs` ř. 23), takže
host bez účtu s ním nic nezíská a host s účtem získá jen roli bez trasy.
Necháme-li tlačítko na kartě do doby, než bude QR na kartě, budeme dál
nabízet cestu, o které víme, že je špatná.

**H. Otázka nahoře na `/pripojeni`: beru 3-ux (3), 5-jachting (1) a 8-pr (6).**
Hostovi nepřidá žádný krok, jen ho dovede ke správné cestě, než začne psát.
Položku v menu nechávám podle 6-byznys. Odpověď rozděluju podle času:
- **Dnes**, kdy regatový klíč není, existuje jen jedna cesta, která trasu
  opravdu přepne: pozvánka ke klíči lodi B. Ta přepíše klíč A
  (`klic.ts` ř. 92–96). Stránka tedy má říct: *jedeš jen dnes na jiné lodi?
  Kód nezadávej. Ať ti kapitán té lodi ukáže QR pro telefon. Po regatě si
  nech od své lodi vystavit nový.* Stojí to sken teď a sken po regatě, ale
  trasa je správně. Kód dá trvalou roli a trasu nechá za A.
- **Po regatovém klíči:** *naskenuj QR od kapitána té lodi nebo u prezence.*
  Zpátky se nic nedělá.

## Kde držím

**B. Čtečka je jedna a kód do posádky uplatní, když může.** Přesměrování
znamená: odejít z appky, otevřít prohlížeč, přihlásit se tam (prohlížeč
v telefonu přihlášený být nemusí) a kód zadat znovu. To je nejméně čtyři kroky
navíc. Proto:
- appka napojená na účet kód **uplatní** voláním `/ja/pripojeni`, jedním
  krokem;
- appka bez účtu otevře `/pripojeni#kod=…`. Kód jede v kotvě a předvyplní ho
  `KodZKotvy`, takže se nic neopisuje a účet se založí na webu.

Čtečka je jedna komponenta (dnes v `mam-kod.tsx` ř. 115–125) a stejná je
v *Mám kód*, *Klíč k lodi* i za položkou *Naskenovat QR*. Když se zadaný kód
nepozná, appka odpoví větou, nikdy mlčením. Odpověď na otázku 3-ux: vlastní
čtečka znamená 1–2 kroky (*Naskenovat*, namířit). Systémová kamera přes web
znamená 5 kroků přes dvě appky (kolo 1, bod 4). Systémová kamera zůstává
vstupem jen pro toho, kdo appku nemá. Pokud je přesměrování (6-byznys, 3–5 h)
levnější jako první krok, beru ho jako mezistupeň, ale **jen s kódem
v kotvě**. Přesměrování, po kterém se kód opisuje, je slepá ulička s delší
cestou.

**F. Dialog předem, jen u stálého klíče jiné lodi: držím s 3-ux a 7-psycholog,
a doplňuju, že to přidá jedno klepnutí.** V kole 1 jsem o potvrzení mlčel a to
byla chyba. S dvěma sloty nastane nejdražší omyl, když host dostane stálý QR
lodi B místo regatového a přijde o klíč A. Oprava stojí novou pozvánku od
kapitána A, tedy druhého člověka a další den. Proti tomu jedno klepnutí
v situaci, která nastane pár krát za sezónu (odhad: trvalý přestup nebo
omyl), je levné. Bez otázky zůstává regatový klíč (výsledná věta s oběma
loděmi a koncem), opětovné spárování s tou samou lodí a telefon bez klíče.
Věta potom s možností vrátit nestačí: přepsaný klíč A telefon už nemá.

**G. Jeden řádek na člověka, ale vazba jen tam, kde ji server zná sám.**
Ruční přiřazování telefonu k osobě nenavrhuju, to by byl kapitánův úkon navíc.
Vazba vznikne bez kroku ve dvou případech:
- klíč vydaný a uplatněný jedním voláním přihlášeného člověka (A, 3-ux 2).
  Server zná účet, `KlicLodi` dostane nullable držitele;
- regatový klíč, který podle rámce zapisuje hosta jménem do přihlášky B.

Telefon bez účtu zůstane samostatný řádek s volným jménem. Rozvržení: tři
skupiny s návěštím (2-design 4) ve stávající sekci (6-byznys 5). *Odebrat
osobu* nabídne i telefon jen při známé vazbě. Cenu vazby odhadne 6-byznys.

## Kde jsme se shodli

Beru všechny opravy ze seznamu moderátora (menu je chyba, nikdy dva QR na
kartě, krátká pozvánka v kotvě, dva prázdné stavy, *Ukázat QR pro telefon*).
Výhrada je jen u „pod kódem QR klíče“: na tomtéž telefonu patří nahoru
tlačítko (viz A).

## Nové, co vylezlo z cizích posudků

- **QR na vlastním displeji nejde naskenovat.** Appka ukáže pozvánku na
  telefonu, který ji vystavil (`lode/[lod].tsx` ř. 105–122, 3-ux 2). Kdo
  páruje sám sebe, potřebuje druhý displej. Tlačítko z bodu A to řeší.
- **Na appce kapitána B stojí hlavní cesta hosta** (5-jachting 5). Dnes vede
  *Moje lodě a posádka* → loď → *Vystavit pozvánku* (`lode/index.tsx`
  ř. 126, `lode/[lod].tsx` ř. 133–137), to jsou 3 kroky. Regatový klíč ať
  není delší a jde jednou rukou.

## Podmínka

**Regatový klíč se nestaví bez vlastní čtečky na *Klíč k lodi*, viditelné
i se stálým klíčem, a bez věty u kódu, který čtečka nepozná.** Bez ní půjde
hlavní cesta (kapitán B na molu, 5-jachting) přes systémovou kameru, web
a druhou appku, tedy 5 kroků. Telefon s klíčem se dnes v appce přepárovat nedá
(`klic.tsx` ř. 104–155). **[Filip] k A** stavbu neblokuje, varianty se liší o krok.

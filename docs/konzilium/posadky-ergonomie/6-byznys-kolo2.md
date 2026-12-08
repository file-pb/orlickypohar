# 6-byznys — kolo 2

Hodiny jsou **odhad** (jeden člověk s AI, s testy). Frekvence z kola 1.

## Kde ustupuju

**A. Moje „20–40 h, nestavět“ na variantu 3-ux neplatí.** Těch 20–40 h
jsem počítal za jeden QR, který zapíše roli i klíč (1-ergonomie 2), tedy
za sloučení dvou modelů práv. Varianta 3-ux **na serveru nepotřebuje
nic**. Appka už umí pozvánku vystavit (`lode/[lod].tsx` ř. 82–85,
`pozviKlicem`; posádce to server dovolí, `KliceSprava.cs` ř. 59–63)
i uplatnit (`klic.ts` ř. 81, `uplatni`). Tlačítko „Posílat polohu za loď X
z tohohle telefonu“ spojí dvě existující volání do jednoho klepnutí.
**Odhad 3–6 h** v appce, včetně věty po úkonu a potvrzení přepsání (F).
Jedno volání na serveru místo dvou by stálo další 2–3 h a nic nepřidá.

Řešení pro A:
**s účtem** tlačítko 3-ux u lodi, kde má člověk roli; **bez účtu**
pozvánka ke klíči jako dnes. QR klíče pod kódem na webu (2–4 h) zůstává
jako pojistka pro toho, kdo napojenou appku nemá.

Jeden QR pro roli i klíč **dál nestavět**. Po revizi stojí 12–20 h
(spojit vícenásobný `PripojovaciKod` s klíčem na jedno použití) a nedá
nic, co nedá varianta 3-ux.

**B. Appka klíče uplatní, ne jen přesměruje (ustupuju napůl).** Klíč
lodi a později klíč na regatu skenuje každý host na každé regatě a dnes
to je pět kroků přes prohlížeč (1-ergonomie 4). Kód do posádky proběhne
za celý život lodi 40–70krát. Proto:
**jedna čtečka** (hledáček z `mam-kod.tsx`) pozná všechny čtyři druhy,
**klíč lodi a klíč na regatu uplatní sama**, **kód do posádky přesměruje
na web**, protože účet se zakládá tam (`pripojeni/page.tsx` ř. 175–198).
Neznámý QR dostane větu, nikdy ticho.

**Odhad 5–8 h** (v kole 1 3–5 h; přibývá uplatnění klíče).

## Kde držím

**C. Nejdřív appka kapitána B, karta prezence až potom.** Vydání klíče
na regatu z appky je malá změna vedle *Vystavit pozvánku*
(`lode/[lod].tsx` ř. 130–135), jakmile server zná `ZavodId`. Karta
potřebuje **nové právo pořadatele** na serveru (ZAVER bod 2), a to je
dražší a rizikovější. Hosta si posádka domlouvá předem (5-jachting 5,
odhad praxe). *Kód do posádky* z karty **zmizí hned**, v kroku 0 s opravou
menu, a na QR se nečeká. Dnes dává hostovi trvalou roli a hostovi bez
účtu nedá nic (3-ux 4, strop účtů 0). Odebrat ho nic nestojí a obě
tlačítka naráz pak nenastanou nikdy. Jestli se QR vejde mimo rozbalovač
do 56 px, posoudí 2-design a 1-ergonomie.

**G. Žádná nová obrazovka a vazba telefon → osoba jen tam, kde je
pravdivá.** Seskupení dnešního seznamu do tří skupin (2-design 4,
`moje-lode/page.tsx` ř. 324–384) beru, odhad 2–4 h. Pro vazbu je jediný
levný a pravdivý zdroj tlačítko 3-ux: člověk si tam klíč vydá sám sobě.
Stačí nullovatelné `DrzitelUcetId` v `KlicLodi`, nastavené jen v tomhle
případě. `VydalUcetId` nestačí, protože kapitán vydává i cizím telefonům.
**Odhad 4–7 h.** Ostatní klíče (staré, vydané kapitánem cizímu
telefonu, bez účtu) zůstanou řádkem „telefon“ s volným jménem. Párovat
„třeba Honza“ s osobou je hádání, stejné jako zakázané slévání podle
jména. „Odebrat i telefon“ (3-ux 7) platí jen s `DrzitelUcetId`.

**H. Položka v menu zůstává do dat, past (komentář a text) zmizí.**
- **Dnes** (klíč na regatu není): první věta `/pripojeni` hostovi řekne
  pravdu. *Kód zapíše do stálé posádky; jedeš-li jen jednou, řekni si
  kapitánovi té lodi o QR pro telefon.* Pozvánka mu přepíše stálý klíč A,
  ale trasa půjde za správnou loď. Horší, ale pravdivé. **1–2 h**, text.
- **Po klíči na regatu:** stránka začne otázkou pro hosta a skenem
  (3-ux 3, 8-pr 6, 5-jachting 1), kód do posádky bude pod tím. **1–2 h.**

## Kde jsme se shodli

- Hlavní páka je karta závodníka a „Dnes posíláš za A“, ne vstupní cesty
  (7-psycholog 2, 3-ux 6, 8-pr 4).
- **Opravy z KOLO2 beru všechny.** Cena a místo:
  - všechny texty z oprav: **krok 0, 6–10 h**; `hranicePole`,
    typografie a návěští: **krok 0, 2–4 h**;
  - telefony posádce na webu: **krok 4, 2–3 h**; pruh pod QR: **3–5 h,
    s klíčem na regatu**, protože nový QR přibude tak jako tak;
  - **krátká pozvánka:** kotva `#` stojí 1–2 h a patří do kroku 0
    (tajemství v adrese končí v logu proxy, 3-ux 9). Krátký tvar stojí
    **6–10 h**, protože `/klice/uplatnit` je anonymní a limit pokusů
    nemá (grep `Limit` v `KliceEndpoints.cs` nic nenašel). Šest znaků
    platných 48 h by bez limitu šlo zkoušet hrubou silou. Místo: **až po
    klíči na regatu**, protože opisování je záloha a jedna čtečka (B)
    pokryje skoro všechny.

## Nové, co vylezlo z cizích posudků

- **7-psycholog 2:** kolik lidí má roli `Posadka` a klíč nemá? Všem
  dnes karta v den regaty tvrdí, že loď nejede. Neznám to, ale dá se to
  změřit jedním dotazem na produkční databázi (vazby `Posadka` proti
  `VydalUcetId` klíčů, přibližně). Pustit před krokem 0. Pokud vyjdou
  desítky, krok 1 jde dopředu. Tlačítko 3-ux nesahá na server, takže
  na nic nečeká.

### Pořadí po kole 2

0. Texty, slovník, menu a `/pripojeni` „dnes“, *Kód do posádky* pryč
   z karty, kotva `#`, jedna čtečka (B). **Odhad 16–28 h.**
1. Tlačítko 3-ux a `DrzitelUcetId` (A, G). **7–13 h.**
2. Body 1 a 2 závěru `posadka-na-regatu` beze změny.
3. Klíč na regatu z appky kapitána B, „Dnes posíláš za A“, pruh pod QR,
   `/pripojeni` „po“. **3b:** QR na kartě prezence s právem pořadatele.
4. Seskupení seznamu, telefony posádce na webu, QR klíče pod kódem.
5. Krátká pozvánka s limitem pokusů.

**Nestavět:** jeden QR pro roli i klíč, kód do posádky v appce, párování
volného jména s osobou, obrazovku hostů.

## Podmínka

- **[Filip] Smí člověk s rolí dostat klíč pro vlastní telefon bez QR?**
  Když ano, krok 1. Když ne, krok 1 odpadá, zůstane QR pod kódem a vazba
  telefon → osoba se nestaví vůbec, protože jiný pravdivý zdroj není.
  **Bez téhle odpovědi se krok 1 nestaví.**
- **[Filip] Dostává se kapitán u stolu k lodi v appce přes *Kód do
  posádky* na kartě** (`karta.tsx` ř. 665–666, 4. 10.)? Když ne, kód
  zmizí v kroku 0. Když ano, zůstane do kroku 3b s textem „jen pro stálou
  posádku“.
- Tlačítko 3-ux bez potvrzení přepsání stálého klíče jiné lodi
  (7-psycholog 1, 3-ux 5) **nestavět**.

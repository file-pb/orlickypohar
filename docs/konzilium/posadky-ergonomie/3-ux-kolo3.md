# 3-ux — kolo 3

Z kódu, ne z prohlížeče. Body α, β, ε, ζ a η. Krok je klepnutí, sken nebo opsání.

## Kde ustupuju

**β — „ve stejném vydání jako QR na regatu“ stahuji.** Argument, že se místo na kartě nemá
měnit dvakrát, je slabší než to, co tlačítko dělá dnes: hostovi dá trvalou roli s právem
vydávat klíče (`KliceSprava.cs` ř. 62–63), hostovi bez účtu nedá nic (strop 0,
`KodyEndpoints.cs` ř. 225). Beru podmíněnou variantu 6-byznys:
- **Filip řekne, že kapitán u stolu loď v appce přes tlačítko dostává:** tlačítko zůstane
  do kroku 3b s textem „jen pro stálou posádku“. Zmizí, jakmile na jeho místo přijde QR
  na regatu. Upozorňuji, co ten kapitán dostane: roli `Posadka`, ne `Kapitan`
  (`KodySprava.cs` ř. 74), a jen když už účet má, protože strop je 0.
- **Filip řekne, že ne:** pryč v kroku 0.

Moje podmínka, že obě tlačítka nesmí být nikdy naráz, platí v obou větvích.

## Kde držím

**α — appka s účtem kód do posádky uplatní.** Spočítal jsem obě varianty pro člověka
s účtem v appce, který na webu přihlášený není. Kapitán vydal kód se stropem 1, což je
výchozí hodnota (`moje-lode/page.tsx` ř. 577). Přihlášení heslem počítám za 3 kroky:
e-mail, heslo, odeslat.

*Varianta 1, uplatní:* *Naskenovat QR* (1), namířit (2), věta „Jsi ve stálé posádce lodi B.
Polohu za ni tenhle telefon zatím neposílá.“ s tlačítkem „Posílat polohu…“ (3).
**Role za 2 kroky, role i telefon za 3.**

*Varianta 2, přesměruje:* *Naskenovat QR* (1), namířit (2), „Otevřít na webu“ (3). Prohlížeč
předvyplní kód z kotvy. Klepnout *Přidat se do posádky* (4). Web účet nevidí, takže kód
zamluví a ukáže formulář nového účtu (`pripojeni/akce.ts` ř. 25–36). *Už máš účet? Přihlas se*
(5), přihlášení (6–8), návrat a uplatnění (`dokonceni/route.ts`). Pak zpátky k telefonu:
tlačítko „Otevřít v appce a posílat polohu“ (9) a systémový dotaz „Otevřít?“ (10).
**Role za 8 kroků, role i telefon za 10.** Jsou to tři aplikace: appka, prohlížeč, appka.

Varianta 2 má navíc dvě vady, které varianta 1 nemá:
- **Člověk s účtem spotřebuje místo pro nový účet.** Uplatnění zamluvení nastaví
  `UplatnenoV` (`KodySprava.cs` ř. 184) a strop počítá každé uplatněné zamluvení (ř. 123–125),
  i když žádný nový účet nevznikl. Při výchozím stropu 1 tak druhý člen bez účtu dostane
  „Kód už použil někdo jiný“ (`limit-vstupu.ts` ř. 76).
- **Kód od pořadatele je pro ni slepá ulička.** Strop 0 vrátí `bez-uctu` a věta zní
  „přihlas se a kód zadej znovu“ (`limit-vstupu.ts` ř. 78–79). To jsou další kroky.

Proti 8-pr: přechod na web je jeden krok, jen když je prohlížeč přihlášený. Appka přitom
heslem nepřihlašuje (`mam-kod.tsx` ř. 35–38), takže u lidí, kteří chodí přes appku, přihlášený
často nebude (dojem, neměřeno). Proti 6-byznys: kód do posádky použije 40–70 lidí, ale
všechny tři zbývající druhy QR čtečka uplatňuje i ve variantě 2. Varianta 1 tak přidá jedno
volání `/ja/pripojeni` za účet a jednu větu. Cenu nad variantou 2 ať řekne byznys, můj dojem
je 1–2 h.

**ζ — „Ukončit dnešek na lodi B“ beru, ale jako vratné vypnutí, ne smazání.** Tiché tlačítko
na obrazovce telefonu (7-psycholog) má volat existující `POST /klice/sledovani`
s `sleduje: false` (`KliceEndpoints.cs` ř. 57–66) a slot nechat do auto-zániku. Kapitán B pak
v seznamu uvidí „neposílá polohu“ a host se může vrátit klepnutím, kdyby odjezd nevyšel.
Smazat slot by bylo nevratné a vrátit se šlo by jen novým QR. Bez dialogu, odhad 1–2 h.
Samotný auto-zánik nestačí: host, který odjede v sobotu, by v neděli posílal za B z auta.
Telefon se pak do zániku přepne na stálý klíč A? **Ne.** Vypnutý klíč na regatu dál drží slot
a telefon mlčí. Kdyby se přepnul na A, poslal by z dálnice trasu za A do regaty, kterou
A možná jede.
„Odkdy“ u klíče vydaného předem držím jako potřebu, znění nechávám 4.

## Varianty k hlasování

### α. Kód do posádky v appce napojené na účet
1. **Uplatní** voláním `/ja/pripojeni`. Role za 2 kroky, s telefonem za 3. Nespotřebuje
   místo ve stropu účtů. Cena nad variantou 2: odhad 1–2 h (byznys upřesní).
2. **Přesměruje** na `/pripojeni#kod=`. Role za 8 kroků, s telefonem za 10. Spotřebuje
   místo ve stropu. Pořadatelův kód skončí na `bez-uctu`. Cena: zahrnutá v 5–8 h jedné čtečky.

Pro obě varianty platí: appka bez účtu přesměruje a neznámý QR dostane větu.

### ε. Kolik telefonů naskenuje jeden QR na regatu
Jednorázovost držím jako výchozí. Fotku ve skupině ale beru jako skutečnou praxi
(5-jachting, 8-pr), proto dávám dvě varianty, ne zákaz:
1. **Jednorázový.** Kapitán B se dvěma lidmi klepne *Ukázat QR pro telefon* dvakrát, tedy
   o 1 krok víc na každou další osobu (0–3 na regatu, odhad 6-byznys). Fotka ve skupině
   poslouží prvnímu. Ostatní dostanou vlastní větu *„Tenhle QR už použil jiný telefon.
   Řekni si kapitánovi lodi B o nový.“* Dnes server spotřebovanou pozvánku od vymyšlené
   nerozliší (`KliceSprava.cs` ř. 105–118), to je potřeba přidat. Odhad 1–2 h.
2. **Na N telefonů, N volí kapitán** (1–3, výchozí 1), stejně jako strop účtů u kódu do
   posádky (`moje-lode/page.tsx` ř. 575–585). Proti zneužití stojí tři věci. Strop,
   takže unikne-li fotka, pošle za B nejvýš N cizích telefonů. Platnost jen do konce okna
   regaty (rámec). A každé použití je v kapitánově skupině „posádka na regatu“ jako vlastní
   řádek s *Odebrat*. Telefon na jiném místě navíc odhalí spor dvou poloh (rámec bod 6).
   Odhad 3–5 h (počítadlo na pozvánce, jako `Pouzit` u kódu, `KodySprava.cs` ř. 83).

Doporučuji 2 s výchozí hodnotou 1. Kdo nic nezmění, má jednorázový QR. Kdo chce poslat
fotku do skupiny, vědomě zvolí počet. Trasu řídí klíč, takže „pro libovolný počet
telefonů“ do hlasování nepouštím.

## Podmínka

**Pořadí 6-byznys (kolo 2) mým podmínkám nesedí ve dvou místech:**
- **Dialog F musí být v kroku 0, ne v kroku 1.** Krok 0 mění `/pripojeni`, aby hostovi
  „dnes“ radil pozvánku ke klíči od lodi B (bod H). Ta mu bez dialogu mlčky přepíše stálý
  klíč A (`klic.ts` ř. 95). Text tedy nesmí vyjít dřív než dialog. Odhad 1–2 h.
- **Dva prázdné stavy karty závodníka patří do kroku 0, ne až s „Dnes posíláš za A“
  v kroku 3.** Jméno lodi klíče má telefon už dnes (`klic.ts` ř. 59–68), takže server se
  nemění. Odhad 1–2 h. Bez toho věta z kroku 0 pošle člověka se stálým klíčem párovat
  znovu (`zavodnik.tsx` ř. 120–125).

Bez téhle podmínky se krok 0 nemá pouštět. Jinak beru pořadí 6-byznys tak, jak je,
a v α hlasuju pro variantu 1.

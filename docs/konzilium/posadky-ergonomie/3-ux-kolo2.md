# 3-ux — kolo 2

Z kódu, ne z prohlížeče. Body A, B, C, F, G, H a opravy na konci.
## Kde ustupuju

**A — nový endpoint nechci, a tím se vyřeší i spor s 6-byznys.** Svůj návrh z kola 1
„server vystaví a uplatní v jednom volání“ stahuji. Appka umí obojí už dnes a obě volání
existují: `pozviKlicem` (`app/src/lib/api.ts` ř. 980–981, přes účet) a `uplatni`
(`app/src/lib/klic.ts` ř. 81–101, bez účtu). Tlačítko **„Posílat polohu z tohohle telefonu“**
na `lode/[lod].tsx` je tedy jen zavolá po sobě na tomtéž telefonu. Server, model práv ani
migrace se nemění, `VydalUcetId` je ten člověk sám. Odhad 20–40 h od 6-byznys se týká
sloučení dvou modelů práv a na tohle neplatí. Můj dojem je 2–4 h, totéž co jeho „QR hned
po kódu“. Byznys ať to potvrdí.

Proti variantě 6-byznys (QR klíče hned pod kódem) mám jednu výhradu, ale tvrdou. Kdo kód
zadal, je skoro vždy na **telefonu**, protože QR z papíru načetl foťákem
(`pripojeni/page.tsx` ř. 21–27). QR ukázaný na tomtéž telefonu nenaskenuje. Na webu tedy
pod kódem nemá být QR, ale tlačítko **„Otevřít v appce a posílat polohu“**. To vystaví
pozvánku a otevře `orlickypohar://klic?kod=` na tomtéž zařízení, stejně jako dnes
`klic/page.tsx` ř. 49–51. QR jen jako druhá volba „telefon někoho jiného“.

Výsledek pro A:
- **člověk s účtem:** jedno klepnutí „Posílat polohu z tohohle telefonu“ (na webu odkaz do
  appky). Role a klíč zůstávají dva záznamy, člověk vidí jeden úkon.
- **člověk bez účtu:** QR pozvánky od kohokoli z lodi, jako dnes, a po skenu věta, co se
  stalo (7-psycholog, bod 3: říct i to, co se **neudělalo**).
- Otázka 1-ergonomie na mě, jestli smí sken stálého QR zapsat i roli účtu napojeného přes
  *Mám kód*: technicky ano (appka volá `/ja` za účet, `api.ts` ř. 981). V první vlně
  **ne**, protože sken bez účtu by se pak větvil podle stavu telefonu, který člověk nevidí.

**G — vazbu „telefon → osoba“ v první vlně nechci.** Odkud by se vzala? `KlicLodi` zná jen
`VydalUcetId`. U telefonu bez účtu žádná osoba není a rámec takového hosta dovoluje. Beru
proto návrh 2-design (4): jeden seznam, tři skupiny s návěštím (stálá posádka, na regatu,
telefony), a k tomu podmínku 6-byznys, že nevznikne nová obrazovka. Z mého bodu 7 držím jen
to, co jde z dnešních dat: **odebrání osoby nabídne odebrat telefony, které vydala**
(`VydalUcetId` = ta osoba, data už leží v `KliceSprava.cs` ř. 126). Věta před odebráním
(`moje-lode/page.tsx` ř. 341) přestane zamlčovat, že telefon dál posílá. Přesné držení
telefonu (`DrzitelUcetId` z bodu A) je až druhá vlna, opře-li se o to někdo daty.

## Kde držím

**B — appka kód do posádky uplatní, nejen přesměruje, a čtečka je jedna.** Zahodit ho mlčky
je minimum, které padlo. Přesměrovat na web je ale pro člověka **s účtem v appce** krok
zpátky: appka za účet volá `/ja` (`api.ts` ř. 981) a `/ja/pripojeni` je jedno volání
(`KodyEndpoints.cs` ř. 70). Přesměrování vadí dvakrát. Na webu se člověk musí přihlásit
znovu, protože appka nepřihlašuje heslem (`mam-kod.tsx` ř. 35–38). A pak se z webu musí
vrátit do appky kvůli telefonu (bod A). Rozhodnutí:
- **účet v appce je:** uplatní, a hned nabídne „Posílat polohu z tohohle telefonu“;
- **účet v appce není:** přesměruje na `/pripojeni#kod=…` (zamluvení a založení účtu
  jsou jen na webu, `pripojeni/akce.ts` ř. 25–36), s větou, proč jde na web;
- **jedna čtečka** pro *Mám kód* i *Klíč k lodi* (1-ergonomie 4 a 5, 8-pr 1). Každý druh
  dostane větu s výsledkem, neznámý QR větu „tohle není kód Orlického poháru“.

**F — u stálého klíče přes stálý klíč dialog předem, ne věta potom.** „Věta potom s možností
vrátit“ v kódu nejde. Sken staré tajemství **smaže** (`klic.ts` ř. 95) a server ho čitelné
nedrží, jen otisk (`KliceSprava.cs` ř. 31–34). Vrátit by znamenalo držet třetí slot jen
kvůli tomu. Přidá to jedno klepnutí. Stává se to vzácně: pozvánek je podle odhadu 6-byznys
40–60 za sezónu a přepisů jistě méně. Bez dialogu ale člověk přijde o stálý klíč a musí
za kapitánem A pro novou pozvánku. Klíč na regatu jde do druhého slotu bez otázky, jen
s větou s oběma loděmi a koncem (7-psycholog 1, 8-pr 4). Návrh 1-ergonomie „sken stálého
přepíše stálý“ beru jako tutéž cestu s jedním potvrzením navíc.

## Kde jsme se shodli

**C — pořadí vyhrává appka kapitána B (5-jachting 5), s jednou podmínkou.** *Kód do
posádky* z karty prezence odchází **v témže vydání, ve kterém regatový klíč vznikne
kdekoli**, tedy i když první přijde jen appka. Jinak ho pořadatel dál dává hostům
a vyrábí trvalé role s právem vydávat klíče (`KliceSprava.cs` ř. 62–63). Pořadatelův kód
pro loď, která ještě nemá kapitána (`KodyEndpoints.cs` ř. 108–115), se přestěhuje do
správy lodi v ročníku a endpoint zůstane. QR na kartě prezence přijde ve druhém kroku na
totéž místo a ve stejném tvaru (2-design 6). Umístění mimo rozbalovač nechávám 1 a 2.

**H — co stránka řekne hostovi dnes a co po regatovém klíči.** Dnes pro hosta správná cesta
**existuje**, jen není nikde napsaná: pozvánka ke klíči od kohokoli z lodi B. Trasa tak jde
za B (`TrasySprava.cs` ř. 119–130, podle `klic.LodId`). Cenou je ztráta klíče A, kterou
pokryje dialog z F. Proto:
- **dnes:** `/pripojeni` začne rozdělením podle času (5-jachting 1): *„Jedeš jen dnes na
  jiné lodi? Kód nepotřebuješ. Řekni si komukoli z té lodi o QR pro telefon.“* Pod tím kód
  pro stálou posádku. Položka v menu zůstane (6-byznys 4), komentář v `menu.tsx`
  ř. 59–61 padá;
- **po regatovém klíči:** tatáž věta, jen „QR pro telefon“ se změní na jméno klíče na
  regatu (4-jazyk) a přibude „nebo u prezence“. Hostova hlavní cesta je sken, ne menu
  (1-ergonomie 1).

**Opravy z konce KOLO2.md** beru všechny, s jednou výhradou k té poslední. „Pod kódem do
posádky se nabídne QR klíče“ musí být podle A **tlačítko do appky na tomtéž telefonu**
a QR až jako druhá volba. Jinak oprava nefunguje právě tomu, kdo kód zadal na telefonu.

## Nové, co vylezlo z cizích posudků

- **Odpověď 7-psychologovi (sken bez signálu):** pozvánka zůstane nespotřebovaná, protože
  server se nedozvěděl nic. Appka ale ukáže holý text výjimky (`klic.tsx` ř. 81–83)
  a pojistka `uplatneny` (ř. 93–98) nepustí druhý pokus ze stejného odkazu. Ruční pole se
  přitom ukazuje jen telefonu bez klíče (ř. 156). Host se stálým klíčem tak zůstane bez
  cesty, jak to zkusit znovu. Návrh: věta *„Bez signálu. Zkus to znovu, pozvánka pořád
  platí“* a tlačítko „Zkusit znovu“, které pojistku obejde.
- **Odpověď 8-pr (jeden QR pro víc lidí):** ne. Trasu řídí klíč (rámec bod 1), takže
  fotka vícenásobného QR ve skupině by dovolila komukoli posílat polohu za B. Jednorázovost
  pozvánky (`KliceEndpoints.cs` ř. 24–27) je ochrana trasy, ne nepohodlí.
- **Odpověď 4-jazyku (co dělá pořadatelovo „odepnout“):** pořadatel má obojí,
  vratné odepnutí (`KliceEndpoints.cs` ř. 131–136) i nevratné odebrání (ř. 138–141).
  U sporu dvou telefonů (rámec bod 6) má jedno klepnutí volat **vratné** odepnutí, protože
  pořadatel z mapy neví jistě, který telefon je špatný. Odebrání zůstane v rozbalení.
- **Odpověď 2-design (stálá loď mimo regatu):** ano, karta závodníka ukazuje „Posíláš za A“
  vždy, když telefon klíč má, i když A nejede (oprava prázdného stavu). Druhá tlumená řádka
  je jen při klíči na regatu.
- **Odpověď 5-jachtingu (klíč večer předem):** rámec počítá okno od stavu `Prihlasena`
  (`OknaSprava.cs` ř. 75–76), takže je-li B přihlášená, jde to. Telefon pak musí ukázat,
  **odkdy** posílá za B, ne „teď za B“, jinak večer předem lže.

## Podmínka

Bez těchhle tří věcí se nemá stavět nic dalšího:
1. **Žádný hledáček v appce nemlčí.** Každý QR dostane větu.
2. **Žádný sken nepřepíše stálý klíč bez otázky** (F). Musí to platit dřív, než web
   začne hosty posílat na pozvánku ke klíči (H, dnes).
3. **Kód do posádky zmizí z karty prezence v témže vydání jako první regatový klíč** (C).

**[Filip]** k A: je-li klíč bez QR pro přihlášeného s rolí v pořádku, staví se tlačítko z A,
jinak QR na druhé obrazovce. Práva se nemění v žádném případě, stavba na tom nestojí.

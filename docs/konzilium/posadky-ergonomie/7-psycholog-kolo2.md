# 7-psycholog — kolo 2

## Kde ustupuju

**A. Jeden sken pro stálou posádku: jinak.** Ustupuju od toho, aby jeden
QR dělal roli i klíč (1-ergonomie 2). Psychologii nevadí, že jsou to dva
mechanismy. Vadí jí, že první výsledek tvrdí „hotovo“. Je to věta *„Hotovo,
k lodi jsi připojený“* (`moje-lode/page.tsx` ř. 55, našel ji 3-ux 2). Když
každý výsledek přizná, co ještě chybí, a druhý úkon leží hned pod ním, model
„jsem na A“ se nerozpadne. Beru tedy:
- **s účtem:** tlačítko 3-ux 2 „Posílat polohu za loď A z tohohle telefonu“
  u lodi, kde mám roli, a na webu po kódu hned QR pro telefon (6-byznys 3).
  Výsledek kódu bude *„Jsi ve stálé posádce lodi A. Tenhle telefon za ni
  zatím polohu neposílá.“* a tlačítko přímo pod tím.
- **bez účtu:** jen pozvánka, která už dnes je jeden úkon.
- **[Filip]** Smí-li člověk s rolí dostat klíč bez QR, beru tlačítko 3-ux.
  Nesmí-li, musí QR pro telefon stát na téže obrazovce jako výsledek kódu,
  ne o kolo dál u kapitána. Bez té přiznávací věty se nemá stavět ani jedno.

**B. „Jen přesměrovat“: ustupuju k „uplatnit, kde to jde“.** Člověk
s otevřeným hledáčkem má jeden záměr: dostat se dovnitř. Každé přesměrování
na web je přerušení a šance, že to vzdá. Proto:
- **Čtečka je jedna.** Dvě čtečky, z nichž každá musí poznat kódy té druhé,
  jsou ve skutečnosti jedna, jen s dvojím jménem. Navíc navenek zůstane
  jedno sloveso, *naskenovat QR* (8-pr 3).
- **Kód do posádky** appka **uplatní**, když je telefon napojený na účet
  (`/ja/pripojeni` jde volat s klíčem účtu). Když napojený není, otevře web
  s kódem v kotvě a řekne proč: *„Kód do posádky potřebuje účet. Otevírám
  web, kód je předvyplněný.“* Účet s pěti poli a heslem v appce nestavět.
- Po každém skenu, i po neznámém QR, přijde věta. Na tom se shodli všichni.

## Kde držím

**F. Přepsání stálého klíče: dialog předem, ale jen při jiné lodi.**
Odpověď na otázky 3-ux a moderátora:
- *Proč ne věta potom s „vrátit“:* tlačítko zpět by appka musela opřít
  o starý klíč, který dnes zahodí (`klic.ts` ř. 92–96). A hlavně, člověk
  zpět neklepne, protože po skenu telefon schová. Rozhodne se jen v chvíli,
  kdy se dívá, tedy před uplatněním.
- *Proč nehrozí, že se dialog odklikává:* dialogy se naučeně odklikávají,
  když jsou časté. Tenhle je vzácný. Stálý klíč jedné lodi přes stálý klíč
  jiné lodi je skutečná změna posádky, odhadem pár za sezónu z 40–60
  pozvánek (počet pozvánek je odhad 6-byznys). Hosté po regatovém klíči jdou
  do druhého slotu a dialog neuvidí. Přepárování téže lodi a první klíč jdou
  bez dialogu.
- *Kroky:* jedno klepnutí, jen v tom vzácném případě. Kontrola je místní
  (`klic()` zná loď), takže dialog stojí **před** voláním serveru. Při
  „Nechat A“ zůstane pozvánka nespotřebovaná.
- *Znění:* *„Telefon teď posílá polohu za loď A. Posílat místo toho za loď
  B? Za A pak přestane a zpátky to půjde jen přes novou pozvánku.“*
  Tlačítka *Posílat za B* a *Nechat A*.
- **Dnes, dokud regatový klíč není**, je tohle jediná ochrana hosta před
  ztrátou stálého klíče. Proto ať se nestaví až s regatovým klíčem.

**E. Jedno sloveso pro stav telefonu: držím.** *Posílat polohu za loď X*
(4-jazyk 6, můj bod 5). 4-jazyk 6 k tomu přidal nález, který potvrzuje
přesně mou obavu. Dativ „posílají se **téhle lodi**“ (`klic.tsx` ř. 112)
čte host jako „lodi, na které sedím“. „Odepnout / připnout“ zrušit úplně.
Pro vratné *vypnout / zapnout posílání polohy*, pro nevratné *odebrat
telefon* (4-jazyk 9).

## Kde jsme se shodli

**D. Člověk na jednu regatu**, kde jsem přizván ke čtení jako degradace.
- Na **vlastním** telefonu žádné podstatné jméno, jen sloveso a čas: *„Dnes
  jedeš na lodi B. Po regatě zase posíláš za loď A.“* (5-jachting 2 ve
  vazbě 4-jazyk 7). Co je „dnes“, je fakt, ne zařazení.
- Za degradaci čtu slovo **„jen“** v „Jen na {regata}“ (5-jachting 2) a
  slovo „navíc“ v „Na palubě navíc“. Obě dělají z člověka druhou kategorii.
  „Host“ k tomu nese pasažéra, jak píše 5-jachting, a 4-jazyk 1 ukázal, že
  je to už jméno lodi.
- **Jedna sada:** štítek **„na regatu“**. Návěští skupin **„Stálá
  posádka“** a **„Na regatu Orlík · do ne 13. 12.“** (31 znaků, pod 34 od
  2-design). Pole v přihlášce **„Posádka na regatu (mimo stálou)“**.
  Pořadatel to samé, **„posádka na regatu“**. Odpovídá to Filipovu
  *„dočasně na regatu přidán do posádky“*: je v posádce, jen s datem.
- **[Filip]** Zůstane-li *host* lodi, člověk ho nesmí vidět nikde. Uvolní-li
  ho Filip, sada platí stejně, protože datum říká víc než slovo.

**E (k tabulce 4-jazyka), jedna věta za obor:** příjemce na první cestě
slovo *klíč* nepotřebuje (8-pr 3). Stav telefonu ať se jmenuje tím, co dělá,
tedy *„posílá polohu za loď B“*. *Klíč* zůstane ve správě telefonů.

**Nové jméno pro *Mám kód*:** **„Přihlásit telefon kódem z webu“**, krátce
*Přihlásit*. *Mám kód* pojmenovává věc v ruce, ne záměr, a proto do něj
padá každý kód (můj bod 4, 3-ux 1, 8-pr 1). Jméno podle záměru
(„přihlásit“) ho od kódu do posádky a od pozvánky oddělí samo.

## Nové, co vylezlo z cizích posudků

- **„Klíč vydá kapitán“ učí bezmoc** (3-ux 10). Kapitán je na vodě, takže
  člověk čeká. Pozvánku přitom vystaví kdokoli z lodi na břehu
  (`KliceSprava.cs` ř. 59–63). Oprava je tedy i psychologická: člověk musí
  vědět, za kým jít, a to ten, kdo stojí vedle něj.
- **Odebrání osoby zamlčí její telefon** (3-ux 7, `moje-lode` ř. 341).
  Kapitán po odebrání věří, že člověk od lodi odešel, a telefon dál posílá.
  Je to tatáž chyba jako v mém bodě 1: zůstane neviditelný starý stav.
  Věta před odebráním má telefon zmínit.
- **Odpověď 8-pr: tlačítko „vrátit hned“.** Věta „po regatě se sám vrátí“
  stačí k uklidnění. Kdo ale odjede v půlce, potřebuje viditelný konec,
  jinak sáhne po jediném tlačítku, které zná, *Zapomenout klíč*, a smaže
  si stálý. Proto tiché *„Ukončit dnešek na lodi B“* jen na obrazovce
  telefonu, ne na kartě závodníka. Jde o zobrazení slotu, ne o mechanismus
  rámce.

**Opravy bez sporu:** souhlasím se všemi. U pruhu pod QR (2-design 1,
8-pr 5) trvám na tom, aby u QR na regatu stálo **datum konce**. Bez něj
kapitán nevěří, že to skončí samo, a host neví, co si naskenoval.

## Podmínka

**Žádný QR na regatu se nevydá dřív, než budou hotové dvě věci.** Za prvé,
po skenu přijde věta s **oběma loděmi a koncem** („Dnes jedeš na lodi B,
po regatě zase posíláš za loď A“). Za druhé, karta závodníka rozliší
„telefon za žádnou loď neposílá“ od „loď A dnes nejede“. Bez toho si host
v jediné chvíli nejistoty přečte nepravdu (`zavodnik.tsx` ř. 116–124)
a spáruje znovu. Dialog z bodu F na regatovém klíči nezávisí a má jít
hned.

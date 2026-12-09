# 3-ux — kolo 2

## Kde ustupuju

**S1 (a) Rozprava jako zastávka: ustupuji 4-jazyk.** Moje námitka byla, že
zastávku, kterou data neumějí, by šlo rozsvítit jen klepnutím navíc nebo
podle hodin. 4-jazyk to řeší bez obojího: zastávka se jmenuje *Rozprava*
jako čas dne, úkon v ní je *Otevřít den* a odškrtne ji otevřené okno. Na ose
nic nelže a Filip vidí „rozsvícenou rozpravu", o kterou žádal.

**S1 (b) Návrat do přístavu jako zastávka: ustupuji, obsah držím.** Další
zastávka je kus osy navíc a podle měřítka musí něco přinést. Předěl nese
jen čas, důvod a 15 minut na vrácení, a to unese **první řádek fáze
Výsledky**: *„Do přístavu od 15:12 · vrátit jde do 15:27"* (stejný tvar
mají 4-jazyk i 7-psycholog). Podmínka 9-rizika (bod 4): u vrácení stojí,
**co se nevrací** („zamčené zápisy zůstanou zamčené, záznam poloh až
novým otevřením"), a to z odpovědi serveru. K otázce 7-psycholog, jak se
pozná první otevření po návratu: nepoznává se. Řádek stojí, dokud fáze
Výsledky trvá, takže ho uvidí každý příchozí, ne jen první.

**S6 Vícedenní regata: ustupuji 5-jachting.** Dvě vnořené osy jsou dvě
hierarchie na jedné obrazovce. Lépe je jedna osa dne (Rozprava → Na vodě →
Výsledky se opakují) a nad ní jeden řádek **„2. den ze 2"** (tvar 4-jazyk).
Poslední zastávka a uznání se rozsvítí jen v posledním dni, protestní lhůta
se počítá za každý den zvlášť (5-jachting, nález 2).

## Kde držím

**S1 (c) Poslední zastávka a „uzavřít den": navrhuji to slovo z průvodce
vypustit úplně.** Dnes má tři významy: zavření okna poloh (kód), konec na
vodě (API `konec-dne` = *Jedeme do přístavu*) a Filipův konec dne. Kdo
slovo nechá jednomu z nich, dva zbylé ho budou dál plést. Návrh:
- **okno poloh** se v průvodci jako úkon neobjevuje. Je to stav *„polohy se
  zaznamenávají do 16:42"* a v Lodích na vodě úkon **„Ukončit záznam
  poloh"** jen pro pořadatele (4-jazyk, nález 1);
- **Odjeto** se na konci regaty udělá samo s *Jedeme do přístavu*
  (`PODKLADY.md`, krok 6), tlačítko na to tedy průvodce nepotřebuje;
- poslední úkon rozhodčího je **Uznat** (5-jachting) a poslední zastávka je
  **Hotovo**, tedy souhrn bez tlačítka (7-psycholog): *„Den je hotový.
  Nic na tebe nečeká."*, nebo jedna věta, co visí.

Filipovo „uzavření dne" je pak Uznat + Hotovo. Nové slovo se nezavádí
a žádné staré nemá dva významy. Otázka pro Filipa: *Je pro tebe konec dne
uznání výsledků? Jestli ano, „uzavřít den" z průvodce zmizí.*

**S2 Nevratná tlačítka: třetí cesta, v průvodci nejvýš jedno, a to jen to,
které na průvodci nemá jiné místo.** 9-rizika má pravdu, že víc nevratných
tlačítek pod sebou chytí ruku ze zvyku. Zbytek stolu má pravdu s klepnutími.
Rozlišení podle toho, kde úkon bydlí:
- **Otevřít den** domov jinde nemá (Lodě na vodě ho podle mého kola 1
  pouštějí). Patří do průvodce jako tah zastávky Rozprava s druhým
  klepnutím a se všemi třemi zámky ve větě následku (9-rizika, bod 1).
- **Uznat** zůstává v bráně. Jeho druhé klepnutí potřebuje dlaždice,
  zkrácení lhůty a prohlášení o protestech, a kopie brány v průvodci by
  byla druhé místo s druhou pravdou. Průvodce na bránu vede **jedním
  klepnutím** a brána má *Zpět na den*. Stojí to jedno klepnutí za den.
- **Ukončit záznam poloh** v Lodích na vodě (viz S1 c).

Na průvodci tak nikdy nestojí dvě nevratná tlačítka naráz a to jediné je
vždycky tah zastávky, která právě svítí.

**S3 Co brání otevření dne: jen omyl, a jen na serveru.** Bránit má:
regata zrušená nebo nevypsaná, den mimo `Datum…DatumKonce` (±1 den)
a okno, které už běží (souběh, 9-rizika bod 9). Všechno ostatní jen
upozorní podle tabulky 5-jachting. Server to vrací jako `podminky` stejného
tvaru jako u uznání, aby web nebránil ničemu, co API pustí.
**Vrátit do 15 min: doporučuji ano, ale jen úplně.** Omyl na nejtěžším
úkonu dne má jít opravit, stejně jako *Jedeme do přístavu*. Vrácení ale
musí odemknout i listinu (`PoRozpraveAsync` počítá s jakýmkoli oknem,
`PrihlaskySprava.cs:716-721`) a vrátit počítadlo `Den`. Vrácení, které
nechá listinu zamčenou, je stejný poloviční slib jako dnešní `VratAsync`.
Pak raději žádné.

**S4 Odkud fáze: odvodí ji web, kontroly a práva vrátí API.**
- **Fázi** odvozuje web na jediném místě (`lib/den-regaty.ts`) podle
  pořadí 9-rizika (nejsilnější důkaz vyhrává) a pod fází stojí „podle čeho"
  a čas. Nový stav v API to nepotřebuje a dá se to nakreslit hned.
- **Kontroly, které brání, a příznaky `smi*`** vrací API (9-rizika, bod 7).
  Pravdivost úkonu tím visí na serveru, ne na opsaných právech.
- **Rozpor os** (odpověď na otázku 9-rizika): žádný další řádek. Rozpor
  **nahradí verdikt fáze** jedinou výstražnou větou: *„Jede se, ale den
  není otevřený — telefony nezaznamenávají."* Tah: *Otevřít den*. Je to
  stejný vzor jako „stará data" v Lodích na vodě, kde pruh verdikt
  nahradí, a nepřidá se k němu.

## Kde jsme se shodli

Šest bodů shody beru. K bodu 5 doplňuji, že platí i pro **fázi**: když
některá složka nepřijde, fáze je „neznámo — …se nepodařilo načíst". Nikdy
se netipuje dřívější fáze. **S5:** jedno prohlášení v druhém klepnutí
*Uznat* stačí, zkrácení lhůty jako samostatný řádek s důvodem (9-rizika).
**S7:** *Den regaty*, v pruhu úkonů *Den* na prvním místě.

## Nové, co vylezlo z cizích posudků

1. **Start bez okna** (9-rizika, bod 3) jsem přehlédl. Fáze z okna by tu
   ukázala „Příprava", zatímco se jede. Proto ve S4 vyhrává nejsilnější
   důkaz a rozpor je výstraha.
2. **Ticho v bráně je zelená** (7-psycholog, `brana.tsx:42-44`). Průvodce
   složený z brány by tu chybu převzal do verdiktu dne. ✓ jen z podmínky,
   kterou server výslovně poslal jako splněnou.
3. **Odklad AP nad H** (otázka 5-jachting na mě): z kódu nevím, jestli appka
   odklad zapisuje jako stav, nebo jen jako text důvodu. Podstav „odloženo"
   kreslit jen tehdy, když je stav v datech. Z textu ne, to by byla fáze
   z dojmu.
4. **„Den" jen pro závodní den** (4-jazyk) potřebuje můj S1 c: když okno
   není „den", nemůže se ani „uzavírat den".

## Podmínka

Průvodce neukáže fázi ani ✓, kterou neumí doložit z poslaných dat. Pod
každou fází stojí „podle čeho" a čas, a co se nenačetlo, je „neznámo", nikdy
dřívější fáze.

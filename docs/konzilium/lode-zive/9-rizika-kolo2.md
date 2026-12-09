# 9-rizika — kolo 2

## Kde ustupuju

**E. Druhé klepnutí u rozpravy — ustupuji, s podmínkou.** 1-ergonomie má
pravdu, že rozprava je úkon tahu v klidu na břehu. Druhé klepnutí v tom
nic nehlídá. Hlídat se má to, co se zamyká. Riziko z kola 1 (nález 9) mělo
dvě části: neuložená změna nastavení se rozpravou ztratí a člověk nevidí,
co zamyká. Po shodě č. 3 je nastavení sbalené pod čarou, takže první část
platí ještě víc: checkbox přepnutý v rozbaleném řádku a pak klepnutí na
„Rozprava" v jiném formuláři změnu potichu zahodí (`page.tsx` ř. 324
a ř. 247 jsou dva samostatné `<form>`). Podmínka: **přímo u tlačítka
rozpravy stojí jedním řádkem uložené nastavení, které se zamkne**
(„zamkne se: posádky jen sebe · ven nic · polohy začnou chodit"), čtené ze
serveru, ne z formuláře. Pak druhé klepnutí nechci.

**C. Podvržená poloha a bod z budoucnosti (nález 8) — ustupuji z první
stavby.** Příznak `Podvrzeny` nese jen API (`PolohySprava.cs` ř. 537–540 ho
do snímku nepřenese), takže bez změny kontraktu nejde. Jde o vzácný případ.
Do makety ho nedávám, do závěru jako dluh API ano. Bod z budoucnosti umí
web poznat sám (`casGps > ted`), ten patří do první stavby jako „poloha
nejistá", ne „hlásí se".

## Kde držím

**A. Jeden výstražný stav, ostatní klidné — držím princip, jméno pouštím.**
5-jachting mě přesvědčil, že „ztratila se" je stejný planý poplach jako
„nehlásí se". To slovo stahuji. Pravidlo ale držím: **výstražný je jediný
stav** a definují ho data, ne slovo. Loď měla v dnešním dni polohu, teď
mlčí a nemá dojezd ani kód. Všechno ostatní je klidné: *zatím nic* (ještě
se neozvala), *bez telefonu*, *odepnutý*, *v cíli*, *kód*. Pro jméno beru
tvar 5-jachtingu podle zařízení, tedy pro výstražný stav **„tracker mlčí
6 min"** s minutami. Klidné „zatím nic" minuty nemá. Konečné slovo ať
vybere 4-jazyk. Proti 2-designu: tabulka šesti značek je v pořádku, ale
**výstražnou barvu a nahoře ve frontě smí mít jen tenhle jeden stav**.
Když jich bude šest stejně silných, za týden se přestanou číst (7-psycholog,
habituace). Na otázku 2-designu z kola 1 odpovídám ano: eskalovat smí,
ale jen tenhle stav a od prahu, který řekne 5-jachting.

**C. Příznak „v dnešním dni už hlásila" — moderátorova poznámka mění moji
pozici k lepšímu.** API ho nepotřebuje. `LodeAsync` vrací polohu každé
lodi, která má bod od otevření okna, i když je bod starý
(`PolohySprava.cs` ř. 512–540). Loď bez bodu v okně dostane `Bez(...)` se
`sirka = null` (ř. 500–502, 533–534). Proto:
- `stav = Nedostupna` a `sirka ≠ null` → v okně hlásila, teď mlčí → **výstražný**;
- `stav = Nedostupna` a `sirka = null` → dnes ještě nic → klidné „zatím nic".

Spočítá se to ve webu, z dnešního snímku. Webová `/snimek` k tomu může
přibrat klíče (bez telefonu / odepnutý) a dojezdy s kódy rozjížďky. Tím
5-jachtingovo jádro „pole minus dojeté minus odstoupivší" spadá do první
stavby, ne až po změně API. **S jednou podmínkou, viz Nové, bod 1.**

**F. Odebrání klíče z obrazovky dne vypustit — držím.** Druhé klepnutí
(1-ergonomie) řeší překlep, ale ne rozsah: pořadatel jedné zastávky i tak
zruší klíč lodi napořád (`KliceSprava.cs` ř. 336–345,
`KliceEndpoints.cs` ř. 177–191). Kapitán to nemá jak tušit. Na obrazovce
dne zůstane:
- v přehledu pole stavy *bez telefonu* a *odepnutý* (ten s tím, kdo
  a kdy odepnul), jako součást fronty „na koho se čeká";
- **Odepnout / Připnout** u řádku lodi, rozbaleného. Za probíhající
  rozjížďky s větou 5-jachtingu *„z téhle rozjížďky pak nebude stopa"*.
  Vždy s větou *„platí i na další regaty, dokud ho nikdo nepřipne"*, protože
  odepnutí je dnes vlastnost klíče, ne regaty (`KliceSprava.cs` ř. 262–270),
  a telefon se umí připnout sám (ř. 209–214);
- odkaz *Moje lodě* pro párování a odebrání, kde to dělá kapitán.

Zbytek oddílu Telefony (seznam klíčů po lodích) na obrazovku dne nepatří.

## Kde jsme se shodli

- Shodu č. 6 o zamrzlém stáří beru jako svou. Doplňuji jedinou věc:
  **během přepnutí do „data jsou N min stará" nesmí žádný řádek ukazovat
  „hlásí se"**. Dnešní stav řádku spočítal server někdy dřív.
- Shoda č. 8 o uzavření dne: věta následku musí počítat lodě
  **s výstražným stavem i s „tracker mlčí"**, ne jen ty, které se hlásí
  z vody. Loď s vybitým telefonem venku je přesně ta, kterou uzavření
  „schová". Po uzavření ukázat `zbylo` z odpovědi API (`akce.ts` ř. 62–66
  ho dnes zahazuje).
- Shoda č. 10: bez telefonu ≠ nehlásí se. K tomu ≠ odepnutý (5-jachting
  se v kole 1 ptal mě, odpověď je ano: tři stavy, tři úkoly).
- **B, jedna věta:** skupinu „v přístavu" nekreslit, dokud regata nezná
  polohu přístavu. Odvodit ji z „daleko od trati" je přesně ten výrok o
  bezpečí, který nikdo neudělal.
- **D, jedna věta:** rizikově neutrální. Jen „Kde" u lodi, která mlčí,
  musí nést stáří („u 2 před 9 min"), jinak čte jako současnost.
- **3-ux se ptal:** poslední známou polohu lodí po zavření okna ukazovat
  dál, s časem a s nápisem „den uzavřený". Schovat ji by bylo horší.
- **5-jachting a 7-psycholog k „všichni v přístavu":** obrazovka nikdy
  nenapíše „všichni jsou venku / doma". Nejvýš **„podle trackeru: na vodě
  0, nevíme o 2"**. Kontrolní listinu komise nenahrazuje.

## Nové, co vylezlo z cizích posudků

1. **Skládání víc volání v `/snimek` je nové místo pro tiché selhání.**
   Když spadne dílčí volání (klíče nebo dojezdy), route nesmí doplnit
   výchozí hodnotu. Prázdné klíče by z celého pole udělaly „bez telefonu",
   prázdné dojezdy by nikoho nepustily do cíle a hlavně by nikoho
   nepřesunuly z výstražného stavu. **Každý rozměr nese vlastní stav
   „neznámo"** a souhrn ho řekne nahlas („cíl a kódy se teď nedaří
   načíst"). Dnešní `snimek/route.ts` vrací na jakoukoliv chybu 502. To je
   poctivé pro jedno volání, pro tři to nestačí.
2. **Rozprava se nekoná a nic se nezaznamenává, potichu** (5-jachting,
   nález 6). Je to tiché selhání stejné váhy jako zamrzlé stáří: ve dni
   regaty bez otevřeného okna appka hlásí „čeká na rozpravu" a obrazovka
   dne mlčí. Hlava musí ve dni regaty bez okna říct **„dnes se nic
   nezaznamenává"** jako stav, ne jako tlačítko vespod.
3. **Dva zdroje stavu okna** (3-ux): „Uzavřít den" z jednorázového načtení
   pod živým „okno neběží". Riziko je i opačné. Nastavení načtené ráno a
   odeslané po zámku server odmítne (`NastaveniSprava.cs` ř. 88–89), ale
   před zámkem vyhraje poslední zápis potichu. Stav dne i zámek brát ze
   snímku.
4. **„Výstraha" na tabuli není výstraha posádkám** (navazuje na 5-jachting,
   nález 7). Pořadatel, který za bouřky vyvěsí *výstrahu*, si může myslet,
   že varoval vodu. Tabule visí v hospodě. Jestli ji appka posádkám
   neukazuje, potřebuje druh „výstraha" větu „uvidí tabule, ne lodě na vodě".

## Co bych potřeboval vědět

- **Filip:** vidí posádky zprávy z tabule v appce? Na tom visí bod 4 výš.
- **5-jachting:** práh, po kterém přejde „tracker mlčí" do výstražného
  stavu. Navrhuji 5 min (`PolohySprava.Starne`), ať se nevymýšlí čtvrté číslo.

## Podmínka

Revize neobstojí, dokud obrazovka ve **třech** situacích tvrdí „hlásí se"
nebo „v pořádku" o lodi, o které nic neví: po výpadku obnovy, při
spadlém dílčím zdroji v `/snimek` a ve dni, kdy nikdo neotevřel okno.

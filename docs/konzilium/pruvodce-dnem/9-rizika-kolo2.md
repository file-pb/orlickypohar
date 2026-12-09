# 9-rizika — kolo 2

## Kde ustupuju

**S2: nevratné tlačítko smí být v průvodci, ale vždy jen jedno.** Beru třetí cestu
z moderátorského zápisu. Riziko, které jsem hájil, není „tlačítko v průvodci“, ale
„několik nevratných tlačítek v jednom okně, ruka trefí to, na které je zvyklá“.
Splní to tahle pravidla:
- v průvodci je vidět nejvýš **jedno** nevratné tlačítko, a to to, které je na řadě
  (*Otevřít den* v Rozpravě, *Uznat* ve Výsledcích). Ostatní jsou jen stav;
- každé má druhé klepnutí s větou z dat a potvrzení neleží na místě prvního klepnutí
  (shoda s Loděmi živě, bod 11);
- **úkon má jedno místo** (3-ux). Co se přestěhuje do průvodce, z karty zmizí
  a zůstane tam jen jako stav. Dvě místa znamenají dvě věty následku a dvě sady práv;
- tlačítko se ukáže, jen když ho pustí příznak z API (`smi*`, `jdeUznat`). Na
  `co-smim` se nevisí, tam už jsou práva opsaná a rozešla se (Z3).

Filip tím ušetří 2 navigace na každý nevratný úkon (1-ergonomie).

**S4: fázi smí v první verzi odvodit web, ale na jediném místě.** 1 a 2 potřebují
kreslit hned a 3-ux navrhuje `web/lib/den-regaty.ts` po vzoru `karta-rozjizdky.ts`.
Souhlasím pod dvěma podmínkami:
1. pořadí důkazů z kola 1 (Uzavřeno > Výsledky > Na vodě > Rozprava > Příprava);
   chybí-li kterákoli složka, fáze je „neznámo“, ne odhad (3-ux, 7-psycholog);
2. modul má test na rozpor os. Typicky „rozjížďka `Probiha` bez okna“: start okno
   nepotřebuje (`KonecDneSprava.cs:244-253`) a takový den je skutečný, ne vymyšlený.

## Kde držím

**S3: co brání (všechno rozhoduje server, web jen ukáže větu).**
1. regata je zrušená, nebo ještě není vypsaná. Den na nevypsané regatě by skončil ve
   slepé uličce, protože uznání chce `Vypsany`/`Odjety` (`Uznani.cs:220-223`);
2. dnešek v Praze leží mimo `Datum…DatumKonce`. Opravuji se: v kole 1 jsem psal ±1 den
   kvůli 24hodinovce, jenže ta přetéká **koncem**, ne začátkem. Okno začíná v den
   regaty, takže kontrola je přesná. Tím odpadne páteční „zkouška trackeru“, která
   na sobotu zamkne listinu (`PrihlaskySprava.cs:719-721`).

Ostatní jen upozorní, přesně podle tabulky 5-jachting: směrnice, trať, nevyřízené
přihlášky, velitel, souhlasy, telefony. Brána jen na webu je druhé Z3 (3-ux). Kontroly vrací server ve tvaru `podminky` stejně jako uznání,
a to i v první verzi, kdy fázi skládá web. Rozdělení „brání / upozorní“ nesmí žít ve
dvou kopiích.

**Vrátit otevřený den: doporučuji ano.** Lhůta 15 min, jen když od otevření nepadl
start (`StartV`), okno nemá trasu a nikdo mezitím nesáhl do listiny. Vrácení okno
smaže, odemkne nastavení a zapíše se do okolností dne. `PoRozpraveAsync` čte „existuje
okno“, takže smazáním se listina sama vrátí. Bez vrácení je rozprava **jediný úplně
nevratný úkon dne** a průvodce ji staví na první místo. Kontrola data pokryje omyl
„špatný den“, ale ne omyl „správný den, prezence ještě běží“. Ten dnes stojí jen to,
že listinu musí dodělat rozhodčí. Je to levné, ne zdarma, a vrácení je malá změna
na serveru, ne nový stav.

**S1 (c): poslední zastávka je *Uznáno*/*Hotovo*, ale bez úkonu, který by k uznání
přibalil *Odjeto*.** Odpovídám na otázku 4-jazyk: ano, vadí. Uznání jde vzít zpět
(`UznaniSprava.cs:228`). *Odjeto* se z regaty, která se počítá do poháru, nevrací
(`Kalendar.ProcNejdeZpetZOdjete`, PLAN 27. 11.). Svázat vratný úkon s nevratným dá
nevratný úkon. *Odjeto* se navíc už dnes dělá samo: dělá ho *Jedeme do přístavu*
s „regata končí“ a veřejnými výsledky (`KonecDne.cs:280-281`), jinak ho udělá automat.
Poslední zastávka proto **jen ukáže stav** („regata odjetá · zavře se sama v …“).

**Jak rozplést slova (návrh pro Filipa):** jedno slovo, jeden úkon.
- *Jedeme do přístavu* je jediný konec dne (API `konec-dne`), jen v appce.
- Okno se jmenuje **záznam poloh**. Jako úkon *Ukončit záznam poloh*, jen pořadatel,
  na Lodích na vodě, v průvodci jen stav „polohy do 17:50“ (4-jazyk, beru celé).
- **„Uzavřít den“ jako tlačítko nevzniká.** *Hotovo* se rozsvítí z dat: uznáno, na
  poslední den. To je Filipovo pivo bez dalšího klepnutí (souhrn 7-psycholog).

**S1 (b): návrat do přístavu je podstav na začátku *Výsledků*, ne vlastní zastávka.**
Zastávka bez úkonu je krok navíc. Věta podstavu ale musí říct, **co
se vrácením nevrátí**: zamčené zápisy (`ZamkniDojeteAsync`, `KonecDneSprava.cs:318`),
odjetá regata (ř. 176-180) a záznam poloh, pokud ho mezitím ukončil web (ř. 211-216).
Bez toho „vrátit do 15:27“ slibuje plné zpět.

**S1 (a): Rozprava jako zastávka, úkon *Otevřít den*.** Shoda s 4-jazyk. Odškrtne ji
otevřené okno. Druhé klepnutí jmenuje **všechny tři
zámky**, listinu na prvním místě: „Startovní listinu pak mění jen rozhodčí. Posádky
uvidí… Telefony od teď posílají polohu.“ Lodě živě (bod 11) listinu vynechaly.

## Kde jsme se shodli

- **S5: prohlášení ano, jedno druhé klepnutí.** Prohlášení 5-jachting („žádný protest
  ani žádost o nápravu neleží neprojednaná“) bude **věta potvrzení**, ne zaškrtávátko.
  Zaškrtávátko se za týden odklikává naslepo (7-psycholog, únava). Zkrácení lhůty je
  ve stejném druhém klepnutí **samostatný řádek, výchozí nezkracovat**. Ukáže se jen
  tehdy, když lhůta běží, a s důvodem. Krok navíc tedy jen v případě, kdy se zkracuje.
  Uznání vratné je, zkrácení lhůty po vzetí uznání zpět nevím, viz otázku níž.
- **S6:** hlavní je osa dne, nad ní řádek „2. den ze 2“ a *Uznáno* jen poslední den
  (5-jachting, 3-ux). Jedna osa to unese.
- **S7:** „Den regaty“. **Z1:** držet, beze změny.
- **Tři stavy, neznámo není ✓** (7-psycholog). Beru sabotáž, o kterou si řekl:
  z odpovědi `…/uznani` vynechat jednu skupinu a dlaždice musí ukázat „neznámo“
  (dnes ukáže ✓, `brana.tsx:42-44`). Druhá sabotáž: složka průvodce, která
  nepřijde, nesmí rozsvítit *Hotovo*. Podle pravidla o sabotáži patří k tomu i otázka,
  co ta zkouška nevidí: podmínku, kterou server pošle jako splněnou omylem.

## Nové, co vylezlo z cizích posudků

1. **Automatická obnova a nevratné tlačítko se nesnesou** (3-ux: obnova po 5 s v Na
   vodě). Když se fáze přepne pod rukou, změní se i tlačítko, na které člověk míří.
   V druhém klepnutí by to bylo potvrzení úkonu, který už neplatí. Návrh: automaticky
   se obnovuje **jen fáze bez tlačítka** (Na vodě, kde podle shody 3 tlačítko není).
   Jinde jen po vlastní akci, s časem stavu; zastaralý úkon odmítne server (`KonecDne.cs:245-258`).
2. **Číslo dne nebrat z `okno.Den`.** Počítá se z počtu oken (`OknaSprava.cs:95`),
   takže omylem otevřený den ho posune a „2. den ze 2“ bude lhát celou regatu.
   „Ntý den z M“ ber z kalendáře (`Datum…DatumKonce`). Okno řekne jen to, jestli
   dnes běží.
3. **„Regata končí“ omylem v 1. den dvoudenní regaty** udělá `Odjety` a vrácení stav
   nevrátí (`KonecDneSprava.cs:176-180`). Průvodce to musí ukázat jako rozpor („regata
   odjetá, vypsaný konec je zítra“), ne jako *Hotovo*.
4. **Zamknout rozjížďku jedním klepnutím z fronty** (1-ergonomie) zamyká zápis,
   který člověk neviděl. Vratné to je (rozhodčí vrací k revizi), ale navrhuji
   jedno klepnutí jen tam, kde se snímky obou zapisovatelů shodují. Jinak odkaz na
   porovnání. *Neověřeno, jestli API rozdíl zapisovatelů vydává.*

**Otázky:** 5-jachting: obnoví vzetí uznání zpět zkrácenou lhůtu? Filip: vrátit otevřený den do 15 min?

## Podmínka

Žádný nevratný úkon v průvodci bez **brány na serveru**, která vrací důvod, a bez
druhého klepnutí, jehož věta jmenuje **každý zámek, který úkon zamkne**, u rozpravy
i startovní listinu.

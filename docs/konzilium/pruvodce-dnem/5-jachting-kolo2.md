# 5-jachting — kolo 2

## Kde ustupuju

- **S1 (b): návrat do přístavu není vlastní zastávka.** Ustupuju většině.
  Lhůta běží od dojezdu, ne od návratu, takže *Jedeme do přístavu*
  pravidlový předěl není. Je to hlavička zastávky Výsledky: „Do přístavu
  v 15:12 (AP nad A) · vrátit do 15:27 · na vodě ještě 2 lodě · lhůta do
  17:12“. Rozhodčí za zastávku navíc nic nedostane.
- **S1 (c): poslední zastávka se jmenuje „Hotovo“** (4-jazyk), ne „Uznáno“.
  Obsah si ale nechávám: Hotovo = **uznáno** (a zveřejněno). Není to zavřené
  okno poloh. Rozplétání slov níž.
- **Opravuju sám sebe (kolo 1, Co je dobře 3).** Zkrácení protestní lhůty
  jsem pochválil. Pravidla ho ale nedovolují tak, jak ho dnes appka podává.
  Lhůtu dává směrnice. Bez ní platí výchozí 2 h, které kód cituje
  (`Protesty.cs:72`). Změna směrnice musí být písemná a vyvěšená (ZPJ 90.2(c)).
  Protestní komise smí lhůtu z dobrého důvodu **prodloužit**, zkrátit ji
  nesmí nikdo. Protest podaný v původní lhůtě je platný, i když už je
  „zkráceno“. Zkrácení v praxi drží jen tehdy, když se všechny lodě vzdají
  („nikdo nic nemá“). Viz S5.

## Kde držím

- **S1 (a): Rozprava je zastávka**, úkon v ní je *Otevřít den*. V datech je
  to jen okno, to beru (3-ux). Pravidlový okamžik to ale je. Rozpis
  přihlašování po ní uzavírá: *„Po rozpravě už nesmí“*
  (`OPONENTURA-ROZHODCI.md:384`). Na rozpravě se setne start a potvrdí listina
  a trať (`:213-214`). Zastávka s jedním tlačítkem nepřidá krok, který by se
  nedělal tak jako tak.
- **S1, rozplétání „uzavřít den“.** Jedno slovo, jeden význam:
  - *Uzavřít den* se v průvodci **nepoužívá** pro zavření okna poloh.
    Dnešní tlačítko v trackeru se přejmenuje na „Ukončit záznam poloh“
    (sloveso dá 4-jazyk) a v průvodci je to stav v patě, ne zastávka.
    Z3 platí dál: pořadatel ručně, jinak samo za 90 min.
  - Filipovo „uzavření dne“ je zastávka **Hotovo**. Dosáhne se jí uznáním
    a žádné vlastní tlačítko nemá. U vícedenní regaty den 1 končí řádkem
    „den 1 odjetý, lhůta za den 1 uplynula“, Hotovo je až po uznání.
- **S2: třetí cesta, v průvodci vždy jen jedno nevratné tlačítko**, a to to,
  které je na řadě. Ostatní úkony jsou stav s odkazem na svou obrazovku.
  Z oboru: na vodě to platí taky. Startér má v ruce vždy jedno znamení,
  které je na řadě, ne celou sadu vlajek. Uznání je navíc vratné
  (`UznaniSprava.cs:228-242`). Opravdu nevratné je jen *Otevřít den*, a proto
  S3.
- **S5: jedno prohlášení v druhém klepnutí *Uznat*, zkrácení lhůty jako
  zvláštní řádek** (souhlas s 9-rizika). Tvar podle pravidel:
  - prohlášení: „Žádný protest ani žádost o nápravu neleží neprojednané“
    (ZPJ 63: podaný protest se musí projednat);
  - zkrácení lhůty jen jako „**všechny lodě se vzdaly protestu**“, ne jako
    „zkrátit na teď“. Pod tím věta „protest podaný do 17:12 je pořád platný,
    uznání pak vezmi zpět“;
  - po uznání řádek „žádost o nápravu bodování do 24 h po vyvěšení výsledků
    (ZPJ 90.3(e))“. Zelené Hotovo tak nelže o tom, co se ještě smí stát.
  Zvlášť a vratně ne. Druhé vratné prohlášení by byl úkon navíc bez
  pravidlového důvodu, protože uznání je vratné samo.
- **S6: hlavní je osa dne**, nad ní jeden tenký řádek regaty „Den 1 · Den 2 ze 2“
  (blízko 3-ux, jen užší). Rozhodčí žije v dni, regatu uznává jednou. Lhůta
  **po dnech**: směrnice ji obvykle váže na poslední rozjížďku dne. Kód dnes
  bere maximum přes celou regatu (`Uznani.cs:174-175`), a u dvoudenní regaty
  tak v sobotu večer žádnou lhůtu neukáže.

## S3 — co podle pravidel a rozpisu brání otevření dne

**Brání** (všechno jsou omyly, které pravidla vylučují; souhlas s 9-rizika
bod 2, s pravidlovým podkladem):

| Kontrola | Proč brání | Zdroj v datech |
|---|---|---|
| Regata zrušená | závod, který se nekoná, nemá den | `StavZavodu.Zruseny` |
| Regata nevypsaná | bez vypsání nejsou platné přihlášky (ZPJ 25.1) a ZPJ se pro pohár neprohlásily (89.2(a), J1.1(2); `PLAN.md:9835-9839`) | `StavZavodu` < `Vypsany` |
| Den mimo termín z vypsání (±1 den kvůli 24hodinovce) | vypsání stanoví datum závodu (J1); jiný den není tenhle závod | `Datum…DatumKonce` |
| Regata už uznaná | výsledky jsou zamčené, nový den by jel mimo ně | `uznano` |

**Nebrání, jen upozorní:** směrnice nevyvěšená, protože ZPJ 25.1 ji chce před
závoděním, ne před rozpravou, a oficiální vývěskou je zatím tabule
(`PLAN.md:6344`). Dál trať nepřijatá (ZPJ 27.1, do vyzývacího znamení),
nevyřízené přihlášky, velitel, pomocník, souhlasy a telefony, protože to
všechno je zvyk, ne předpis. **Bránit musí server**, ne jen průvodce
(shoda 4).

**Vzít otevřený den zpět do 15 min: doporučuji ano**, ale jen dokud nic
nezávisí:
- nepadla procedura ani start;
- nepřišla trasa;
- rozhodčí po rozpravě nesáhl do listiny.

Důvod z oboru: zámek listiny stojí na pravidle rozpisu „po rozpravě se
nepřihlašuje“. Když rozprava neproběhla (pátek, „zkusím tracker“), zámek
nemá oporu a drží pozdní loď mimo závod bez důvodu, který by obstál
v žádosti o nápravu. Vrácení musí vrátit i počítadlo dne, jinak „Den 2 ze 2“ lže.

## Kde jsme se shodli

Bydliště v okně regaty, jeden průvodce pro role, na vodě bez tlačítka tahu,
tři stavy, upozornění místo bran před rozpravou. Z1 nekomentuji (stojím za
doporučením z kola 1).

**S4: fázi a kontroly vrací API** jedním polem a `podminky` ve tvaru uznání.
Z oboru jediný důvod, ale tvrdý: lhůta, zámek listiny a brána uznání jsou
pravidlové hranice a server je už vynucuje (`Uznani.cs`, `PrihlaskySprava.cs:716-721`).
Druhý výpočet téže hranice ve webu je druhá pravda o tom, jestli se smí
protestovat nebo přihlásit, a ta se jednou rozejde (Z3 je důkaz).

**S7: „Den regaty“**, v pruhu *Den*. Souhlas.

## Nové, co vylezlo z cizích posudků

- **Den bez otevřeného okna je skutečný** (9-rizika bod 3). Druhý den bývá
  rozprava krátká, nebo rovnou na vodě. Start bez okna proto musí být
  výstraha „telefony nezaznamenávají“, ne pád zpátky do Přípravy. Pravidla
  rozpravu nevyžadují (lode-zive `ZAVER.md:127`).
- **Vrácení *Jedeme do přístavu*** (9-rizika bod 4). Z pravidel: když AP nad A
  vyvěšené na vodě a vrácené v aplikaci, lodě to neuvidí. Signál na vodě
  platí, dokud se nevyvěsí jiný. Věta vrácení má proto říct „na vodě dej
  nové znamení“, jinak jedou domů lodě, které podle aplikace závodí.

## Podmínka

Průvodce nikdy neukáže „vše hotovo / připraveno k uznání“ jen podle lhůty.
Druhé klepnutí *Uznat* nese prohlášení rozhodčího o protestech
a „zkrácení“ lhůty smí znít jen jako „všechny lodě se vzdaly“.

# 4-jazyk — kolo 3

## Kde ustupuju

**D, pole v přihlášce a slovo pro pořadatele.** Moje „Na palubě navíc,
mimo stálou posádku“ a „navíc: {jména}“ (kolo 2) padají. Kolo 2 uzavřelo,
že „navíc“ dělá z člověka druhou kategorii (7, kolo 2). Beru znění
5-jachtingu (kolo 2, tabulka): pole **„Posádka na regatu“** s nápovědou
„jen kdo nepatří ke stálé posádce“. Pořadatel čte totéž, **„posádka na
regatu“**.

**Oprava faktu z mého kola 2.** „FxCK Cancer“ jsem uvedl jako jméno lodi.
V `data/2026-nanecisto.json` je to **regata** (`zavody[]`, 11. 7. 2026),
lodí tak nejmenuje nikdo. Pravidlo „jméno za slovem“ tím neslábne, spíš
naopak: platí pro loď („SEA MOUSE III“, „MODRÉ CAFE“) i pro regatu
(„na regatu FxCK Cancer“).

## Kde držím

**δ, pravidlo pádu.** „Jen na Radavskou regatu“ (2-design, kolo 2, ř. 51)
a „Na regatu Orlík“ (7, kolo 2) obcházejí pravidlo. První tvar se ze jména
„Radavská regata“ strojově neudělá, druhý název v datech není. Skloňuje se
jen slovo *regatu*, název zůstane v 1. pádě.

**δ, jeden řetězec pro nejdelší název v datech.** Názvy regat v datech
2026 jsou Jarní vítr, Radavská regata, 24hodinovka, Izolepa, FxCK Cancer,
Radavský pohár, O pohár Vltavy, Pohár Slunce. Nejdelší je „Radavská
regata“ (15 znaků).

> **Na regatu Radavská regata** — 25 znaků

S datem konce se do stropu 30 znaků nevejde. „Na regatu Radavská regata ·
do ne 13. 12.“ má 41 znaků a vešlo by se jen s useknutým názvem. Proto
navrhuju **datum do detailu řádku osoby**, kde dnes stojí „vidí loď
v appce · od {datum}“ (`moje-lode/page.tsx` ř. 337). Řádek osoby na regatu
pak má detail **„do ne 13. 12.“** (13 znaků). 7-psycholog tím má konec
u každého jména, ne jednou nad skupinou.
Návrh 5-jachtingu „Posádka na regatu Radavská regata“ (33) strop
přetéká a opakuje slovo *posádka* nad seznamem posádky. „Stálá posádka“
proti „Na regatu …“ nese protiklad sama.

**δ, pruh pod QR na regatu.** Řádka 2 (co sken udělá): **„Posílá polohu
do konce regaty“** (29). Je souběžná se stálým „Telefon bude posílat
polohu“ (27, 2-design kolo 2). Řádka 3 (platnost): **„platí do ne 13. 12.“**
(19). Tím se vyřizuje i 8-pr „Telefon posílá za loď jen na regatu“
(35, kolo 2, ř. 78).

**ζ, znění „odkdy“.** Kdo klíč na regatu vydá večer předem, dá telefonu
klíč, který ještě neplatí (3-ux kolo 2, ř. 107–109). „Dnes jedeš na lodi B“
by večer lhalo. Den se píše celým jménem, karta závodníka na to místo má.

| Kdy | Karta závodníka a věta po skenu |
|---|---|
| před oknem regaty, jednodenní | „**V sobotu 9. 5.** jedeš na lodi B. Do té doby posíláš za loď A.“ |
| před oknem, vícedenní | „**Od soboty 23. 5. do neděle 24. 5.** jedeš na lodi B. Do té doby posíláš za loď A.“ |
| v okně regaty | „Dnes jedeš na lodi B. Po regatě zase posíláš za loď A.“ (uzavřeno v KOLO3) |
| bez stálého klíče | druhá věta: „Do té doby telefon polohu neposílá.“ |

„Od … do“ záměrně nepíšu u jednodenní regaty. „Od soboty“ by nechalo
otevřené, do kdy, a konec stejně říká věta v okně. Den z data skládá appka
(`so` → „v sobotu“, „od soboty“). Jsou to dva tvary pro každý ze sedmi dnů, pevný seznam, žádné
skloňování jmen. **7:** stačí to? **3-ux:** platí, že okno klíče na regatu
začíná dnem regaty, ne hodinou? Kdyby začínalo hodinou, přibude „od 8:00“.

**ζ, „Ukončit dnešek na lodi B“** (7, kolo 2). Do sporu, jestli to stavět,
nevstupuju. Kdyby se stavělo, jazyková podmínka zní: tlačítko **„Skončit
na lodi B“** a výsledek **„Posíláš zase za loď A.“** Slovo „dnešek“ by
u vícedenní regaty lhalo.

## Varianty k hlasování

**δ, kde stojí datum konce u posádky na regatu.**
1. **Návěští bez data, datum v detailu řádku.** Návěští „Na regatu Radavská
   regata“ (25), detail osoby „do ne 13. 12.“. Nic se neuseká. Cena stejná
   jako varianta 2, jde jen o text.
2. **Datum v návěští, název s výpustkou.** „Na regatu Radavská… · do 13. 12.“
   (32, přes strop). Na 30 znaků by se název usekl na „Radavs…“. Platí
   pravidlo 2-designu, že se zkracuje jen název.

Doporučuju 1. Varianta 2 usekne právě to, podle čeho člověk regatu pozná.

## η. Pořadí stavby

Moje podmínka (jméno osoby na regatu dřív než pole v přihlášce) v pořadí
6-byznysu sedí: slovník je v kroku 0. Chybí ale **výslovné místo pole
přihlášky**. Rámec ho má jako krok 4 (`posadka-na-regatu/ZAVER.md` bod 9)
a v pořadí 6-byznysu po kole 2 není. Ať 6-byznys napíše, že pole bere
jméno ze slovníku z kroku 0.
Druhá věta: test holého „ročník“ (5, kolo 1) patří do kroku 0 **až po
opravě** „Ročník {rok}“ v `menu.tsx` ř. 82, jinak padne hned.

## Podmínka

Bez slovníku z kroku 0 (sada D, slovesa E, pravidlo jména za slovem) se
nestaví žádný nový text: ani `/pripojeni` „dnes“, ani pruh pod QR, ani
věty karty závodníka. Jinak vzniknou znovu tři jména pro jednu věc.

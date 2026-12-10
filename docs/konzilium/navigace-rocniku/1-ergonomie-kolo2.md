# 1-ergonomie — kolo 2

Prohlížeč jsem v tomhle kole nepoužil. Čísla jsou z kola 1 (390 × 844,
`filip`) a z kódu. **Pod kým jsem měřil:** všechno jako `filip`. Cookie
přepsanou na `milos` jsem zachytil až na detailu lodi (`?lod=23`) a ten
jsem změřil znovu. Seznam Lodí ještě ukazoval obsah pro správce, takže
`filip` platil i pro Přihlášky ročníku, měřené těsně před ním.

## Kde ustupuju

**A — krok vpřed na každém řádku regaty (proti 5-jachting, 9-rizika,
6-byznys).** Z kódu jsem v kole 1 přehlédl, že kroky vpřed už mají druhý
domov: `PataRegaty` se `sVpred` (`stav-regaty.tsx:180–205`) stojí v patě
**sedmi** obrazovek okna regaty (Den, Rozjížďky, Přihlášky, Vypsání,
Směrnice, Trať, Lodě živě). Tlačítko na řádku Regat by tedy nebylo
přestěhování Kalendáře, ale druhé místo pro tentýž úkon. Návrh na každý
úkon jedno místo (zdůvodněno frekvencí: kdo úkon dělá a kde v tu chvíli stojí):

| Úkon | Jediné místo | Kdo a kdy | Klepnutí dnes → po |
|---|---|---|---|
| založit regatu/akci | *Regaty*, sbalené „Nová regata" nad seznamem | rozhodčí, leden | 2 → 2 |
| upravit termín a údaje | *Regaty*, sbalené `<details>` na řádku | rozhodčí, předsezóna | 2 + až 3 obrazovky → 2 + 0 |
| potvrdit termín | *Regaty*, tlačítko na řádku **plánované** regaty (dává ho jen server, rozhodčímu) | rozhodčí, dávka 8× v lednu | 2 + posun → 2 |
| vypsat | dlaždice *Vypsání závodu* (shoda s 5-jachting) | pořadatel, týdny předem | ze stávající stránky 1 |
| odjeto | pata okna regaty, „Stav regaty" | pořadatel, večer v Den regaty | viz níž |
| zrušit, kroky zpět, skrýt | pata okna regaty (už tam jsou, druhé klepnutí) | rozhodčí, výjimka | beze změny |

Potvrzení termínu na řádku hájím dál, protože **je to dávka**. Osm regat
přes okno regaty by stálo 8 × (řádek → posun do paty → tlačítko → zpět),
tedy asi 32 klepnutí a 8× tři obrazovky posunu. Na řádku je to 8 klepnutí.
Plánovaná regata se v den závodu nejede, takže výhrada 9-rizik (sousední
řádek v den regaty) se jí netýká. Pata pak *Potvrdit termín* nenabízí,
jinak by byl úkon na dvou místech.

**Odjeto v patě má změřenou cenu.** Na Den regaty (2 880 px) leží
„Stav regaty" na y 2 770, *Odjeto* na y 2 820. Je to 1 klepnutí a posun
o 2,3 obrazovky. Kotva `stav-regaty` existuje (`kotva="stav-regaty"`, ř. 203),
jenže na ni nic neodkazuje. Návrh: věta kroku *Jedeme do přístavu*
(`den-regaty.ts:325–339`) dostane odkaz `#stav-regaty`. Pak jsou to
**2 klepnutí bez posunu**, s náskokem asi 2 000 px. Z *Regat*: řádek
(aktuální nahoře, bez posunu) → kotva → *Odjeto* = 3 klepnutí. Dnes přes
Kalendář je to 2 klepnutí a 3 obrazovky posunu. Výsledek je zhruba stejný,
ale na místě, kde pořadatel v tu chvíli stojí. Odpověď 9-rizikům: od Dne
2 klepnutí, ne jedno. Druhé klepnutí je kotva, ne potvrzení.

**B — `/vysledky` na Co teď (3-ux, 5, 6), ne na Regaty.** Ověřil jsem kód.
`[serie]/page.tsx:237–249` dává „Opravit vrácené výsledky" každému, kdo
`smi(Organizator, serie, zavod)`, tedy i pořadateli celého ročníku.
„Uznat výsledky" (ř. 300–311) dostane jen rozhodčí, a uznává jen on. Žádná
role tak zrušením tabu cestu k frontě neztratí. 3-ux ať potvrdí, že
pověření na ročník projde `smi` s `zavod`. Ergonomicky Co teď vyhrává:
k rozjížďce z fronty je to 1 klepnutí (karty y 368–659, první obrazovka),
přes Regaty → řádek → *Rozjížďky* 2. Kdo měl záložku „Zápis výsledků",
chtěl frontu, ne seznam regat. Přesměrování musí nést dotaz (shoda 6).

## Kde držím

**D — jeden řádek na loď, ne dvě části pod sebou (proti 6-byznys).**
Nový důvod je ve číslech, ne v pocitu. Ve variantě „Přihlášky nahoře,
Lodě pod nimi" začíná kapitánská část až za 6 207 px Přihlášek, tedy za
7,4 obrazovky. Určit kapitána by pak stálo víc než dnes, kdy jde o samostatný
tab: dnes 1 klepnutí na tab, po variantě 0 klepnutí, ale 7,4 obrazovky
posunu a hledání. Tvar, který podepisuju (sloučení 2-design, 7, 9):

- řádek z dnešního řádku Lodí (51 px), **celý řádek jako odkaz ≥ 44 px**.
  Dnes je odkazem jen „posádka a kapitán →" o rozměru 149 × 18, a to u 37 z 37 řádků;
- nahoře jen lodě, na které se čeká, s plným *Schválit* přímo na řádku.
  Schválení tak zůstane na 2 klepnutích (dnes *Přihlášky* → *Schválit*;
  přes detail by to byla 3). Ostatní úkony až v detailu;
- detail: stavy přihlášky, kapitán (jen když kapitánské API vrátí data),
  na konci patka „Co se nedá vrátit" od 9-rizik;
- cesta „schválit novou loď a určit kapitána" klesne z **6 klepnutí, 2 přechodů mezi taby a ~5 obrazovek
  posunu** na **4 klepnutí, 0 přechodů, 0 posunu** (s kotvou, viz níž).

**Kotva patří do první etapy, i do byznysového minima.** `lode/page.tsx:217`
dnes vede na `?lod=` bez kotvy. Detail leží na y 2 823 z 3 953 a každé
otevření lodi stojí 3,3 obrazovky posunu. Oprava je řádek kódu: `#lod-{id}`
v odkazu a `id` na `<h2>` (ř. 247). Nezávisí na sloučení a ušetří asi
2 800 px na každé loďi. Je to nejlevnější ergonomický zisk celé věci,
levnější než přejmenování tabu.

**G — pracovní definici moderátora držím, s jednou podmínkou.** „Aktuální
= neuznaná a nezrušená" počítá **z uznání, ne z toho, co je venku**. Od
6. 12. 2026 je dojetá rozjížďka venku sama jako předběžná (`page.tsx:315`).
Kdyby se aktuálnost počítala z publikace, zůstaly by nahoře i regaty, které
už nikdo neotevře. Uvnitř horního oddílu řadit podle data vzestupně: nejdřív
minulá regata čekající na uznání, pak dnešní, pak budoucí. V mocku jsou
nahoře 2 regaty (Izolepa k revizi, Zkušební), v lednu všech 8 plánovaných.
To je v pořádku, protože v předsezóně jsou právě ony prací. Dvě zastávky téhož víkendu jsou
nahoře obě, což sedí.

*Přebije-li to Filip* na „jen dnešní/nejbližší": Izolepa (k revizi) spadne
do sbaleného oddílu, cesta k ní přes Regaty se prodlouží o 1 klepnutí,
přes Co teď zůstane 1 klepnutí. Ergonomicky to snesu, protože frontu nese
Co teď. Pak ale musí platit, že aktuální je regata **nejbližší od dneška
včetně**, ne „dnešní". Jinak by 13 dní ze 14 nebylo nahoře nic.

## Kde jsme se shodli

- Shody 1–6 z KOLO2 podepisuji beze změny.
- 2-design, bod 1: aktuální regata jako karta, ostatní dnešním 68px
  řádkem bez úkonů.
- 9-rizika, bod 1: akce po zápisu na nové adresy v témže commitu. Jinak
  odmítnutý zápis skončí bez hlášky. Ergonomicky jde o nejdražší chybu,
  protože úkon se opakuje naslepo.
- 7-psycholog, bod 4: jedna přechodová věta na cílové obrazovce. Na
  390 px stojí jeden řádek (~25 px) a jednu sezónu.
- **Cena opravy uzavřené regaty** (dotaz 2-design, 6, 7): dnes Zápis
  výsledků → řádek (posun na y 1 187) → rozjížďka = **3 klepnutí**. Po
  sloučení *Regaty* → rozbalit „Uzavřené" → řádek → *Rozjížďky* → rozjížďka
  = **5 klepnutí**, tedy **+2**, ne +1. U uznané regaty k tomu dnes i potom
  „Vzít uznání zpět" s druhým klepnutím (`uznani.tsx:98–128`). 7-psycholog
  chtěl +1. Šlo by to, kdyby řádek ve sbaleném oddílu vedl rovnou na
  `/vysledky/{regata}`. To nedoporučuju: oprava by tím obešla okno regaty,
  na kterém se shody 2 drží.

## Nové, co vylezlo z cizích posudků

1. **Zdvojení kroků vpřed už dnes existuje mimo Kalendář.** `PataRegaty`
   je v sedmi obrazovkách okna regaty a Kalendář je osmé místo. Zrušení
   tlačítek v Kalendáři tedy nic nebere, dokud pata zůstane (viz A).
2. **Pata okna regaty je ergonomicky daleko.** Na Den regaty leží 2,3
   obrazovky pod místem, kde pořadatel večer stojí, a kotva, která by to
   spravila, se nepoužívá.
3. **Pruh 5 tabů** (měří 2-design) dá při dvou sloupcích 3 řady, asi
   146 px místo 195. První řádek regaty se posune z y 434 na asi 385,
   takže se do první obrazovky vejde 6 řádků po 68 px. To je strop
   horního oddílu z G, pokud má být aktuální regata vidět bez posunu.

## Podmínka

**Aktuální regata musí být na 390 × 844 vidět bez posunu**: první řádek
horního oddílu v *Regatách* na y < 776 (844 − 68). Hlídat to má
`tools/dotyk-webu`, který už dnes měří stránky správy jako telefon proti
mocku dne regaty. Bez téhle kontroly se bod 1 z kola 1 (aktuální regata
devátá z devíti, y 1 009 až 2 391) vrátí s první regatou, která do horního
oddílu přibude, a nikdo si toho nevšimne.

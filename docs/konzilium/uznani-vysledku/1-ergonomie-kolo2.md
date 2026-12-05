# ergonomie ovládání — kolo 2

Odpovídám na A, B a F, kde jsem jmenovaný. Počty úkonů platí pro den se třemi
rozjížďkami jako v kole 1 (úkon = vědomé klepnutí nebo vyplněné pole).

## Kde ustupuju

### A. Zámek: ustupuju k 3-ux, podmíněně
Pro ergonomii vyjdou obě varianty na vodě stejně: **nula klepnutí navíc**.
Rozdíl je v klubovně, a tam vychází líp varianta UX (žádný zámek pro člověka
do uznání, uznání v jedné transakci přepne rozjížďky na `Schvaleno`):

| Rozhodnutí protestu (DSQ jedné lodi) | Úkony | Lidé |
|---|---|---|
| Dnes: revize → oprava → návrh → podpis | ≈ 9 | 2 (viz B) |
| Moje varianta (zamyká konec dne) + úkon „Zapsat rozhodnutí protestu" | ≈ 4 (otevřít, loď, kód, věta) a nový úkon | 1 |
| Varianta UX: zápis otevřený, DSQ rovnou do zápisu | ≈ 4 (otevřít zápis, loď, kód, uložit) | 1 |

Moje varianta kvůli zámku potřebuje k zápisu protestu nový úkon, varianta UX
ne. Méně pojmů, stejně klepnutí, jedno slovo „uzavřít" ubyde (4-jazyk 1).
Můj nález 4 (uznání zamkne, co je otevřené) je v ní obsažený.

**Podmínka ústupu:** 9-rizika potvrdí, že pozdě doručená fronta z telefonu
pomocníka narazí na revizi sady a po uznání na zámek, a nepřepíše DSQ zapsané
v klubovně. **Když to nepotvrdí, držím konec dne** („Jedeme do přístavu" zamkne
dojeté rozjížďky) a B pak řeší úkon 7-psychologa. Jiná varianta, která přidá
klepnutí na vodě, pro mě nepřichází v úvahu.

## Kde držím

### F. Předvyplněný důvod zkrácení, jedním klepnutím, v témže kroku jako uznání
- **Držím** proti tomu, aby zkrácení zůstalo samostatný formulář s psaným
  důvodem (`page.tsx:528-560`, `textarea required`). Uznání během běžící lhůty
  bude běžná cesta (shodují se se mnou 7-psycholog 3 a 5-jachting 2 nepřímo:
  protesty se řeší v klubovně dřív, než lhůta doběhne).
- **Věta k předvyplnění** (s jachtingem ji ještě sladíme, opírá se o jeho
  navrženou větu do směrnic, 5-jachting 5):
  > **„Rozhodčí v klubovně oznámil konec protestů, nikdo další se nepřihlásil."**
  Čas oznámení doplní server okamžikem úkonu, nepíše se. Volné pole zůstává jako
  druhá možnost pod ní.
- **Pravidlo moderátora (5b před prvním uznáním, 5-jachting 4 po něm) beru.**
  Ergonomicky to pomáhá: po fixaci lhůty nové uznání po opravě nechce zkrácení
  vůbec, takže oprava po uznání nestojí ty 4 úkony znovu. Jediná cena 5b:
  posune-li se dojezd po zkrácení, rozhodčí zkracuje znovu. Blok „Uznání" proto
  musí napsat proč („zkrácení platilo do dojezdu 15:02, rozjížďka 3 dojela
  později"), jinak to vypadá jako závada.
- **Když se rozhodne proti mně** (psaný důvod pokaždé): nejčastější cesta
  k uznání zůstane psaní věty na telefonu v hlučné klubovně. Dojem, ne měření:
  pod tlakem se napíše „ok" nebo „všichni souhlasí" a doklad, který měl
  zkrácení nést, zůstane prázdný.

### B. Rozhodnutí protestu: k variantě z A
- **Při variantě UX:** DSQ rovnou do zápisu, žádný nový úkon, žádná revize.
  Původ změny (7-psycholog 4) ať si server odvodí sám: změna kódu po
  `Dokoncena` se uloží s časem a autorem do historie zápisu. **Povinné pole
  „proč" ne**, je to úkon navíc na každý protest. Volitelná volba jedním
  klepnutím „po protestu" ano.
- **Při mé záložní variantě:** úkon 7-psychologa „Zapsat rozhodnutí protestu",
  tři pole (loď, kód, věta), věta předvyplněná „rozhodnutí protestní komise".
- **Revize v obou variantách zůstává jen pro chybu ze zápisu z vody.**

## Kde jsme se shodli

- Body 1–8 moderátora potvrzuju. K bodu 5 jedna věc: druhé klepnutí s
  přečtitelným souhrnem je +1 úkon v klubovně a obhájím ho. Na vodě by nešlo.
- Bod 2 (předběžné výsledky ven samy po `Dokoncena`, bez pushe) ruší můj
  dnešní největší úkon mezi rozjížďkami: 3 × 2 klepnutí (`page.tsx:603-675`).
- Fakt z B jsem ověřil, 7-psycholog má pravdu, viz Nové 1.

Bilance pro den se třemi rozjížďkami a jedním protestem, když projde shoda
a varianta UX: **na vodě 8 → 8, v klubovně ≈ 30 → ≈ 7** (uznání 2, předvyplněné
zkrácení 1, protest 4).

## Nové, co vylezlo z cizích posudků

### 1. Rozhodčí dnes sám opravu po protestu nedokončí
Ověřeno v kódu, ne převzato:
- z `KRevizi` vede jediný přechod, na `Navrzeno`
  (`Workflow.cs:193-197`: „Odsud se vrací jako návrh");
- přechod na `Navrzeno` patří `Role.Organizator` (`Workflow.cs:111-113`);
- `Role.Rozhodci` organizátora nepokrývá (`Identita/Prava.cs:82-88`, organizátora
  pokrývá jen `Organizator` nebo `Spravce`).

Rozhodčí, který má jen roli rozhodčího, vrátí rozjížďku k revizi, zápis v revizi
přepsat smí (`Zapis.cs:39-40`, `Pomocnik.cs:158-159`), ale zpátky do návrhu ji
dostane jen pořadatel nebo správce. Opravu tak dokončí, jen když má Miloš
u regaty i roli pořadatele (Filip, 3. 12.: „musel by mít v rolích rozhodčí
i pořadatel u většiny regat", `Workflow.cs:118-125`). U Izolepy a Vánoční, kde
pořadatel startuje sám a odjede, oprava visí v revizi. **Je to vada dnešního
kódu.** Varianta UX ji obchází (revize se k protestu nepoužije), moje záložní
varianta taky. Pokud by se stavělo podle původního návrhu, musí se opravit
zvlášť.

### 2. Uznání se zkrácením musí být jeden tok, ne dva formuláře
Shoda 4 (blok nad kartami) a 5 (druhé klepnutí) spolu s F dávají dohromady tři
prvky: zkrácení, souhrn a tlačítko. Kdyby zůstaly jako dnes vedle sebe (zkrácení
v rozbalovači, `page.tsx:528-560`, a podpis jinde), stojí uznání při běžící
lhůtě **≈ 6 úkonů** (rozbalit, čas, důvod, odeslat, Uznat, potvrdit). Jako
jeden tok jsou to **2–3**: „Uznat" → souhrn s větou „Lhůta běží do 17:40" a
volbou předvyplněného důvodu → „Uznat a zkrátit lhůtu". Na tohle se má myslet
při kreslení bloku, nejen při pojmenování.

### 3. Předběžné ven při `Dokoncena` se zápisem stále otevřeným
Při variantě UX bude zápis po „Ukončit rozjížďku" ještě otevřený
(`VysledkyEndpoints.cs:164-171`) a předběžná čísla ven už půjdou. Každé
dopsání z papíru je na webu vidět hned. Ergonomicky dobře (nic se neklepe),
ale 2-design a 7-psycholog by měli vědět, že předběžná čísla se budou měnit
i bez protestu.

## Podmínka

1. **Na vodě nesmí přibýt žádné klepnutí.** Ať se v A vybere cokoliv, rozhodčí
   mezi rozjížďkami klepne jen „Ukončit rozjížďku" (2) a na konci dne
   „Jedeme do přístavu" (2), jako dnes.
2. **Uznání během běžící lhůty je jeden tok s předvyplněným důvodem**
   (Nové 2): nejvýš tři klepnutí od otevření bloku po odeslání, bez psaní.

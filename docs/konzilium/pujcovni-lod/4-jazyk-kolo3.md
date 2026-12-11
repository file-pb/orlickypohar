# 4-jazyk — kolo 3

## Rozhodnutí

- **A — (b).** Nevzniká žádný nový pojem. Holé „kapitán“ zůstane jednoznačné
  a kormidelník je v modelu i u stolu vázaný na regatu už dnes
  (`Ucast.KormidelnikId`).
- **A2 — (b2).** Jazykově to sedí, pokud je „klíč kormidelníka“ jen jméno
  příznaku v kódu. Kormidelník na obrazovce uvidí úkon **„QR na regatu pro
  posádku“** (sjednoceno s `UKAZAT_QR_PRO_TELEFON`, `slovnik-kapitana.ts`
  ř. 62), žádnou novou roli.
- **E — (e1).** U stolu nepřibude žádná věta a volba. Odpadne tím řádka
  „Kapitán jen na dnešek“ a s ní slovo „dnešek“: klíč na regatu platí do
  poledne dne po regatě (`KliceSprava.cs` ř. 124–136). Podnět správci zní
  **„{loď} vypadá jako půjčovní loď“**.
- **G — znění pro (b).** Bez rodu, konec ohlášený předem, cesta zpátky.
  Důvod je u lodi, ne u člověka. Slovo „role“ ani „kapitán“ v něm není.
  - **Předem**, na pruhu QR od stolu a v appce po načtení:
    > *Za loď Ťuk vysíláš polohu do konce regaty Izolepa, nejpozději
    > v neděli ve 12:00. Ťuk je půjčovní loď: na každou regatu dostane
    > posádka nové QR.*
  - **Po konci**, řádek v appce a v *Můj účet* (bez úkonů, s odkazem):
    > *Regata Izolepa skončila a QR na regatu pro loď Ťuk s ní. Výsledky
    > najdeš ve výsledcích regaty. Pojedeš Ťuk znovu? QR ti dá pořadatel
    > u prezence.*

  Proti znění 7-psycholog (kolo 2, G): *„jsi jel jako kapitán“* je
  v mužském rodě. Web ani appka dnes tvar „jsi jel/byl“ nepoužívají (grep
  v kole 2). Slovo „kapitán“ se navíc s (b) nesnese. Jeho poslední dvě věty
  (otázka a cestu přes prezenci) jsem převzal.

## Co nesmí spadnout pod stůl

Jména se do šablon vkládají v 1. pádě za řídícím slovem: *„na lodi
{lod}“* (`slovnik-kapitana.ts` ř. 33–34) a stejně *„do konce regaty
{název}“*, nikdy „do konce {Izolepy}“. Názvy regat jako „FxCK Cancer“
nebo „24hodinovka“ ruční skloňování nesnesou. Moje vlastní *„Kapitán
na Izolepu“* z kola 2 bylo skloňované ručně a do šablony nepatří.

Slova jdou do `slovnik-kapitana.ts` (a do jeho kopie v appce) dřív, než
vznikne první obrazovka. Do `ZAKAZANE_POSADKA` přijde i „půjčen“.

## Výhrada

K bodu 3 (a bodu 2): slovo „půjčovna“ ať skládá **obrazovka ze značky
lodi**. Do `Osoba` ani do `Prihlaska.MajitelJmeno` se ukládá jen název
firmy, ne *„půjčovna {jméno}“*, jak navrhl 5-jachting (kolo 2, D). Má to
dva důvody. Zaprvé, na stránce Lodě ročníku by jinak vzniklo „loď z půjčovny
Půjčovna Orlík“. Zadruhé, po sundání značky by v datech zůstalo slovo, které
už neplatí.

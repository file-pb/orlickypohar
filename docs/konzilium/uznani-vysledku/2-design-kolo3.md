# vizuální design — kolo 3

## Rozhodnutí

- **α — hlas pro 1 (snímek).** Jen u snímku drží obě shody z kola 2:
  „uznané" se pod nálepkou nemění a uznaná regata je zmrazená. Možnost 3
  je ten pruh „Uznané" nad čísly, která se pod ním mění, a tu jsem
  v kole 2 odmítl. Možnost 2 je čitelná, ale přeskládá pořadí 15 až 24
  lodím (9-rizika, kolo 2) kvůli jednomu číslu.
  **Podmínku z kola 2 upřesňuji, protože jinak se na snímku nedá postavit:**
  snímek 9-rizik drží body po lodích (regata × loď), ne celé rozjížďky,
  takže stránka regaty z něj starou podobu tabulky nevykreslí. Proto ne
  „stránka regaty ukazuje snímek", ale **obě místa přiznají, kterou podobu
  ukazují, a řeknou to stejnými slovy:**
  - stránka regaty: předběžný (přerušovaný) pruh, druhý řádek *„Uznání
    vzato zpět 15. 6. · opravuje se 3. rozjížďka"* (text 4-jazyka);
  - pořadí poháru: u té regaty tentýž řádek a k němu *„v poháru se počítá
    naposled uznaná podoba"*, sloupec regaty tlumený, body ponechané.
  Tím se námitka 3-ux („na regatě pátý, v poháru body za třetí") nemaže,
  ale je řečená nahlas na obou obrazovkách a nečte se jako vada webu.

## Co nesmí spadnout pod stůl

Předběžné a uznané se nesmí lišit jen barvou: přerušovaný obrys proti
plnému pruhu a jiné slovo, stejně na webu, na tabuli i v appce. Stavový
pruh i legenda ke značkám patří **nad** tabulku, pod nadpis a před taby
tříd. Věta pod tabulkou se na 390 pt nepřečte (`vysledky/page.tsx:85-101`,
appka `index.tsx:753-758` to tak mají dnes).

## Výhrada

Hlasuji pro 1 a stejně zapisuji: jestli se při stavbě ukáže, že pořadí
poháru řádek o opravě u regaty neunese, protože tabulka seriálu na 390 pt
nemá kam ho dát, pak snímek nemá být tichý. Regata bez viditelné poznámky
by přesně vytvořila dva zdroje pravdy, před kterými varoval 3-ux. V tom
případě dávám přednost možnosti 2 s nápisem „opravuje se" před tichým
snímkem.

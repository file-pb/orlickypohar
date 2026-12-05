# Názvosloví a čeština — kolo 3

## Rozhodnutí a hlas

**H1: α — *čeká na zapsání*.** Štítek vidí kapitán i rozhodčí. *Nová
přihláška* platí jen z pohledu rozhodčího: kapitánovi „nová“ nic neřekne
a ještě čtvrtý den po odeslání to lže. *Čeká na zapsání* říká na co se čeká
a navazuje na úkon *Zapsat* a štítek *zapsaná*: jeden kořen pro stav
i pro tlačítko.

**H2: β — kapitáni a klíče pryč, posádka zůstane.** Jde to říct jednou
pravdivou větou se jmény („{Kupec} je majitel {lodi}. Přístup ztratí:
{kapitáni}. Posádka zůstává: {jména} — můžeš ji odebrat.“) a novému
majiteli to ušetří znovu zvát posádku. Podmínka: věta jmenuje obě skupiny,
ne „vazby“ a „klíče“ — to jsou slova modelu.

**H3: β — potvrzení v obrazovce.** `window.confirm` jsem v kole 1 kvůli
textu nenapadl, ale prohlížeč nad něj přidá vlastní hlavičku s adresou
(„Stránka … sděluje“) a tlačítka *OK / Zrušit*, kde „Zrušit“ znamená
„nepřepisovat“. Potvrzení v obrazovce může mít tlačítka se slovesem
(*Přepsat start na teď* / *Nechat*). Hlas je slabý, rozhoduje 1 a 9.

**H4: α — schválit před uznáním.** Jinak slovo *uznané* přestane platit:
z uznaného pořadí se stane „zatím uznané“ (8-pr) a slovník, o kterém jsme
rozhodli (E: *předběžné / uznané*), by lhal v půlce svých případů.
Host, o kterém se nerozhodlo, ať blok Uznání uvede mezi podmínkami
s větou o následku.

**H5: α — do zpětné revize uznání.** Z mého oboru: kapitán dnes u rozjížďky
čte čas, který na Orlíku neplatí. Taková hláška lže, ať je technicky
správně jakkoli. Věcnou stránku nechávám 5-jachting.

## Co nesmí spadnout pod stůl
Jedna mapa stavů (slovo + barva), ze které čte správa, veřejný web, tabule
i appka, a `slovnik.test.ts`, který jiný literál stavu na obrazovce
nepustí (vzory ze závěru kapitána bod 6 a k tomu *Požadav*, *žadatel*,
*potvrzen* mimo prezenci a e-mail). Bez testu se první nový stav napíše
vlastním řetězcem a slovník se rozejde (stalo se to pětkrát).

## Výhrada
„Kapitán uvidí důvod“ (`prihlasky/page.tsx:29,77,340`) není jen zpoždění
stavby. Dokud kapitánská strana neexistuje, je to nepravdivá věta, a ta
se opraví hned jedním editem („Kapitánovi to zatím řekni sám —
{jméno, telefon}“), ne až s kartou lodi. Podepisuju s podmínkou, že tenhle
edit v závěru stojí jako samostatný krok, nezávislý na pořadí stavby.

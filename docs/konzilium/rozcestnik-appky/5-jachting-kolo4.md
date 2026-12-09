# Jachting na Orlíku a ČSJ — kolo 4

## Hlasování

**H1: N.** Ze čtení vlastní regaty do řízení se v den regaty nepřechází.
Ráno se jde dlaždicí, mezi rozjížďkami se zůstává na komisní lodi a po
poslední rozjížďce se už nestartuje. Vzácný případ stojí 2 klepnutí
(*Domů → Velím*) a do čtenářské větve souboru-kotvy nic nepřibude.

**H2: Ř+V.** Oproti kolu 3 se vracím k praxi. Argument `4-jazyk` popisuje
přesně dělbu, jaká na vodě je: závod **řídí** závodní komise jako celek,
**velí** jeden, a to ten, kdo drží signály a čas. Dlaždice *Velím regatě*
to dnes slévá a hned o obrazovku dál ji popře *velí Novák*. *Řídím regatu*
přitom nesahá na kotvu, protože *velíš ty* a *Převzít velení?* zůstávají.
Moje obava z kola 3 („převzít řízení" jako převzetí lodi) tím odpadá:
převzetí se týká žetonu a to slovo zůstává *velení*.

**H3: P+S.** Na komisní lodi před první rozjížďkou rozhodčí potřebuje
vidět, že telefon jede nouzově nebo že nová verze čeká na restart. Popis
*Účtu* se přečte jednou a pak už ne. Stavový řádek, který se rozsvítí jen
při potížích, je tentýž princip jako *Nová verze* a v běžném stavu nabídku
neprodlouží.

## Co nesmí spadnout pod stůl

`veliTady` musí pustit rozhodčího ročníku na kteroukoli zastávku ročníku,
jinak nepůjde zástup za nemocného kolegu; server přitom vynutí převzetí
velení před odložením a odvoláním (8c). Ukázková regata musí mít dnešní datum při každém
spuštění ukázky, ne jednou při sestavení, jinak ukázka s oknem dne regaty
o řízení potichu přijde.

## Výhrada

Bez požadavků na API 8a–8c závěr nepodepíšu. Bez nich jdou ochrany
v appce obejít druhým telefonem, zastaralou obrazovkou i frontou po
výpadku sítě. Na Orlíku to znamená posunutý start nebo obecné odvolání.

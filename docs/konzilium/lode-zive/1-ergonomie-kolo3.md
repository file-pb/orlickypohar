# 1-ergonomie — kolo 3

## Rozhodnutí

- **H1 — (b) „mlčí na vodě · 7 min · naposled u 3".** Místo na řádku ušetří
  cestu k mapě, která leží pod tlačítkem tahu a přes kterou se palcem
  neroluje (`touch-action: none`); kdo vyjíždí, má mít „kam" bez rolování.
- **H2 — (a) telefon.** Je to věc, kterou člověk drží v ruce a kterou appka
  i oddíl telefonů jmenují stejně; jedno slovo pro jednu věc šetří čtení.
- **H3 — (a) druhé klepnutí s živými volbami a jedním formulářem.** Jen
  jeden formulář zahodí neuloženou změnu mechanicky, ne větou, a cesta
  *nastavit → Uložit → rolovat → Rozprava* (3 klepnutí, 580 px) se zkrátí
  na 2 klepnutí bez rolování.
- **H4 — (a) jen u čekajících, vůči trati, se stářím.** U ostatních to
  dělá mapa; řádek čekající lodi se při 390 pt vejde na dva řádky, u všech
  lodí by listina přerostla první obrazovku.
- **H5 — (a) nahradí, práh (x) 2 obnovy, 10 s.** Pruh nad verdiktem by při
  výpadku srazil tlačítko tahu pod ohyb právě ve chvíli, kdy je potřeba
  nejvíc; 10 s, protože po 15 s už člověk podle zelené jedná.
- **H6 — (a) tři skupiny komise.** Tři štítky se při 390 pt vejdou do
  jednoho řádku pokaždé; sedm štítků (i jen nenulových) se v horším dni
  zalomí do dvou až tří řádků a posune frontu a tlačítko tahu dolů.
  Rozpad „čeká se na ni" dají jména ve frontě, ne další štítky.
- **H7 — (a) Lodě na vodě.** Vejde se do úzké dlaždice bez zkratky a je to
  tatáž otázka, na kterou má odpovědět první obrazovka.

## Co nesmí spadnout pod stůl

Každý nový sbalený řádek (`<details>`) má `summary` ≥ 44 px přes celou
šířku — dnes výšku `summary` v `globals.css` nic neurčuje a sbalení by
z formulářů udělalo 20px terče. Potvrzovací tlačítko druhého klepnutí
(uzavření dne, rozprava) neleží na místě prvního, jinak je to dvojklik.

## Výhrada

Prohraje-li H3 (a), zapisuji nesouhlas: řádek uloženého nastavení u tlačítka
neopraví dva samostatné `<form>` (`page.tsx` ř. 324 a 247) — kdo přepne volbu
v rozbaleném řádku a klepne na „Otevřít den", změnu dál potichu ztratí.
Minimum pak je, aby rozprava aspoň odmítla odeslat, když je rozbalený řádek
nastavení s neuloženou změnou — bez JS to nejde, proto trvám na jednom formuláři.

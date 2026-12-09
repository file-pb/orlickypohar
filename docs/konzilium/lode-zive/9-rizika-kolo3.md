# 9-rizika — kolo 3

## Rozhodnutí

- **H1 — (a) „přestala se hlásit · 6 min".** Tvrdí přesně to, co víme:
  změnu chování lodi. (b) „na vodě" je odvozené z poslední polohy, a ta
  mohla padnout i u slipu. Důkaz „naposled u 3, před 7 min" patří vedle
  jména (H4a), ne do něj.
- **H2 — (a) *telefon*.** Řeší se vždy telefon: párování, odepnutí,
  baterie. Kdo čte „tracker", neví, co má jít spravit.
- **H3 — (a) jeden formulář s živými volbami a „Otevřít den a zamknout".**
  Odstraní past z mého nálezu 9 u kořene: co člověk vidí, to se zamkne,
  a neuložená změna se nemá kde ztratit. Je to lepší než můj řádek
  uloženého nastavení. Podmínka: webová akce volá nejdřív nastavení
  a teprve po jeho úspěchu okno. Když nastavení selže, den se neotevře.
- **H4 — (a) jen u lodí, na které se čeká, vůči trati a se stářím.** „Kde"
  bez stáří u všech lodí se čte jako současnost i tam, kde je to deset
  minut stará poloha.
- **H5 — (a) nahradí, (x) 2 obnovy / 10 s.** Když pruh stojí nad
  verdiktem, zelený verdikt pod ním zůstane vidět a lže dál. Zelená musí
  zmizet. 10 s je dvojnásobek obnovy, tedy nejkratší práh, který jedno
  zaváhání ještě nepovažuje za výpadek.
- **H6 — (b) počty po stavech, jen nenulové.** Skupina „čeká se na ni"
  v (a) by slila jediný výstražný stav s „bez telefonu" a „odepnutý". To
  je přesně to ředění, kvůli kterému se výstraha přestane číst. A „mimo
  závod" slévá dojezd s kódem, který podle 5-jachtingu bezpečí neznamená.
- **H7 — (a) *Lodě na vodě*.** Rizikově neutrální. Podmínka: pod jménem
  stojí celé pole, ne jen lodě „na vodě". Vynechaná loď by se pak četla
  jako loď na břehu.

## Co nesmí spadnout pod stůl

Při stavbě se nejdřív zapomene na stavy **„neznámo"**: zamrzlé stáří po
výpadku obnovy a dílčí zdroj `/snimek`, který spadne a doplní se
prázdnou hodnotou. Obojí vypadá v testu nad zdravým mockem zeleně, proto
na každé z nich patří sabotážní zkouška. Druhá věc je **Z3 na serveru**
(`OknaEndpoints.cs` ř. 105–108): oprava a integrační test, že rozhodčí
bez role pořadatele dostane 403, ne jen schované tlačítko ve webu.

## Výhrada

Věta „platí i pro další regaty, dokud ho nikdo nepřipne" je záplata, ne
oprava. Odepnutí zůstává vlastností klíče napříč regatami a telefon se
umí připnout sám (`KliceSprava.cs` ř. 209–214, 262–270). Pořadatel tedy
dál nemá jistotu, že telefon odstavil. Rozsah odepnutí na jednu regatu
zapisuji jako otevřenou otázku pro Filipa. Stejně jako dluh API zapisuji
příznak podvržené polohy ve snímku: první stavba ho nemá a nemá ho čím
nahradit.

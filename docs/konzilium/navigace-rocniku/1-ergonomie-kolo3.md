# 1-ergonomie — kolo 3

Bez prohlížeče. Čísla jsou z kol 1–2 (390 × 844, `filip`) a z kódu.

## Rozhodnutí

- **H1 — (a)** řádek uvnitř zavřeného oddílu v Regatách. Termín pak má
  jedno místo bez ohledu na stav regaty. Varianta (b) by ho podle stavu
  rozdělila na dvě místa a člověk by musel vědět, ve kterém stavu regata
  je, aby věděl, kde hledat. Od ruky ho drží dvojí sbalení: oddíl
  a `<details>` na řádku, tedy +2 klepnutí. To odpovídá „schované,
  ale možné".
- **H2 — (a)** obrysové tlačítko na řádku plánované regaty. Lednová dávka
  je 8 klepnutí, přes okno regaty asi 32 a k tomu 8× posun do paty
  (2,3 obrazovky).
- **H3 — (a).** Ergonomicky jsou (a) a (b) stejné: tlačítko je v obou
  případech v dlaždici *Vypsání závodu* a stojí stejný počet klepnutí.
  O tom, jestli se model změní, se zdržuji.
- **H4 — (a), ustupuji od (b).** Plné tlačítko v posledním kroku Dne
  regaty stojí 1 klepnutí. Kotva do paty stojí 2 a byla jen záplatou na
  vzdálenost paty (y 2 820 z 2 880). Podmínka: tlačítko musí být v bloku
  kroku, ne v patě stránky, a pata ho na Dni přestane nabízet.
- **H5 — zdržuji se.** Všechny tři varianty se vejdou do dlaždice
  172 × 44 (úzké jméno „Lodě" má už dnes `uzky`). Rozdíl v ceně ovládání
  mezi nimi není.
- **H6 — (a) *Co teď*.** Co teď nebývá prázdné: mimo závodní den ukáže
  *Nejbližší regatu* nebo *Vše uznané* (`[serie]/page.tsx:150–160`,
  „Co teď nesmí být prázdné"). Fronta je tam na 1 klepnutí, přes Regaty
  na 2. Nález 3-ux s „Zapsat dojezdy" platí, ale je to **vada Co teď,
  kterou je potřeba opravit tak jako tak**. Na tom, kam vede stará
  záložka, nezávisí.

## Co nesmí spadnout pod stůl

Co teď vybírá jen první vypsanou regatu od dneška
(`[serie]/page.tsx:271–274`, `…[0]`) a filtruje stav `Vypsany`. Druhá regata
téhož dne proto úkol „Zapsat dojezdy" nedostane. Po *Odjeto* úkol zmizí, i
když dojezdy nejsou dopsané. Opravit to v témže kroku, kterým padne Zápis
výsledků: úkol dostane každá neuznaná regata s rozjížďkami bez úplného
zápisu. Druhou věcí je kotva `#lod-{id}` (`lode/page.tsx:217`, detail
na y 2 823). Je to řádek kódu, který ušetří 3,3 obrazovky posunu na každé
lodi, a patří do první etapy, ne až ke sloučení lodí.

## Výhrada

Ke shodě 2: „celý tab se vejde na jeden displej" platí jen pro data mocku.
V lednu bude nahoře všech 8 plánovaných regat, tedy 8 × 68 px od y ≈ 385,
a devátý řádek by spadl pod ohyb. Proto trvám na kontrole v
`tools/dotyk-webu`: první řádek horního oddílu musí být na 390 × 844
vidět bez posunu, ne celý oddíl.

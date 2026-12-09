# Názvosloví a čeština — kolo 2

Vyjadřuji se jen k bodům, kde jde o jméno nebo o slib, který jméno dává.

## Kde ustupuju

- **Bod 1 zápisu — *Domů* do řízení.** Můj nález z kola 1 stál na
  `kamRovnou`, které velitele nepřeskočí (`role.ts:183–188`: velitel má vždy
  i *Stavím trať*). Stahuji ho i s návrhem „velitel vidí rozcestník vždy" —
  dnes to tak je. Vrátí se to jen s A2, viz *Nové*, bod 1.
- **Řádek s verzí (bod 2 zápisu).** Ustupuji: důvod „dole drobně, na čem
  appka jede" (`ROZCESTNIK.md:297`) je oprávněný a Účet ho nenahradí, protože
  tam nikdo nejde, dokud neví, že má proč. Trvám jen na **jazyku řádku**:
  „Otisk a1b2c3" / „Balíček č. 19" (`lib/verze.ts:306–325`, nález `8-pr`) je
  řeč vývojáře. Pata má říct „verze 19 · aktuální" nebo „verze 19 · je nová",
  otisk patří do Účtu.
- **A6 — *Ukázka pro velitele*.** Když obě ukázky jdou do Účtu jako jedna
  položka s volbou uvnitř (shoda), jméno pro velitele není potřeba. Viz A6.

## Kde držím

- **A3 — vstup ze čtení do řízení: jestli ano, tak slovesem *velet*.** V kole 1
  jsem počítal jen s dlaždicí; tvar a „jestli vůbec" nechám `3-ux`
  a `9-rizika`. Ale ke jménu: návrhy kola 1 nabízejí *Řídit regatu*,
  *Přejít do řízení*, *Velíš této regatě — k řízení*. Appka **slovo „řízení"
  ve svém textu nemá nikde** (grep `app/src` 9. 12.); má *Velím regatě*
  (`rozcestnik.ts:76`), *velíš ty*, *velí X*, *Převzít velení?*
  (`index.tsx:1412, 1439`). Vedle dlaždice *Velím regatě* by *Řídit regatu*
  byla druhá jména pro tutéž věc (`1-ergonomie` se ptal přímo). Návrh:
  **Velet této regatě** (infinitiv jako akce, stejné sloveso jako dlaždice).
  Pro *Velíš této regatě — k řízení* (`5-jachting`) totéž: dvě slovesa
  v jedné větě, ať zůstane jen *velet*.
- **A4 — návrat do čtení se jmenuje *Sledování*.** Kudy, je věc `3-ux`
  a bodu 4 zápisu (do řízení se nepřidává). Ke jménu: *Jen sledovat*
  (`9-rizika`) a *Výsledky a pořadí* (`5-jachting`) jsou další dvě jména pro
  to, co už se jmenuje *Sledování* v tečkách. Po shodě „Sledování = vždy
  čtení" je to přesně ten řádek — jedno jméno.
- **A5 — žádný štítek *Řídíš: {regata}* v `HlavickaVelitele`.** Držím
  s `2-design`, z jazykového důvodu navíc: přítomný znak už v hlavičce je,
  a to slovem — pilulka *velíš ty* (`index.tsx:1412`). *Řídíš:* by vedle ní
  zavedlo třetí sloveso (velet / řídit / sledovat) a přidalo prvek do kotvy
  bez krytí (bod 4 zápisu).
- **A8 (d) — *vysílání polohy* místo *sledování* u lodi.** Držím; po shodě
  „Sledování = čtení" je kolize ještě ostřejší: *Odepnout se ze sledování*
  (`klic.tsx:134`) teď zní jako „přestat koukat na regaty". Nikdo neoponoval.
- **A8 (e)** — *Velím regatě* správce webu nekončí pod nadpisem *Sledování*
  (`rozcestnik.ts:86`, `rocniky.tsx:86`). Držím. Nejlevnější je nadpis
  *Vyber regatu, které velíš*, ne nová obrazovka.
- **B3 — *Mám kód* versus pozvánka k lodi.** Zeštíhlení problém nevyřeší,
  jen přesune: zmizí-li *Mám kód* z teček, vede na tu obrazovku *Přihlásit*
  (rámec 3) a posádka s QR od kapitána klepne právě tam, protože jiné
  viditelné tlačítko nemá. Návrh: **nadpis obrazovky *Přihlášení kódem
  z webu*** (dnes *Mám kód*, `mam-kod.tsx:192`) a chyba *Kód neplatí*
  (`:93`) dostane druhou větu: „Máš pozvánku od kapitána? Ta patří do *Moje
  lodě a posádka*." Jen text, žádná nová cesta.
- **B — *Klíč k lodi* pod *Moje lodě a posádka*.** Držím se `2`, `5`, `8`,
  `9`. Uvnitř první akcí *Uplatnit pozvánku* (slovo už je, `klic.tsx:179`).
- **B — Web jako *Web poháru* ↗**, kdekoliv skončí. Holá doména není jméno.

## Kde jsme se shodli

- *Sledování* = čtení, vždy. Tím se jméno a cíl poprvé kryjí.
- *Mám kód* pryč z teček; ukázky do Účtu; *Ukončit ukázku* v tečkách, dokud
  běží.
- Jedna hodnota `ridim` pro hlavičku i funkce — jazykově: jedna obrazovka,
  jeden režim, jedno jméno režimu.

## Nové, co vylezlo z cizích posudků

1. **A2 a čas sloves na rozcestníku.** Dlaždice jsou v přítomném čase první
   osoby: *Velím*, *Stavím*, *Jedu*. *Jedu závod* už se ukazuje jen dnes
   (`rozcestnik.ts:116`, „podle dnešního dne"). *Velím regatě* v lednu je
   věta, která lže. Jazyk tedy podporuje `5-jachting` a `7-psycholog`.
   **Stejně ale lže *Stavím trať* celý rok**, protože `kdeStavi` vrací místo
   každému veliteli bez ohledu na den. Kdyby se A2 omezilo jen na *Velím*,
   velitel by mimo sezónu měl nad podlahou jen *Stavím* a `kamRovnou` by ho
   poslal **rovnou do stavitele trati**, *Domů* taky (bod 1 zápisu zrcadlově).
   Kdo hlasuje pro A2, ať řekne totéž o *Stavím trať*.
2. **„Řízení" je slovo konzilia, ne appky.** Všech osm posudků i zápis píše
   *řízení*, appka *velení*. Závěr by měl jmenovat stav, jak ho uvidí
   uživatel, jinak se do UI dostane slovo, které tam dnes není, a vedle
   *velíš ty* vzniknou dva pojmy pro jeden stav.
3. **Tři slova pro „nanečisto".** *Ukázka* (tečky, proužek *UKÁZKA — NIC SE
   NEODESÍLÁ*), *Zkouška startu* (`zkouska.tsx:50`, nadpis *Startovní
   procedura nanečisto*), *Záznam trasy* s popisem *zkouška* na Účtu
   (`ucet.tsx:145`) a k tomu *Vyzkoušet den regaty* (`8-pr`) a *Vyzkoušet*
   (`5-jachting`). Pro A6 proto **jedno podstatné jméno: *Ukázka***. Na Účtu
   oddíl *Ukázka*, položky podle toho, co ukazují, **jmény z rozcestníku**:
   *Sledování*, *Jedu závod*, *Velím regatě* — ty si uživatel už zná. Ven
   *Ukončit ukázku*. *Vyzkoušet* odmítám, protože míchá ukázku se *Zkouškou
   startu* (B5); ta ať se jmenuje podle obsahu, *Startovní procedura
   nanečisto*, pokud vstup dostane.
4. **Účet má třetí jméno pro lodě.** Oddíl *Telefon* na Účtu má řádek
   *Moje lodě* (`ucet.tsx:143`), tečky *Moje lodě a posádka*, obrazovka *Moje
   lodě*. Kdo stěhuje lodě do Účtu (`1`, `3`), ať vezme jméno z teček.
5. **A8 (c) — *Sdílet*, ne *Poslat*.** Systémová nabídka iOS i Androidu
   v češtině se jmenuje *Sdílet*; vlastní slovo pro systémovou věc je druhé
   jméno. Jestli tlačítko vůbec, je věc ostatních.
6. **Popisy ukázky** „appka bez serveru, z přibalených dat" (`8-pr`) —
   souhlas; na Účtu stačí „nic se neodesílá", proužek to už říká.
7. **B — *Záznam trasy* zůstává v tečkách kvůli vypnutí (`9-rizika`)?**
   Pak jméno slibuje záznam a schovává vypínač vysílání. Buď řádek vede
   tam, kde se vysílání vypíná, a jmenuje se podle toho, nebo vypínač
   zůstává na *Klíči k lodi* (*Odepnout se*) a řádek je jen trasa. Dvě věci
   pod jedním jménem neprojdou.

## Podmínka

**Jeden stav, jedno sloveso.** Vstup do řízení, znak řízení a dlaždice se
jmenují slovesem *velet* a *Sledování* znamená jen koukání na regaty — tedy
i přejmenování polohy lodi na *vysílání* (A8 d). Bez toho závěr opraví cestu,
ale ne slib, a Filipova věta „dá sledování a octne se v řízení" bude dál
platit aspoň slovně.

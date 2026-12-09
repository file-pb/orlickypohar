# PR a marketing — kolo 2

Dál hájím první minutu fanouška a to, co z appky jde ukázat a poslat dál.
Vyjadřuju se jen k bodům, kde to můj obor rozhoduje.

## Kde ustupuju

- **Bod 1 zápisu (`kamRovnou`).** V kole 1 jsem psal, že se pořadatel jedné
  regaty „do čtení nedostane vůbec" (`8-pr-kolo1.md`, A, druhý nález). To
  neplatí: `kdeStavi` mu dává i *Stavím trať* (`role.ts:183–188`), takže
  rozcestník uvidí. Nález se tím zužuje, ale platí dál: do řízení ho pošle
  *Sledování*, a právě tudy appku ukazuje ostatním.
- **A1 — okno řízení.** Podmínku jsem neměl, protože pohled navenek ji
  nepotřebuje. Ustupuju `5-jachting` a `9-rizika`: **den regaty a večer
  před ní**. Pro PR je okno dokonce výhoda: kdo appku mimo regatu ukazuje,
  ukáže čtení, ať je to kdokoliv.
- **A6 — jméno a počet vstupů do ukázky.** Svou *Vyzkoušet den regaty*
  s volbou ve třech pohledech pouštím. Beru jednu položku **Ukázka** v Účtu
  a volbu uvnitř (`1-ergonomie`, `3-ux`). Je to o řádek kratší a zadání
  chce zeštíhlit (bod 3 zápisu).
- **A6 — ukázka jako výloha v prázdném Sledování mimo sezónu.** Do čtení by
  to přidávalo (bod 3 zápisu). Z tohohle závěru to stahuju. Nechávám to
  jako nápad pro Filipa na zimu, ne jako požadavek.
- **B, Moje lodě a posádka.** Chtěl jsem tenhle řádek jen přihlášenému. Jenže
  když pod něj půjde *Klíč k lodi* (shoda `2`, `4`, `5`, `8`, `9`), musí ho
  vidět i posádka s QR od kapitána, a ta bývá bez účtu (`3-ux`, ř. 6 tabulky).
  Ustupuju: **nechat všem**, s klíčem uvnitř.
- **B, Záznam trasy.** Chtěl jsem ho na rozcestník. `9-rizika` má pravdu, že
  je to cesta k **vypnutí** polohy, a to je i otázka pověsti. „Appka mě
  sleduje a nevím, jak to vypnout" je recenze, jakou si pohár nemůže dovolit.
  Ustupuju na **nechat v tečkách, ale jen telefonu s klíčem nebo lodí** (B1).
  Fanoušek ho neuvidí.
- **B, web.** Chtěl jsem odkaz na Sledování. To by do čtení přidávalo, tak
  ustupuju: **patička teček *Web poháru ↗*** (`4-jazyk` jméno, `2-design`
  tvar). Holá doména `klihovka.cz` z nabídky zmizí, a to mi stačí.
- **B, řádek s verzí (bod 2 zápisu).** Důvod verze je, „aby se to nemuselo
  odhadovat" (`kebab.tsx:164–167`, `ROZCESTNIK.md:297`). Ten důvod nahradí
  dvě věci, které už existují. Když je appka pozadu, nahoře svítí *Nová verze
  appky*. Když je aktuální, nese verzi popis řádku *Účet a nastavení*
  („balíček 19, nejnovější"), jak navrhují `9-rizika`. Ustupuju od „zrušit"
  k **„sloučit do popisu Účtu"**. Odhadovat se pak nemusí, jen to není
  samostatný řádek s ladicí řečí.

## Kde držím

- **A6 — kam ukázka vede.** Ukázka nesmí přistát přímo v řízení. `3-ux`
  a `5-jachting` chtějí řízení přes dlaždici, já Sledování. **Jinak:**
  ukázka otevře **rozcestník** (`/`). Identita `Organizator` má *Velím*
  i *Stavím*, takže `kamRovnou` nepřeskočí (bod 1 zápisu) a člověk vidí
  *Velím regatě* i *Sledování* vedle sebe. Rozhodčí je v řízení na jedno
  klepnutí a divák ve čtení taky na jedno. To splní oba požadavky. Podmínka
  z A1/A2 se tím dotkne ukázky: ukázková regata musí být datovaná **na
  dnešek** (`5-jachting`), jinak se dlaždice *Velím* v ukázce neukáže.
- **A8 (c) — tlačítko *Poslat* u výsledků a pořadí.** Držím, ale s výhradou
  k bodu 3 zápisu. Je to **jeden** prvek na čtenářské obrazovce regaty a na
  pořadí, nikde v řízení a nikde v tečkách. Dnes je v `app/src` nula volání
  `Share`. `5-jachting` k tomu přidal argument (A, bod 4): velitel vyhlašuje
  „z webu nebo z papíru". Vyhlášení je přesně chvíle, kdy se výsledky fotí
  a posílají. Do zeštíhlení to nepatří, ať ho to nezdržuje. Navrhuju to
  zapsat jako **samostatnou navazující práci**.
- **A2 — *Velím regatě* jen v den regaty (a večer před ní).** Držím s
  `5-jachting` a `7-psycholog`. Pro PR: pořadatel je jedenáct měsíců
  v roce fanoušek. Když appku ukazuje v klubovně, má mu otevřít to, co
  dostane každý jiný.
- **A3 — vstup ze čtení do řízení.** Jestli vůbec, tak **nejtišší tvar**:
  jedna řádka (`3-ux`, moje kolo 1). Pruh „Velíš této regatě" (`5-jachting`)
  ne: na obrazovce, kterou pořadatel ukazuje ostatním, by byl první věcí,
  kterou uvidí cizí oko. Řádka se ukáže jen při `veliTady` a v okně z A1.
  Mimo okno nic. Přidává se do čtenářské podoby, ne do panelu startu, takže
  nejde o kotvu tří obrazovek. Soubor `index.tsx` ale kotvou je, takže to
  potřebuje Filipovo výslovné ano. Bez něj stačí dlaždice.
- **A4 — návrat z řízení do čtení.** Přes *Sledování* v tečkách (`3-ux`).
  Řádek „Výsledky a pořadí" uvnitř řízení (`5-jachting`) by přidal prvek
  do kotvy (bod 4 zápisu) a žádné rozhodnutí ho nekryje.
- **B, Mám kód pro nepřihlášeného: zrušit.** Modré *Přihlásit* vedle teček
  dělá totéž (`kebab.tsx:106–120`). Dva vstupy dovnitř vedle sebe působí
  jako nedodělek.
- **B, Domů u přeskočeného rozcestníku.** Fanouškovi bez účtu vedou *Domů*
  i *Sledování* na `/rocniky`. Držím, ale slabě: když by kořen vedl na
  Sledování, *Domů* se neukáže. Je to stav (B1), ne role. Podmínkou to není.
- **B1 — nabídka podle stavu, ne podle role.** Držím. Shoduju se s `9-rizika`
  na rozlišení „role ne, stav ano" (přihlášen, ukázka běží, telefon má
  klíč nebo loď).

**Tečky po tom všem**, fanoušek bez účtu: *Sledování*, *Moje lodě a posádka*
(kvůli klíči), *Účet a nastavení* (s verzí v popisu), *Web poháru ↗*,
*Zavřít*. To je pět řádků místo dnešních až čtrnácti. Přihlášený
závodník s lodí má navíc *Domů* a *Záznam trasy*.

## Kde jsme se shodli

- Sledování otevře regatu vždycky ve čtení, řízení jen `veliTady` a jedna
  hodnota `ridim` pro hlavičku i funkce. To byl můj hlavní nález kola 1.
- Oba vstupy do ukázky odcházejí z teček do Účtu, *Ukončit ukázku* zůstává,
  dokud běží. Řeč „z přibalených dat" a „vrátí appku na server" tím
  z veřejné nabídky zmizí.

## Nové, co vylezlo z cizích posudků

- **A8 (d), `4-jazyk`: *Sledování* znamená v appce i vysílání polohy**
  (`klic.tsx:134` *Odepnout se ze sledování*, `lode/[lod].tsx:179` *Vypnout
  sledování*). Pro PR je to víc než nejednotné slovo: „sledování lodí"
  vedle „sledování regat" zní jako dohled a bude to první, co si o appce
  přečte rodič nebo novinář. Podporuju *vysílání polohy*.
- **`3-ux`: `veliNekde` platí i pro správce ročníku** (`role.ts:38`). Lidí,
  kteří appku dnes nemůžou ukázat ve čtení, je tedy víc, než stálo
  v zadání. A jsou to právě ti, kdo pohár zastupují navenek.
- **`5-jachting`: velení je několik dnů v roce, koukání pravidlo, i pro lidi
  s rolí.** To je stejný závěr jako můj, jen z vody: výchozí podoba
  regaty je čtení.

## Podmínka

**Ukázka musí jít předvést jako appka pro diváka, na jedno klepnutí.**
Ať přistane na rozcestníku, nebo na Sledování, ale ne přímo v řízení. Jinak
appka nemá jediný způsob, jak ukázat to, kvůli čemu si ji stáhne nejvíc lidí.

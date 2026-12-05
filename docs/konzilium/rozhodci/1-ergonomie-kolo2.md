# Ergonomie ovládání — kolo 2

Jednotky jako v kole 1 (K klepnutí, P psaní, S rolování s hledáním, N návrat).
Web na :3005 jsem teď ověřil curlem (`/sprava/2026-nanecisto/prihlasky`):
čekající karta má rozepsaný výběr kategorie, větu, *Schválit*
a rozbalovač *Vrátit k doplnění…* naráz, jak jsem v kole 1 vyvodil z kódu.

## Kde ustupuju

- **A — od 5-jachting.** Pořadatel zapíše novou loď na regatu jako hosta,
  rozhodčí ji do poháru schválí večer a body se přepočtou zpětně. Tím
  výjimka ze stolu zmizí úplně: 0 K navíc u stolu, žádný nový pojem.
  Varianta 7-psycholog *Odložit k rozhodčímu* přidává pojem i pruh a pořád
  potřebuje rozhodčího v klubovně, kde podle jachtingu nesedí. Večerní
  schválení je obyčejná fronta R2, nic nového. **Ano, do zpětné revize
  kapitána** (dodatek UC7: nová loď u stolu jen rozhodčí). Podmínka:
  zpětný přepočet bodů proběhne sám se schválením, ne jako druhý úkon.
- **C — od 5-jachting, jméno i spouštěč.** *Otevřít závodní den* místo
  *Rozprava — otevřít den*. Spouštět ho i prvním vyzývacím znamením
  z appky, když ho nikdo neotevřel: druhý den regaty to stojí 0 K místo
  4 K hledání pod *Živé polohy*. Kartu v Co teď držím jen pro případ
  „sledování má běžet už od rozpravy“: v den regaty, dokud den není
  otevřený, jedna karta s tlačítkem (2 K). Nadpis obrazovky a jedno plné
  tlačítko nechávám na 2-design.
- **H — od 2-design.** Potvrzení přímo v obrazovce místo `window.confirm`
  přijímám. Přidám k tomu měření, které jsem v kole 1 neměl: nativní
  dialog je synchronní a po dobu otevření zastaví překreslování hodin
  (`cil.tsx:388,422` jsou odložit a odvolat, tedy úkony u startu).
  Potvrzení v obrazovce hodiny nezastaví. Podmínka: zůstanou 2 K
  a potvrzovací tlačítko se objeví na místě prvního klepnutí, ne nahoře
  na stránce. Priorita nízká, úkony jsou vzácné.

## Kde držím

- **B — předání: nejvýš 2 K.** S 9-rizika souhlasím v tom, že má jít
  o jednu transakci a mít větu se jmény (věta nestojí ani jedno klepnutí).
  Nesouhlasím s čímkoli, co přidá třetí krok: zaškrtnutí „rozumím“, opsání
  jména, další obrazovku. Rozhodčí přitom drží v druhé ruce telefon se
  starým majitelem (R3). Spor o fakta (kdo ztratí přístup) nehodnotím, to
  změří 3-ux a 9-rizika; výsledek patří do věty, ne do dalšího kroku.
  Jestli smí předávat pořadatel ročníku: ergonomicky je mi to jedno,
  podporuji závěr kapitána (jen rozhodčí), protože o jedno místo, kde se
  žádost dá hledat, je to méně. *Přesvědčilo by mě:* doklad, že dvě klepnutí
  omyl v provozu nezastavila.
- **D — zástup: jeden úkon, ne dva přepínače.** *Zastoupit na této regatě*
  od 5-jachting je totéž co moje *Zastoupit mě pořadatelem*, jen s výběrem
  komu (+1 K), a to beru. Dnes to z postele stojí ≈ 7 K + S
  (`kalendar/page.tsx:392-421,572`), s jedním úkonem na kartě regaty 3 K.
  Řádek „Zapisuje: …, uznává: …“ od 3-ux přidat k tomu, ne místo toho:
  přepínače dál chtějí najít formulář a přepnout dvě pole. Rámec to
  neotevírá, úkon nastaví oba existující přepínače, novou roli nezakládá.
  Kdo přepne, když rozhodčí nemůže: i správce, týmž úkonem (9-rizika).
- **G — hromadné schválení obnov, s úzkou definicí.** Obnova = stejný účet,
  stejná loď, loni v poháru, kategorie beze změny, ověřený e-mail a žádná
  žádost o převzetí. Pro takovou loď by rozhodčí jednotlivě stejně jen
  klepl na *Schválit*, nic by nečetl, takže razítko je to i dnes, jen
  dvanáctkrát. Větu s výčtem jmen a druhé klepnutí beru: 12 K + 12 S se
  změní na 2 K. Kdo nesplní byť jednu podmínku, jde frontou po jedné.
  *Přesvědčilo by mě:* kdyby obnov bylo za rok málo (≤ 3, odpoví Filip
  nebo Miloš). Pak ustoupím a stačí kotva na další čekající kartu (shoda 2).

## Kde jsme se shodli
1–7 ze zápisu beru bez námitky. **2** (pole hledání, kotva na další
kartu) je můj nález 1–3 a doplňuji jen, že platí **i pro přihlášky regaty**
(`prihlasky/[zavod]/akce.ts:25-31` dnes kotvu nemá), protože tam je to
fronta u stolu. **3** pokrývá moje nálezy 4–6. **4** podporuji (2 K).
**E** — za ergonomii jen tolik: štítek musí mít jedno krátké slovo, aby se
na 390 pt vešel na řádek se jménem a plachtou. Proto *nová přihláška*
(krátí se na *nová*), *zapsaná*, *na místě*, u výsledků dvě slova.
Rozhodnutí nechávám 4-jazyk. **F** není můj obor. **I** — lhůtu pro celý
den podporuji i z ergonomie: tři zkrácení za den (jedno na rozjížďku) se
změní na jedno. Ano, do zpětné revize uznání.

## Nové, co vylezlo z cizích posudků
1. **Terče na přihláškách ročníku jsou pod mírou palce** (navazuje na
   2-design bod 1). `.stavy button` má písmo 0,8 rem, výšku řádku 1,6
   a padding 0,3 rem (`globals.css:2008-2012`, `body` `:307`), tedy
   ≈ 32 px vysoký terč. `summary` druhého klepnutí je holý řádek 0,9 rem
   bez paddingu, široký jen na text (`:3604-3606`), ≈ 23 px. Mezera mezi
   tlačítky je 0,4 rem ≈ 6 px (`:2006`). Doporučení pro dotyk je 44 pt.
   Právě tady leží vedle sebe *Předat* a *Zamítnout* a *Schválit*
   s *Odmítnout…*. **Návrh:** úkony v `.stavy` aspoň 44 px na výšku
   a mezera aspoň 8 px. Vzhled nechávám 2-design.
2. **Rozhodčí bez role pořadatele nemá v den regaty kartu, kterou by
   otevřel** (3-ux, `[serie]/page.tsx:266`). V mé cestě R8 to znamená, že
   Co teď ukáže „Teď nic nečeká“ a otevření dne stojí ≈ 4 K hledání.
   Shoda 3 to řeší; uvádím jen, že tím odpadá i můj nález 6.
3. **Appka pošle rozhodčího ročníku na špatnou regatu** (3-ux,
   `app/src/lib/role.ts:62-66`). Pověření na jednu regatu přebije
   ročníkové, takže v den jiné regaty začne na člunu cesta návratem
   a výběrem (N + ≥ 2 K) jednou rukou. Výběr regaty podle data stojí 0 K.

## Podmínka
Žádná změna z tohoto kola nepřidá rozhodčímu do běžné cesty klepnutí.
Fronta lodí (R2), prezence (R7) a uznání (R12) se před stavbou a po ní
změří v K/P/S stejnou cestou. Kde se číslo zvětší, změna se nestaví,
leda by bez ní průchod nešel projít.

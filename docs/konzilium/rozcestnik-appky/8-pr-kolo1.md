# PR a marketing — kolo 1

Hájím dojem navenek: první minutu fanouška, který si appku stáhl kvůli
výsledkům, a to, co z appky jde ukázat a poslat dál. Posuzováno z kódu,
na šířce 390 pt.

## A. Sledování vs. řízení

### Co je dobře

- **Fanoušek bez účtu nepotká přihlašování.** `kamRovnou` ho bez dlaždic
  nad podlahou pošle rovnou na `/rocniky` (`lib/rozcestnik.ts:156`).
  První obrazovka je obsah, ne formulář. To je přesně to, co appka kvůli
  výsledkům má udělat.
- **Hlavní karta Sledování odpovídá na „proč jsem to otevřel".** Dnešní,
  jinak nejbližší, jinak poslední regata, a vždycky i věta, která z těch
  tří to je (`app/rocniky.tsx:99–131`). Nadpis je jméno ročníku a pod ním
  „N regat · N odjetých · N lodí" (`:79–87`), tedy důkaz, že tu něco žije.
- **Pro samotného fanouška je regata čtenářská.** `veliNekde` je u něj
  `false`, takže dostane nadpis, datum, uznání i výsledky. Chyba z části A
  fanouška nezasáhne, zasáhne ty, kdo appku **ukazují** (níž).

### Co je špatně

- **Nález** — ukázkový režim, jediný nástroj, jak appku předvést, jede za
  identitu `Organizator` a po zapnutí vede rovnou na obrazovku regaty
  (`components/kebab.tsx:205–211`, `:238–243`). Ta se podle `veliNekde`
  (`index.tsx:205`) přepne na hlavičku velitele s hodinami a panelem startu.
- **Proč to vadí** — kdo appku předvádí (pořadatel sponzorovi, klubu,
  novináři, Filip na konferenci), ukáže **pult rozhodčího**, ne to, co
  dostane fanoušek. Tlačítko *Ukázka pro závodníka* ukazuje zase posádku.
  Pohled diváka — ten, kvůli kterému si appku stáhne nejvíc lidí — se
  dnes předvést nedá vůbec. Pro prezentaci je to horší než chybějící funkce:
  produkt vypadá jako interní nástroj.
- **Návrh** — ukázka otevírá **Sledování**, ne regatu. Řízení v ukázce
  smí být jen jako dlaždice *Velím regatě* na rozcestníku, stejně jako
  u skutečného pořadatele s víc rolemi. (Panel startu se tím nemění —
  mění se jen, kam ukázka vede, rámec bod 5 drží.)

- **Nález** — kdo má jakoukoliv roli `Rozhodci`/`Organizator`, nebo je
  správce webu, vidí z karty Sledování (`rocniky.tsx:102`) každou regatu
  jako řízení — i cizí a loňskou. Pořadatel jedné regaty se po spuštění
  do čtenářského pohledu nedostane vůbec (`kamRovnou`, `rozcestnik.ts:157`).
- **Proč to vadí** — z pohledu PR jsou pořadatelé a rozhodčí **nejsilnější
  šiřitelé appky**: mají ji v telefonu a na břehu ji ukazují. Když ukážou
  „podívej, výsledky z Izolepy" a místo nich vyjede start s baterií
  a hodinami, appka v jejich rukou vypadá jako něco, co se fanouškovi
  nehodí. Dojem: kdo appku sám nikdy čtenářsky neviděl, nebude ji ani
  doporučovat.
- **Návrh** — cesta přes Sledování otevírá regatu **vždycky čtenářsky**.
  Řízení se ukazuje jen tomu, kdo přišel z *Velím regatě*, a jen regatě,
  které velí (`kdeVeli` se shoduje se slugem). Čtenářská obrazovka velitele
  smí mít jeden řádek „Velíš téhle regatě → řízení". Jde o to, *kdy* se
  řízení ukáže, ne *jak* vypadá — v zadání.

- **Nález** — z appky se nedá nic poslat dál. V `app/src` není jediné
  volání `Share` (grep 9. 12. 2026, nula výskytů). Výsledky, pořadí
  seriálu, pozvánka na regatu: všechno končí na displeji.
- **Proč to vadí** — seriál malých regat roste přes WhatsApp skupiny
  posádek a klubů. Výsledky jsou nejsdílenější obsah, jaký pohár má,
  a dnes se sdílejí screenshotem bez odkazu, tedy bez cesty zpátky
  k appce nebo webu.
- **Návrh** — na čtenářskou obrazovku regaty a na pořadí seriálu tlačítko
  **Poslat** (systémový `Share`) s odkazem na tutéž stránku webu
  (`web/app/…/vysledky/[zavod]`) a jednou větou („Izolepa 2026 — výsledky").
  Nikam jinam, a už vůbec ne do teček. Nedotýká se řízení.

## B. Tři tečky

Dnes je to až 14 řádků pro **každého stejně**, fanouška bez účtu
nevyjímaje (`lib/nabidka.ts:56` parametr ignoruje). Řádek má min. 44 pt
(`components/ui.tsx:349`), s popisem víc; s *Verzí* 44 a *Zavřít* 48
(`kebab.tsx:341–343`) a horním okrajem vychází panel odhadem přes 650 pt
z 844 — skoro celá obrazovka. Odhad z min. výšek, ne měření.

| Řádek | Verdikt | Proč (pohled navenek) |
|---|---|---|
| Nová verze appky | **nechat** | jen když je; jediný řádek „verze", který má pro člověka smysl, protože se na něj dá něco udělat |
| Domů | **sloučit** se Sledováním, když se rozcestník přeskakuje | u fanouška vedou *Domů* i *Sledování* na totéž (`/` → `/rocniky`); dva řádky na jedno místo působí neuklizeně |
| Sledování | **nechat** | podlaha; pro koho se rozcestník přeskakuje, je to jediná cesta k výsledkům (`nabidka.ts:32–36`) |
| Moje lodě a posádka | **nechat jen přihlášenému** | fanouškovi je to slepá ulička hned druhý řádek pod výsledky |
| Mám kód | **zrušit** z teček | nepřihlášený má totéž modrým tlačítkem vedle teček (`kebab.tsx:106–120`), přihlášený to nepotřebuje; patří do *Účtu* |
| Klíč k lodi | **sloučit** do *Moje lodě a posádka* | jednou za sezónu, je to věc lodi; dva lodní řádky za sebou čtenář nerozliší |
| Záznam trasy | **přestěhovat** na rozcestník (má klíč/loď), v tečkách jen jemu | fanouškovi nic neřekne; `ROZCESTNIK.md` ho na rozcestník počítal |
| Účet a nastavení | **nechat**, poslední | správná náplň teček podle `ROZCESTNIK.md`, *Co zůstane v tečkách* |
| Ukázkový režim / Ukončit ukázku | **přestěhovat** do *Účtu*, sloučit s druhou ukázkou | v nabídce veřejné appky čte jako vývojářský přepínač; popis „appka bez serveru, z přibalených dat" (`:220`) je řeč vývojáře. Při běžící ukázce *Ukončit* nahoře nechat — to je únik |
| Ukázka pro závodníka | **sloučit** s ukázkou výš | jedna položka „Vyzkoušet den regaty" a v ní volba divák / posádka / rozhodčí |
| orlickypohar.klihovka.cz | **přestěhovat** na Sledování a regatu | holá doména s hodnotou „web" vypadá jako ladicí odkaz; na webu jsou příběhy a fotky, tak ať to řádek řekne: „Celé výsledky a fotky na webu ↗" pod kalendářem |
| řádek s verzí | **zrušit** z teček | „Otisk a1b2c3" nebo „Balíček č. 19 · …" (`lib/verze.ts:306–325`) je pro fanouška šum a dojem nedodělku; celé je to v *Účtu* (`kebab.tsx:276–285`) |
| Zavřít | **nechat** | levné, klepnutí vedle zavírá taky |

Výsledek: fanoušek bez účtu uvidí **Sledování, Účet a nastavení, Zavřít**;
přihlášený závodník navíc *Moje lodě a posádka* (a *Záznam trasy*).

Co je špatně mimo jednotlivé řádky:

1. **Jedna nabídka pro všechny.** Fanouškovi ukazuje lodě, klíč, kód,
   trasu a dvě ukázky — sedm věcí, které ho nezajímají, a tím říká „tahle
   appka je pro někoho jiného". Parametr `_ja` je připravený; ať se použije.
2. **Řeč vývojáře na veřejném místě**: „z přibalených dat", „vrátí appku
   na server", „otisk", „balíček č.". Technické řádky patří do *Účtu*,
   kde je čte ten, kdo je hledá.
3. **Značka v nabídce chybí, doména hračkárny je v ní.** `klihovka.cz`
   je jméno serveru, ne poháru. Dojem: fanouškovi nic neříká a vypadá
   provizorně. Viz otázka na Filipa.
4. **Ukázka je schovaná jako servisní funkce, přitom je to výloha.**
   Mimo sezónu (listopad–duben) je Sledování prázdné, odjeté; ukázka
   „takhle to vypadá v den regaty" je nejlepší, co appka může nováčkovi
   ukázat. Patří spíš do prázdného stavu Sledování mimo sezónu než
   doprostřed nabídky.
5. **Modré plné *Přihlásit* je na každé obrazovce to nejvýraznější.**
   Rámec bod 3 o místě nesporuji; o váze ano — dojem: fanoušek čte „tohle
   je pro členy". Obrysové tlačítko by místo drželo a nekřičelo. (Patří
   spíš `2-design`.)

## Co bych potřeboval vědět

- **Filip** — zůstává web pod `orlickypohar.klihovka.cz`, nebo bude vlastní
  doména? Podle toho, jestli doménu v appce ukazovat vůbec.
- **Filip** — smí ukázka mimo sezónu vystoupit do prázdného stavu
  Sledování (výloha), nebo má zůstat nástrojem pro zkoušení?
- **`5-jachting`** — ukazují pořadatelé a rozhodčí appku na břehu
  ostatním (sponzor, klub, rodiče)? Pokud ano, je část A spíš PR problém
  než ergonomický.
- **`4-jazyk`** — jméno pro sloučenou ukázku: „Vyzkoušet den regaty"?
  A text odkazu na web.
- **`9-rizika`** — vadí přesun *Ukončit ukázku* do *Účtu*, když ukázka
  neběží? (Při běhu navrhuji nechat nahoře.)
- **`1-ergonomie`** — souhlasí odhad výšky panelu přes 650 pt?

## Čeho se nedotýkám

- Panel startu, odpočet, cíl s dojezdy, stavitel trati — jak vypadají,
  ani pořadí v nich (rámec bod 5, `AGENTS.md` pravidlo 7). Navrhuji jen,
  **kdy** a **komu** se řízení otevře a kam vede ukázka.
- Práva na serveru a pravidlo jediné možnosti (rámec body 2 a 6).
- Místo tlačítka *Přihlásit* (rámec bod 3) — jen jeho vizuální váha jako dojem.
- Vizuální rozlišení řízení od čtení (`2-design`), počty klepnutí
  (`1-ergonomie`), názvy mimo ukázku a web (`4-jazyk`).

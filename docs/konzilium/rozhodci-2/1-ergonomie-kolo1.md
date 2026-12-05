# Ergonomie ovládání — kolo 1 (druhý běh)

**Jednotky:** K = klepnutí, P = psaní, S = rolování s hledáním očima, N = návrat.

**Jak jsem měřil:** všech 84 maket v headless Chrome (playwright-core, systémový
Chrome) na jejich šířce, M 1440, T a A 390. U každého `a`, `button` a prvku, který
vypadá jako tlačítko, jsem vzal rozměr, polohu a mezeru k nejbližšímu sousedovi.
Skript a data jsou ve scratchpadu (`mer/`), do repa jsem nic nepsal.

**Ohyb:** appka 844 − 47 (stavový řádek) − 34 (pruh Home) = **763 px**. Web
v telefonu s lištami Safari **≈ 750 px** (odhad, ne měření).

## Co je dobře
1. **Appka má cíle pro palec.** Z 31 maket A je pod 48 px jediný cíl (*‹ panel*,
   nález 3). Hlavní úkony mají 56 px, dlaždice 64–82 px, mezery 8–12 px.
2. **Na vodě se skoro nepíše.** Odklad má předvolby +15 / +30 / +1 h
   (`R24-A-Odklad`), důvod zrušení i vrácení trati se volí čipem (`R24-A-Zruseni`,
   `R21-A-Kontrola`), znak lodi taky (`R28-A-NovaLod`). V celé sadě A je jediné
   pole k psaní, a to nepovinné (plachta v R28).
3. **Druhé klepnutí většinou nechytí dvojklep.** Potvrzení stojí nahoře, *Zpět*
   pod ním. U 7 z 9 párů první tlačítko → potvrzení padne druhé rychlé klepnutí na
   *Zpět* nebo do prázdna: R10 (y 728 → 468), R21 (659 → 481), R25 (472 → 408,
   *Zpět* 476–524), R24, R31, R03, R08-T.
4. **Klepnutí vedle u nebezpečné dlaždice stojí jen návrat.** *Zrušit rozjížďku*
   (`R09-A-Panel`, 171 × 82 px, 8 px od *Všeobecného odvolání*) neruší nic, jen
   vede na výběr vlajky. Omyl stojí 1 N, ne data.
5. **Cesty se zkrátily**, viz tabulka.

| Scénář | Dnes | Maketa | Poznámka |
|---|---|---|---|
| R2, 12 lodí (4 obnovy) | 12 K + 12 S | 1 K + 8 K, 0 S | +1 K u lodi se změnou kategorie |
| R4 telefonát | ≈ 4 K + P + S | 2 K + P | `R04-T-Hledani` |
| R7 kapitán u stolu | S + 1 K + S | 1 P + 1 K | pole na y 233 zůstane nad klávesnicí |
| R8 otevřít den | ≈ 4 K (web) | A 1 K · T 2 K | `R08-A`, `R08-T-Den` |
| R12 uznat | 1 K + N + S + úkon | ≤ 4 K, 0 P | `R12-M-Souhrn` |
| R14 zástup z postele | ≈ 7 K + S | 3 K | `R14-T-Zastoupit` |
| R22 přestavba | 3 úkony na 2 místech + N | 3 K + stavba | `R22-A-*` |
| R24 zrušení | 2 K bez potvrzení | 3 K výchozí / 5 K | nález 4 |
| R25 trest omylem | cesta neexistuje | 2 K | z makety nepoznám, jestli čip lodi trest přepíše |
| R27 protest v cíli | nemá kam | 2 K, 0 P | |
| R10 dojezd | 1 K, dlaždice stojí | 1 K, dlaždice se posouvá | nález 1 |

## Co chybí ve scénářích
- **Start další skupiny a dojezdy předchozí na jednom telefonu.** R9 a R10 běží
  naráz a rozhodčí přepíná panel a cíl každou minutu. R26 to řeší pomocníkem,
  rozhodčí sám tu cestu nemá (SCENARE.md:269-289). Přepínač je 18 px v rohu
  (nález 3).
- **Porovnání zápisů dvou zapisovatelů** (R10, SCENARE.md:260) nemá maketu,
  ačkoli večer stojí nejvíc klepnutí.

## Co je špatně v návrhu

- **1. Cílová obrazovka posouvá dlaždice pod palcem (R10, R26).**
  - **Nález:** v `R10-A-Cil` je seznam *Dojely* (řádky po 49 px, y 230–520) **nad**
    dlaždicemi *Na trati* (y 580), takže s každým dojezdem mřížka sjede o 49 px.
    Dnešní appka to má naopak: poslední klepnutí s *Vrátit*, pod ním zbývající
    dlaždice a dojeté až pod nimi (`app/.../[zavod]/cil.tsx:375-470`, `zbyvajici`
    před `rady`). Totéž `R26-A-CilPomocnik`. Při 10 dojetých začnou dlaždice na
    y ≈ 780 (230 + 10 × 49 + nadpis), tedy pod ohybem 763.
  - **Proč to vadí:** dvě lodě 3 s po sobě. Po prvním klepnutí uteče terč druhé
    lodi o řádek a palec zapíše sousední loď. Prohozené pořadí nikdo nevidí, dokud
    nevolá kapitán.
  - **Návrh:** dlaždice *Na trati* nahoru na pevné místo, dojeté pod ně nebo
    sbalit. Nechat dnešní pořadí z appky.

- **2. Odebrat klíč: potvrzení přesně pod prvním klepnutím (R29).**
  - **Nález:** *Odebrat klíč natrvalo…* v `R29-A-Polohy` zabírá y 360–408, červené
    *Ano, odebrat klíč* v `R29-A-OdebratKlic` y 346–402. Dvojklep (na houpajícím
    člunu častý) nevratný úkon potvrdí sám. Méně ostře u R22: *Přestavět*
    549–605, *Ano, přijmout* 597–653, překryv 8 px.
  - **Návrh:** pravidlo pro všechny makety A: potvrzení nesmí ležet v ploše
    prvního klepnutí, na to místo patří *Zpět*. Dá se hlídat skriptem nad
    souřadnicemi.

- **3. Návrat z cíle na panel je 18 × 48 px v horním rohu (R10).**
  - **Nález:** *‹ panel* v `R10-A-Cil`, x 322, y 38. Jediný cíl pod 48 px v sadě A,
    a navíc mimo dosah palce jedné ruky.
  - **Proč to vadí:** podle chybějícího scénáře se přepíná každou minutu. Ruka
    musí pustit úchyt, nebo se cíl netrefí.
  - **Návrh:** přepínač *Start · Cíl* jako spodní lišta 56 px na obou obrazovkách
    velitele.

- **4. Zrušení rozjížďky má předvybranou nejtvrdší vlajku (R24).**
  - **Nález:** v `R24-A-Zruseni` je předvybrané ● *N nad A* i *Nedostatek větru*
    a volba vlajky sedí nahoře (y 167–370). S předvolbou stojí cesta 3 K
    a N nad A podle otázky D6 rovnou nabídne konec dne.
  - **Proč to vadí:** nevratný úkon jde projít třemi klepnutími, aniž by si
    rozhodčí vlajku přečetl.
  - **Návrh:** vlajku nepředvybírat (+1 K, celkem 4 K) a jmenovat ji na
    červeném tlačítku: *Ano, zrušit — N nad A*. Výběr vlajek posunout dolů.

- **5. Telefon jako odkaz 17–18 px tam, kde je volání úkolem (R14, R4, R3, R16).**
  - **Nález:** 12 čísel na T maketách je řádkový odkaz vysoký 17–18 px.
    `R14-T-PoradatelRano` má dvě čísla 14 px pod sebou (y 761 a 793),
    `R03-T-PredaniPotvrdit` dvě na jednom řádku s mezerou 0 px.
    `R14-T-Zastoupeno` přitom už má *Zavolat Pavlovi · 602 333 444* jako
    tlačítko 48 px, takže pro totéž existují dva vzory.
  - **Proč to vadí:** když rozhodčí ráno leží, je zavolání hlavní úkon
    pořadatele. 17 px se palcem netrefí a vedlejší číslo vytočí jiného člověka.
  - **Návrh:** na T všude, kde je volání úkolem, tlačítko *Zavolat {jméno}* 48 px.
    Řádkový odkaz nechat na M.

- **6. Rozhodující tlačítko leží pod ohybem (R14, R21).**
  - **Nález:** *Zastoupit mě — Pavel R.* je na y 779–835, tedy pod ≈ 750
    v Safari. Vstup *Zastoupit mě…* má 42 × 92 px a sedí nahoře v rohu
    (`R08-T-Den`, y 101). V `R21-A-Kontrola` jsou čipy vrácení a *Vrátit Petrovi*
    na y 759–923, pod ohybem 763: aby šla trať vrátit, roluje se na člunu.
  - **Návrh:** R14: volbu osoby i potvrzení nad ohyb, vstup 48 px. R21:
    *Vrátit…* hned pod *Přijmout trať…* (y 659), čipy až na další obrazovce.

## Zařízení
- **R12 a R13 nemají maketu T**, ačkoli SCENARE je vede jako M, T. Večer
  v klubovně uznává rozhodčí z telefonu. `R12-M-Souhrn` se na 390 musí složit
  tak, aby souhrn a *Uznat* zůstaly nad ohybem a následky šly pod ně.
- **R29 nemá T** (tracker z telefonu na molu mezi rozjížďkami).
- **R7:** T obstojí (pole nad klávesnicí, 1 P + 1 K). Maketa M pro notebook
  u stolu chybí, kotva a pole se tam musí chovat stejně.
- **Monitor:** cíle 36–48 px, mezery v navigaci 2 px, s myší v pořádku. Seznam
  s detailem vedle sebe šetří N u každé lodi (R2, R6, R28). Rozložení posoudí
  2-design.
- **Pruh trestů k opravě je nahoře** (`R09-A-Jede` y 237): úkon je vzácný,
  takže to nechávám, jen ho neposouvat výš (dojem z polohy).

## Otázky z maket
- **Den 2** S do fronty: ano. Odejít s časem klepnutí, bez klepnutí navíc.
- **Den 3** vibrace a jedno hlášení při ztrátě velení: ano, na člunu oči nejsou
  na displeji.
- **Den 4** *Přestavět* jedním úkonem: ano, ze 3 úkonů na 2 místech zbude
  1 K + přijetí.
- **Den 5** dva konce dne: ano, ale *Uzavřít závodní den* nabídnout hned po
  *Jedeme do přístavu* na témže místě, jinak je to další hledání.
- **Den 6** N nad A nabídne konec dne: řetězit ano, předvybírat ne (nález 4).
- **Den 7** pomocník neukončuje: souhlas, z dosahu palce zmizí úkon, který
  zapíše DNF.
- **Den 8** poznámka o protestu v cíli: ano, pokud zůstane 2 K bez P.
- **Den 10** skutečný odklad místo vývěsky: ano, jeden úkon místo psaní.
- **Den 11** čas vypršení na molu: ano, na vodě obnovit nejde.
- **Před 1** sloupec Na koho čeká: ano, šetří N po třech obrazovkách.
- **Před 4** kód na kartě lodi a SMS: ano, 1 K místo diktování.
- **Před 7** pomocník v appce bez velení: ano, dnes cesta neexistuje.
- **Po 6** pravidlo nepovinné: ano, méně psaní večer.
- **Po 7** otázky jako tlumený řádek: ano, z Co teď zmizí karta.

## Čeho se nedotýkám
Barvy, kontrast a jednotnost mezi autory (2-design), slova (4-jazyk), pravidla
vlajek a trestů (5-jachting), co dostane kapitán (8-pr), transakce a práva
(9-rizika). Závěr prvního běhu neotvírám, žádný nový scénář ho nevyvrací.
Nález 1 není jeho otevření, je to vada makety proti dnešní appce.

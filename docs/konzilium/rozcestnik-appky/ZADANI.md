# Konzilium nad rozcestníkem a třemi tečkami appky (9. 12. 2026)

Osm odborníků, **čtyři kola, poslední je kolo 4**, pak závěr. Každý mluví za svůj
obor a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.

## Co se posuzuje

Dvě věci v mobilní appce (Expo, `app/`), obě o tom, **kudy se v appce chodí**:

**A. Rozcestník a cesta „Sledování".** Filip (zadavatel), 9. 12. 2026:

> „člověk co dá sledování se octne v řízení regaty a to není úplně fajn"

**B. Nabídka pod třemi tečkami (kebab).** Filip, týž den:

> „zreviduj to třítečkové menu a navrhni jak to vylepšit a co zrušit, nějak
> nám to tam nabobtnalo a nepotřebujeme vše a chtělo by to zeštíhlit"

Úkolem je pro A navrhnout, jak oddělit **koukání** od **řízení**, a pro B říct
**co z nabídky pryč, co sloučit, co kam přestěhovat**. Obě části spolu
souvisí: nabídka je od 26. 11. „režie", rozcestník „co teď budeš dělat", a
Sledování je na obou místech.

## Moderátorské nálezy (ověřeno v kódu 9. 12.)

Ne jako závěr, ať je nehledáte znovu — posuďte, co z nich plyne.

**K části A:**

- Dlaždice *Sledování* i položka v nabídce vedou na `/rocniky`
  (`app/src/lib/rozcestnik.ts:124`, `app/src/lib/nabidka.ts:31`). Odtud klepnutí
  na regatu vede na `/serie/{s}/zavody/{z}` (`app/src/app/rocniky.tsx:102`) —
  **tutéž obrazovku, na které velitel startuje** (`zavody/[zavod]/index.tsx`).
- Ta obrazovka se přepíná podle `veliNekde(ja)` (`index.tsx:205`,
  `app/src/lib/role.ts:48`): role `Rozhodci`/`Organizator` **kdekoliv**, nebo
  správce webu. Pak zmizí nadpis, datum, pruh uznání i výsledky a nahoře je
  hlavička velitele s hodinami a baterií; panel startu (`components/odpocet`)
  dostane obslužné funkce (spustit, OCS, tresty, zrušení, cíl, trať).
- Rozhodnutí tedy **nezávisí na tom, jestli ten člověk velí právě téhle
  regatě**, ani na tom, odkud přišel. Rozhodčí jedné zastávky, pořadatel nebo
  správce webu nemá v appce jak se na regatu **jen podívat** — i na cizí
  regatu nebo na loňskou.
- `kamRovnou` (`rozcestnik.ts:150`) přeskakuje rozcestník, když má člověk nad
  podlahou jedinou dlaždici: pořadatel jedné regaty se tedy po spuštění octne
  rovnou v řízení a Sledování najde jen v tečkách.
- Ukázkový režim jede za identitu `Organizator` jednoho závodu, takže i v něm
  je Sledování = řízení.

**K části B** — dnešní nabídka, shora (`components/kebab.tsx`,
`lib/nabidka.ts`):

| # | Řádek | Pozn. |
|---|---|---|
| 0 | *Přihlásit* — tlačítko vedle teček, ne v nabídce | jen nepřihlášenému, vede na *Mám kód* |
| 1 | *Nová verze appky* | jen když je |
| 2 | Domů | |
| 3 | Sledování | totéž co dlaždice |
| 4 | Moje lodě a posádka | |
| 5 | Mám kód | i přihlášenému |
| 6 | Klíč k lodi | |
| 7 | Záznam trasy | |
| 8 | Účet a nastavení | oprávnění, zvuk na startu, verze |
| 9 | Ukázkový režim / Ukázka ukončit | |
| 10 | Ukázka pro závodníka | |
| 11 | orlickypohar.klihovka.cz | web |
| 12 | řádek s verzí | vede na Účet |
| 13 | Zavřít | |

Až čtrnáct řádků; nic z toho nezávisí na roli (`nabidka()` parametr
ignoruje). `docs/ROZCESTNIK.md`, oddíl *Co zůstane v tečkách*, počítal
s tím, že ukázky odejdou, „až doslouží", a v tečkách zbude účet a nastavení.

## Rámec — co platí a nediskutuje se

1. **Sledování je podlaha** — je vždycky, i bez účtu (Filip, 26. 11. 2026).
   Nepřihlášenému appka otevře rovnou sledování, ne přihlášení.
2. **Pravidlo jediné možnosti** — kdo má jen jednu věc na práci, rozcestník
   nevidí (`docs/ROZCESTNIK.md`). Smí se zpřesnit, ne zrušit.
3. **Přihlášení je tlačítko vedle teček** a vede na kód z webu, ne na
   poskytovatele identity (rozhodnuto 26. 11. 2026).
4. **Stavba trati nepatří do obrazovky startu** (Filip, 17. 11. 2026).
5. **Stavitel trati, start (panel startu i odpočet) a cíl s dojezdy zůstávají
   bez regrese** (`AGENTS.md`, pravidlo 7; Filip 8. 12. 2026). Kolem nich se
   smí jen ubírat, sjednocovat nebo lehce přestylovat. Kotvou je kód appky:
   `zavody/[zavod]/{index,cil,stavba}.tsx`, `serie/[slug]/stavba.tsx`,
   `components/{odpocet,radka-trati,znak-boje,mapka-trati,prijeti-trati}.tsx`.
   **Návrh, který panel startu přestaví, je mimo zadání.** Rozdělit, *kdy* se
   řízení ukáže a *komu*, je v zadání; měnit, *jak* řízení vypadá, ne.
6. **Obrazovka smí být přísnější než server, nikdy volnější** — práva hlídá
   server u každého úkonu.
7. **Appka je na čtení a na zápis z vody**; správa ročníku je na webu.

## Kontext

- `docs/ROZCESTNIK.md` — **přečti první.** Rozvaha rozcestníku a teček,
  pravidlo jediné možnosti, co mělo z teček odejít. Návrh:
  `docs/navrh/rozcestnik.html`.
- Kód: `app/src/app/index.tsx` (rozcestník), `app/src/lib/rozcestnik.ts`,
  `app/src/lib/role.ts`, `app/src/app/rocniky.tsx` a `app/src/lib/sledovani.ts`
  (sledování), `app/src/app/serie/[slug]/zavody/[zavod]/index.tsx` (regata),
  `app/src/components/kebab.tsx` a `app/src/lib/nabidka.ts` (tečky),
  `app/src/app/ucet.tsx`, `app/src/app/_layout.tsx`.
- Testy pravidel: `app/testy/{rozcestnik,role,nabidka,sledovani}.test.ts`.
- `docs/SCENARE-OVLADANI.md` — scénáře po rolích.
- `docs/OPONENTURA-ROZHODCI.md` — start řídí jen appka, web ukazuje.

**Simulátor nespouštěj** — sdílí ho osm sessions a moderátor. Posuzuje se
z kódu; rozměry ber ze stylů (`StyleSheet`, `style={{…}}`) a počítej na šířce
**390 pt**.

## Kdo sedí u stolu

| Session | Obor | Co hájí |
|---|---|---|
| `1-ergonomie` | ergonomie ovládání | kolik klepnutí od spuštění k cíli (výsledky, start), délka nabídky a dosah palcem |
| `2-design` | vizuální design | jak na první pohled poznat řízení od prohlížení (aniž by se panel startu přestavěl); hierarchie a délka nabídky, co je v ní nejtěžší |
| `3-ux` | UX | role a toky: divák, kapitán, rozhodčí jedné regaty, pořadatel, správce; kdy je člověk v řízení a jak to pozná; co je v tečkách navíc |
| `4-jazyk` | názvosloví a čeština | jména dlaždic, položek a obrazovek — *Sledování*, *Velím regatě*, *Mám kód*, *Klíč k lodi*, *Moje lodě a posádka* — a jestli jedno jméno znamená jednu věc |
| `5-jachting` | jachting na Orlíku a ČSJ | co rozhodčí, pořadatel a jachtař v den regaty doopravdy chtějí vidět a co řídit; kdy se dívá velitel na cizí regatu; co z teček se za sezónu použije |
| `7-psycholog` | psycholog | nejistota „nespustím něco?“ u toho, kdo přišel koukat; zátěž dlouhé nabídky; důvěra, že appka ukazuje to, co čekám |
| `8-pr` | PR a marketing | první dojem fanouška, který si appku stáhl kvůli výsledkům; co z teček působí jako nedodělek (ukázky, verze) |
| `9-rizika` | bezpečnost a rizika | omylem spuštěný start nebo zrušená rozjížďka z obrazovky, kam člověk přišel jen koukat; co se stane, když tečky ztratí cestu, kterou někdo potřebuje |

## Jak se píše posudek

Do `docs/konzilium/rozcestnik-appky/<tvoje-session>-kolo1.md`. **Nesahej na
cizí soubory a nic necommituj.**

```markdown
# <obor> — kolo 1

## A. Sledování vs. řízení
### Co je dobře
### Co je špatně
- **Nález** — co, kde (soubor:řádek)
- **Proč to vadí** — následek
- **Návrh** — jedna konkrétní změna

## B. Tři tečky
Tabulka: řádek nabídky · nechat / sloučit / přestěhovat (kam) / zrušit · proč.
Pak nejvýš pět bodů, co je na nabídce špatně mimo jednotlivé řádky.

## Co bych potřeboval vědět
Otázky na ostatní obory nebo na Filipa. Jmenuj, komu.

## Čeho se nedotýkám
```

Pravidla:

- **Nálezy podkládej** souborem a řádkem, scénářem, pravidlem nebo změřenou
  věcí. Dojem označ jako dojem.
- **Měř na 390 pt.**
- **Nepřepisuj.** Jinou formulaci nebo tvar napiš do posudku.
- **Nesmlouvej sám se sebou.** Je-li něco špatně, napiš to, i když je to
  rozhodnuté — kromě bodu 5 rámce, ten je tvrdý.
- **Do 150 řádků.**

## Kola

1. **Kolo 1** — každý sám, bez čtení ostatních. 150 řádků.
2. **Kolo 2** — moderátor sepíše sporné body (`KOLO2.md`); držíš, nebo
   ustupuješ. 120 řádků.
3. **Kolo 3** — druhé kolo rozpravy nad spory, které kolo 2 neuzavřelo.
   120 řádků, bez hlasování.
4. **Kolo 4 — poslední.** Jen co zbylo, s hlasováním a rubrikou *Co nesmí
   spadnout pod stůl*. 60 řádků. Nic nového se v něm neotvírá.

Závěr píše moderátor; shoda se nevyžaduje.

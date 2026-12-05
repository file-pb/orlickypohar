# Konzilium nad uznáním výsledků za celou regatu (4. 12. 2026)

Sedm odborníků, tři kola, **poslední je kolo 3**, na konci závěr. Sestavu
vybral Filip: ergonomie, design, UX, jazyk, jachting, psycholog a rizika.
Píše se do `docs/konzilium/uznani-vysledku/`. Každý mluví za svůj obor
a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.

## Co se posuzuje

Návrh přestavby workflow výsledků. Dnes rozhodčí podepisuje **každou
rozjížďku zvlášť**, každá má svou protestní lhůtu a každá se pouští ven
zvlášť. Filip 4. 12. 2026 rozhodl, že výsledky se mají **uznávat jedním
úkonem za celou regatu**, až je odjeto a protesty jsou vyřízené:

> *„V praxi je to tak, že se odjedou 2, 3 rozjížďky, všichni se seberou,
> jedou do přístavu, cestou se vyřeší protesty v klubovně, potom jestli
> ještě někdo neprotestuje další. Pak dojde k uzavření výsledků,
> k oficiálnímu prohlášení."* A: *„Nedokážu si představit, proč by mi
> mělo dávat smysl mezi rozjížďkama dělat nějaký uznání výsledků."*

**To je měřítko.** Řešení, které rozhodčímu mezi rozjížďkami úkon
**přidá**, jde proti zadání.

Návrh je v `docs/konzilium/uznani-vysledku/navrh/NAVRH.md`. **Přečti ho
první.** Je to text, ne maketa: nová obrazovka nakreslená není. Návrh
obsahuje dnešní stav s odkazy do kódu, šest bodů návrhu a **sedm otázek
pro konzilium** na konci. K otázkám, které se tvého oboru týkají, se
vyjádři výslovně.

## Rámec

Rozhodnuté, nediskutuje se:

1. **Uznání je jeden úkon za celou regatu** (Filip, 4. 12. 2026).
2. **Výsledky pouští ven rozhodčí, ne správce** (O3, 27. 10. 2026,
   `docs/AUDIT-OBSAZENI.md:177-237`): správce k vodě nejezdí.
3. **Potvrzeno od správce zůstává archivním zámkem bez upomínky**
   (`docs/PLAN.md:492-497`).
4. **Protesty jako celek se nestaví** (K2): pohár není pod svazem,
   protestní komise je poslední instance. Aplikace hlídá jen lhůtu,
   2 h od dojezdu poslední lodi podle ZPJ 60.3(b) (`Protesty.cs:55`).
5. **API se mění jen aditivně** — telefony mají starý JavaScript
   (AGENTS.md, *Změny veřejného API*). Hodnoty `StavVysledku` se
   nepřejmenovávají ani nemažou.
6. **Miloš je rozhodčí ročníku a startuje skoro celý pohár** (Filip,
   3. 12. 2026). Některé regaty startuje pořadatel bez rozhodčího.

## Kontext

- `docs/konzilium/uznani-vysledku/navrh/NAVRH.md` — návrh a otázky.
- `src/OrlickyPohar.Api/Features/Zavody/Workflow.cs` — stavy a kdo smí co.
- `src/OrlickyPohar.Api/Features/Zavody/Protesty.cs` — lhůta a její
  zkrácení.
- `src/OrlickyPohar.Api/Features/Zavody/VysledkySprava.cs:221-413` —
  podpis, publikace, uzavření regaty publikací.
- `src/OrlickyPohar.Api/Features/Bodovani/PoradiEndpoints.cs:98-111` — co
  jde do seriálu (publikace, ne podpis).
- `src/OrlickyPohar.Api/Features/Zavody/KonecDne.cs` — konec dne z vody
  („Jedeme do přístavu").
- `web/app/sprava/[serie]/vysledky/[zavod]/page.tsx` — dnešní správa
  výsledků regaty, karta na rozjížďku.
- `web/app/serie/[slug]/zavody/[zavod]/tabule/vysledky.tsx` — jediné
  veřejné místo, kde je vidět stav podpisu.
- Cílovka v appce: `app/src/app/serie/[slug]/zavody/[zavod]/` (soubory
  `cil*`, `rozhodci*`).
- `docs/OPONENTURA-ROZHODCI.md` (K2, K3) a `docs/SCENARE-OVLADANI.md` —
  dřívější spory o podpis a role.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání — kolik úkonů na vodě a v klubovně, práce pod tlakem |
| `2-design` | vizuální design — jak se odliší předběžné a uznané výsledky na webu, tabuli a v appce |
| `3-ux` | UX — tok od dojetí po uznání, role, chybové a prázdné stavy |
| `4-jazyk` | názvosloví a čeština — „uzavření", „uznání" vedle tří existujících uzavření |
| `5-jachting` | jachting a ČSJ — protesty, lhůta, vícedenní regaty, oficiální vyhlášení v praxi, Závodní pravidla jachtingu |
| `7-psycholog` | psycholog — rozhodčí pod tlakem v klubovně, důvěra závodníků v předběžná čísla |
| `9-rizika` | bezpečnost a rizika — zrušení uznání, souběh s cílovkou, import, seriál |

## Jak se píše posudek

Do `docs/konzilium/uznani-vysledku/<tvoje-session>-kolo1.md` (např.
`1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic necommituj.**

Posudek drží tuhle stavbu a **nic navíc**:

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč, ne jen že.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu:
- **Nález** — co konkrétně, kde
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna, ne seznam možností

## Co bych potřeboval vědět
Otázky na ostatní odborníky nebo na Filipa. Jmenuj obor, komu je kladeš.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla pro všechny:

- **Nálezy podkládej.** Soubor a řádek, scénář, pravidlo ZPJ, nebo změřená
  věc. Dojem označ jako dojem. Návrh tvrdí věci o kódu — kde na nich tvůj
  nález stojí, ověř je v kódu sám.
- **Obrazovku posuzuj na šířce telefonu** (390 pt). Správa na webu se
  v klubovně otevírá na telefonu.
- **Žádné přepisování.** Jinou formulaci nebo tvar napiš do posudku.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Je-li něco podle tvého oboru špatně, napiš
  to rovnou, i kdyby to bylo rozhodnuté.

## Jak poběží kola

1. **Kolo 1** — každý svůj posudek, bez čtení ostatních.
2. **Kolo 2** — moderátor rozešle sporné body; každý reaguje na to, co se
   ho týká, hájí nebo ustupuje. Výstup `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3** — **poslední**. Jen sporné body, s hlasováním. Výstup
   `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor; shoda se nevyžaduje — nesouhlas se zapíše i s důvodem.

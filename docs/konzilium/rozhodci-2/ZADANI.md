# Konzilium nad rolí rozhodčího — druhý běh (5. 12. 2026)

Osm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor a **nikdo
nepřepisuje kód ani makety** — výstupem je posudek, ne commit. Společné
zadání rolí `docs/konzilium/role/ZADANI-ROLE.md` (verze 2) platí — měřítka
a vzory z něj.

## Proč druhý běh

Filip po prvním běhu: *„Nemyslím si, že scénáře pokrývají vše, co dělá
rozhodčí, a to na webu i v appce… potřebujeme odvádět profesionální práci,
ne jen napůl… potřebuji vidět kompletní návrhy pro scénáře rozhodčího“* —
a *„revidovat, jak bude návrh vypadat na mobilu, na monitoru a v appce“*.

Inventura kódu mu dala za pravdu: první běh pokryl ~60 % úkonů rozhodčího
(`pokryti/api.md`, `web.md`, `appka.md`).

## Co se posuzuje

1. **Úplnost scénářů** — `navrh/SCENARE.md`, 35 scénářů (R1–R14 opravené,
   R15–R35 nové), průřezy a nepravdy na obrazovce. Chybí ještě něco, co
   rozhodčí dělá? Inventuru máš v `pokryti/`.
2. **Návrh obrazovek** — `navrh/makety/*.dc.html`, 84 maket. Jméno souboru
   `R<scénář>-<M|T|A>-<co>.dc.html`: **M** monitor 1440 px, **T** web
   v telefonu 390 pt, **A** appka na vodě 390 pt (světlá). Pod každou
   maketou je rámeček *Dnes / Cíl / podle čeho*. Posuzuješ **návrh**, ne
   dnešek — dnešek je ve scénářích a inventuře.
3. **Rozvržení na třech zařízeních** — je u každého scénáře zvolené správné
   hlavní zařízení? Využívá monitor šířku, nebo je to natažený telefon? Obstojí
   appka jednou rukou na slunci a bez signálu? Co musí fungovat i na druhém
   zařízení a nemá maketu?
4. **Otázky, které makety otevřely** — `navrh/OTAZKY-Z-MAKET.md` (26 bodů,
   v maketách označené „Návrh k posouzení konzilia“). Ke každé, které se tvůj
   obor týká, zaujmi stanovisko.

Makety jsou statické HTML: otevři je v headless prohlížeči (Chrome) na jejich
šířce a **měř** (velikost cílů, kontrast, co je nad ohybem, kolik klepnutí
průchod stojí). Číslo patří do posudku. Plátno se všemi maketami vedle sebe
vidí Filip; ty pracuješ se soubory.

## Rámec — rozhodnuté, neotvírá se

1. **Závěr prvního běhu** `docs/konzilium/rozhodci/ZAVER.md` (body 0–11,
   Filipova rozhodnutí: předání bez posádky; appka den sama neotevře —
   upozorní, rozhodčí potvrdí, pak znamení; na vodě podle nastavení telefonu,
   jinak světle; správce smí jako rozhodčí). Otevřít jen tehdy, když nový
   scénář rozhodnutí **vyvrací** — a napsat to výslovně s důkazem.
2. **Uznání výsledků** `docs/konzilium/uznani-vysledku/ZAVER.md`.
3. **Voda** `docs/OPONENTURA-ROZHODCI.md` (pyramida autority, odpočet nečeká
   na server) a závěry `docs/konzilium/stavitel-trati*/`.
4. **Závěry kapitána** `docs/konzilium/vstup-kapitana/` a zpětné revize
   `docs/konzilium/role/ZPETNE-REVIZE.md`.
5. Model rolí: rozhodčí na celý ročník, vyšší moc než pořadatel; zveřejnění
   a archivní zámek má správce.

## Moderátorský zápis předem — vada makety, nebo vada návrhu

Makety kreslili tři autoři podle společného stylu (`navrh/makety/STYL.md`).
Data jsou vymyšlená (lodě, jména, časy) — **nehodnoť data, hodnoť
rozhodnutí**. Ale co se na maketě jednou přečte, se těžko odučuje: je-li
věta nebo stav na maketě nepravdivý vůči kódu nebo pravidlům, je to nález.
Nesoulad mezi maketami různých autorů (jiné slovo, jiný vzor pro totéž) je
nález pro obor 4 a 2.

## Kontext

- Scénáře s cestami do kódu: `navrh/SCENARE.md`; inventura `pokryti/`.
- Posudky prvního běhu `docs/konzilium/rozhodci/*-kolo{1,2,3}.md` — smíš
  číst, neopakuj je.
- `docs/OTAZKY-MILOS.md`, `docs/DEN-ZAVODU.md`, `docs/ROZCESTNIK.md`.
- Kód: `web/app/sprava/**`, `web/lib/co-smim.ts`, `src/OrlickyPohar.Api/Features/**`,
  `app/src/**`.

Repo: `/Users/filipburda/Developer/GitHub/orlickypohar/.claude/worktrees/fronta-a`.

## Kdo sedí u stolu

| Session | Obor | Hlavně |
|---|---|---|
| `1-ergonomie` | kroky, hledání, jedna ruka | spočítej průchody K/P na maketách; cíle v px; appka na člunu |
| `2-design` | hierarchie, štítky, kontrast | monitor vs. telefon vs. appka; světlá appka na slunci; jednotnost mezi autory |
| `3-ux` | toky po rolích, protějšky, chyby | úplnost scénářů, slepé uličky, offline, co vidí protějšek |
| `4-jazyk` | jména, hlášky, slovník | slovník napříč 84 maketami; pravdivost vět o následku |
| `5-jachting` | praxe, ZPJ, ČSJ | trať, velení, odklad/zrušení (N, N nad H/A, Y, V, S), tresty, protest |
| `7-psycholog` | odpovědnost, zátěž, tlak | převzetí velení, trest omylem, večer unavený, konflikt |
| `8-pr` | co vidí kapitáni a veřejnost | zprávy kapitánovi (R33), veřejné stavy, důvěra |
| `9-rizika` | nevratné úkony, práva, tichá selhání | druhá klepnutí, fronta bez signálu, samopřijetí trati, zástup, práva serveru |

## Jak se píše posudek

Do `docs/konzilium/rozhodci-2/<tvoje-session>-kolo<N>.md`.
**Nesahej na cizí soubory a nic necommituj.**

Kolo 1 (do 150 řádků):

```markdown
# <obor> — kolo 1 (druhý běh)

## Co je dobře
Nejvýš pět bodů, u každého proč.

## Co chybí ve scénářích
Úkon nebo situace, kterou ani 35 scénářů nepokrývá (soubor:řádek).

## Co je špatně v návrhu
Seřazené podle toho, co bolí nejvíc. U každého bodu (scénář R?, maketa):
- **Nález** — co, kde (maketa, soubor:řádek kódu, změřené číslo)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna

## Zařízení
Kde je zvolené špatné hlavní zařízení nebo chybí druhé.

## Otázky z maket
Číslo otázky z OTAZKY-Z-MAKET.md → stanovisko + důvod (jen tvůj obor).

## Čeho se nedotýkám
```

Pravidla: nálezy podkládej, dojem označ jako dojem; měř na šířce zařízení;
nic nepřepisuj; nesmlouvej sám se sebou; rozhodnuté z Rámce nenavrhuj
zrušit, ledaže ho scénář vyvrací.

## Kola

1. **Kolo 1** — každý sám, bez čtení ostatních. 150 řádků.
2. **Kolo 2** — sporné body od moderátora (`KOLO2.md`); držím / ustupuju.
   120 řádků.
3. **Kolo 3** — **poslední.** Hlasování + „Co nesmí spadnout pod stůl“.
   60 řádků.

Závěr píše moderátor; shoda se nevyžaduje — nesouhlas se zapíše s důvodem.

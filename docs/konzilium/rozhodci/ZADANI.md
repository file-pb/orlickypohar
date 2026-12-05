# Konzilium nad rolí rozhodčího (5. 12. 2026)

Osm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.
Druhá role řady (po kapitánovi); společné zadání je
`docs/konzilium/role/ZADANI-ROLE.md` (verze 1) — **přečti ho první**,
měřítka a vzory z něj platí.

## Co se posuzuje

Scénáře R1–R14 rozhodčího v `navrh/SCENARE.md` — a hlavně **skutečný průchod
jimi v dnešním kódu**. Zadavatel Filip: *„Z pohledu každé role sestavit use
cases, přesně odsimulovat jejich průchody a co nejvíc je zjednodušit,
zpřehlednit a zefektivnit… Doménu máme dobře postavenou, chybí přehlednost,
jednoduchost, efektivita a polidštění — jinak nebude vůle to používat.“*

Scénáře sepsal moderátor z mapy kódu a sám označil tušené díry ⚠️ — **ověř
je v kódu**, nepřebírej je. Ke každému scénáři: dnešní průchod (start →
kroky → konec, K = klepnutí, P = psaní), co je křivé, návrh, **web i appka**,
a **co to dělá protějšku** (kapitán, pořadatel, pomocník, správce).

## Rámec — rozhodnuté, nediskutuje se

1. **Model rolí:** rozhodčí na celý ročník, vyšší moc než pořadatel; uděluje
   pořadatele a editora na regatu; zveřejnění a archivní zámek má správce.
2. **Uznání výsledků** podle `docs/konzilium/uznani-vysledku/ZAVER.md`
   (4. 12. 2026) — neotvírat, jen napojit.
3. **Voda** podle `docs/OPONENTURA-ROZHODCI.md` (pyramida autority, odpočet
   nečeká na server) a závěrů `docs/konzilium/stavitel-trati*/` — neotvírat
   rozhodnutí, posuzovat přehlednost a hledání.
4. **Závěry kapitána platí:** `docs/konzilium/vstup-kapitana/ZAVER.md`
   a `dodatek-1/ZAVER-dodatek.md` (schválení se kategorií, vrácení s opravou,
   předání a schválit jedním úkonem jen rozhodčím, klubovna se třemi pruhy
   a fofrem u stolu, slovník). Najdeš-li v nich něco, co z pohledu
   rozhodčího nesedí, **napiš to** — půjde do `docs/konzilium/role/ZPETNE-REVIZE.md`.
5. Fotka a poznávací znak lodi: vidí rozhodčí, pořadatel, pomocník v cíli
   a správce; rozhodčí ji smí doplnit, změnit, odstranit (připomínka 5).
6. Web je bez JavaScriptu na formulářích (POST a přesměrování), kromě cílové
   obrazovky a trackeru.

## Kontext

- Scénáře: `navrh/SCENARE.md` (tam jsou i cesty do kódu).
- `docs/OTAZKY-MILOS.md` — rozhodnutí hlavního rozhodčího.
- `docs/SCENARE-OVLADANI.md` sekce D (D1–D6), `docs/DEN-ZAVODU.md`,
  `docs/ROZCESTNIK.md`.
- Web: `web/app/sprava/**` (hlavně `[serie]/page.tsx` = Co teď,
  `prihlasky/`, `prihlasky/[zavod]/`, `kalendar/`, `vysledky/[zavod]/`,
  `tracker/[zavod]/`, `boje/[zavod]/`, `opravneni/`), `web/lib/co-smim.ts`.
- API: `src/OrlickyPohar.Api/Features/{Identita/Prava.cs,Sprava,Serial,Zavody,Boje}`.
- Appka: `app/src/` (`lib/role.ts`, `lib/api.ts`, `app/serie/[slug]/zavody/[zavod]/`).
- Lokálně web na `http://localhost:3005` proti mocku `http://localhost:8084`;
  přihlášený: `curl -b op_token=filip …`. **Prohlížeč neovládej** — HTML
  přes curl, rozvržení z kódu a `web/app/globals.css`.

Repo: `/Users/filipburda/Developer/GitHub/orlickypohar/.claude/worktrees/fronta-a`.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | kroky, hledání, mobil jednou rukou; klubovna a člun pod tlakem |
| `2-design` | hierarchie, viditelnost úkolů, štítky stavu, kontrast na slunci |
| `3-ux` | toky po rolích, protějšky, prázdné stavy, slepé uličky, chyby |
| `4-jazyk` | jména stavů a úkonů, hlášky, slovník napříč rolemi |
| `5-jachting` | praxe rozhodčího na Orlíku, ZPJ, ČSJ, protesty, rozprava, pořadatel vs. rozhodčí |
| `7-psycholog` | odpovědnost a zátěž rozhodčího, únava večer, rozhodování pod tlakem, konflikt s kapitánem |
| `8-pr` | co z toho vidí kapitáni a veřejnost, důvěra ve výsledky |
| `9-rizika` | nevratné úkony bez potvrzení, předání lodi, zastoupení rozhodčího, práva serveru vs. nabídka |

## Jak se píše posudek

Do `docs/konzilium/rozhodci/<tvoje-session>-kolo1.md`.
**Nesahej na cizí soubory a nic necommituj.**

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu (uveď scénář R?):
- **Nález** — co konkrétně, kde (soubor:řádek)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna

## Co bych potřeboval vědět
Otázky na ostatní obory nebo na Filipa. Jmenuj komu.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla: nálezy podkládej (soubor:řádek, scénář, předpis, měření), dojem
označ jako dojem; ⚠️ ověř a napiš ověřeno/vyvráceno; obrazovka na 390 pt;
nic nepřepisuj; **do 150 řádků**; nesmlouvej sám se sebou (rozhodnuté
z Rámce nenavrhuj zrušit, jen jejich dopad).

## Kola

1. **Kolo 1** — každý sám, bez čtení ostatních. 150 řádků.
2. **Kolo 2** — sporné body od moderátora; držím / ustupuju. 120 řádků.
3. **Kolo 3** — **poslední.** Hlasování + „Co nesmí spadnout pod stůl“. 60 řádků.

Závěr píše moderátor; shoda se nevyžaduje — nesouhlas se zapíše s důvodem.

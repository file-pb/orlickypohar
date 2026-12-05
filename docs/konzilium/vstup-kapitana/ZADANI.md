# Konzilium nad vstupem nového majitele lodi do poháru (5. 12. 2026)

Osm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.

## Co se posuzuje

Scénáře S1–S14 pohledu *„Právě jsem koupil loď na Orlíku a chci závodit“*
v `navrh/SCENARE.md` — a hlavně **skutečný průchod těmi scénáři v dnešním
kódu**. Zadavatel Filip: *„Potřebuji lépe probrat jednotlivé scénáře
z pohledu uživatelů… Cílem je vyladit všechny scénáře k ideálu tak, aby byl
průchod intuitivní, jednoduchý, jasný a přesný.“*

Cesty dovnitř (registrace s účtem, převzetí známé lodi, přihláška kapitána na
regatu, obnova v novém ročníku, schvalování ve správě) se stavěly 4.–5. 12.
2026. Scénáře sepsal moderátor a sám u nich označil tušené díry ⚠️ — ty
**ověř v kódu**, nepřebírej je.

Plán a rozhodnutí jsou v `docs/VSTUP-LODI.md` (*Jak to bude chodit*,
*Otevřené — rozhodne Filip*, *Pořadí prací*, krok 4). **Přečti ho první.**

Navíc jedna otázka od Filipa: proč je výzva „Chceš jet pohár?“ až pod
ročníkem (dnes šedá poznámka pod nadpisem ročníku, na úvodní stránce chybí).

## Rámec — rozhodnuté, nediskutuje se

1. **Bez účtu se na regatu nepřihlašuje.** Veřejný formulář zrušen 5. 12.;
   hosta na jednu regatu zapíše pořadatel ve správě.
2. **Do poháru i do nového ročníku jen se schválením** rozhodčího nebo
   pořadatele celého ročníku; loď a kapitán se schvalují jedním úkonem.
3. **Kategorii navrhne kapitán, rozhodčí ji při schválení potvrdí nebo změní.**
4. **Rozhodčí má vyšší moc** než pořadatel; co rozhodl rozhodčí, pořadatel
   nepřepíše.
5. **Přihlašování je na našem webu** (vlastní stránka nad Zitadelem). E-maily
   (potvrzení adresy, zapomenuté heslo) dnes nechodí — SMTP chybí, maily mají
   jít z vlastní adresy poháru; řeší Filip jinde. Posuzuj, jak má tok vypadat,
   **až pošta chodit bude**, a zvlášť, co dělat do té doby.
6. **Web je bez JavaScriptu na formulářích** (obyčejné POST a přesměrování).
7. Neopravujeme vzhled celého webu — patří session ergonomie; tady jde o tyto
   toky.

## Kontext, který je potřeba znát

- `docs/VSTUP-LODI.md` — plán, rozhodnutí, stav kroku 4.
- `docs/OTAZKY-MILOS.md` — rozhodnutí za hlavního rozhodčího (Miloše).
- Web: `web/app/serie/[slug]/registrace/` (formulář, odeslat, dokonceni,
  obnova), `web/app/registrace/overeni/`, `web/app/prihlaseni/`,
  `web/app/serie/[slug]/zavody/[zavod]/prihlaska/`, `web/app/moje-lode/`,
  `web/app/sprava/[serie]/prihlasky/` (ročník) a `.../prihlasky/[zavod]/`
  (regata), `web/app/serie/[slug]/page.tsx` a `lode/page.tsx` (výzva),
  `web/app/page.tsx` (úvod), `web/app/napoveda/page.tsx`.
- API: `src/OrlickyPohar.Api/Features/Serial/{RegistraceLodi,PrevzetiLodi,ObnovaPrihlasky,PrihlaskyRocnikuSprava,PrihlaskyRocniku}.cs`,
  `Features/Zavody/{PrihlaskaKapitana,PrihlaskySprava}.cs`,
  `Features/Lode/NarokNaLod.cs`, `Features/Identita/IdentitaEndpoints.cs`.
- Appka (jen kde to scénář potřebuje): `app/src/app/` (např. `ucet.tsx`).
- Lokálně běží web proti mocku na `http://localhost:3005` (mock API
  `http://localhost:8084`); přihlášený pohled: `curl -b op_token=filip …`.
  **Prohlížeč neovládej** (sdílí ho víc odborníků) — HTML čti přes curl,
  rozvržení posuzuj z kódu a CSS (`web/app/globals.css`).

Repo: `/Users/filipburda/Developer/GitHub/orlickypohar/.claude/worktrees/fronta-a`.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání — kolik kroků, kolik hledání, mobil jednou rukou |
| `2-design` | vizuální design a grafika — hierarchie, viditelnost výzev, barva, kontrast |
| `3-ux` | UX — toky po rolích (kapitán, rozhodčí, pořadatel), prázdné stavy, slepé uličky, chyby |
| `4-jazyk` | názvosloví a čeština — jména stavů a úkonů, hlášky, tón |
| `5-jachting` | jachting na Orlíku — jak se lodě kupují, přejmenovávají, přihlašují; co dělá rozhodčí a pořadatel v praxi; ZPJ a ČSJ |
| `7-psycholog` | psycholog — nováček v nejistotě, čekání, důvěra, co udělá, když neví |
| `8-pr` | PR a marketing — první dojem nováčka, jestli se dá říct jednou větou, co se musí vysvětlovat |
| `9-rizika` | bezpečnost a rizika — převzetí cizí lodi, nepotvrzený e-mail, převod mezi účty, nevratné úkony |

## Jak se píše posudek

Do `docs/konzilium/vstup-kapitana/<tvoje-session>-kolo1.md`.
**Nesahej na cizí soubory a nic necommituj.**

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu (uveď scénář S?):
- **Nález** — co konkrétně, kde (soubor:řádek)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna

## Co bych potřeboval vědět
Otázky na ostatní obory nebo na Filipa. Jmenuj komu.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla:

- **Nálezy podkládej** souborem a řádkem, scénářem, předpisem nebo měřením.
  Dojem označ jako dojem. ⚠️ ze scénářů ověř v kódu — ověřené/vyvrácené napiš.
- **Obrazovka se posuzuje na šířce telefonu (390 pt).**
- **Žádné přepisování** kódu ani scénářů; jinou formulaci napiš do posudku.
- **Do 150 řádků.**
- **Nesmlouvej sám se sebou** — je-li něco špatně, napiš to, i kdyby to bylo
  rozhodnuté (rozhodnuté věci z Rámce ale nenavrhuj zrušit, jen jejich dopad).

## Jak poběží kola

1. **Kolo 1** — každý svůj posudek, bez čtení ostatních.
2. **Kolo 2** — moderátor rozešle sporné body; každý drží nebo ustupuje.
   `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3** — **poslední.** Jen sporné body, s hlasováním, plus „Co nesmí
   spadnout pod stůl“. `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor; shoda se nevyžaduje — nesouhlas se zapíše i s důvodem.

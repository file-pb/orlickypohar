# Konzilium nad vstupem návštěvníka webu (7. 12. 2026)

Osm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.

## Co se posuzuje

**Kdo přichází na web Orlického poháru, a jak ho co nejrychleji
a nejjednodušeji dovést k tomu, proč přišel.** Úkolem je dvojí:

1. **Definovat typy příchozích** — kdo to je, s čím přichází (odkaz od
   kamaráda, QR z papíru od pořadatele, Google, appka, záložka), co chce
   udělat a jestli k tomu potřebuje účet.
2. **Navrhnout pro každý typ nejkratší cestu** od prvního zobrazení k cíli
   a říct, co na dnešním webu té cestě překáží.

Zadání vzniklo 7. 12. 2026 při zkoušce registrace. Filip (zadavatel)
narazil na to, že **na webu není tlačítko pro registraci, když ještě nemá
účet** — účet se zakládá jen spolu s přihláškou lodi, ale z tlačítka
*Přihlásit* v hlavičce se k ní nedalo dojít. Pak dodal dvě věty, které jsou
měřítkem celého běhu:

> „Mělo by to i odlišit člověka, co chce přihlásit loď, a nebo jen fandit,
> aby se nám neregistrovali lidé, co nakonec nemají loď."

> „Definuj typy příchozích a jak je co nejrychleji a nejjednodušeji
> navigovat."

Téhož dne moderátor jako první záplatu přidal na přihlašovací stránku blok
*Ještě nemáš účet?* (fanoušek účet nepotřebuje; kapitán ho založí
s přihláškou lodi) — commit `a5de9cbc`. **Je to záplata, ne řešení:**
posuďte ji stejně kriticky jako zbytek.

## Co se posuzuje — kde to leží

Web je živý. **Nepřihlášené pohledy čti na produkci, přihlášené lokálně.**

| Kde | Co |
|---|---|
| `https://orlickypohar.klihovka.cz/` | úvodní stránka — první, co vidí většina příchozích |
| hlavička (každá stránka) | *Přihlásit*, nabídka *Další stránky* s oddíly *Závodím* / *Fandím* / *Legislativa* |
| `/prihlaseni` → `/prihlaseni/login?authRequest=…` | přihlášení na stránce poháru, blok *Ještě nemáš účet?* |
| `/serie/2027` | ročník: kalendář a věta *Chceš jet pohár? Přihlásit loď do poháru 2027* |
| `/serie/2027/prihlaska` (i `/prihlaska`) | přihláška lodi, ve které se zakládá i účet |
| `/pripojeni` | připojení člena posádky k lodi kódem (cíl QR z papíru) |
| `/moje-lode` | místo kapitána po přihlášení |
| `/appka`, `/napoveda` | appka do telefonu, nápověda |
| `https://ucty.klihovka.cz/…` | stránka účtů poskytovatele identity (zapomenuté heslo, druhý faktor) |

**Na produkci nic neodesílej** — žádný formulář, žádné založení účtu,
žádné přihlášení. Tlačítko *Přihlásit* otevřít smíš (vznikne jen rozdělané
přihlášení, které samo vyprší).

**Přihlášené stavy** (kapitán, posádka, rozhodčí, správce) si pusť lokálně:
web proti mocku `tools/fake-api.py`. Spuštění a identity jsou v `README.md`,
oddíl *Web* (*Přihlášený vývoj*, cookie `op_token`). Na stroji už může běžet
na `localhost:3000` (web) a `localhost:8080` (mock); když neběží, spusť si
je sám, cizí server nevypínej.

Kód: `web/app/page.tsx` (úvod), `web/app/domu.tsx`, `web/app/menu.tsx`
(hlavička a nabídka), `web/app/layout.tsx`, `web/app/prihlaseni/`,
`web/app/serie/[slug]/prihlaska/`, `web/app/pripojeni/`,
`web/app/moje-lode/`, `web/lib/prihlaseni-heslem.ts` (zakládání účtu).

## Rámec — co platí a nediskutuje se

1. **Účet vzniká jen spolu s přihláškou lodi** a přihlášku posoudí
   rozhodčí (konzilium *vstup-kapitana*, závěr bod 2). Fanoušek účet
   nepotřebuje — vše veřejné je bez přihlášení. Zadavatel nechce účty lidí
   bez lodi. *Otevřené je*, jak to oznámit a kudy dovést.
2. **Posádka se k lodi připojuje kódem** od kapitána nebo pořadatele
   (`/pripojeni`); kapitána určuje správce ročníku, ne kód.
3. **Web renderuje server**; správa je bez javascriptu. Appka (Expo) je jen
   na čtení a pro zápis z vody.
4. **Pošta chodí od 7. 12. 2026** (ověřovací mail, obnova hesla) —
   dřívější texty „e-mail zatím nechodí" jsou přežitek.
5. **Rozhodnutí konzilia *vstup-kapitana* (5. 12. 2026) platí**
   (`docs/konzilium/vstup-kapitana/ZAVER.md`): jeden formulář přihlášky
   s lodí nahoře, *Moje lodě* podle úkolů kapitána, slovník kapitána.
   Tenhle běh je přepisovat nemá — navazuje na ně **před** tím, kudy člověk
   do těch obrazovek vůbec přijde.
6. **Slova jsou zatížená:** *přihlásit se* (účet) a *přihlásit loď* (do
   poháru, na regatu) je totéž sloveso pro dvě různé věci. Rozhodnutí
   o slovníku jsou v `web/lib/slovnik-kapitana.ts`.

## Moderátorské nálezy, které už známe (ověřeno v kódu, 7. 12.)

Ne jako závěr, ale ať je nehledáte znovu — posuďte, co z nich plyne:

- **Člen posádky bez účtu nemá kudy projít.** `/pripojeni` nepřihlášeného
  pošle na přihlášení (`web/app/pripojeni/akce.ts:22`), jenže účet vzniká
  jen s přihláškou lodi. Posádka by tak musela přihlásit loď, kterou nemá.
- **Stránka účtů poskytovatele je anglicky** (*Welcome back! · Loginname*)
  a nenabízí registraci; tam vede zapomenuté heslo.
- **Úvodní stránka nemá cestu k přihlášce lodi** — odkaz je na stránce
  ročníku (`/serie/2027`) a v *Lodích ročníku*, z úvodu ne.

## Kontext, který je potřeba znát

- `docs/konzilium/vstup-kapitana/ZAVER.md` — **přečti první.** Co se
  o vstupu kapitána už rozhodlo a proč; use casy kapitána na konci.
- `docs/SCENARE-OVLADANI.md` — scénáře po rolích (oddíl *A. Nepřihlášený
  návštěvník*, *B. Kapitán lodi*) a co víme z auditu navigace.
- `docs/PLAN.md` — doménový model: série, ročník, regata, loď, posádka,
  role. Hlavička a oddíl *Fáze*.
- `docs/konzilium/revize-webu/` — dřívější revize webu, pokud tvůj obor
  potřebuje, co se už měnilo.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání — kolik klepnutí od příchodu k cíli, na telefonu |
| `2-design` | vizuální design — co je na úvodu a v hlavičce nejtěžší, hierarchie cest |
| `3-ux` | UX — typy příchozích, toky po rolích, slepé uličky, prázdné stavy |
| `4-jazyk` | názvosloví a čeština — *přihlásit se* × *přihlásit loď*, texty rozcestníku |
| `5-jachting` | jachting na Orlíku a ČSJ — kdo doopravdy na web přichází, jak se loď hlásí, kdo je kapitán, posádka, pořadatel, rozhodčí; kdy v roce přichází kdo |
| `7-psycholog` | psycholog — nejistota nováčka, „jsem tu správně?", co obrazovka slibuje |
| `8-pr` | PR a marketing — první dojem fanouška a nového jachtaře, co se sdílí a kam vede |
| `9-rizika` | bezpečnost a rizika — účty bez lodi, zneužití registrace a formulářů, co se nedá vzít zpátky |

## Jak se píše posudek

Do `docs/konzilium/vstup-navstevnika/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic
necommituj.**

Posudek drží tuhle stavbu a **nic navíc**:

```markdown
# <obor> — kolo 1

## Typy příchozích
Tabulka z pohledu tvého oboru: typ · s čím přichází · co chce · potřebuje
účet? Klidně jen ty typy, ke kterým tvůj obor má co říct. Nejvýš osm řádků.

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

- **Nálezy podkládej.** Odkaz na soubor a řádek, na scénář, na pravidlo,
  nebo na změřenou věc. Dojem označ jako dojem.
- **Měř na šířce telefonu, 390 pt**, a číslo v posudku uveď. Většina
  příchozích jde z telefonu (odkaz z WhatsAppu, QR na molu). Počet klepnutí
  počítej od prvního zobrazení stránky, na které příchozí přistane.
- **Žádné přepisování.** Když navrhuješ jinou formulaci nebo tvar, napiš ji
  do posudku; neměň kód.
- **Na produkci nic neodesílej** (viz výš).
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Když je něco podle tvého oboru špatně,
  napiš to rovnou, i kdyby to bylo rozhodnuté.

## Jak poběží kola

1. **Kolo 1** — každý svůj posudek, bez čtení ostatních.
2. **Kolo 2** — moderátor rozešle, co napsali ostatní; každý reaguje na to,
   co se ho týká, a kde si protiřečíte, hájí nebo ustupuje.
   Výstup: `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3** — **poslední**. Jen sporné body, s hlasováním. Výstup:
   `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor; shoda ani jednohlasnost se nevyžaduje — nesouhlas se
zapíše i s důvodem.

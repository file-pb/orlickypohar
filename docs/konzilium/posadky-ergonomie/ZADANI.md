# Konzilium nad ergonomií přihlašování do posádek (8. 12. 2026)

Osm odborníků, **čtyři kola**, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód**. Výstupem je posudek, ne commit.

## Co se posuzuje

Celá cesta člověka do posádky lodi a jeho telefonu k lodi, na webu
i v appce, **tak, jak je dnes postavená**, plus jedna věc, která přibude.

Filip (8. 12. 2026): *„zreviduj ergonomii přihlašování do posádek, aby to
bylo přehledné“*. Navázal tím na svůj popis toho, co chce:
*„když kapitán, co nemá posádku na místě, se chce svézt s někým na jiné
lodi, aby nezůstal na břehu, je dočasně na regatu přidán do posádky
a trekuje loď, ve které je v posádce“*.

Dnes do posádky a k telefonu vedou **tři různé cesty se třemi různými
jmény**:

1. **Kód *Přidat se do posádky*** (`PripojovaciKod`) dává trvalou roli
   `Posadka` k lodi. Kapitán ho rozdá, člověk ho zadá na webu
   (`/pripojeni`) nebo v appce (`mam-kod.tsx`).
2. **Pozvánka ke klíči** (`KlicLodi`, QR) páruje telefon s lodí. Telefon
   drží jediný klíč a nový přepíše starý (`app/src/lib/klic.ts` ř. 92–96).
3. **Kód do posádky na kartě prezence** dává pořadatel u stolu
   (`web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx` ř. 663–681).

**Co přibude:** dočasná posádka na regatu. Předchozí konzilium
(`docs/konzilium/posadka-na-regatu/ZAVER.md`) rozhodlo o **regatovém
klíči**. Host jednou naskenuje QR od kapitána lodi B nebo od pořadatele,
je zapsaný do přihlášky B, jeho telefon po dobu té regaty trackuje B
a po regatě se to samo zruší. **Ten závěr je rámec, ne předmět sporu.**
Tady se posuzuje, jak to celé, staré i nové, udělat přehledné.

## Otázky, ke kterým se má konzilium vyjádřit

- Kolik cest do posádky má být a jak se mají jmenovat? Kód, klíč,
  pozvánka, QR, připojit, přidat se: co z toho přežije?
- Má být připojení do posádky a spárování telefonu **jeden úkon**, nebo
  dva? Dnes jsou to dva (role k lodi a klíč telefonu).
- Kde má kapitán **jedno místo** pro svou posádku (kdo je stálá posádka,
  kdo je host na dnešní regatu, kdo má telefon k lodi)?
- Jak člověk pozná, **kde je a za koho jeho telefon posílá**, zvlášť
  když je stálou posádkou jedné lodi a dnes jede jako host jinde?
- Co z toho stavět a v jakém pořadí (6-byznys)?

## Rámec, který se nediskutuje

1. **Závěr konzilia `posadka-na-regatu`**: trasu řídí klíč, host dostane
   regatový klíč jedním skenem, prezence projde vždy, přihláška nese počet
   osob a jménem hosty. Smíte navrhnout, **jak se to ukáže a jmenuje**,
   ne jestli to tak má fungovat.
2. **Odladěné obrazovky appky bez regrese** (`AGENTS.md`, pravidlo 7):
   stavitel trati, start a cíl s dojezdy.
3. **Host účet mít nemusí** (Filip, 8. 12.).
4. **Slovník:** `web/testy/slovnik.test.ts` hlídá zastaralá slova
   v rozhraní (mimo jiné „ověřit“, „podepsat“, „zaregistr-“). Jména
   kapitánských úkonů jsou v `web/lib/slovnik-kapitana.ts`.
5. **Miloši nic.**

## Kontext, který je potřeba znát

- Web: `web/app/pripojeni/` (stránka, dokončení, účet; zadání kódu),
  `web/app/klic/page.tsx`, `web/app/moje-lode/page.tsx` (posádka, telefony,
  „Přidat do posádky“ z bodu 8 závěru vstupu kapitána),
  `web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx` (prezence a kód
  do posádky), `web/app/menu.tsx` (*Přidat se do posádky* v menu).
- Appka: `app/src/app/mam-kod.tsx`, `app/src/app/klic.tsx`,
  `app/src/app/lode/index.tsx` a `[lod].tsx`, `app/src/app/zavodnik.tsx`
  (karta „za koho posílám“), `app/src/lib/klic.ts`.
- API: `src/OrlickyPohar.Api/Features/Lode/PripojovaciKod.cs`,
  `VazbaKLodi.cs`, `Klice/KlicLodi.cs`, `Klice/KliceSprava.cs`.
- Rozhodnutí: `docs/konzilium/vstup-kapitana/ZAVER.md` (bod 8 a 12),
  `docs/konzilium/posadka-na-regatu/ZAVER.md` (celý).

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání: kolik kroků, kolik hledání, kolik lidí u toho; zadání kódu a sken na molu jednou rukou |
| `2-design` | vizuální design: co je na obrazovce hlavní cesta, jak se liší stálá posádka, host a telefon; kontrast a tokeny |
| `3-ux` | UX: toky po rolích (kapitán, člen posádky, host, pořadatel), prázdné stavy, chyby, práva na serveru proti rozhraní |
| `4-jazyk` | názvosloví a čeština: kód, klíč, pozvánka, posádka, připojit, přidat se; jedno jméno pro jednu věc, skloňování, tón |
| `5-jachting` | jachting a ČSJ: jak se posádka skládá a jak se jí v praxi říká (stálá posádka, výpomoc, předák); hájí, aby texty netvrdily o praxi nepravdu |
| `6-byznys` | CEO a byznys: co z toho stavět, v jakém pořadí a co nedělat vůbec; kolika lidí se která cesta týká a jak často |
| `7-psycholog` | psycholog: zátěž a důvěra; ví člověk, kde je a za koho telefon posílá; co udělá, když si neví rady |
| `8-pr` | PR a marketing: dojem člověka, který dostane kód nebo QR poprvé; co se dá říct jednou větou a co se musí vysvětlovat |

## Jak se píše posudek

Do `docs/konzilium/posadky-ergonomie/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic necommituj.**

Posudek drží tuhle stavbu a **nic navíc**:

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč, ne jen že.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu:
- **Nález** — co konkrétně, kde (soubor a řádek, nebo cesta po obrazovkách)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna, ne seznam možností

## Co bych potřeboval vědět
Otázky na ostatní odborníky nebo na Filipa. Jmenuj obor, komu je kladeš.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla pro všechny:

- **Nálezy podkládej.** Odkaz na soubor a řádek, scénář, předpis nebo
  změřenou věc. Dojem označ jako dojem.
- **Obrazovku měř na šířce telefonu** (390 pt) a číslo uveď. Měříš-li
  z kódu, ne v prohlížeči, napiš to.
- **Žádné přepisování.** Jinou formulaci nebo tvar napiš do posudku.
  Kód neměň.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Když je něco podle tvého oboru špatně,
  napiš to rovnou, i kdyby to bylo rozhodnuté.

## Jak poběží kola

1. **Kolo 1**: každý svůj posudek, bez čtení ostatních.
2. **Kolo 2**: moderátor rozešle, co napsali ostatní. Každý reaguje na to,
   co se ho týká, a hájí nebo ustupuje. `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3**: druhá dávka sporů, ještě se neuzavírá.
   `<session>-kolo3.md`, do 120 řádků.
4. **Kolo 4**: **poslední**. Hlasování a uzavření.
   `<session>-kolo4.md`, do 60 řádků.

Závěr píše moderátor. Shoda ani jednohlasnost se nevyžaduje, nesouhlas se
zapíše i s důvodem.

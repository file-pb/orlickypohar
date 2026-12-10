# Konzilium nad navigací správy ročníku (10. 12. 2026)

Osm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód**. Výstupem je posudek, ne commit.

## Co se posuzuje

Pruh tabů v okně ročníku správy (`/sprava/{rocnik}/…`) má dnes osm tabů:
**Co teď · Regaty · Kalendář · Zápis výsledků · Přihlášky · Lodě a kapitáni ·
Novinky · Oprávnění**. Zadavatel (Filip) si 10. 12. 2026 při procházení správy
všiml, že tři dvojice ukazují tentýž seznam z jiné strany:

> „Kalendář asi můžeme zrušit ne? Jeho agendu řeší tab Regaty ne?"
> „…Také duplikuje přihlášky do regaty, nebo to jsou Lodě v poháru? Každopádně
> je to matoucí a chce to sjednotit."
> „Lodě a kapitáni jsou v podstatě přihlášky také."
> „…a tohle [Zápis výsledků] je také zdvojení s výsledky v regatách
> a zaslouží to revizi."

**Doplnění zadavatele během kola 1 (10. 12. 2026), platí jako zadání:**

> „No my asi nikdy neřešíme standardně různé regaty, jenom tu aktuální.
> A tohle, že by se editoval výsledek nějaké minulé uzavřené, je zásah
> nestandardní. To by mělo být hodně schované. Neříkám, že nemožné, ale
> určitě ne takhle na ráně."

Z toho plyne: běžná práce se týká **jedné, aktuální regaty**, ne výběru
z celého ročníku. Oprava uzavřené regaty je výjimka: musí zůstat možná,
ale nesmí ležet na ráně vedle běžné práce.

**Na nic dalšího zadavatel nežádal.** Jeho cíl je odstranit zdvojení a zmatek
ze stejného slova pro dvě věci. Řešení, které přidá obrazovku nebo krok,
jde proti zadání, pokud to výslovně neobhájíš.

Tři trojice, každá jeden seznam:

| Seznam | Taby dnes | Co se kde dělá |
|---|---|---|
| **regaty ročníku** | *Regaty* (`regaty/page.tsx`) | jen čtení: stav regaty a „na kom to je" |
| | *Kalendář* (`kalendar/page.tsx`, 659 ř.) | jediné místo úkonů: nová regata a akce, termín a údaje, potvrdit termín, odjeto, zveřejnit regatu i ročník, komunitní akce |
| | *Zápis výsledků* (`vysledky/page.tsx`) | rozcestník: regata → její rozjížďky; „co není venku, co se vrátilo k revizi" |
| **lodě ročníku** | *Přihlášky* (`prihlasky/page.tsx`, h1 „Přihlášky ročníku") | schválit loď do poháru, vrátit k doplnění, deaktivovat, jméno a plachta |
| | *Lodě a kapitáni* (`lode/page.tsx`, h1 „Lodě ročníku") | určit kapitána, role posádky, přeřadit kategorii, historie rolí |
| **přihláška na regatu** | dlaždice *Přihlášky* v **okně regaty** (`prihlasky/[zavod]/`) | zapsat loď na regatu, na místě, startovné, QR na regatu, posádka na regatu |

Okno regaty má vlastní pruh dlaždic: *Den · Rozjížďky · Přihlášky · Vypsání ·
P. směrnice · Z. trať · Lodě živě*. Do okna regaty se jde z řádku regaty.

**Moderátorův pracovní návrh, ber ho jako jednu z možností, ne jako zadání:**
z osmi tabů šest. *Regaty* převezme úkony Kalendáře, *Lodě v poháru* sloučí
Přihlášky ročníku s Loďmi a kapitány a slovo „Přihlášky" zůstane jen v okně
regaty. U Zápisu výsledků moderátor návrh nemá. Možnosti: zrušit tab
(rozjížďky jsou v okně regaty), nechat ho jako frontu rozhodčího, nebo ho
přesunout do *Co teď*.

## Rámec, ve kterém to stojí

1. **Rozhodnutí konzilia z 12. 11. 2026** (`docs/konzilium/ZAVER.md`): *Co teď*
   a *Regaty* jsou dva taby, ne jeden slepenec. Tab ročníku *Zápis výsledků*
   se tak jmenuje proto, že vede na seznam regat, a dlaždice v okně regaty
   se jmenuje *Rozjížďky*. Pořadatel jedné zastávky jde rovnou do okna své
   regaty a vypsání **nesmí** zůstat jen v Kalendáři ročníku (podmínka
   v oddílu „Co čeká na Filipa", bod 1). Smíš to napadnout, ale musíš říct,
   co se od té doby změnilo.
2. **Taby se počítají z práv** (`web/lib/co-smim.ts`, `polozkyRocniku`). Každý
   tab má varianty po rolích (správce, rozhodčí, pořadatel ročníku,
   pořadatel jedné regaty). Server pouští jinak: přihlášky ročníku
   pořadatele celého ročníku, ne pořadatele jedné regaty. Lodě a kapitáni
   jen správce. Kalendář dává `Vypsany`/`Odjety` pořadateli té regaty
   a zbytek rozhodčímu. Sloučený tab musí ukázat každé roli jen to, co jí
   server dovolí.
3. **Žádná funkce nezmizí a žádná adresa se nezlomí.** Stará adresa smí
   přesměrovat.
4. **Správa jede bez javascriptu** (serverové formuláře, `<details>`, druhé
   klepnutí u nevratného úkonu: `app/sprava/druhe-klepnuti.tsx`).
5. **Správa graficky, ne slovy**: schéma, piktogramy, „na koho se čeká",
   tlačítko jen s důvodem. Vzorem jsou karta rozjížďky
   (`…/vysledky/[zavod]/karta.tsx`) a karta přihlášek
   (`…/prihlasky/[zavod]/karta.tsx`).
6. **Slovník** (`web/testy/`): zakázané výrazy hlídá test, ať je nenavrhuješ:
   „podepsat", „ověřit", „do ročníku", „Požadavek", „host"…

## Kontext, který je potřeba znát

- `web/lib/co-smim.ts` řádky 195–360: taby ročníku, jejich popisy a role.
  **Tady je doloženo, kdo co vidí.**
- `docs/konzilium/ZAVER.md`: předchozí rozhodnutí o pruhu, jménech a pořadateli
  jedné zastávky.
- `docs/SCENARE-OVLADANI.md`: scénáře po rolích.
- `docs/VSTUP-LODI.md`: co je přihláška do poháru a co přihláška na regatu.
- Kód: `web/app/sprava/[serie]/{regaty,kalendar,vysledky,prihlasky,lode}/`,
  `web/app/sprava/[serie]/zavod/[zavod]/` (okno regaty), endpointy
  v `src/OrlickyPohar.Api/Features/{Serial,Zavody,Lode}/`.
- **Běžící náhled pro měření:** web na `http://localhost:3086`, mock API
  na 8086. Přihlášení = cookie `op_token=filip` (správce) nebo `jana`
  (kapitánka). Ročník `2026-nanecisto`. Měř na šířce **390 px**.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání: kolik klepnutí a hledání u každého dnešního úkonu před a po sloučení |
| `2-design` | vizuální design: hierarchie karty regaty a karty lodi, když na ně přibudou úkony |
| `3-ux` | UX: toky po rolích, prázdné stavy, práva serveru proti tomu, co tab nabízí |
| `4-jazyk` | názvosloví a čeština: jména tabů, „Přihlášky" ve dvou významech, h1 vs. název tabu |
| `5-jachting` | jachting a ČSJ: jak se v praxi říká přihlášce do seriálu, na závod, prezenci a kalendáři; co pořadatel a rozhodčí hledají kde |
| `6-byznys` | CEO / byznys: má se to dělat teď, v jakém pořadí, co z toho zahodit |
| `7-psycholog` | psycholog: zátěž správce, když se dvě obrazovky slijí do jedné, a důvěra, že nic nezmizelo |
| `9-rizika` | bezpečnost a rizika: nevratné úkony (deaktivace lodi, zveřejnění a skrytí, zrušení regaty) vedle běžných, práva po přesunu |

## Jak se píše posudek

Do `docs/konzilium/navigace-rocniku/<tvoje-session>-kolo1.md`.
**Nesahej na cizí soubory a nic necommituj.**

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
Otázky na ostatní obory nebo na Filipa. Jmenuj obor, komu je kladeš.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla pro všechny:

- **Nálezy podkládej.** Soubor a řádek, scénář, pravidlo, nebo změřená věc.
  Dojem označ jako dojem.
- **Obrazovku měř na šířce 390 px** a číslo uveď. Nález bez toho se čte
  jako nález o monitoru.
- **Nepřepisuj.** Jinou formulaci nebo tvar napiš do posudku.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Je-li něco špatně, napiš to, i kdyby to bylo
  rozhodnuté.

## Jak poběží kola

1. **Kolo 1:** každý svůj posudek, bez čtení ostatních.
2. **Kolo 2:** moderátor sepíše sporné body do `KOLO2.md`. Každý drží nebo
   ustupuje. Výstup `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3:** **poslední**. Jen sporné body, s hlasováním.
   Výstup `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor. Shoda se nevyžaduje, nesouhlas se zapíše i s důvodem.

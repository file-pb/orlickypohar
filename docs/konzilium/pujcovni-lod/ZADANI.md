# Konzilium nad půjčovní lodí (11. 12. 2026)

Sedm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód** — výstupem je posudek, ne commit.

## Co se posuzuje

Filip, 11. 12. 2026: *„jak budeme řešit poměrně častý jev, a to je, že si
posádka na regatu půjčí loď z půjčovny? Ta loď jede za rok třeba 5 regat
a pokaždé s jiným kapitánem a posádkou."*

Moderátor navrhl a Filip jednu věc **rozhodl**:

> **V seriálu body na loď jdou** — *„loď nemůže za to, že ji jede pokaždé
> někdo jiný."*

Body tedy dál sbírá **přihláška lodi do ročníku**, jako u každé jiné lodi.
Tím se model bodování nemění a o tom se **nejedná**. Otevřené je všechno
ostatní: kdo za takovou loď odpovídá, jak se na ni dostane posádka, co se
stane s klíči a právy předchozí posádky, jak se to pozná ve výsledcích
a jak to zvládne pořadatel u prezence.

**Návrh moderátora, který se posuzuje** (jen bod 4 je změněný Filipovým
rozhodnutím):

1. **Značka „půjčovní loď“ u lodi.** Nastaví ji správce jednou; loď je
   v evidenci celý rok, se jménem a plachtou, majitelem je půjčovna.
2. **Kapitán půjčovní lodi jen na jednu regatu.** Dá ho pořadatel
   u prezence existujícím úkonem *Kapitán u stolu* a po regatě sám vyprší;
   další posádka začíná načisto a předchozí k lodi nemá přístup.
3. **Výsledky regaty normální:** loď, kormidelník, body v rozjížďkách.
4. ~~V seriálu body na loď nejdou.~~ → **Body jdou na loď** (Filip). Co se
   ve výsledcích seriálu ukáže u řádku půjčovní lodi (kormidelníci po
   zastávkách? nic?), je otevřené.
5. Mimo rámec, ale zmíněné: **náhradní loď** — posádka s vlastní lodí
   v ročníku jede jednu regatu na půjčené, protože její je v opravě.
   Posuďte, jestli to je tentýž problém, nebo jiný.

Návrh **není nakreslený** — je to tok a model. Posuzujte proti kódu
a proti tomu, co už rozhodla dřívější konzilia.

## Rámec, ve kterém to stojí

1. **Body v seriálu sbírá loď** (přihláška do ročníku), ve výsledcích
   s majitelem — `docs/PLAN.md`, oddíl *Doménový model*, ř. ~83.
   **Rozhodnuto Filipem i pro půjčovní loď.**
2. **Účast na regatě nese kormidelníka a posádku pro ten závod**
   (`Ucast.KormidelnikId`, `Ucast.Posadka` v `Features/Zavody/Zavod.cs`).
3. **Kapitánství se uděluje, nevzniká pořadím**; uděluje ho správce
   ročníku (`Features/Lode/Kapitanstvi.cs`). Vazba účtu k lodi
   (`VazbaKLodi`) je **k lodi, bez konce platnosti**.
4. **Kapitán u stolu** (`Features/Lode/KapitanUStolu.cs`, Filip 9. 12.):
   pořadatel i rozhodčí smí u prezence lodi dát kapitána s novým účtem
   a QR — ale **jen lodi, která nemá odpovědného** (majitele ani kapitána
   s účtem). Půjčovna s vlastním účtem jako majitel by tu cestu zavřela.
5. **Klíč lodi** (`Features/Klice/KlicLodi.cs`): stálý klíč platí trvale
   (posádka se přes sezónu nemění — u půjčovní lodi to neplatí); **klíč na
   regatu** (`ZavodId`, `PlatiDo`) už existuje z konzilia posádky na regatu
   a po regatě zaniká.
6. **Dočasný kapitán je výjimka pod rozbalovačem** a měřítkem přihlášky
   i prezence je **Milošova rychlost** — `docs/konzilium/posadka-na-regatu/ZAVER.md`,
   ř. ~243. Půjčovní loď ale **častá** je; posuďte, jestli to ten závěr mění.
7. **AGENTS.md pravidla 7 a 8** (odladěné obrazovky appky a tabule bez
   regrese) a **API jen aditivně**. Slovník zakazuje mimo jiné „host“,
   „zaregistr-“, „do ročníku“, holé „kód“ (`web/testy/`).

## Kontext, který je potřeba znát

- `docs/PLAN.md` — doménový model a oddíl *Jak se z přihlášení stane
  „kormidelník lodi Anička"* (~ř. 1408): odkud se berou role k lodi.
- `docs/konzilium/posadka-na-regatu/ZAVER.md` — **nejbližší předchozí
  rozhodnutí**: klíč na regatu, posádka jinde, dočasný kapitán, Milošova
  rychlost. **Přečti první.**
- `docs/konzilium/vstup-kapitana/5-jachting-kolo1.md` bod 5 — „moje /
  půjčená loď“ se tam odložilo na později.
- Kód: `src/OrlickyPohar.Api/Features/Lode/` (Kapitanstvi, KapitanUStolu,
  VazbaKLodi, Lod), `Features/Klice/KlicLodi.cs`, `Features/Zavody/Zavod.cs`
  (Ucast), `Features/Bodovani/`, web `app/sprava/[serie]/prihlasky/`
  (karta Lodě) a okno regaty — prezence (`…/prihlasky/[zavod]/karta.tsx`).
- `data/2026-poradi-rozhodci.json` — skutečný sešit rozhodčího; jestli
  v něm je půjčovní loď a jak je vedená, je cenný doklad.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání — kolik kroků u prezence, Milošova rychlost |
| `2-design` | vizuální design — jak se půjčovní loď pozná v listině, výsledcích, seriálu |
| `3-ux` | UX — tok po rolích (půjčovna, pořadatel, kapitán na regatu, předchozí posádka), prázdné stavy, chyby |
| `4-jazyk` | názvosloví a čeština — jméno té věci, texty u prezence, slovník |
| `5-jachting` | jachting a ČSJ — jak se půjčovní a charterové lodě vedou v seriálech a výsledcích, kdo je ve výsledcích uveden, zvyk na Orlíku |
| `7-psycholog` | psycholog — důvěra posádky, která loď jede jednou, a majitele půjčovny |
| `9-rizika` | bezpečnost a rizika — klíče a vazby, které po regatě nevyprší, trasa a výsledek pod cizím jménem, co je nevratné |

## Jak se píše posudek

Do `docs/konzilium/pujcovni-lod/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic
necommituj.**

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

- **Nálezy podkládej.** Soubor a řádek, scénář, předpis, nebo změřená věc.
  Dojem označ jako dojem.
- **Obrazovku měř na šířce telefonu (390 pt)**, když nějakou posuzuješ.
- **Žádné přepisování.** Jinou formulaci nebo tvar napiš do posudku.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Je-li něco podle tvého oboru špatně, napiš
  to, i kdyby to bylo rozhodnuté — **kromě bodování na loď**, to Filip
  rozhodl a neotvírá se.

## Jak poběží kola

1. **Kolo 1** — každý svůj posudek, bez čtení ostatních.
2. **Kolo 2** — moderátor rozešle sporné body; každý drží nebo ustupuje.
   Výstup `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3** — **poslední**. Jen sporné body, s hlasováním a rubrikou
   *Co nesmí spadnout pod stůl*. Výstup `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor; shoda se nevyžaduje — nesouhlas se zapíše i s důvodem.

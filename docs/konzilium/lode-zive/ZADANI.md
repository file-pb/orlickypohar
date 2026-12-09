# Konzilium nad obrazovkou „Lodě živě" ve správě regaty (9. 12. 2026)

Sedm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód**. Výstupem je posudek, ne commit.

## Co se posuzuje

Dnešní obrazovka **Lodě živě** (`/sprava/<serie>/tracker/<zavod>`) a návrh,
jak ji předělat ve stejném duchu jako už hotové karty rozjížďky, trati
a přihlášek. Maketa zatím není — posuzuje se **dnešní kód** a **směr revize**.
Ze závěru vznikne maketa, kterou schvaluje Filip.

### Hlavní problém: srozumitelnost

Filip o dnešní obrazovce (9. 12. 2026): *„tam je totální nepřehlednost
u člověka se nedá moc pochopit o co jde"*. **Prvním cílem revize je proto
srozumitelnost**: na první pohled musí být jasné, **co obrazovka ukazuje
a co z toho plyne**, ještě než přijde na řadu jakékoli ladění. Každý obor
posuzuje nejdřív tohle a teprve pak zbytek.

Revize začala Filipovým zadáním, ze kterého vyšly i předchozí karty:
*„správa graficky, ne slovy"* — schéma, piktogramy, „na koho se čeká",
tlačítko jen tam, kde má uživatel úkol. Otázka pro tuhle obrazovku: **co
správce a rozhodčí v den regaty potřebuje vidět a udělat** — kde je která
loď, kdo nemá signál nebo má vybitý tracker, kdo je v cíli nebo vzdal,
záznam rozjížďky a snímek — **a jak to podat obrazem, ne větami**.

### Dnešní stav, změřený při 390 pt

Stránka je dlouhá **2 758 px** (víc než tři obrazovky telefonu). Pořadí shora:

1. hlava regaty (drobečky, pruh úkonů, nadpis „Zkušební regata — Živé polohy lodí");
2. **mapa** s přepínačem *živě / záznam N. rozjížďky* a pod ní **tabulka lodí**
   (Loď · Třída · Kde · Poslední poloha · Stav) — `zive.tsx`; tabulka má pět
   sloupců a na telefonu se posouvá do strany (komentář v kódu: 574 px v 375 px);
3. **Co je vidět** (od 394 px) — select a dva checkboxy, zamyká rozprava;
4. **Závodní den** (od 974 px) — rozprava / uzavření dne, seznam oken;
5. **Vývěska regaty** (od 1 406 px) — formulář zprávy a seznam vyvěšených;
6. **Telefony na palubě** (od 2 306 px) — lodě a jejich klíče, odepnout,
   odebrat natrvalo (za rozbalovačem);
7. pata „Stav regaty".

Snímek hlavy při 390 pt: `navrh/dnes-390-hlava.jpg`. (V mocku má zkušební
regata trať bez dvou prvků, takže místo mapy je věta „Trať nemá dva prvky" —
**to je stav mocku, ne vada obrazovky**.)

### Co data umějí a co ne

- Snímek poloh (`PolohaLodi`, `web/lib/schema.d.ts` ř. ~10069) nese loď,
  číslo plachty, třídu, polohu, kurz, rychlost, čas GPS, stáří a **stav
  `Cerstva | Starne | Nedostupna`**. **Baterii nenese.**
- Baterie telefonů existuje u klíčů (`KliceSprava.cs` ř. ~217–245, hlášení
  appky) a dnes ji ukazuje **karta přihlášek** (`…/prihlasky/[zavod]/karta.tsx`
  ř. ~307–330, kostička baterie jako na tabuli) z detailu regaty.
- Obnovuje se jen snímek poloh, po 5 s (`zive.tsx` `OBNOVA_MS`). **Seznam
  lodí a telefonů, okna, nastavení a vývěska se načtou jednou** — viz
  `docs/SCENARE-OVLADANI.md` ř. ~848–910 (*Čerstvost dat tam, kde se rozhoduje*).
- Kdo je v cíli nebo vzdal, ví rozjížďka (dojezdy, kódy jako DNF), ne snímek
  poloh. Na tracker to dnes nedoteče.
- Táž mapa visí i pod výsledky (`panel.tsx`, `jenOdkazKdyzNic`).

## Rámec, který se nediskutuje

1. **Laděné obrazovky appky bez regrese** (`AGENTS.md`, pravidlo 7): stavitel
   trati, start a cíl. Tahle obrazovka je web, ale nesmí jim brát úkony.
2. **Start a velitelský čas řídí appka**, web jen ukazuje
   (`docs/OPONENTURA-ROZHODCI.md`, „Velitelský čas (R19)").
3. **Tam, kde se podle polohy jedná, mapa je nutná** (Filip, 24. 10. 2026;
   doc komentář `page.tsx` ř. 44–68).
4. **Serverová správa bez JS**; klientský kód má jen to, co bez něj nejde
   (dnes mapa a obnova poloh v `zive.tsx`). Na tom se nic nezvětšuje bez důvodu.
5. **Tabule bez regrese** (`AGENTS.md`, pravidlo 8) — nastavení „živý přenos
   ven" na ni míří, ale tabule se tu nemění.
6. **Kdo smí co**: polohy vidí pořadatel regaty nebo rozhodčí ročníku;
   uzavřít den jen pořadatel (Z3, 6. 12.); po rozpravě jen zpřísnit s důvodem.
7. **Miloši nic.**

## Vzory hotových revizí (čti, ať se nepíše jiný jazyk)

- **Karta rozjížďky**: `web/app/sprava/[serie]/vysledky/[zavod]/karta.tsx`,
  `web/lib/karta-rozjizdky.ts` — osa zastávek, na koho se čeká, jediné
  tlačítko tahu.
- **Karta trati**: `web/app/sprava/[serie]/boje/[zavod]/`, `web/lib/karta-trati.ts`.
- **Karta přihlášek**: `web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx` —
  flotila lodiček, fronta „na tahu jsi ty", tracker a baterie.
- **Piktogramy**: `web/app/sprava/ikony.tsx` (sprite `rz-*`).
- **Druhé klepnutí u nevratného úkonu**: `web/app/sprava/druhe-klepnuti.tsx`.
- Závěry: `docs/konzilium/revize-webu/ZAVER.md`, `docs/konzilium/uznani-vysledku/ZAVER.md`,
  `docs/konzilium/stavitel-trati-2/ZAVER.md`.

## Otázky, ke kterým se má konzilium vyjádřit

1. **Co je na obrazovce v den regaty první**: mapa, nebo přehled pole
   („hlásí se celé pole?", kdo mlčí, kdo má slabou baterii, kdo je v cíli)?
   A co z toho musí být vidět bez rolování při 390 pt?
2. **Tabulka lodí** — nahradit obrazem (flotila lodiček se stavem jako
   na kartě přihlášek? řádky se značkou?), nebo zachovat? Jak odlišit
   *hlásí se / stárne / nehlásí se / v cíli / vzdal / bez telefonu*
   bez barvy jako jediného kanálu?
3. **Šest oddílů pod sebou** — co patří k jedné otázce dne a co je
   nastavení, které se dělá jednou před rozpravou? Má obrazovka mít osu
   dne (nastavení → rozprava → jízda → uzavření) jako karta rozjížďky?
4. **Kde jsou úkony** (rozprava, uzavření dne, vyvěšení zprávy, odepnutí
   telefonu, odebrání klíče, záznam rozjížďky) a které z nich je „tlačítko
   tahu" v kterou chvíli dne?
5. **Záznam a snímek** — jak se přepíná živě/záznam a jak je vidět, že se
   díváš do minulosti, ne na vodu?
6. **Zastaralá data** (pole a telefony se neobnovují) — co obrazovka smí
   tvrdit a jak ukáže stáří?

## Kdo sedí u stolu

| Session | Obor | Co hájí na téhle obrazovce |
|---|---|---|
| `1-ergonomie` | ergonomie ovládání | jednou rukou na člunu: kroky k rozpravě, k odepnutí telefonu, k vyvěšení zprávy, k záznamu; 44 px; rolování při 390 pt |
| `2-design` | vizuální design | hierarchie (co je nejtěžší), stavy lodí bez barvy jako jediného kanálu, kontrast na slunci, tokeny (`tools/kontrola-tokenu.py`) |
| `3-ux` | UX | den po rolích (pořadatel, rozhodčí, pořadatel-rozhodčí), prázdné stavy (bez trati, bez poloh, okno neběží), výpadek, co obrazovka slibuje proti tomu, co data umějí |
| `4-jazyk` | názvosloví a čeština | jméno obrazovky (Tracker / Lodě živě / Živé polohy), stavy lodí, věty následku, číslovky („1 lodi / 5 lodí"), jedno sloveso pro jeden úkon |
| `5-jachting` | jachting a ČSJ | co rozhodčí a pořadatel na vodě opravdu sledují (kdo je venku, kdo vzdal, bezpečnost za zhoršeného počasí), jak se tomu v praxi říká, co je pro rozhodnutí o odkladu podstatné |
| `7-psycholog` | psycholog | zátěž pod tlakem (kolik věcí naráz), důvěra ve stará data, odpovědnost za „všichni jsou v přístavu" |
| `9-rizika` | bezpečnost a rizika | tichá selhání (loď chybí místo „nehlásí se"), nevratné úkony (odebrání klíče, uzavření dne, změna viditelnosti po rozpravě), osobní polohy ven |

## Jak se píše posudek

Do `docs/konzilium/lode-zive/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic necommituj.**

Posudek drží tuhle stavbu a **nic navíc**:

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč, ne jen že.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu:
- **Nález** — co konkrétně, kde (soubor a řádek, nebo oddíl obrazovky)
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
- **Obrazovka se měří na šířce telefonu (390 pt)** a číslo patří do posudku.
  Kdo chce měřit za běhu: web na `http://localhost:3099` s cookie
  `op_token=filip`, cesta `/sprava/2026-nanecisto/tracker/zkusebni-regata`
  (běží nad mockem `tools/fake-api.py`; servery nespouštěj a nezastavuj).
  Měř **proti skutečnému `web/app/globals.css`**, ne proti dojmu.
- **Žádné přepisování.** Jinou formulaci nebo tvar napiš do posudku. Kód neměň.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Když je něco podle tvého oboru špatně, napiš
  to rovnou, i kdyby to bylo rozhodnuté.

## Jak poběží kola

1. **Kolo 1**: každý svůj posudek, bez čtení ostatních.
2. **Kolo 2**: moderátor sepíše sporné body do `KOLO2.md`. Každý drží nebo
   ustupuje. Výstup `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3**: **poslední**. Jen sporné body, s hlasováním, a rubrika
   *Co nesmí spadnout pod stůl*. Výstup `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor. Shoda se nevyžaduje, nesouhlas se zapíše i s důvodem.

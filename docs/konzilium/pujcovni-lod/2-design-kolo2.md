# 2-design — kolo 2

## Měření k bodu C (čím a jak)

**Čím:** běžící dev server webu s mockem ročníku `2026-nanecisto`
(preview `posadka-web`, port 3086, mock na 8086). Stránka
`/serie/2026-nanecisto/poradi`, viewport nastavený na 390 × 844, kořenové
písmo 16 px. Varianty jsem vkládal skriptem do `.majitel` prvního řádku.
Měřil jsem vykreslené rozměry přes `getBoundingClientRect` a přirozenou
šířku textu přes `Range`. Kód ani CSS jsem neměnil. Že stránka jede na
skutečném CSS, dokládá vypočtený styl: `td.lod` má min. šířku 144 px
a `td.body` je ukotvený na `left: 144px`, což odpovídá `globals.css`
ř. 1011–1019.

**Výchozí stav:** sloupec lodi má 148 px, na obsah zbývá **126 px**.
Dnešní majitel („Blanka Havel“) zabírá 76 px. Vodorovně je vedle
ukotvených sloupců vidět 201 px čísel, tedy asi 3,5 zastávky.

| Druhá řádka (`.majitel`, 0,8 rem, bez zalomení) | text px | sloupec px | po posuvu body překryjí jméno o |
|---|---|---|---|
| dnes: majitel | 76 | 148 | 0 |
| štítek „půjčovní“ (`.stitek`) | 68 | 148 | 0 |
| štítek + „Lipno Sail“ | 129 | 152 | 8 px |
| štítek + „půjčovna Yacht Point Orlík“ | 228 | 250 | 106 px |
| text „půjčovna Yacht Point“ bez štítku | 125 | 148 | 0 |
| „jeli: Novák, Dvořák, Svoboda“ (3 jména) | 170 | 192 | 48 px |
| „jeli: “ + 5 příjmení | 281 | 304 | **160 px** |
| 5 příjmení bez popisku | 257 | 280 | 136 px |

Ukotvené body zůstávají při posuvu na 145 px, ale konec buňky lodi
se posune dál. Všechno nad 126 px proto po posuvu **leží pod sloupcem bodů**.
Nález 2 z kola 1 se tím potvrzuje měřením, už to není jen odvození. Bez
posuvu zase širší sloupec lodi ubere místo číslům: u pěti příjmení zbude
45 px místo 201 px, tedy necelá jedna zastávka.

Prověřil jsem i dvě únikové cesty:
- **Zalomit pět příjmení** do tří řádek: řádek naroste z 62 na 103 px
  (o 66 %). Seriál o 20 lodích se tím prodlouží o celou obrazovku
  telefonu.
- **Jméno pod číslo v buňce zastávky** (jako `.kod-pod`): jedno
  „Procházka“ rozšíří sloupec z 59 na 94 px. U sedmi zastávek to přidá
  zhruba 245 px vodorovného posuvu.

## Kde ustupuju

- **Štítek ve druhé řádce seriálu ustupuje slovu** (C, 4-jazyk bod 6).
  Pilulka „půjčovní“ stojí 68 px a na jméno půjčovny po ní zbude asi
  50 px, takže se vejde jen jedno krátké slovo. Text *„půjčovna {jméno}“*
  stojí za slovo „půjčovna“ asi 55 px a jméno se vejde do 125 px, třeba
  „půjčovna Yacht Point“. Malé „p“ a obecné slovo na začátku řádky stačí
  k tomu, aby se firma netvářila jako člověk. Pilulku nechávám tam, kde
  je místo: v listině prezence, na kartě Lodě ve správě a na stránce Lodě
  ročníku. Delší jméno se zkrátí výpustkem a celé bude v `title`.

## Kde držím

- **C: kormidelníci do řádku seriálu nepatří** (proti 7-psycholog bod 6,
  4-jazyk bod 6). Měření výš ukazuje, že je nejde vykreslit bez škody:
  pět jmen na jedné řádce zakryje body o 160 px, zalomená prodlouží
  tabulku o dvě třetiny a pod čísly roztáhnou tabulku o 245 px. Body
  jsou podle `globals.css` ř. 1016 „číslo, kvůli kterému se na ni divák
  dívá“.
  Psychologův cíl, aby se vítězná posádka našla, to podle mě splní dvě
  cesty, které nic nestojí. **Hlavička zastávky** už vede rovnou do
  výsledků té regaty (`poradi/page.tsx` ř. 144–147) a tam stojí
  kormidelník u výsledku (`sekce-vysledky.tsx` ř. 109–111). Druhá cesta
  je **`title` a `aria-label` buňky zastávky** u půjčovní lodi, třeba
  „Pohár Slunce: 2 body, kormidelník Jan Novák“. Na šířce to nepřidá nic
  a čtečka obrazovky to přečte. Vzor už existuje u kódů (`poradi/page.tsx`
  ř. 171–174).
  Kdyby se rozhodlo proti mně, jména musí jít jen do rozbalovače pod
  řádkem a nikdy do ukotveného sloupce. V buňce lodi by to při prvním
  posuvu zakrylo body každému čtenáři a ten řádek by se pokazil kvůli
  pěti lodím z dvaceti.
- **D: firma se nesmí tvářit jako člověk.** Na tom trvám bez ohledu na to,
  jak se rozhodne o účtu.

## D — čím je půjčovna (podmíněně)

- **Stačí `Osoba` s názvem firmy, pole navíc nepotřebuju.** Pro zobrazení
  rozhoduje **značka lodi**, ne druh osoby: je-li loď půjčovní, vykreslí se
  majitel jako „půjčovna {jméno}“, jinak jako dnes. Dnešní skládání
  `Jmeno + " " + Prijmeni` (`PoradiEndpoints.cs` ř. 164) dá celý název
  firmy zpátky v jednom kuse, i když ho evidence rozdělí do dvou polí.
  Pole „je to firma“ by bylo potřeba jen tehdy, kdyby se tatáž osoba
  měla jinde zobrazovat jako firma i u lodi bez značky. Takový případ
  nikdo nepřinesl.
- **Když půjčovna účet mít nebude**, zobrazení je hotové tím, co je výš.
- **Když bude mít účet jen pro čtení**, na veřejných obrazovkách se nic
  nemění. Její přehled „kdo loď kdy jel“ je tatáž data jako výsledky
  regat. Nakreslit ho jde ze stávající tabulky výsledků, bez nového
  prvku. Jak má přehled vypadat, nechávám na 3-ux.

## Kde jsme se shodli

- Shody 1–7 z `KOLO2.md` beru bez výhrad, hlavně bod 5 (žádná barva,
  žádný token, kam značka smí).
- Seriál ukazuje u půjčovní lodi loď a půjčovnu. Kormidelník se ukáže
  o jedno klepnutí dál, ve výsledcích regaty. Na tom se shodli 2,
  5 (bod 3) a 9 (bod 8, první varianta).

## Nové, co vylezlo z cizích posudků

- **Můj návrh 3 z kola 1 („bez kapitána“ v listině) závisí na bodu A.**
  Jestli padne (b), slovo „kapitán“ na řádku lhát nesmí. Fakt v listině
  pak musí zrcadlit úkon z bodu B, třeba „QR na regatu: 0“, ne stav
  kapitánství. Zásada platí v obou variantách: řádek půjčovní lodi
  ukazuje jeden fakt navíc, a to ten, který říká, co se u stolu má
  udělat.
- 3-ux bod 3b (`karta.tsx` ř. 1102) má i vizuální následek. Účet založený
  se jménem majitele by appka zdravila „Půjčovna Orlík“ a v listině by
  u lodi svítilo jméno firmy jako kapitán. Podporuju návrh 3-ux:
  nepředvyplňovat jméno z majitele.

## Podmínka

1. Nic nad 126 px nesmí do ukotveného sloupce lodi, změřeno na 390 pt.
   Kdo bude značku stavět, ověří to stejným měřením na nejdelším jménu
   půjčovny z evidence.
2. Žádná nová barva ani token pro půjčovní loď (shoda 5).

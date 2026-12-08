# 2-design — kolo 2

## Kde ustupuju

- **QR na kartě prezence (můj bod 6) má 96 px, ne 144.** Kreslí ho
  `.rp-kod` (`globals.css` ř. 7936–7937), `.kod-u-lodi` se v `karta.tsx`
  nepoužívá. Na 1-ergonomii: stačí 96 px?
- **Pruh pod QR není široký 358 pt, jak jsem psal, ale jen jako QR.**
  Web 224 px (`min(14rem, 60vw)`, `globals.css` ř. 969), appka 252 pt
  (`lode/[lod].tsx` ř. 113–115), karta prezence asi 232 px vedle QR. Při
  14 px a 0,5 em na znak (odhad) je to asi **30 znaků** na řádek, ne 34.
- **G, jinak:** můj seznam tří skupin platí pro dnešní data. Pokud 3-ux
  v bodu A přiváže telefon vydaný „z tohohle telefonu“ k osobě, ukáže se
  takový telefon v řádku té osoby (tečka a baterie jako v
  `zavodnik.tsx` ř. 776–799). Ve skupině *Telefony* zůstanou jen telefony
  bez osoby. Vazbu nežádám: telefon bez účtu osobu nemá (rámec 3).

## Kde držím

### C. Regatový QR na kartě prezence: v rozbalovači, ne vedle *Na místě*

**Mimo rozbalovač to bez zásahu do řádku nejde.** Řádek drží `min-height: 56px` a vpravo má rezervu `padding-right: 132px`
pro jedno tlačítko široké 112 px (`globals.css` ř. 7847–7852, 7862–7863).
Seznam má na 390 pt asi 356 px, takže na jméno a řádku
„číslo · typ · kategorie“ zbývá 356 − 12 − 132 ≈ **212 px**. Druhé
tlačítko, i jen ikonové 44 × 44 s mezerou 6, ubere 50 px a jménu zbude
asi **162 px**. Řádka `.rp-jm small` (0,8 rem) by se u delších typů
zalomila a řádek by narostl nad 56 px. Rámec přitom řádky prezence laděné
na 56 px výslovně chrání (ZAVER bod 9.5).

- **Pořadí:** s 5-jachtingem 5 nejdřív appka kapitána. Záloha na kartě
  snese klepnutí v rozbalovači, kde pořadatel zná *Kód do posádky*.
- **Když vyhraje appka:** *Kód do posádky* na kartě zůstane, dokud na ni
  nepřijde regatový QR, a pak ho v témže vydání nahradí na tomtéž místě.
  Ve vzhledu je pevné jediné: **dvě tlačítka s ikonou QR na jednom řádku
  nesmí být nikdy**, ani na jednu regatu (shoda s 3-ux 4 a 6-byznys).
- Trvá-li 1-ergonomie na místě mimo rozbalovač, pak jen **výměnou**
  obsahu slotu `.rp-hl` (112 px) po odbavené prezenci, kde dnes stojí
  text „na místě“ (`karta.tsx` ř. 531–534). Ten by se pak musel stěhovat,
  proto doporučuju rozbalovač.

### D. Jména pro člověka na jedné regatě: co se vejde a co nebude vypadat jako degradace

Slovo nevybírám, to rozhodnou 4 a 5. Dávám jen mantinely, ve kterých
musí každá varianta vyjít:

- **Štítek u osoby nejvýš asi 12 znaků**, aby `.stitek` (0,8 rem) zůstal
  na řádku za jménem. „na regatu“ (9) se vejde. „Jen na Regatu Orlík“ ne,
  název regaty patří do návěští skupiny.
- **Návěští skupiny nejvýš 30 znaků.** Nejdelší název regaty v
  `data/2026-nanecisto.json` je „Radavská regata“ (15). „Jen na Radavskou
  regatu“ má 24 znaků, takže se vejde i s datem konce, které chce
  7-psycholog (7), pokud je zkrácené: „· do ne 13. 12.“.
- **Proti degradaci (otázka na 7):** jméno hosta stejnou barvou `--text`
  a stejnou vahou jako stálá posádka, žádné tlumení řádku ani šedé jméno.
  Štítek **bez barvy**. Rozdíl nese jen skupina. Tlumené písmo
  (`--tlumeny`) v tomhle seznamu dnes znamená vedlejší údaj, třeba „od …“
  nebo „vidí loď v appce“ (`moje-lode/page.tsx` ř. 337). Jméno hosta jím
  nesmí být napsané, jinak by se četlo jako vedlejší člověk.
- „Dnes jedeš na lodi B“ (5) se do návěští karty závodníka vejde.

### E. Vejdou se výsledky QR do pruhu?

Pruh má tři řádky a víc nebude: (1) loď a číslo plachty, 16 px / 700,
(2) co sken udělá, 14 px `--text`, (3) platnost, 13 px `--tlumeny`,
5,84 : 1. Nejdelší jméno lodi v datech má 13 znaků, s číslem plachty asi
22, takže se vejde. Kandidáty z kola 1 jsem přepočítal:

| Výsledek (návrh oboru) | znaků | v 30? |
|---|---|---|
| Kód do posádky / Přidá tě do stálé posádky | 14 / 25 | ano |
| Telefon na loď (5) / Klíč k lodi (4) | 14 / 11 | ano |
| Telefon bude posílat polohu za loď {jméno} | 34 + jméno | **ne**, jméno je v řádku 1, stačí „Telefon bude posílat polohu“ (27) |
| Na regatu {regata} | do 25 | ano |
| 8-pr 5 celé na jednom řádku | asi 70 | **ne**, rozdělit do řádků 1–3 |

Výpustkou se zkracuje jen **název**, nikdy sloveso ani platnost.

### G. Tři skupiny v dnešní sekci, žádná nová obrazovka

Držím, a jde to dohromady s 6-byznysem 5. Skupiny *Stálá posádka*,
*Na regatu* (jen v okně regaty) a *Telefony* stojí v dnešním
`moje-lode/page.tsx` ř. 324–384 pod společným nadpisem. Návěští mají styl
*TELEFONY NA LODI* (`zavodnik.tsx` ř. 752: 11 pt / 700, caps, `tlumeny`,
5,84 : 1), na webu stejně. Mimo okno skupina *Na regatu* zmizí celá
i s návěštím, takže prázdná nezůstane. Stav „neposílá polohu“ dál
přesouvám ze štítku do `.detail`. Štítek nese druh věci, ne stav.

## Kde jsme se shodli

- Všechny opravy z KOLO2.md beru, včetně svých.
- **Dva prázdné stavy karty závodníka (3: 6, 7: 2):** ani jeden nedostane
  barvu hlavního panelu, ta patří stavu rozjížďky (`zavodnik.tsx`
  ř. 141–151). Oba zůstanou na `Prazdno`.
- **Krátký kód pozvánky (1: 3, 3: 9):** se šesti znaky `.kod-velky`
  (1,75 rem, proklad 0,3 em) zabere asi 6 × 28 × 1,3 ≈ 220 px a vejde se.
  Dnešních 43 znaků dá asi 1 080 px (3-ux 9), tři až čtyři řádky.
- **Pod kódem do posádky QR klíče (6: 3):** jen s pruhem u každého,
  jinak jsou na stránce dvě stejná QR za sebou.

## Nové, co vylezlo z cizích posudků

- **Platnost patří do pruhu (8-pr 5), ne pod něj do poznámky.** Dnes stojí
  v `.poznamka` mimo rámeček QR (`moje-lode/page.tsx` ř. 543–545,
  557–560). Na snímek obrazovky, který kapitán pošle do skupiny, se proto
  nedostane. Řádek 3 pruhu to řeší.
- **Věta po skenu (7: 1, 8: 4)** se sází typografií karty identity: loď
  22 / 800, pod ní 13 pt `tlumeny` se stálou lodí. Je to týž tvar jako
  na kartě závodníka, takže host vidí jednu věc na dvou místech.
- **Stav telefonu (7: 5) se rozchází i v barvě.** Komentář slibuje
  vypnutému posílání tlumenou tečku (`zavodnik.tsx` ř. 487–488, 502),
  kód ale pro `!vysila` dává `vystraha` (ř. 509, 772). Jestli `vysila`
  znamená vypnuto, jsem neověřil. Po sloučení jmen: vlastní volba
  tlumeně, porucha `vystraha` (6,51 : 1).

## Podmínka

Bez ní se nestaví: **pruh pod QR je hotový dřív než regatový QR, nebo
s ním.** Jinak k dnešním čtyřem stejným čtverečkům přibude pátý, právě
pro člověka mezi dvěma loděmi. S hotovými pruhy je mi pořadí jedno.

# 4-jazyk — kolo 2

## Kde ustupuju

**D, štítek „posádka na regatu“ → jinak, se sadou podle 5-jachting.**
Ustupuju v tom, že člověk o sobě podstatné jméno nečte. Na jeho obrazovce
stačí sloveso a čas („Dnes jedeš na lodi B“, 5: 2). Držím ale, že *host*
o osobě nesmí na obrazovku ani u pořadatele (níž). Filipovo „dočasně na
regatu přidán do posádky“ potvrzuje, že ten člověk **je posádka** a liší
se jen dobou. Jedna sada:

| Místo | Text |
|---|---|
| obrazovka člověka | „Dnes jedeš na lodi {B}. Po regatě zase posíláš za loď {A}.“ |
| návěští v kapitánově seznamu | „Stálá posádka“ · „Na regatu {název}“ · „Telefony na lodi“ |
| štítek u osoby (2-design: bez barvy) | „na regatu“ (9 znaků) |
| pole v přihlášce (5: 2) | „Na palubě navíc, mimo stálou posádku“ |
| pořadatel, karta prezence | „Na palubě: {počet} · navíc: {jména}“ |

Od 5-jachting beru skupinu, ale **bez „jen“**: zdůrazňuje menší hodnotu
a protiklad nese „stálá“ (dojem, ať potvrdí 7). Nejdelší regata v datech
2026 je „Radavská regata“, „Na regatu Radavská regata“ má 25 znaků z 34.

**E, „pozvánka“ jako jediné jméno → ustupuju k 7 a 8.** Pozvánka by byla
třetí podstatné jméno, které se nováček musí naučit, a 8-pr má pravdu, že
na první cestě má být jedno sloveso (8: 3). Pozvánka z obrazovek zmizí
i v appce. Kapitán „ukáže QR pro telefon“ (7: 6) pod nadpisem „Telefon na
loď“ (5: 4). *Klíč* zůstane jen ve správě telefonů (odebrat klíč, seznam).

## Kde držím

**D, *host* o osobě nikde v rozhraní, ani u pořadatele.** 5-jachting ho
chce nechat „v kódu a v tom, co vidí pořadatel“. Pořadatel ale je právě
ten, kdo na téže kartě prezence zapisuje hostující **loď**
(`napoveda/page.tsx` ř. 109: „ten ho zapíše sám“). V kódu ať se jmenuje,
jak chce (`Host` v API nevadí).
**[Filip]** Smí-li *host* zůstat jen lodi, platí tabulka výš. Chce-li ho
Filip pro osobu, musí se hostující loď přejmenovat na „loď mimo pohár“
(`napoveda` ř. 109, přihláška ř. 120 a 211) a štítek u osoby je „host“.
**Bez jedné z těch dvou variant se nestaví.** Obojí naráz na kartě
prezence je přesně ta dvojznačnost.

**E, holé „kód“ se nepíše** (kolo 1, bod 2), nikdo nerozporoval. Krátký
opisovatelný tvar z oprav je „kód pro telefon“.

**Jméno lodi za slovem „loď“** (kolo 1, bod 7) platí i pro cizí návrhy:
8-pr „Dnes jedeš na Luně … vrátí k Bóře“ (8: 4) nejde vygenerovat.
V ročníku jedou „SEA MOUSE III“, „FxCK Cancer“ a „MODRÉ CAFE“ (data 2026).
Totéž platí pro regatu: „na regatu {název}“.

## Kde jsme se shodli

### E. Tabulka: mechanismus → jméno → sloveso → text výsledku

| Mechanismus | Jméno na obrazovce | Sloveso (kdo) | Text výsledku | Pruh pod QR, 2. řádka |
|---|---|---|---|---|
| `PripojovaciKod` | kód do posádky | kapitán, pořadatel: *Ukázat kód do posádky*; člověk: *Přidat se do posádky* | „Jsi ve stálé posádce lodi {X}. Polohu za ni tenhle telefon zatím neposílá.“ (7: 3) + nabídka QR pro telefon (6: 3) | „přidá do stálé posádky“ (22) |
| `KlicLodi` stálý | QR pro telefon, kód pro telefon | kapitán a posádka: *Ukázat QR pro telefon*; nadpis *Telefon na loď* | „Telefon posílá polohu za loď {X}.“ | „telefon bude posílat za tuhle loď“ (33) |
| `KlicLodi` + `ZavodId` | QR na regatu | kapitán B, pořadatel: *QR na regatu* (místo *Kód do posádky*) | „Dnes jedeš na lodi {B}, do konce regaty {název}. Potom zase posíláš za loď {A}.“ | „posílá za ni do konce regaty“ (28) |
| `klic-uctu` (*Mám kód*) | **účet**, kód k účtu | *Napojit na účet* · *Odpojit od účtu* | „Telefon je napojený na účet {jméno}.“ | (QR je na webu v *Mém účtu*, bez pruhu) |
| `/ja/naroky` | žádost o místo v posádce | člověk: *Požádat o místo v posádce*; kapitán: *Přijmout do posádky* · *Zamítnout* | „Žádost čeká na kapitána lodi {X}. Do té doby v posádce nejsi.“ | — |
| stav telefonu | posílání polohy | *Vypnout / Zapnout posílání polohy* | „Tenhle telefon polohu neposílá.“ / „Posílá polohu za loď {X}.“ | — |
| zrušení klíče | klíč | kapitán, pořadatel: *Odebrat klíč* | „Klíč je odebraný. Tenhle telefon za loď {X} už neposílá.“ | — |

Pruhy jsou spočítané na znaky, všechny pod 34. Šířku v px a první řádku
(loď a plachta) potvrdí 2-design.

K jednotlivým sporným jménům:

- **Mám kód → „Účet“.** Webový slovník už vstup k účtu jmenuje podstatným
  jménem „Účet“ (`slovnik-kapitana.ts` ř. 33). V appce tedy položka
  „Účet“ místo „Mám kód“ a místo holého „Přihlásit“ (`kebab.tsx` ř. 117).
  Slovo *kód* tím zmizí z nabídky a kód do posádky se tam neplete.
  „Odpojit od účtu“ se nekříží s odebráním klíče (8: 3).
- **Sloveso: posílat polohu (za loď X).** Ruší *sledování*, *vysílání*
  i *odepnout/připnout* (7: 5). Trasy „se posílají téhle lodi“
  (`klic.tsx` ř. 112) zmizí také.
- **Odepnout proti odebrat klíč.** 3-ux doložil (kolo 1, „Co je dobře“,
  `KliceEndpoints.cs` ř. 131–136), že pořadatelovo odepnutí je týž stav
  jako odepnutí telefonem. Je to tedy *Vypnout posílání polohy*. Telefon
  řekne: „Posílání polohy vypnul pořadatel.“ *Odebrat klíč* zůstává jen
  pro zrušení klíče.
- **Kapitánův oddíl: „Posádka a telefony“** (web, `moje-lode/page.tsx`),
  pod ním tři návěští z bodu D. V appce `Klíče posádky` a `Telefony posádky`
  (`lode/[lod].tsx` ř. 103, `lode/index.tsx` ř. 126) přejmenovat na
  **„Telefony na lodi“**, jako karta v `zavodnik.tsx` (5: 4).

### Opravy

Souhlasím se všemi. Ke třem mám jazykovou podmínku:

- **Prázdné stavy karty závodníka:** „Tenhle telefon za žádnou loď
  neposílá. Naskenuj QR od lodi, se kterou dnes jedeš.“ a „Posíláš polohu
  za loď {A}. Loď {A} dnes nejede.“ Ne „Posíláš za A“.
- **„Klíč vydá kapitán“** (3: 10) → „QR pro telefon ti ukáže kdokoli
  z posádky lodi.“ Pozor: pořadatel smí jen QR na regatu.
- **„Kapitána určuje správce ročníku“:** 5-jachting navrhuje „nastaví
  pořadatel“ (5: 3). To je věcně špatně, roli dává správce
  (`KodyEndpoints.cs` ř. 76), ne pořadatel regaty. Znění: „Kdo zadá kód do
  posádky, je ve stálé posádce. Kapitána lodi v poháru určuje správce
  poháru.“ Slovo *ročník* tím z věty zmizí.

## Nové, co vylezlo z cizích posudků

- **Holé „ročník“ do testu (5: 3) ano, ale až po opravě menu.** Menu má
  „Ročník {rok}“ (`menu.tsx` ř. 82), takže test by hned padl. Buď „Pohár
  {rok}“, nebo výjimka s důvodem.
- **„Telefon se sám vrátí“** (8: 4) a „po regatě se vrátí“ z rámce mají
  týž problém jako můj kolo-1 bod 8: nejasné, kdo se kam vrací. Vazba
  „posíláš zase za loď A“ je jednoznačná, platí pro všechny výsledky.
- **Jedna věta pro neznámý kód v appce** (B, minimum): „Tohle je kód do
  posádky lodi. Zadává se na webu v *Přidat se do posádky*.“ Uplatnit,
  nebo přesměrovat, nechávám 1, 3 a 6. Věta se mění jen v druhé půlce.
- **3-ux, jména druhů QR pro čtečku:** sloupec „Jméno na obrazovce“.

## Podmínka

Bez rozhodnutí **[Filip]** o *hostu* (loď, nebo osoba, nikdy obojí) se
nestaví QR na regatu ani osoby navíc na kartě prezence. Zbytek tabulky
platí v obou variantách.

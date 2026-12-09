# 2-design — kolo 1

## Co je dobře

1. **Stáří má druhý kanál, ne jen barvu.** Řádek tabulky nese text („hlásí
   se / stárne / nehlásí se" + „před N min") *a* obrys (`zive.tsx` ř. 333–343,
   `globals.css` ř. 5233–5246). Princip „text přežije slunce" je správný
   a revize ho musí přenést, ne zahodit.
2. **Práh obrysu nad odesílacím oknem** (`DLOUHO_MS = 2 min`, `zive.tsx`
   ř. 76). Vizuálně klidná plocha: zdravé pole neblikám. Tohle je designové
   rozhodnutí, ne technické, a je dobře.
3. **Loď, která mlčí, nemizí** — jen ustoupí (`opacity: .6`, ř. 5238). Směr
   správný, provedení špatné (viz níž, bod 3).
4. **Hotový vizuální slovník existuje.** Karta přihlášek má lodičku se stavem
   kódovaným tvarem výplně a tahu: obrys = zapsaná, plná = ok, čárkovaná =
   čeká, ztlumená = mimo (`globals.css` ř. 7828–7833), kostičku baterie
   (ř. 7914–7920) a souhrn „Na trackeru N z M" s piktogramem `signal`.
   Tracker nemusí nic kreslit znovu — jen to převzít.
5. **Tokeny drží.** `tools/kontrola-tokenu.py` dnes: shoda ✓, stupnice
   „nic nepřibylo" (dluh 9 písma, 4 poloměry). Revize nesmí dluh zvětšit.

## Co je špatně

- **Nález (hlavní: srozumitelnost)** — Obrazovka na první pohled neříká,
  **co ukazuje ani co z toho plyne**. Při 390 pt vidí oko shora: osm dlaždic
  úkonů, nadpis „Živé polohy lodí", větu o okně, a hned formulář
  „Co je vidět" (`navrh/dnes-390-hlava.jpg`). Nikde není **závěr** — žádné
  „hlásí se 31 z 35, 2 lodě mlčí", žádné „na koho se čeká". Odpověď si
  musí člověk složit sám z pětisloupcové tabulky, jejíž stavový sloupec je
  mimo obraz, a pak ji odlišit od tří nastavení a dvou formulářů téže váhy.
  **Proč to vadí** — Filipovo „nedá se pochopit, o co jde" je přesně tohle:
  stránka je soupis dat a ovládání, ne odpověď. Karty rozjížďky a přihlášek
  začínají *verdiktem* (osa, „na tahu jsi ty"); tahle začíná *nastavením*.
  **Návrh** — první prvek obrazovky je **věta-verdikt velkým písmem
  s piktogramem**, odvozená z dat: „✓ Celé pole se hlásí" / „⚠ 2 lodě
  nehlásí polohu — Vlna, Racek" / „Okno neběží — mapa ukazuje poslední stav
  z 14:32". Pod ní flotila, pak mapa. Všechno, co není odpověď na „je pole
  v pořádku?", jde pod čáru do sbalených řádků. Test: kdo vidí jen horních
  300 px, musí umět říct, jestli má něco dělat.

- **Nález** — Nejtěžší věc obrazovky je nastavení, ne pole. Při 390 pt
  (`navrh/dnes-390-hlava.jpg`, tady mock bez mapy) první viditelný
  `<h2>` je **„Co je vidět"** s formulářem; „Závodní den", „Vývěska",
  „Telefony" mají tentýž `<h2>`, tutéž váhu, tentýž rámeček
  (`page.tsx` ř. 214, 311, 408, 506). Šest oddílů je typograficky rovnocenných.
  **Proč to vadí** — oko nedostane pořadí důležitosti; v den regaty se
  nejdřív čte, co se jednou nastavuje před rozpravou. Stránka 2 758 px.
  **Návrh** — jedna hlavní karta **„Pole na vodě"** nahoře (souhrn + mapa +
  flotila), stejná kostra jako `rz-karta`; všechno ostatní pod ní jako
  sbalené řádky s jedním piktogramem a jednou větou stavu („Viditelnost:
  posádky jen sebe · zamčeno 🔒", „Vývěska: 2 zprávy"), rozbalí se na klepnutí
  (`<details>`, bez JS). Nastavení po rozpravě vizuálně ve stavu „zamčeno"
  (ikona `zamek`, tlumený text), ne jako živý formulář.

- **Nález** — Tabulka o pěti sloupcích při 390 pt posouvá do strany
  (574 px v 375 px, komentář `zive.tsx` ř. 297). Stav lodi je až v pátém
  sloupci — tedy mimo obraz.
  **Proč to vadí** — to jediné, kvůli čemu tabulka je („hlásí se celé
  pole?"), je na telefonu schované za vodorovným posunem.
  **Návrh** — nahradit **flotilou lodiček po třídách** jako na kartě
  přihlášek (`rp-schema-flotila`, `karta.tsx` ř. 154–178) a pod ní
  **listinou o dvou řádcích na loď** (název + plachta; pod tím značka stavu,
  „před 3 min", kostička baterie, „Kde"). Lodičky seřadit tak, aby problémy
  stály vlevo (nehlásí se, stárne), ne abecedně. Baterie z oddílu
  Telefony patří do téhož řádku; Telefony jen na správu klíčů, sbalené.

- **Nález** — Stav „nehlásí se" je jediná řádka, kvůli které obrazovka
  existuje, a design ji **ztlumuje**: `opacity: .6` na celý řádek
  (`globals.css` ř. 5238). Změřeno z tokenů: hlavní text ve světlém režimu
  klesne na **4,48 : 1** (pod AA 4,5), `--tlumeny` uvnitř řádku
  na **2,54 : 1** (světlý) / 3,21 : 1 (tmavý). Na slunci nečitelné.
  **Proč to vadí** — nejdůležitější informace je vizuálně nejslabší;
  „ustoupit" je správně u lodi *mimo závod*, ne u lodi, o které nevíme.
  **Návrh** — „nehlásí se" **zvýraznit tvarem**: lodička obrysová
  přeškrtnutá (nebo `signal` s přeškrtnutím), plný text, ve frontě nahoře.
  Ztlumení (`rp-l-mimo`) nechat jen pro *bez telefonu / mimo závod*.

- **Nález** — Obrys jako nositel stáří je pod prahem vnímání. `--obrys-dlouho`
  vychází na **1,38 : 1** (světlý) a 1,66 : 1 (tmavý) proti `--papir`;
  `--obrys-hlasi` 2,38 / 3,32. WCAG 1.4.11 chce pro netextovou grafiku 3 : 1.
  Rozdíl „hlásí se" × „stárne" je tak ve světlém režimu 2,4 vs 1,4 —
  na slunci prakticky nerozlišitelný.
  **Proč to vadí** — kanál, který má dát „přehled o poli jedním pohledem",
  ho nedá; zbyde jen text v pátém sloupci, který je mimo obraz.
  **Návrh** — stáří nést **tvarem lodičky** (plná / obrysová / čárkovaná /
  přeškrtnutá), ne jemností linky. Obrys řádku zrušit.

- **Nález** — Šest stavů ze zadání (hlásí se / stárne / nehlásí se / v cíli /
  vzdal / bez telefonu) nemá dnes kód vůbec; tři existují jen textem.
  **Proč to vadí** — bez pevné gramatiky si každý oddíl vymyslí vlastní barvu.
  **Návrh** — jedna tabulka značek, dvoukanálová (tvar + barva), sdílená
  s kartou přihlášek:
  | stav | lodička | barva | text |
  |---|---|---|---|
  | hlásí se | plná | `--stav-vypsany` | „hlásí se" |
  | stárne | obrysová | `--pozor` | „před 3 min" |
  | nehlásí se | obrysová, přeškrtnutá | `--stav-zruseny` | „nehlásí se · 7 min" |
  | v cíli | plná + `cil` | `--text` | „v cíli" |
  | vzdal (DNF…) | čárkovaná + kód | `--tlumeny` plný text | „DNF" |
  | bez telefonu | ztlumená `rp-l-mimo` | `--tlumeny` | „bez telefonu" |
  Kód (`DNF`) jako text vedle lodičky. *(Cíl a vzdání dnes na tracker
  nedoteče — otázka na 3-ux.)*

- **Nález** — Souhrn pole chybí. Nahoře stojí věta „Okno běží." (`zive.tsx`
  ř. 227–240) — text, žádné číslo.
  **Proč to vadí** — odpověď „hlásí se celé pole?" se dnes skládá očima
  z řádků tabulky.
  **Návrh** — nad mapou **jeden pruh s čísly a piktogramy**:
  `signal 31 z 35 · ⚠ 2 stárne · ✕ 2 nehlásí · baterie 1 pod 15 %`,
  písmo `--pismo-velke`/tučně, jako `rp-radar`. Bez rolování při 390 pt
  musí být vidět: tento pruh + flotila lodiček (cca 60–90 px); mapa
  hned pod ním a na 390 pt se smí rolovat k ní.

- **Nález** — Živě × záznam se liší jen hodnotou selectu („mapa [živě ▾]")
  a jednou tlumenou větou (`zive.tsx` ř. 244–268, `.tracker-rezim-popis`
  `--tlumeny` 0,9 em — mimo stupnici, dluh). Mapa sama vypadá stejně.
  **Proč to vadí** — kdo zvedne oči od telefonu, nepozná, že se dívá
  do minulosti; omyl „ta loď je tam teď" je přesně ten, který nesmí nastat.
  **Návrh** — záznam dostane **rámeček mapy v barvě úkonu + štítek přes
  mapu vlevo nahoře** „ZÁZNAM 2. rozjížďky · 14:32" s ikonou `hodiny`,
  a souhrn pole nad mapou se v záznamu skryje (patří k „teď").
  Přepínač jako dva segmenty `živě | záznam`, ne select.

- **Nález** — Formulář „Co je vidět" je při 390 pt rozbitý: zaškrtávátko
  stojí samo uprostřed vlevo a popisek se láme v úzkém sloupci vpravo
  (`navrh/dnes-390-hlava.jpg`; `.zaskrtnuti` ř. 2151; dojem, neměřeno).
  **Proč to vadí** — vypadá jako chyba a bere důvěru celé obrazovce.
  **Návrh** — po revizi tohle nastavení stejně patří do sbaleného řádku;
  uvnitř zaškrtávátko vlevo, popisek vedle na celou šířku (`display:flex`).

## Co bych potřeboval vědět

- **3-ux / Filip:** Doteče na tracker stav z rozjížďky (v cíli, DNF)? Bez
  toho tabulka značek má jen čtyři řádky a „v cíli" se nesmí kreslit.
- **1-ergonomie:** Klepnutí na lodičku ve flotile — skok na řádek listiny
  (kotva, bez JS) stačí? Lodička 20 px je pod 44 px, takže terčem musí být
  řádek, ne lodička.
- **5-jachting:** Řadit flotilu podle třídy (jako přihlášky), nebo podle
  stavu napříč třídami (problémy první)? Já bych stav, rozhodčí možná myslí
  po třídách.
- **9-rizika:** Má „nehlásí se" po N minutách eskalovat vizuálně ještě
  silněji (plná červená plocha), nebo by to v poli 35 lodí křičelo pořád?
- **4-jazyk:** „Lodě živě" (pruh úkonů) × „Živé polohy lodí" (nadpis) — jedno jméno.

## Čeho se nedotýkám

- Mapa samotná (`mapa-trackeru.tsx`) — společná s tabulí a výsledky, pravidlo 8.
- Kroky a pořadí úkonů dne — 3-ux a 1-ergonomie; texty a číslovky — 4-jazyk.
- Co se ze zastaralých dat smí tvrdit a druhé klepnutí u nevratných úkonů —
  3-ux a 9-rizika; já jen trvám na tom, že stáří má číslo, ne jen linku.

# 1-ergonomie — kolo 1

Měřeno z kódu, ne v prohlížeči ani na zařízení. Krok = jedno klepnutí,
jeden sken nebo jedno opsání. Šířka telefonu 390 pt.

## Co je dobře

- **Kód do posádky se opisuje bez chyb.** Šest znaků z abecedy bez 0, O, 1, I
  (`PripojovaciKod.cs` ř. 104–110) a server srovná mezery, pomlčky i malá
  písmena (ř. 138–139). Na molu jednou rukou se tohle opíše na první pokus.
- **Otevření odkazu nic nespotřebuje.** `/pripojeni` kód jen předvyplní
  (`page.tsx` ř. 28–33), `/klic` čeká na tlačítko (`klic/page.tsx` ř. 18–20).
  Omylem načtený QR nestojí nikoho klíč, takže se neopakuje celé kolo.
- **Odkaz z QR do appky dojede bez opisu.** `orlickypohar://klic?kod=`
  uplatní pozvánku sám a zámek brání dvojímu uplatnění (`app/src/app/klic.tsx`
  ř. 93–98). Z jednoho skenu je spárovaný telefon.
- **Úkon na kartě prezence je mimo rozbalovač.** *Na místě* je jedno klepnutí
  bez otevírání řádku (`karta.tsx` ř. 515–528). Tohle je měřítko, ke kterému
  se má host u stolu dostat.
- **Hledáček v `mam-kod.tsx` je postavený pro jednu ruku**: cizí QR přeskočí
  bez chyby (ř. 110–125), *Zrušit* má 44 pt u spodního okraje (ř. 309–318).
  Totéž chybí obrazovce, která to potřebuje víc (viz bod 4).

## Co je špatně

1. **Nález** — Cesta, kterou web dnes nabízí přesně hostovi, nedělá to, co host
   potřebuje. Menu má *Přidat se do posádky* s komentářem „kapitán jedné lodi
   jede občas v posádce jiné, a tady zadá kód“ (`web/app/menu.tsx` ř. 59–61).
   Host projde: menu (1) → *Přidat se do posádky* (2) → opsat kód (3) →
   potvrdit (4) → účet, pokud nemá. Výsledek: trvalá role `Posadka` u B
   (`page.tsx` ř. 100–104), telefon dál drží klíč A (`klic.ts` ř. 92–96)
   a trasa jde za A.
   **Proč to vadí** — Čtyři kroky s nulovým účinkem na trasu, a po regatě
   zůstane host u B navždy, dokud ho kapitán B neodebere (`moje-lode/page.tsx`
   ř. 338–346). Je to přesně Filipův úvodní případ, jen teď nabízený z menu.
   **Návrh** — Komentář i nabídku přestavět, až bude regatový klíč: hostova
   cesta je jeden sken QR od kapitána B nebo od pořadatele, ne položka menu.
   *Přidat se do posádky* v menu zůstává jen pro stálou posádku.

2. **Nález** — Stálý člen posádky s telefonem potřebuje od kapitána **dva
   vydané kódy ve dvou kolech**. `PridatDoPosadky` ukáže buď kód, nebo QR
   klíče, nikdy obojí (`moje-lode/page.tsx` ř. 532–562, větve `if`). Změřená
   cesta: kapitán *Ukázat kód* (1, výběr počtu účtů v selectu je krok navíc,
   ř. 575–585) → člen sken (2) → *Přidat se do posádky* (3) → účet (4+) →
   kapitán zpět na formulář a *Poslat odkaz do telefonu* (5) → člen sken (6) →
   *Otevřít v appce a spárovat* (7) → potvrzení systému (8). Dva lidé, osm
   kroků, dvakrát si podat telefon.
   **Proč to vadí** — U stolu nebo na molu je to dvakrát „ukaž mi to znovu“.
   Kdo udělá jen první půlku, je v posádce a trasu neposílá, a nic mu to neřekne.
   **Návrh** — Jeden QR pro stálou posádku, který po skenu zapíše roli
   (má-li člověk účet) **a** uloží stálý klíč do telefonu. Kdo účet nemá,
   dostane jen klíč, což dnešní stav stejně umí. Role zůstává vedlejší
   produkt skenu, ne druhé kolo.

3. **Nález** — Ruční záloha klíče je v praxi neopsatelná. Pozvánka je
   43 znaků Base64 s rozlišením velikosti písmen (`KliceSprava.cs` ř. 354–356),
   web ji ukáže jako `kod-velky` s `letter-spacing: 0.3em`
   (`globals.css` ř. 965–967) a radí „kód opiš v appce do políčka“
   (`klic/page.tsx` ř. 56–59). Políčko v appce má `autoCapitalize="none"`
   a bez prokladu (`klic.tsx` ř. 167–176).
   **Proč to vadí** — Na 390 pt se kód zalomí do několika řádků (dojem z CSS,
   neměřeno v prohlížeči). Opsat 43 znaků s `-`, `_` a velkými i malými
   písmeny jednou rukou nejde; jedna chyba = „Pozvánka neplatí“ bez nápovědy,
   kde. Záloha, která nefunguje, je jen další místo, kde se dá ztratit čas.
   **Návrh** — Pozvánka (a regatový klíč) dostane krátký opisovatelný tvar
   ve stejné abecedě jako kód do posádky (6–8 znaků, ne 43). Dlouhé tajemství
   zůstane v klíči, ne v tom, co člověk opisuje.

4. **Nález** — Appka nemá na obrazovce *Klíč k lodi* vlastní čtečku QR.
   Spoléhá na systémovou kameru (`klic.tsx` ř. 19–22, 158–163). QR vede na web
   (`klic.ts` ř. 37–38), takže cesta je: zavřít appku (1) → foťák (2) → klepnout
   na banner (3) → prohlížeč, *Otevřít v appce a spárovat* (4) → systémový dotaz
   „Otevřít?“ (5). Druhý telefon se už spárovaný nepřepáruje odsud vůbec: s klíčem
   obrazovka pole pro kód skryje (větev `muj ?` ř. 104–155).
   **Proč to vadí** — Pět kroků přes dvě aplikace a prohlížeč, kde by stačil
   jeden. Host, který dnes na molu přechází na B, má klíč A, a v appce na
   *Klíč k lodi* nenajde nic, co by ho na B dostalo.
   **Návrh** — Na *Klíč k lodi* tlačítko *Naskenovat QR* s hledáčkem z
   `mam-kod.tsx` (stejná komponenta, stejný zámek), vidět vždy, i se stálým
   klíčem. Sken regatového klíče jde přímo do druhého slotu, sken stálého
   přepíše stálý.

5. **Nález** — V appce leží dvě položky „kód“ pod sebou a do žádné nepatří kód
   do posádky: *Mám kód* (napojení účtu, 8 znaků, `klic-uctu.ts` ř. 108)
   a *Klíč k lodi* (`nabidka.ts` ř. 42–43). Kód do posádky (6 znaků) se v appce
   zadat nedá nikde. `ZADANI.md` (cesta 1) tvrdí, že v `mam-kod.tsx` ano;
   kód to nepotvrzuje, `mam-kod.tsx` volá `napoj` z `klic-uctu.ts` (ř. 89).
   **Proč to vadí** — Kdo dostane od kapitána šestiznakový kód a sáhne po
   *Mám kód*, opíše ho (1–3 kroky) a dostane „Kód neplatí. Vystav si na webu
   nový“ (`mam-kod.tsx` ř. 93), tedy radu, která ho pošle špatným směrem.
   **Návrh** — V appce jedna vstupní položka pro všechno, co člověk dostal od
   druhého (*Mám kód nebo QR*), která podle tvaru (délka, adresa v QR) pozná,
   co to je, a pošle to správnému endpointu. Napojení účtu je jiná věc
   a smí se jmenovat jinak (jméno nechávám 4-jazyk).

6. **Nález** — Pořadatel u stolu dává *Kód do posádky* na dvě klepnutí
   v rozbalovači (rozbalit řádek, *Kód do posádky*, `karta.tsx` ř. 663–681)
   a výsledkem je opět jen role bez klíče (bod 1).
   **Proč to vadí** — U stolu stojí fronta. Tři lidé (pořadatel, kapitán B,
   host) a výsledek, který trasu nezmění.
   **Návrh** — Podle závěru `posadka-na-regatu` bod 2 to nahradí QR regatového
   klíče. Ergonomicky trvám na tom, aby byl **mimo rozbalovač vedle *Na místě***
   jen u lodí `NaZavode`: pořadatel klepne jednou, host naskenuje jednou.

7. **Nález** — Kapitán nemá jedno místo, kde vidí, kdo z posádky telefon
   opravdu veze. Seznam *Kdo se mnou jezdí* má osoby a telefony jako dva druhy
   řádků bez vazby (`moje-lode/page.tsx` ř. 335–383); jméno u telefonu je
   volný text („třeba Honza“, ř. 597–598), ne odkaz na osobu.
   **Proč to vadí** — Otázka „má Honza telefon k lodi?“ znamená porovnat dva
   seznamy očima. Kapitán ji klade před každou regatou.
   **Návrh** — Jeden řádek na člověka: jméno, role, a u něj telefon (nebo
   „bez telefonu“). Hosté dnešní regaty ve stejném seznamu, oddělení řádkou
   *Dnes navíc*. Telefon bez osoby (držitel bez účtu) jako vlastní řádek pod tím.

## Co bych potřeboval vědět

- **6-byznys:** kolik lidí ročně jede jako host proti tomu, kolik se přidá do
  stálé posádky? Podle toho bod 2 (jeden QR pro stálou posádku) buď stojí
  před regatovým klíčem, nebo až po něm.
- **3-ux:** smí sken stálého QR zapsat roli, když je telefon napojený na účet
  přes *Mám kód*? Bez toho bod 2 nespojí dva úkony v jeden.
- **5-jachting:** dává kapitán hostovi QR na molu, nebo jde host k pořadateli
  ke stolu? Podle toho, čí obrazovka je pro regatový klíč hlavní.
- **Filip:** smí krátký opisovatelný kód (bod 3) platit kratší dobu než 48 h,
  aby byl bezpečný jako dnešní kód do posádky (15 min)?

## Čeho se nedotýkám

- Jmen úkonů a položek (kód, klíč, pozvánka, připojit) — 4-jazyk.
- Vzhledu řádků, barev a kontrastu v seznamu posádky a na kartě — 2-design.
- Toho, jestli má host vůbec vidět stálý klíč a jak se mu to vysvětlí —
  7-psycholog a 3-ux.
- Pořadí stavby — 6-byznys.

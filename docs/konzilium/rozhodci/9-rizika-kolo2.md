# Bezpečnostní analytik a risk manager — kolo 2

`S/` = `src/OrlickyPohar.Api/Features/`, `W/` = `web/app/sprava/[serie]/`.

## B — změřeno v kódu (rozpor ve faktu s 3-ux)

Obě tvrzení platí, každé o jiném člověku.

1. **Převzetí jde jen u lodi, jejíž majitel nemá účet** — 3-ux má pravdu.
   Žádost: `S/Serial/PrevzetiLodi.cs:101-102` (`UzPatris`, `UzMaUcet`);
   při rozhodnutí znovu `:194`. **Dosavadní majitel tedy z účtu nic neztratí,
   protože účet nemá. Ztratí loď (`:198`).** Moje věta z kola 1 („staří
   kapitáni“) mířila jinam, viz bod 2.
2. **Ostatní účty s vazbou k lodi a klíče telefonů zůstanou.** `RozhodniAsync`
   (`:178-226`) udělá jen čtyři věci: rozhodne žádost (`:187-189`), přepíše
   `MajitelId` (`:198`), dá vazbu Majitel žadateli (`:200-213`) a zamítne
   ostatní žádosti (`:216-221`). Vazbu nemaže a klíče nesmaže ani nezneplatní.
   `KlicLodi` platí k lodi trvale (`S/Klice/KlicLodi.cs`, doc).
   **Mohou takové vazby u lodi bez účtu majitele existovat? Ano:**
   - správce určí kapitána jakémukoli existujícímu účtu bez ohledu na
     majitele (`S/Lode/Kapitanstvi.cs:290-312`, jediná podmínka `:295-296`);
   - schválený nárok přidá Posádku (`S/Lode/NarokNaLod.cs:147-158`);
   - klíče vydává ten, kdo vazbu má, a zapíše se jako `VydalUcetId`
     (`S/Klice/KliceSprava.cs:77-87`).
   Scénář: loď z importu, majitel je pan Novák bez účtu, loni ji kormidloval
   Karel s vazbou Kapitán a se třemi klíči pro posádku. Po předání kupci má
   Karel vazbu dál, jeho telefony posílají polohu za loď a Karel ji může
   přihlásit na regatu. Totéž už zjistil závěr kapitána
   (`docs/konzilium/vstup-kapitana/ZAVER.md:25-26`) a rozhodl o tom
   (`:93-96`: zrušit „samy, v téže transakci“, nenabízet jako volbu).
3. **Předání není jedna transakce a nezanechá stopu** (odpověď pro
   7-psycholog). `ExecuteUpdateAsync` (`:216`) se zapíše hned, dřív než
   `SaveChangesAsync` (`:224`), a žádná explicitní transakce tu není.
   Ostatní změny vazeb loď zamykají a zapisují historii
   (`S/Lode/KodySprava.cs:120-121,133`; `Kapitanstvi.cs:292-293`),
   převzetí ani jedno. Dosavadní majitel se nikam nezapíše, `MajitelId` se
   prostě přepíše; zbude jen řádek žádosti s `RozhodlId`.
4. **Pořadatel celého ročníku:** server ho pustí
   (`S/Serial/PrihlaskyRocnikuEndpoints.cs:62-65`, popis `PrevzetiLodi.cs:66-67`).
   Se závěrem kapitána je to **v souladu**: S4 (majitel bez účtu) smí
   rozhodčí i pořadatel ročníku, jen S5 (majitel s účtem) je pouze pro
   rozhodčího (`ZAVER.md:108-111`). S5 dnes v kódu není (`:102`).
   „Širší než závěr“ od 3-ux je **vyvrácené**. Podmínka: až se S5 postaví,
   musí brána „jen rozhodčí“ stát na serveru, ne jen v UI.

## Kde ustupuju
- **B, počet klepnutí (1-ergonomie):** stačí 2 K. Víc nechci, pokud se
  vazby a klíče zruší samy v téže transakci a věta řekne jmény, kdo ztratí
  přístup. Rozhodčí tím nic dalšího nerozhoduje, a to sedí na měřítko 2.
- **H, potvrzení v cíli (1-ergonomie proti 2-design):** nechat
  `window.confirm`. Chrání jen vzácné úkony a dojezdy se při nich neztratí
  (`cil.tsx:345,388,422,484`; záloha `:149-178`). Kdyby se měnilo, pak
  kvůli vzhledu, ne kvůli riziku.
- **R5, přijetí trati:** riziko jsem snížil už v kole 1 (jde vrátit
  přestavbou s druhým klepnutím, `W/boje/[zavod]/stav-trati.tsx:166-180`).
  Potvrzení netrvám.

## Kde držím
- **B: jedna transakce, zámek lodi, zrušení vazeb Majitel/Kapitán i jejich
  klíčů a zápis předchozího majitele** (`ZAVER.md:89-96`). Druhé klepnutí
  samo omyl nespraví: když předání proběhne správně, Karel z bodu 2 má
  přístup dál. Přesvědčilo by mě jen měření, že u lodí bez účtu majitele
  žádné cizí vazby ani klíče nejsou (dotaz do DB). Kód je nevylučuje.
- **D, zástup:** neotvírám roli rozhodčího na regatu (Rámec). Beru úkon
  od 1-ergonomie *Zastoupit mě pořadatelem* (oba přepínače najednou, 2 K)
  a řádek „Zapisuje: … uznává: …“ od 3-ux. Trvám na dvou věcech:
  (a) **zápis kdo a kdy přepnul**, dnes chybí (`S/Zavody/KalendarSprava.cs:480-482`),
  aby šlo po sporu o výsledky doložit, kdo pořadateli uznání povolil;
  (b) **věta pořadateli se jménem a telefonem toho, kdo to přepne**. Když
  rozhodčí leží, je to správce: `Prava.cs:81` mu právo rozhodčího už dává,
  jen to nikde nestojí. Úkon *Zastoupit na této regatě (komu)* od
  5-jachting beru, jen pokud zůstane těmi dvěma přepínači, ne novou rolí.
- **C, otevření dne:** název nechám 4-jazyk a 5-jachting. Z rizika plyne:
  otevřít den je bezpečné, takže 1 K a klidně automaticky prvním vyzývacím
  znamením z appky. Pak ale přes `outbox` (`app/src/lib/outbox.ts`), aby
  ho nezablokoval slabý signál, protože okna si telefony stahují dopředu
  (`S/Okna/OknaEndpoints.cs:47-55`). **Uzavřít den** chce druhé klepnutí
  (shoda 4) a nesmí stát hned vedle otevření.

## Kde jsme se shodli
- **1, 3, 7:** souhlas. K bodu 3: chyba API ≠ „nic nečeká“ je tiché
  selhání (`W/page.tsx:194,342,371`, nález 3-ux), patří mezi pojistky.
- **4, 5:** moje nálezy, beru je jako shodu.
- **6:** souhlas. Je to stejná třída chyby jako 26. 10. (`VysledkySprava.cs:420-428`).
- **A:** varianta 5-jachting. U stolu se nic nevratného neděje: host se
  zapíše na regatu a do poháru ho rozhodčí schválí večer. *Předání u stolu
  nikdy*, i kdyby to byl S4: rozhoduje se o majetku dvou lidí, ve frontě
  a bez druhého z nich. Do zpětné revize kapitána: ano.
- **G:** úleva bez ztráty, **pokud** z hromadu vypadne loď, u které
  (a) čeká převzetí, (b) se mění kategorie, (c) účet nemá potvrzený e-mail
  (`W/prihlasky/page.tsx:296-301` to už ví), nebo (d) se loňský účet liší
  od letošního. Věta musí vyjmenovat lodě. Schválení jde vrátit
  deaktivací, takže obnova se slepým razítkem nestane.
- **F:** s 8-pr: důvod vzetí uznání zpět ukazovat veřejně, ale u pole
  musí stát „uvidí všichni“. Rozhodčí tam píše jména (placeholder
  „Protest Rybák proti Kotvě“, `uznani.tsx:91`). O vyloučené lodi
  rozhoduje 5-jachting a 8-pr, ne já.
- **I:** lhůta pro den jde do zpětné revize. Bod 4 od 5-jachting
  (lhůta pro změny bodování) podporuju, protože dnes jde uznání vzít
  zpět kdykoli a bez konce (`UznaniSprava.cs:219-235`).

## Nové, co vylezlo z cizích posudků
1. **Deaktivace mění uznané pořadí potichu** (8-pr, bod 4,
   `PrihlaskyRocnikuSprava.cs:112-142`). Pro mě je to nevratný úkon bez
   veřejné stopy. Podporuju řádek v pruhu. Kód jsem znovu neměřil.
2. **Převzetí nezamyká loď ani nezapisuje historii vazeb** (bod B.3
   výš), na rozdíl od všech ostatních změn vazeb. Přišel jsem na to až
   při měření pro 3-ux.
3. **Do závěru jako otázka (5-jachting, bod 2):** trest otáčky
   z megafonu bez opory v PS a appka, která posádce ukáže „nevykonán“.
   S chybějící frontou trestů (můj nález) to dává trest, který se možná
   neuložil, a obvinění, které se možná ukáže. Obojí ať se vyřeší naráz.

## Podmínka
Předání lodi v jedné transakci: zámek lodi, zrušení vazeb Majitel/Kapitán
a jejich klíčů, zápis předchozího majitele a druhé klepnutí s větou, která
jmény řekne, kdo přístup ztratí. Bez toho závěr nepodepíšu.

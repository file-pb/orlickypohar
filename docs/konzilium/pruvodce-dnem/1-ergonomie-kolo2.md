# 1-ergonomie — kolo 2

## Kde ustupuju

- **S1 (c) — poslední zastávka bez tlačítka.** V kole 1 jsem měl na konci
  *Uzavření* s tlačítkem „Uzavřít den“ (druhé klepnutí = 2 klepnutí).
  5-jachting ukázal, že rozhodčí tam nic nedělá: okno zavře server 90 min
  po „Jedeme do přístavu“ a regatu na posledním dni přepne na *Odjeto* sám
  konec dne (`PODKLADY`, krok 6). 7-psycholog chce konec jako souhrn, ne
  úkon. Obojí je kratší než můj návrh: **poslední klepnutí dne je Uznat**,
  pak už jen souhrn. Úspora 2 klepnutí; můj odhad cesty po změně klesá
  z ~25 na **~23**.
- **S1 — jak rozplést „uzavřít den“: beru tvar 4-jazyk a jdu dál.**
  Slovo *uzavřít den* z úkonů průvodce zmizí úplně. Okno se jmenuje
  **záznam poloh** a v průvodci je jen stav („polohy se zaznamenávají do
  17:50“), protože je to následek „Jedeme do přístavu“, ne krok. Tlačítko
  „Ukončit záznam poloh“ zůstane jen v Lodích na vodě pro pořadatele, který
  chce skončit dřív (výjimka, ne cesta dne). Poslední zastávka **Hotovo**:
  jedno slovo, jeden význam, žádné tlačítko.
- **S3 — vrácení otevřeného dne: doporučuji ano** (9-rizika). Pro ruku je
  vrácení levnější než jakékoli potvrzení: omyl stojí jedno klepnutí zpět,
  ne nevratnou listinu. Tvar: na místě tlačítka tahu odkaz „Vrátit otevření
  dne (do 9:55)“, dokud nepadl start ani nepřišla trasa. Žádná zastávka
  navíc. Druhé klepnutí u Otevřít den tím nepadá — nese volby viditelnosti
  (závěr Lodí živě bod 11).

## Kde držím

- **S1 (a) — Rozprava je zastávka, úkon v ní je Otevřít den, nic dalšího.**
  Zastávka na ose nestojí klepnutí; stojí ho jen vlastní potvrzení
  rozpravy, a to nesmí vzniknout (data ho nemají, 3-ux). Tvar 4-jazyk
  („Rozprava“ jako čas dne, odškrtne ji otevření) je přesně můj.
- **S1 (b) — Návrat do přístavu není samostatná zastávka, je to první
  řádek Výsledků.** Počítáno z šířky: 2-design má při 390 pt 5 zastávek po
  ~71 px s popiskem do ~9 znaků. Šest zastávek = ~59 px a „Do přístavu“
  (11 znaků) se nevejde bez zalomení. Informace 3-ux a 5-jachting („do
  přístavu 15:12 · vrátit do 15:27 · lhůta do 17:12 · na vodě ještě
  2 lodě“) zůstává celá, jen jako hlava fáze Výsledky, ne kroužek. Zastávka
  bez úkonu je pro osu místo, ne krok.
- **S2 — nevratné úkony v průvodci, ale nikdy dvě naráz.** Po ústupu v S1
  zbudou v průvodci **dva** nevratné úkony: *Otevřít den* a *Uznat*. Leží ve
  dvou fázích, které od sebe dělí hodiny, takže **na obrazovce je vždy
  nejvýš jedno nevratné tlačítko — tlačítko tahu té fáze** (to je třetí
  cesta z KOLO2 a zároveň odpověď na obavu 9-rizika). Nechat je na
  vlastních obrazovkách stojí na každý úkon navigaci tam a zpět
  (~2 klepnutí × 2 úkony) a hlavně vrací rozhodování „kam teď“, které má
  průvodce odstranit. K otázce 9-rizika z kola 1: **potvrzovací tlačítko
  druhého klepnutí neleží na místě prvního** (pod větou následku, odsazené),
  má jiné sloveso i předmět („Otevřít den a zamknout listinu“ ×
  „Uznat výsledky regaty“) a ≥ 44 px.
- **S6 — jedna osa dne; regata jen jako štítek nad ní.** Rozpočet při
  390 pt: hlava regaty končí na y ≈ 290, osa ~80, věta „na tahu“ 44,
  tlačítko tahu 48 → **~460 px**. Druhá plná osa (dny regaty, 3-ux) by
  přidala ~80 px a tlačítko tahu by se v Safari s lištami (~660 px
  viditelných, odhad) dostalo k hraně. Štítek **„2. den ze 2“** (4-jazyk)
  v řádku nad osou stojí 0 px navíc. Uznáno se rozsvítí jen v posledním
  dni (shoda s 3-ux i 5-jachting); v dřívějším dni končí osa zastávkou
  Hotovo s větou „lhůta za 1. den do 19:40“ (5-jachting).

## Kde jsme se shodli

Šest bodů shody beru. Ergonomicky k nim:
- bod 1: vstup do okna regaty stojí 0 klepnutí navíc (drobek, rozcestník);
- bod 3: ve fázi Na vodě žádné tlačítko — tlačítko tahu se tam nahradí
  řádkem „řídí appka · velí X“, aby místo zůstalo stejné a ruka nehledala;
- bod 4: upozornění nesmí přidat klepnutí (žádné „beru na vědomí“) —
  nesplněné položky patří do věty druhého klepnutí;
- bod 6 (Z1): s doporučením držet Z1 souhlasím, z kola 1 beze změny.

## Nové, co vylezlo z cizích posudků

- **S4 — fáze z načtení stránky je ergonomická past** (3-ux: „po cizí
  akci se obrazovka neobnoví“). Kdo nechá počítač otevřený od rána, má po
  návratu z vody na místě tahu „Otevřít den“ — tlačítko na správném místě
  pro špatnou fázi. Bez JS to zavře jedno pravidlo: **formulář tahu nese
  fázi, ze které byl vykreslen; když server vidí jinou, nic neudělá
  a přesměruje zpět na průvodce s aktuální fází** (stejný mechanismus `zpet`
  jako dnes). Odvození fáze: z mé strany web v jednom souboru
  (`lib/den-regaty.ts`, 3-ux) hned, příznaky z API (9-rizika) tam, kde jsou;
  o pravdivosti rozhodnou 3 a 9.
- **S5 — prohlášení „neprojednané nic neleží“ jako věta v druhém klepnutí,
  ne zaškrtávátko.** Věta klepnutí nepřidá, zaškrtávátko ano (a bude se
  odklikávat naslepo, 7-psycholog). Zkrácení lhůty jako samostatná řádka
  (9-rizika) přidá klepnutí jen tehdy, když se zkracuje — to je vzácné
  a smí stát klepnutí.
- **Rozpočet první obrazovky s kontrolami (otázka 2-design a 3-ux).**
  Pět dlaždic kontrol pod sebou při 390 pt je 5 × 44 = 220 px; se 460 px
  výš to je ~680 px a tlačítko tahu by pod nimi spadlo pod ohyb.
  **Tlačítko tahu stojí nad dlaždicemi, ne pod nimi**; dlaždice smí
  pokračovat pod ohybem. Při 1280 × 800 je karta fáze vlevo a kontroly
  vpravo (2-design), vše nad ohybem.
- **S7 — „Den regaty“, v pruhu *Den* na prvním místě:** souhlas, krátké
  slovo se vejde do úzké dlaždice. Pruh jinak nepřeskládávat.

## Podmínka

Z průvodce je každý úkon dne nejvýš jedno klepnutí daleko a tlačítko tahu
stojí nad ohybem při 1280 × 800 i při 390 pt.

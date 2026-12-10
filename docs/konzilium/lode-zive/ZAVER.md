# Závěr konzilia nad obrazovkou „Lodě živě" (9. 12. 2026)

Sedm oborů (ergonomie, design, UX, jazyk, jachting, psycholog, rizika), tři
kola, 2 140 řádků posudků. Tohle je, co z toho platí. Nesouhlas je zapsaný,
ne zahlazený; kde nevyšla shoda, rozhodlo hlasování kola 3 a je to u toho.

**Čím to začalo:** Filip, 9. 12. 2026 — *„tam je totální nepřehlednost
u člověka se nedá moc pochopit o co jde"*. Prvním cílem je srozumitelnost.

**Podklady:** `ZADANI.md`, posudky `<obor>-kolo{1,2,3}.md`, zadání kol
`KOLO2.md` a `KOLO3.md`, snímek dnešní hlavy `navrh/dnes-390-hlava.jpg`.

## Proč je dnešní obrazovka nesrozumitelná (shoda všech sedmi, kolo 1)

Při 390 pt měří stránka **2 758 px** (3,3 obrazovky). Nahoře po hlavě regaty
(do y ≈ 290, změřila 1-ergonomie) stojí **formulář nastavení**, ne odpověď
o vodě. Šest oddílů má stejnou váhu (`h2` 31 px). Na otázku *„hlásí se celé
pole?"* neodpovídá nic: počet lodí s telefonem je až na y ≈ 2 350, stav lodi
je pátý sloupec tabulky mimo obraz (574 px v 375 px), rozprava na y = 1 258,
s mapou ~2 150. Obrazovka je šest nástrojů pod sebou, žádný neříká, co z toho
plyne.

## Co se mění

Šestnáct rozhodnutí. Pořadí podle toho, jak moc mění obraz.

### 1. Nahoře verdikt o poli; test: kdo vidí horních ~300 px, ví, jestli má něco dělat

**Shoda všech sedmi** (kolo 1, nezávisle). Pod hlavou regaty v tomto pořadí:

1. **verdikt** — jediný prvek větší než tělo textu (`--pismo-velke`), věta
   s čísly: *„Hlásí se všech 14 lodí."* / *„1 loď se přestala hlásit: Vlna."*
   / *„Den ještě neběží — telefony posílají polohu až po otevření dne."*;
2. **pás počtů** (bod 5);
3. **flotila všech lodiček** jako obraz (bod 4);
4. **fronta „na koho se čeká"** — jménem jen tyhle lodě, nejvýš tři řádky,
   pak „a další 2 ›";
5. **tlačítko tahu** (bod 7);
6. teprve pak **mapa**, pod ní listina všech lodí a sbalené nástroje.

Rozpočet nad ohybem spočítala 1-ergonomie (kolo 2): ~370 px viditelných pod
hlavou v Safari s lištami (odhad), verdikt 44 + pás ~44 + flotila ~80
(35 lodí = 3 řádky) + fronta ≤ 132 + tlačítko 48 ≈ **350 px — vejde se
těsně**. 2-design spočítal totéž v celé výšce 844: ≈ 680 px.

### 2. Jediný výstražný stav, definovaný daty: loď se dnes hlásila, teď mlčí a nemá zapsaný dojezd

**Shoda 1, 2, 3, 5, 7, 9** (kolo 2, uzavřeno v KOLO3 bod 1). Spočítá to web
ze snímku: `stav = Nedostupna` a `sirka ≠ null` → v okně už polohu poslala
(`PolohySprava.cs` ř. 500–540, ověřila 9-rizika). Bez polohy v okně je loď
klidná („zatím nic"). **Kód (DNS, OCS, RET…) neodškrtává** — říká „mimo
závod", ne „v bezpečí" (5-jachting se v kole 2 opravil sám). Výstražnou
barvu a přeškrtnutou lodičku má **jen tenhle stav**; habituace na planý
poplach je důvod (7-psycholog). Práh 5 min = dnešní `Nedostupna`, žádné
čtvrté číslo (9-rizika, 5-jachting).

**Jméno: „přestala se hlásit"** — hlasování H1, 4 : 3 (3, 4, 5, 9 proti
„mlčí na vodě" 1, 2, 7). Netvrdí víc, než data vědí: „na vodě" je odvozené
z poslední polohy a ta mohla padnout u slipu. Místo a stáří stojí za jménem
(bod 6): **„Vlna · přestala se hlásit · naposled u 3, před 7 min"**.

### 3. Slovník stavů: o lodi mluví jen výstraha, o telefonu klidné stavy

**Slovo pro zařízení je *telefon*** — H2 jednomyslně. Jediný výstražný stav
má za podmět loď, klidné stavy telefon, takže poplach se pozná mluvnicí dřív
než barvou (4-jazyk). Sdílí se s kartou přihlášek (dnes tam „na trackeru ji
nevidíme").

| úroveň | lodička (2-design) | stav | slovo |
|---|---|---|---|
| v pořádku | plná | hlásí se | *hlásí se* |
| v pořádku | plná + `cil` | zapsaný dojezd | *v cíli* |
| pozor | obrysová, tah `--pozor-pismo` | poloha 2–5 min | *telefon mlčí 3 min* |
| výstraha | obrysová přeškrtnutá, červená | bod 2 | *přestala se hlásit* |
| mimo | ztlumená barvou (`--tlumeny`, ne `opacity`) | dnes ještě nic | *zatím nic* |
| mimo | ztlumená | žádný klíč | *bez telefonu* |
| mimo | ztlumená + `odpojit` | odepnutý klíč | *telefon odepnutý* |
| mimo | ztlumená + kód | kód z rozjížďky | *mimo závod · RET* (odstoupila), *DNF* (nedokončila) |
| neznámo | čárkovaný obrys `--tlumeny` | data stará nebo nenačtená | — (bod 8) |

„Vzdala" padá (slévá RET a DNF, 5-jachting). „Nehlásí se" a „ztratila se"
padají (planý poplach / pátrání, 5-jachting).

### 4. Flotila všech lodiček jako obraz, jménem jen čekající

**Shoda 2, 3, 5, 7** (kolo 2, 7-psycholog ustoupil napůl). Flotila se vidí,
nečte — celé pole jedním pohledem bez zátěže paměti. Řazení podle úrovně
(výstraha, pozor, mimo, v pořádku), třída jako štítek. Lodičky převzít
z karty přihlášek (`svg.rp-l*`, `globals.css` ř. 7828–7833), nekreslit znovu.
Lodička 20 px není terč; terčem je řádek fronty a počet v pásu (≥ 44 px),
kotva na řádek listiny bez JS (1-ergonomie).

### 5. Pás počtů po stavech, jen nenulové, tvar „štítek číslo"

**Hlasování H6, 4 : 3** (2, 4, 5, 9 proti třem skupinám komise 1, 3, 7).
*hlásí se 12 · přestala se hlásit 1 · bez telefonu 2 · mimo závod 1*.
Skupina „čeká se na ni" by slila jedinou výstrahu s klidnými stavy (proti
bodu 2) — tím rozhodl i 5-jachting, autor tří skupin, když ustoupil. Tvar
„štítek číslo" se nemusí skloňovat (4-jazyk). U každého počtu lodička svého
tvaru = legenda flotily (2-design). Nenulových bývá 2–4, tedy jeden, nejvýš
dva řádky; námitka 1-ergonomie o zalomení je zapsaná níž.

### 6. „Kde" jen u lodí, na které se čeká, vůči trati a se stářím

**H4 jednomyslně.** „naposled u 3, před 7 min", „mezi 2 a 3"; prvky trati
pojmenované jako na kartě trati (`znak-boje.tsx`). Bez trati nebo před
startem „u startu" / „1,2 km JZ od startu" — **s desetinnou čárkou** (dnes
`toFixed(1)` dává tečku, `zive.tsx` ř. 51). Azimut od startu za jízdy padá:
startovní loď se přesouvá (5-jachting). U zdravé lodi místo nese mapa.

### 7. Jedno tlačítko tahu podle fáze dne, ze živého zdroje

**Shoda všech sedmi.** Osa dne *nastavení → otevřený den → uzavřeno*;
fáze a tlačítko se odvodí **ze snímku** (`oknoBezi`), ne z jednorázového
načtení — jinak nahoře stojí „Uzavřít den" nad dnem, který se už sám zavřel
(3-ux, 7-psycholog).

| fáze | tlačítko tahu |
|---|---|
| den neběží | **Otevřít den** (pod ním „obvykle při rozpravě") |
| den běží | žádné — tah má appka; verdikt a fronta |
| den běží, pořadatel | **Uzavřít den** (bod 9) |
| den běží, rozhodčí bez role pořadatele | místo tlačítka stav „uzavře pořadatel, nebo samo do 90 min po *Jedeme do přístavu*" |
| uzavřeno | žádné; poslední polohy zůstávají s časem a „den uzavřený" |

Ve dni regaty bez otevřeného dne hlava řekne **„dnes se nic nezaznamenává"**
jako stav (9-rizika, 5-jachting: rozprava se nemusí konat).

### 8. Stará data přestanou být zelená: pruh nahradí verdikt po 10 s

**H5 jednomyslně „nahradí", práh 5 : 2** (10 s: 1, 2, 3, 5, 9; 15 s: 4, 7).
Dnes `zive.tsx` ř. 183 a 336 počítá stáří proti `snimek.ted` z posledního
**úspěšného** snímku, takže po výpadku obrazovka tvrdí „hlásí se · před 8 s"
klidně deset minut (našli 7-psycholog a 9-rizika nezávisle). Nově:

- stáří se počítá proti hodinám zařízení posunutým o odchylku z posledního
  úspěchu — čísla dál rostou;
- po **2 nepovedených obnovách (10 s)** se verdikt nahradí pruhem
  **„Stav z 10:42 · před 6 min — spojení se nedaří"** (plná plocha `--pozor`,
  písmo `#1a1d21`, 6,79 : 1 / 7,84 : 1, 2-design), lodičky přejdou na čárkovaný
  obrys, **zelená i červená zmizí**, počty na „neznámo";
- s prvním úspěchem pruh zmizí, žádné blikání ani animace.

Pruh nad verdiktem by nechal zelené „v pořádku" pod varováním — dvě
protichůdné věty, kterým se pak nevěří obě (7-psycholog, 3-ux), a srazil by
tlačítko tahu pod ohyb (1-ergonomie).

### 9. Webová `/snimek` složí polohy + telefony + dojezdy; každá složka má čas a „neznámo"

**Shoda 1, 2, 3, 5, 7, 9** (kolo 2, po moderátorově poznámce ustoupila 3-ux).
`snimek/route.ts` je náš route, takže bez změny kontraktu API přibere:
klíče lodí (baterie, odepnutí — `nactiKliceRegaty`) a dojezdy a kódy běžící
rozjížďky. Podmínky (9-rizika, 3-ux, 7-psycholog):

- **spadlé dílčí volání se nevyplní výchozí hodnotou** — prázdné klíče by
  udělaly z pole „bez telefonu", prázdné dojezdy by nikoho nepustily
  z výstrahy; složka nese vlastní „neznámo" a souhrn to řekne
  („dojezdy se teď nedaří načíst");
- **„v cíli" jen ze zapsaného dojezdu, nikdy z GPS**;
- dokud nejsou dojezdy zapsané, souhrn řekne „dojezdy zatím nezapsané"
  a nevede dojeté lodě jako jedoucí (5-jachting);
- baterie jako kostička v řádku lodi, ze stejného snímku a se stejným stářím.

### 10. Přehled pole se kreslí i bez trati a při výpadku trati

**Shoda 1, 3** (nezávisle, kolo 1), nikdo nenamítl. Dnes `panel.tsx`
ř. 110–115 při < 2 prvcích vrátí jen větu a pole zmizí — ověřeno v mocku.
Chybí jen mapa; všechno nad ní zůstává a obnovuje se.

### 11. Otevřít den = druhé klepnutí s živými volbami viditelnosti v jednom formuláři

**Hlasování H3, 5 : 2** (1, 3, 5, 7, 9 proti jednomu klepnutí s řádkem
nastavení 2, 4). Dnes jsou nastavení a rozprava dva `<form>` (`page.tsx`
ř. 324 a 247): neuložená změna se rozpravou potichu ztratí a zamkne se
výchozí (9-rizika). Jeden formulář odstraní příčinu, ne příznak. První
klepnutí „Otevřít den" rozbalí `druhe-klepnuti.tsx` s volbami (předvyplněné
uloženým) a větou následku „Zamkne se: posádky uvidí jen sebe, ven nic.
Telefony od teď posílají polohu."; potvrzení **„Otevřít den"** (jedno
sloveso — 4-jazyk; „zamknout" patří do věty). Samostatné „Uložit" před
otevřením dne odpadá. Webová akce volá **nejdřív nastavení, po jeho úspěchu
okno**; když nastavení selže, den se neotevře (9-rizika). Potvrzovací
tlačítko neleží na místě prvního (1-ergonomie).

### 12. Uzavřít den = druhé klepnutí s větou z dat

**Shoda všech sedmi.** Věta následku počítá **výstražné i mlčící** lodě
a říká „podle trackeru", nikdy „všichni jsou v přístavu": *„Podle telefonů
jsou na vodě ještě 2 lodě: Vlna (přestala se hlásit), Kos. Po uzavření je
neuvidíš."* Bez lodí venku: *„Podle telefonů je na vodě 0 lodí."* Po zásahu
vypsat `zbylo` z odpovědi API (dnes se zahazuje, `akce.ts` ř. 62–66), např.
„2. rozjížďka nemá uzavřené dojezdy". Rozbalovač vypadá jinak než otevření
dne (jiné sloveso, jiné místo — 7-psycholog: ruka si pamatuje místo).

### 13. Telefony: odebrání klíče z obrazovky dne pryč, odepnutí v řádku lodi s rozsahem

**Shoda 1, 3, 5, 7, 9** (1-ergonomie ustoupila v kole 2). Rozsah práva
(regata) je užší než rozsah následku (klíč lodi napořád, `KliceSprava.cs`
ř. 336–345). Odebrání a párování zůstávají kapitánovi v *Moje lodě* (odkaz).
Oddíl *Telefony na palubě* zaniká; zůstane:

- stav v přehledu pole (bez telefonu, odepnutý — kým a kdy, baterie);
- **Odepnout / Připnout** v rozbaleném řádku lodi, ≥ 44 px přes celou šířku,
  vždy s větou **„platí i pro další regaty, dokud ho nikdo nepřipne"**
  (dnes platí napořád, `KliceSprava.cs` ř. 262–270); za probíhající
  rozjížďky přes druhé klepnutí s „z téhle rozjížďky pak nebude stopa".
  Věta po zásahu: „Telefon odepnutý — i pro další regaty, dokud ho někdo
  nepřipne." (dnešní „Posádka v lodi zůstává" je nepravdivá, 4-jazyk).

### 14. Záznam je režim celé horní části

**Shoda všech sedmi.** Záložky **Živě · Záznam** (≥ 44 × 44), výběr rozjížďky
uvnitř záznamu. V záznamu: hlava **„Záznam 2. rozjížďky · 11:32–12:18"**,
rámeček mapy v `--ukon-polohy` (5,17 : 1 / 3,68 : 1), **Zpět na živě** nahoře
i u posuvníku; živé pole se sbalí do jednoho tlumeného řádku mimo rámeček
(poplach z vody nesmí zmizet, ale nesmí se plést do minulosti). Prázdný
záznam podle příčiny: „Záznam se nepodařilo načíst" × „V téhle rozjížďce se
nehlásila žádná loď" (dnes jedna věta pro obojí, `zive.tsx` ř. 282).

### 15. Nastavení a zprávy sbalené pod čarou jako řádek se stavem

**Shoda všech sedmi.** Sbalené řádky (`<details>`, bez JS) s piktogramem
a větou stavu; nadpisy jako odpovědi (4-jazyk):

- **Kdo polohy uvidí** · „posádky jen sebe · ven nic · zamčeno 8:40" + `zamek`;
  po otevření dne jen stav, změna jen rozhodčí, jen zpřísnit, s důvodem
  (beze změny);
- **Zprávy na tabuli** · „2 zprávy" — „vývěska" zůstává směrnicím
  (5-jachting: oficiální vývěska má právní účinek, pravidlo 90.2(c));
  druh „program" s poznámkou „neúřední; změnu směrnic vyvěs u směrnic";
  „výstraha" s poznámkou „uvidí tabule" (9-rizika — viz otázka 4);
- popisky celou větou: „Platí (h)", „Telefon 12" místo „Platí hodin",
  „Telefon #12"; „tvrdý konec" → „nejpozději do 23:00"; „jízdy po regatě
  veřejně" → „stopy po regatě vidí každý".

### 16. Jedno jméno: „Lodě na vodě"

**H7 jednomyslně.** Platí všude najednou: `metadata.title` (dnes *Tracker
regaty — správa*), nadpis, `nazev` i `uzky` v `co-smim.ts`, odkaz z karty
přihlášek („Lodě živě ›"). Hlavní karta uvnitř se nejmenuje jinak. Adresa
`/tracker` zůstává (identifikátor). „Lodě živě" se tluče se záložkou Záznam
(7-psycholog); „Pole na vodě" pořadatel-nerozhodčí nečte jako flotilu.
Pod jménem stojí celé pole, ne jen lodě na vodě (9-rizika). Přejmenování
dlaždice — otázka 3.

## Co se nemění

- **Loď, která mlčí, v přehledu je, nechybí** (`PolohySprava.cs` ř. 486–507)
  — všech sedm to chválilo.
- **Poslední dobrý snímek se drží** a chybějící snímek není prázdná voda
  (`panel.tsx` ř. 117–137); mění se jen, jak se ukáže stáří (bod 8).
- **Obnova po 5 s**, serverové akce s POST → přesměrování, věta následku po
  zásahu.
- **Zámek nastavení drží server** (`NastaveniSprava.cs` ř. 88–107).
- **Zpráva se stahuje, nemaže.**
- **Mapa** (`mapa-trackeru.tsx`) — sdílí ji tabule a výsledky (pravidlo 8);
  mění se jen její místo na téhle obrazovce a rámeček v záznamu.
- Klientský kód zůstává jen v `zive.tsx` (mapa + obnova); nový přehled pole
  žije v něm, protože se obnovuje se snímkem.

## Mimo web: oprava API

- **Z3 na serveru.** `OknaEndpoints.cs` ř. 84–108 pustí uzavřít den
  pořadatele **nebo rozhodčího**; pravidlo „jen pořadatel" (6. 12.) drží jen
  web. Oprava: `UzavriAsync` proti `Role.Organizator` regaty + integrační
  test, že rozhodčí bez té role dostane 403 (9-rizika).
- **Dluh API, ne do první stavby:** příznak podvržené polohy ve snímku
  (`TrasySprava.cs` ř. 184 ho zná, snímek ho nepřenese). Bod „z budoucnosti"
  (`casGps > ted`) pozná web sám → „poloha nejistá", úroveň pozor.

## Co čeká na Filipa

1. **Má odepnutí telefonu platit pro regatu, nebo pro klíč napořád?** Dnes
   napořád a telefon se umí připnout sám. Konzilium dalo do první stavby jen
   větu o rozsahu (bod 13); 9-rizika to zapisuje jako záplatu. Doporučení:
   rozsah na regatu, ale je to změna modelu.
   **Rozhodl Filip 10. 12. 2026: napořád, dokud ho někdo zase nepřipne.**
   *„Když se odepne telefon, tak se zase bude muset někdy připnout."* Model
   se nemění; věta u tlačítka i v listině to už říká („Platí i pro další
   regaty, dokud ho nikdo nepřipne") a připnout jde na webu i v appce.
2. **Smí pořadatel zastávky rušit klíče lodí?** Konzilium doporučuje ne
   a odebrání z obrazovky dne vypouští (bod 13).
   **Rozhodl Filip 10. 12. 2026: pořadatel jen odepíná; klíč natrvalo
   odebírá kapitán, správce a rozhodčí.** API to drží od téhož dne
   (`KliceEndpoints.OdeberVRegateAsync` chce roli rozhodčího ročníku,
   správce ji má v sobě; test `Klic_natrvalo_neodebere_poradatel_…`).
   Nepoužitá webová akce odebrání ze stránky Lodě na vodě je smazaná;
   kapitán odebírá v Mých lodích.
3. **Smím přejmenovat dlaždici na „Lodě na vodě"?** Tvary dlaždic jsou tvoje
   z 29. 10. (`co-smim.ts` ř. 122–125).
4. **Vidí posádky zprávy z tabule v appce?** Jestli ne, druh „výstraha"
   dostane větu „uvidí tabule, ne lodě na vodě".
5. **Zná regata polohu přístavu nebo slipu?** Bez ní se skupina
   „v přístavu" nekreslí vůbec (body 2, 9) — a obrazovka nikdy neřekne
   „všichni jsou doma".
   **Rozhodl Filip 10. 12. 2026: přístav roli nehraje.** Lodě často
   připlouvají z vlastního přístavu a po regatě se do něj vracejí, posádka
   pak přijede autem na vyhlášení. Skupina „v přístavu" se proto nekreslí
   a regata polohu přístavu nedostane.
6. **Používá se obrazovka na člunu?** Návrh je stavěný pro horší případ
   (jednou rukou na vodě); odpověď nic nemění, jen kalibruje přísnost.
   **Filip 10. 12. 2026:** na vodě pracuje rozhodčí a jeho pomocníci
   s **appkou** — start a dojezdy, kvůli tomu vznikla, aby klíčový okamžik
   nevisel na připojení a webu. Lodě na vodě je **webová** stránka a dívá
   se na ni zpravidla **počítač** — v klubovně, na mole u cílové čáry,
   občas asistent na člunu. Mobil na vodě je tedy možný, ne typický:
   stránka musí obstát na počítači i na telefonu; 44 px a druhé klepnutí
   zůstávají, protože ten méně častý případ je ten horší.

## Co se při stavbě zapomene první

- **1-ergonomie:** každý sbalený řádek má `summary` ≥ 44 px přes celou
  šířku (dnes výšku `summary` v `globals.css` nic neurčuje) a potvrzení
  druhého klepnutí neleží na místě prvního.
- **2-design:** tah lodičky „telefon mlčí" ve světlém režimu
  `--pozor-pismo`, ne `--pozor` (2,49 : 1); stav „neznámo" zruší zelenou
  i červenou.
- **3-ux:** prázdné a chybové stavy podle příčiny (bez trati, mimo
  otevřený den, spadlá složka snímku) a test makety na člověku, který
  obrazovku neviděl: do 5 s řekne fázi dne a jestli se na něco čeká.
- **4-jazyk:** jméno a slovník stavů se mění všude najednou (`co-smim.ts`,
  karta přihlášek) a věty s číslem skládá jedna funkce s tvary 1 / 2–4 / 5+.
- **5-jachting:** „dojezdy zatím nezapsané" místo „jede" u dojetých lodí,
  a kód nikde nevypadá jako odškrtnutí.
- **7-psycholog:** každá složka snímku nese vlastní stáří a „neznámo";
  věta před uzavřením dne počítá i mlčící lodě.
- **9-rizika:** sabotážní zkouška na zamrzlé stáří a na spadlou složku
  `/snimek` (nad zdravým mockem vypadají obě zeleně) a Z3 na serveru
  s integračním testem.

## Zapsané nesouhlasy

- **1-ergonomie, 2-design, 7-psycholog k bodu 2 (H1):** chtěli „mlčí na
  vodě · 7 min · naposled u 3" — výstraha, která rovnou říká, kde hledat.
  Přijato „přestala se hlásit"; místo a stáří přesto stojí hned za jménem
  (bod 6), takže věcně dostali, co chtěli.
- **1-ergonomie, 3-ux, 7-psycholog k bodu 5 (H6):** tři skupiny komise se
  vejdou na řádek vždy; sedm štítků se v horším dni zalomí. Přijaty počty po
  stavech, protože „čeká se" by slilo výstrahu s klidnými stavy; nuly se
  skrývají.
- **2-design, 4-jazyk k bodu 11 (H3):** rozbalovač vrací nad mapu tři
  ovládací prvky; tlačítko „Otevřít den a zamknout" má dvě slovesa. Druhé
  vyřešeno (potvrzení jen „Otevřít den"), první přijato jako cena za to, že
  se neuložená změna nemá kde ztratit.
- **4-jazyk, 7-psycholog k bodu 8 (H5):** práh 10 s udělá na člunu
  s kolísavým signálem blikající pruh. Přijato 10 s (dvojnásobek obnovy);
  pruh ale nebliká animací a mizí až s úspěšnou obnovou.
- **2-design (výhrada):** klidné stavy ztlumit barvou tokenu, ne `opacity`
  (dnes 4,48 : 1 / 2,54 : 1). **Přijato** do tabulky v bodě 3. Obrys řádku
  jako nositel stáří (1,38 : 1) v nové podobě nebude.
- **5-jachting (výhrada):** výstraha po 5 min je upozornění, ne vyhlášení
  pátrání — žádný text ani piktogram nesmí naznačit „nezvěstná". Přijato
  (proto „přestala se hlásit", ne „ztratila se").
- **9-rizika (výhrada):** věta o rozsahu odepnutí je záplata a podvržená
  poloha zůstává dluhem API. Zapsáno v otázce 1 a v oddílu *Mimo web*.

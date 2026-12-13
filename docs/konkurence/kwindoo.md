# Kwindoo × Orlický pohár

Posudek 12. 12. 2026. Kwindoo z webu, obchodů s aplikacemi a podmínek
(jen čtení, bez účtu); pohár z kódu tohoto repozitáře. Odkazy na zdroje
jsou u tvrzení, `M` znamená „jen marketing, neověřeno jinde".

## 1. Verdikt

**Kwindoo je pro pohár jiný trh s přesahem do doplňku: prodává tracking
a přenos pro velké regaty, ne řízení dne regaty česky pro malé pole —
hrozba nízká.** S výchozím odhadem „vysoká" z DIGEST.md nesouhlasím:
stál na marketingovém výčtu („správa závodu, přihlášky, starty") a ten se
při ověření scvrkl. Odpočet startu pro komisi, ruční zápis dojezdů,
prezenci ani vývěsku jsem nenašel; appky jsou jen anglicky; klub stojí
576 €/rok, tedy zhruba desetinásobek rozpočtu poháru. Hrozba by vzrostla,
kdyby Kwindoo přidalo češtinu a řízení startu — anebo kdyby pořadatel
chtěl hlavně „mapu pro diváky" a zbytek mu stačil na papíře.

## 2. Funkce vedle sebe

| Funkce | Kwindoo | Pohár |
|---|---|---|
| Přihlášky | účet závodníka, akce v okruhu 150 nm se nabídne sama 24 h před startem; formální přihláška ani platba nenalezena ([FAQ](https://www.kwindoo.com/faq)); export účastníků ([troubleshooting](https://www.kwindoo.com/troubleshooting)) | přihláška do ročníku i na zastávku, rozhodnutí kapitánovi pushem i mailem (`Features/Zavody/Prihlasky*.cs`, `Features/Serial`) |
| Prezence | nenalezena | karta přihlášek „přihláška → zapsaná → na místě", kapitán u stolu s QR do appky (`web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx`, `Features/Lode/KapitanUStolu.cs`) |
| Tracking | telefon, běh na pozadí ([App Store](https://apps.apple.com/us/app/kwindoo-tracking-for-sailing/id974955770)); veřejně se zpožděním 2 min (FAQ) | telefon na palubě, dávky po minutě (`Features/Trasy/Trasa.cs`), Lodě na vodě pro rozhodčího (`web/app/sprava/[serie]/tracker/`) |
| Start / odpočet | posun bójí z appky RaceCommittee ([App Store](https://apps.apple.com/us/app/kwindoo-racecommittee/id1029957174)); odpočet a signály nenalezeny | appka řídí start, mluví a troubí (`app/src/components/odpocet.tsx`), OCS (`Features/Zavody/PredcasneStarty.cs`) |
| Cíl a dojezdy | pořadí zřejmě z GPS proti čáře (troubleshooting, můj odhad); ruční časy nenalezeny | klepání v cíli s časem, dva zapisovatelé a porovnání, návrh dojezdů z trasování (`…/cil`, `Features/Zavody/CilZTrasovaniSprava.cs`) |
| Bodování a škrty | „automatické bodování" `M` ([web](https://www.kwindoo.com/)); škrty nenalezeny | body, kódy, škrty, verze pravidel; ověřeno proti sešitu rozhodčího (`Features/Bodovani`, `SerieTests`) |
| Handicapy | 15 systémů vč. ORC, IRC, PHRF `M` | **nemáme** — line honours ve třech kategoriích, handicap jen jako záměr (PLAN.md, oddíl *Handicap*) |
| Protesty | „protest handling" jedna věta `M` | podání protestu s přílohami, tresty za jízdy, protestní lhůta (`Features/Zavody/PodaniProtestu.cs`, `Protesty.cs`, `TrestyZaJizdy*.cs`) |
| Veřejné výsledky | živý leaderboard ([LiveView](https://apps.apple.com/us/app/kwindoo-liveview/id1134113095)) | web renderovaný serverem, pořadí seriálu, karta rozjížďky; appka |
| Tabule / přenos | živá mapa bez registrace, živé video, sponzoři v mapě (video ověřeno v release notes, sponzoři `M`); velká obrazovka nenalezena | tabule s karuselem pro obrazovku na břehu (`…/tabule/`), pás partnerů; video ne |
| Replay | ano, posuvník a porovnání lodí (LiveView 3.1) | záznam rozjížďky s posuvníkem a ±10 s (`web/app/mapa-trackeru.tsx`, `GET …/rozjizdky/{n}/zaznam`); porovnání lodí ne |
| Deník a plavby | Self Tracking zdarma, statistiky, sdílení ([ceník](https://www.kwindoo.com/pricing)); rozbor výkonu `M` | samostatný deník v kódu nenalezen; trasa patří k regatě |
| Push | při průjezdu bójí (Tracking 3.11), zprávy s potvrzením přečtení (RaceCommittee 2.1) | Expo push (`Features/Upozorneni`), zprávy regaty, „déšť do hodiny" z radaru (`Features/Pocasi`), vývěska směrnic |
| Offline | „uloží a dohraje" `M`; nápověda zná body „čekající na nahrání" | fronta v SQLite pro start, body i stavbu trati (`app/src/lib/outbox.ts`) |
| Čeština | ne — appky v App Store jen anglicky; návod EN/IT/DE/FR ([tips](https://www.kwindoo.com/tips-and-downloads)) | výchozí jazyk všeho, kódy pravidel česky vysvětlené |
| Cena | tracking zdarma; Club Pass 576 €/rok (48 €/měs.); Flex Local 200 €/akce (první zdarma), Flex Regional 450 €; loď nad plán 5 €/den; 30 dní zkušebně (ceník, FAQ) | provoz na sdíleném stroji v rozpočtu ~5 €/měs.; vlastní práce |
| Otevřenost dat | data API `M`, veřejná dokumentace nenalezena; export GPX/CSV nenalezen; Kwindoo má na data trvalou sublicencovatelnou licenci i po smazání účtu ([podmínky](https://www.kwindoo.com/content/terms-and-conditions)) | veřejné čtení přes OpenAPI, CORS pro GET; data i kód naše; GPX tratě ve správě (`…/boje/[zavod]/trat.gpx`), vlastní trasu vyveze appka do GPX ke sdílení (`app/src/lib/tracker/gpx.ts`) |

Opravy oproti DIGEST.md: limit 40 lodí v ceníku není; horní hranice
2 500 € za regatu nalezena nebyla, veřejný ceník končí na 450 €.

## 3. Co mají oni a my ne — a jestli to potřebujeme

- **Handicapy (ORC, IRC, PHRF…)** — zatím ne. Pohár jede line honours;
  až přijde yardstick, PLAN.md už říká, že je to jedna funkce na systém.
  Patnáct systémů je odpověď na otázku, kterou na Orlíku nikdo neklade.
- **Divácká appka a mapa bez registrace** — částečně ji máme (web, záznam,
  tabule). Rodina na břehu je skutečné publikum, ale ~15 lodí nepotřebuje
  samostatnou appku; stačí odkaz na web.
- **Porovnání dvou lodí v záznamu** — tohle chybí a závodníci by to
  použili po každé rozjížďce (kde jsem ztratil). Kandidát, viz oddíl 5.
- **Osobní deník a statistiky** — mimo účel poháru. Kdo chce, má Kwindoo
  Self Tracking nebo SailTies zdarma; stavět vlastní by byl jiný produkt.
- **Živé video, sponzoři v mapě** — ne. Pás partnerů na tabuli stačí,
  video je provozně i rozpočtově mimo.
- **Push při průjezdu bójí** — hezké pro diváky, ale pro rozhodčího nic
  nového; nízká priorita.
- **Pokrytí 150+ zemí a 45 000 jachtařů** (`M`) — pro pohár irelevantní,
  ale znamená to, že kapitán, který jezdí i jinde, může mít Kwindoo
  v telefonu.

## 4. V čem je pohár silnější

1. **Řízení dne regaty.** Odpočet se zvukem, OCS, cíl s dvěma
   zapisovateli, brána uznání, kroky zpět — Kwindoo v ověřitelné podobě
   nic z toho nemá; jeho „race management" je správa akce kolem trackingu.
2. **Pořadí, kterému rozhodčí věří.** Bodování je testované proti
   skutečnému sešitu rozhodčího a verzované, aby oprava nepřepsala
   vyhlášený ročník. O škrtech Kwindoo neříká nic.
3. **Seriál jako první občan.** Ročník, zastávky, přihlášky, kapitáni,
   směrnice, uzavření regaty — u Kwindoo je to jednotlivá akce plus Club
   Pass.
4. **Čeština a pojmy pravidel** pro pořadatele i rozhodčího, kteří
   anglický nástroj na vodě ovládat nebudou.
5. **Offline tam, kde na tom záleží** — start, body i stavba trati mají
   frontu; u Kwindoo je to tvrzení z FAQ.
6. **Cena a data.** Řádově desetina ceny Club Passu a žádná trvalá licence
   třetí strany na výsledky a trasy.
7. **Tabule pro břeh** a push „déšť do hodiny" — lokální věci, které
   globální produkt dělat nebude.

## 5. Co převzít

1. **Porovnání dvou lodí v záznamu rozjížďky.** Výběr dvou lodí nad
   posuvníkem, zbytek flotily ztlumený, rozdíl vzdálenosti/času u značek.
   Kde: `web/app/mapa-trackeru.tsx` (komponenta záznamu) a veřejná stránka
   regaty; data už vydává `GET …/rozjizdky/{n}/zaznam`. Práce: 2–3 dny,
   bez změny API. Pozor na pravidlo 8 — na tabuli nesahat.
2. **Export výsledků.** Kdokoliv si stáhne CSV výsledků rozjížďky a pořadí
   seriálu (GPX vlastní trasy už appka sdílí, `app/src/lib/tracker/gpx.ts`). Kde: nový route handler vedle
   `web/app/sprava/[serie]/boje/[zavod]/trat.gpx/route.ts`, veřejně pod
   `web/app/serie/[slug]/…`; převod patří do webu (AGENTS.md). Práce:
   ~1 den. Odpověď na „uzamčení dat" a most k Sailwave či SailTies.
3. **Potvrzení přečtení u zprávy kapitánům.** Rozhodčí vidí, kdo zprávu
   regaty viděl (Kwindoo to má v RaceCommittee 2.1). Kde:
   `Features/Upozorneni` a `Features/Zpravy`, v appce zobrazení zprávy,
   ve správě sloupec u zprávy. Práce: 2–3 dny včetně migrace.

**Doporučuji č. 1** (návrh: `docs/makety/porovnani-lodi.html`). Je to jediná věc, kvůli které by si závodník poháru
Kwindoo pustil vedle naší appky; data už máme, takže je to čistě
zobrazovací práce bez rizika pro řízení regaty. Export (č. 2) je levnější,
ale nikdo o něj zatím nežádal.

## 6. Rizika a otevřené otázky

- **Kapitán s Kwindoo v telefonu.** Dvě appky trackující na pozadí
  vybijí baterii a Android jednu z nich zabije (Kwindoo samo odkazuje na
  dontkillmyapp.com). Kdyby někdo jezdil s oběma, chybí nám jeho trasa
  pro rozhodčího. Zjistit u Miloše, zda se to na Orlíku stává.
- **Lipno už Kwindoo má.** Seznam míst uvádí jedinou českou lokalitu,
  Horní Planou s MITROPA CUP 2025 a 2026
  ([venue](https://www.kwindoo.com/venue/horni-plana-czechia)). Na Orlíku
  ani jinde v ČR jsem použití nenašel. Mezinárodní akce je jejich trh,
  seriál pro ~15 lodí ne.
- **Neověřené:** data API, offline dohrávání, bodování 15 systémů,
  protesty a VMG rozbor jsou jen z webu. Bez účtu (zakázáno zadáním) je
  nejde vyzkoušet; 30denní zkušební verze by to rozhodla, kdyby na tom
  něco viselo.
- **Kvalita podle recenzí** (Play, nedatované, parafráze): tracking
  přestal po ~2 h, pád při startu záznamu; divákům chybné pořadí a skoky
  GPS ke 200 uzlům, pomalé načítání
  ([Racers](https://play.google.com/store/apps/details?id=com.kwindoo.application),
  [Viewers](https://play.google.com/store/apps/details?id=com.kwindoo.live)).
  Hodnocení 4,2–4,5 při 10K+ instalacích; tytéž vady by potkaly i nás,
  pokud bychom brali pořadí z GPS bez člověka v cíli.
- **Firma:** Kwindoo Hungary Ltd, Budapešť, od 2014; malé seed kolo
  2018 podle třetích stran ([CB Insights](https://www.cbinsights.com/company/kwindoo)).
  Stabilita malé firmy je riziko pro toho, kdo na ní postaví seriál —
  pro pohár argument pro vlastní řešení, ne proti němu.
- **Otevřená otázka pro Filipa:** stojí za to jednou za sezónu zkusit
  zápis jedné regaty v Kwindoo souběžně (zkušební měsíc), aby srovnání
  stálo na zkušenosti, ne na webu? Já bych to nedělal, dokud se
  pořadatel na Kwindoo sám nezeptá.

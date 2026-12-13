# Veetr × Orlický pohár

Posudek k 12. 12. 2026. Zdroje: repozitář `veetrlabs/veetr` přečtený přes
`gh api` (neklonovaný), veřejné stránky veetr.org a kód poháru. Co stojí jen
na marketingu webu, je tak označené.

## 1. Verdikt

**Veetr není jiný trh, protože míří přesně na Orlickou sérii 2026. Rozhodčí
Miloš ale přešel ke spolupráci s Filipem, takže hrozba pro sérii je nízká.
„Velmi vysoká" to není.** Veetr zůstává konkurentem o místo v telefonu
závodníka (deník plaveb, hardware) a jeho autor jezdí na Orlíku.

Doplněno 12. 12. 2026 podle Filipa: **Miloš přešel od Veetru ke spolupráci
s pohárem.** Tím je zodpovězená hlavní otevřená otázka z oddílu 6. Původní
odhad byl „střední" a stál na tom, že nevíme, s kým pořadatelé počítají.

Proč hrozba nebyla „velmi vysoká" ani před Milošovým rozhodnutím:

- Správa závodů je ve Veetru teprve od září 2026. Jejich vlastní doklad
  importu sedí v **2 z 37 lodí** (`veetr.org/imports/orlik-2026/reconciliation.md`).
  Pohár sedí se sešitem rozhodčího bod po bodu (`SerieTests`, `Assert.Equal(radek.SesitBody, …)`).
- Chybí start s odpočtem, protesty a kód DNC, na kterém sešit Orlíku stojí
  (rozbor v oddílu 3).
- Projekt dělá jeden člověk po večerech. Je to ale ten člověk, který jezdí
  na tom samém jezeře.

Proč přesto ne „nízká": jde po stejných pořadatelích, je zdarma a otevřený
a rychle přibývá: 210 commitů od 12. 9. 2026 (`gh api …/commits?since=…`).

**Kdo za tím stojí.** Jan Linhart z Prahy, softwarový inženýr v Acquia
(projekt Mautic). Na Orlíku jezdí na lodi třídy Micro (`gh api users/escopecz`,
veetr.org/cs/about). Je jediným přispěvatelem s 503 commity
(`gh api …/contributors`).

**Jak je projekt živý.** Repozitář vznikl 7. 7. 2025, organizace `veetrlabs`
30. 11. 2025. Vyšlo 35 vydání, od 0.0.1 (18. 8. 2025) po 0.0.38 (1. 10. 2026),
většinou firmware. Poslední commit na `main` je z 1. 11. 2026, poslední
push do větve z 22. 11. 2026. Repozitář má 3 hvězdičky a 0 forků.

**Licence:** MIT, kód i hardware (Gerber soubory v `pcb/`).

**Kde se používá.** Jediný doložený ročník je Orlická série 2026
(`veetr.org/imports/orlik-2026/series.json`: 37 lodí, kategorie ≤ 7 m,
> 7 m, Race). Seznam klubů ani „používají nás" web nemá. Veřejný adresář
seriálů se 12. 12. 2026 nenačetl: Supabase vrátil `PGRST003 Timed out
acquiring connection`, takže nevím, co je na webu zveřejněné.

## 2. Funkce

| Funkce | Veetr | Pohár |
|---|---|---|
| Přihlášky | Nemá přihlášku od posádky. Flotilu zakládá správce, skipper dostane pozvánku e-mailem (`docs/RACE_CONTROL.md`) | Přihláška do ročníku i na zastávku, rozhodnutí kapitánovi pushem a mailem (`Features/Serial`, `Zavody`) |
| Prezence | Nenalezena | Prezence u stolu, kapitán s QR do appky (`Lode/KapitanUStolu.cs`) |
| Tracking | Telefony přes pozvánku, živá mapa, mapa na OSM/OpenSeaMap (`RACE_REFEREES.md`); nativní appka se teprve testuje | Appka s trackerem, Lodě na vodě, baterie, listina (`Features/Tracker`, `Trasy`) |
| Start/odpočet | Výbor odpočet nemá. Pro závodníka je v BLE appce vzdálenost ke startovní čáře (README) | Odpočet podle ZPJ 26 s hlasem, klaksonem, odložením a odvoláním |
| Cíl a dojezdy | Klepání na lodě, opravy, vrácení posledního (`RACE_CONTROL.md`); časy jsou jen metadata | Klepání s časem, návrh z trasování, dva zapisovatelé a jejich porovnání, fotka papíru |
| Bodování a škrty | Škrty u rozjížděk i seriálu, váha závodu, startovní body; kódy DNS/DNF/DSQ/RET/OCS, **DNC chybí** (`RACE_SCORING.md`) | Škrty, bonus za 24hodinovku, DNC, DSQ = 20 b., verze pravidel; ověřeno proti sešitu rozhodčího |
| Handicapy | Výslovně žádné („no handicap or corrected time") | Žádné (v kódu nenalezeno) |
| Protesty | V dokumentaci nenalezeny | Podání, přílohy, tresty za jízdu (`Zavody/PodaniProtestu.cs`, `TrestZaJizdy.cs`); podle `PLAN.md` není hotové hodnocení trestů |
| Veřejné výsledky | Ano, bez přihlášení, obnova každé 2 s, profil lodi napříč seriály | Ano, serverově renderované, karty rozjížděk |
| Tabule/přenos | Nemá | Tabule s karuselem pro břeh (`tabule/`) |
| Replay | Ano, s rychlostí přehrávání a GPX trati (`RACE_SPECTATORS.md`) | Záznam s posuvníkem v Lodích na vodě, GPX trati (`trat.gpx/route.ts`) |
| Deník a plavby | Ano: plavby, úseky, SOG a vítr, sdílení (commity z 25. 10. 2026) | Nemá, trasa jen v regatě |
| Push | V dokumentaci nenalezen | Ano: Expo push, „déšť do hodiny", zprávy (`Features/Upozorneni`, `Pocasi`) |
| Offline | Správa jako PWA s IndexedDB, jedno zařízení na seriál, konflikty se řeší ručně (`RACE_CONTROL.md`) | Fronta v appce pro start, trasu a stavbu (`app/src/lib/outbox.ts`); web správy je online |
| Čeština | Web i dokumentace (`docs/cs/`) | Celé, se slovníkovým testem |
| Cena | Zdarma, součástky hardwaru zhruba 250 USD (README) | Zdarma pro pořadatele, provoz ~5 €/měs. |
| Otevřenost dat | Kód pod MIT, veřejné RPC v Supabase, export GPX | Privátní repozitář, veřejné čtecí API s CORS (GET), GPX trati |
| Hardware | Veetr Vane: ESP32, ultrazvukový vítr, IMU, GPS, BLE. Podle webu se „zatím neprodává" | Žádný, stačí telefony |

Architektura: Astro a React na Cloudflare Pages, Supabase (PostgreSQL s RLS)
bez vlastního API serveru, appka v Expu. Je to tedy stejná technologie jako
appka poháru (`docs/HOSTING.md`, `app/app.json` v jejich repozitáři).

## 3. Co mají a my ne — a jestli to pohár potřebuje

- **Měření větru na lodi (Vane).** Pohár potřebuje vítr v místě startu,
  ne na každé lodi. Kus u výboru by se hodil, flotila senzorů ne.
- **Deník plaveb mimo regatu.** Pro seriál regat to není potřeba. Je to ale
  důvod, proč si jachtař Veetr nainstaluje i v týdnu, a to je jejich
  výhoda v tom, kdo bude mít appku v telefonu.
- **Profil lodi napříč seriály a otevřený registr lodí.** Pohár má detail
  lodi (`app/src/app/lode/[lod].tsx`) jen v rámci svého webu. Do jiných
  seriálů nepotřebuje.
- **Startovní čára z kompasu telefonu** (azimut a délka). Pohár bere polohu
  z telefonu ve stavbě (`app/src/lib/stavba/poloha.ts`) a azimut ukazuje
  (`components/detail-znacky.tsx`). Měření kompasem by bylo zlepšení
  ergonomie, ne mezera.
- **Otevřený kód.** Pohár ho nepotřebuje k provozu. Veetr ho ale používá
  jako argument důvěry u pořadatelů.

Oprava zadání: série nemá ~15 lodí. Sešit rozhodčího
(`data/2026-poradi-rozhodci.json`) má **37 lodí ve třech kategoriích
(6 / 25 / 6)**. Na tom stojí, proč nestačí klepací cíl bez dvou zapisovatelů.

## 4. Co máme my a oni ne

1. **Správné body Orlíku.** DNC s body podle zastávky, DSQ 20, bonus
   za 24hodinovku od rozhodčího. Veetr DNC nezná, chybějící výsledek
   nechává jako pomlčku a jeho import se se sešitem rozchází v 35 lodích ze 37.
2. **Start pro výbor.** Odpočet podle ZPJ 26, hlas, klakson, odvolání.
   Veetr nemá nic.
3. **Den regaty jako proces.** 14 kroků (`lib/den-regaty.ts`), brána uznání,
   prezence a kapitáni, směrnice jako vývěska, kroky zpět s větou následku.
4. **Protesty a tresty** v datech, nejen jako poznámka.
5. **Tabule pro břeh, push a podmínky na Orlíku.** Vodočet, radar ČHMÚ,
   blesky. Veetr nic z toho nemá.
6. **Odolný zápis.** Dva zapisovatelé, fotka papíru, revize sady proti
   přepsání. Veetr výslovně doporučuje jedno zařízení a konflikt řeší
   exportem zálohy.
7. **Import s režimy** (`nahled`/`bezpecny`/`oprava`) proti zastaralému souboru.

## 5. Co převzít a kde spolupracovat

**A. Společné API pro data z lodi (doporučený směr, Filip 12. 12. 2026).**
Hranice je jednoduchá: Veetr dodá data z lodi, pohár je použije v regatě
a nikdo nesahá do jádra toho druhého. Kontrakt definuje pohár. Veetr appka,
která už s čidlem Vane mluví přes BLE, posílá do API poháru tak, jako dnes
telefon posílá polohy (`Features/Polohy`, `Features/Trasy`). Pohár tím
nepotřebuje vlastní BLE modul ani nový nativní balíček.
- **Zpráva:** loď, čas, poloha a volitelně zdánlivý i dopočtený vítr, kurz
  a náklon. Pole, která loď nemá, chybí.
- **Identita:** párování jako u trackeru, token pro loď a regatu. Veetr
  nevytváří vlastní identitu lodí poháru.
- **Verze:** změny jen aditivní, nebo verzované API. Veetr žije
  v telefonech stejně jako appka poháru.
- **Přínos:** jeden Vane u výboru dá vítr na trati pro tabuli
  (`tabule/infopanel.tsx`, dnes vítr neukazuje) a pro appku u startu.
  Přidat ho jde tak, aby se nic nepřerovnalo (pravidlo 8). Lodě s Vane
  obohatí záznam rozjížďky o vítr a náklon. Lodě bez čidla jedou dál jen
  s telefonem a nic jim nechybí; čidlo na každé lodi není podmínka.
- **Práce na straně poháru:** endpoint, tabulka a zobrazení, odhadem pár
  dní. Hardware jeden kus zhruba za 250 USD, investice pořadatele.
  Začít až po dohodě formátu s Honzou.

**B. Export tras a výsledků (GPX/CSV) pro závodníky.** Veetr exportuje GPX
a plavby sdílí. U poháru by šlo o GPX trasy lodi v rozjížďce vedle
`trat.gpx/route.ts` a o CSV pořadí seriálu na veřejné stránce. Data už jsou
v `Features/Trasy`. Práce: 1–2 dny.

**C. Sdílený formát ročníku Orlíku.** Oba projekty přepisují stejný sešit
rozhodčího. Ověřená pravidla a data (`data/2026-poradi-rozhodci.json`,
`Features/Bodovani`) by šla dát k dispozici jako referenční sadu, třeba jako
JSON pod otevřenou licencí. Veetr by pak počítal stejně a pořadatelé by
neviděli dvě různá pořadí. Práce: 1 den na sepsání formátu, pak jen
rozhodnutí o licenci.

**Doporučuji A.** Je to jediná spolupráce, ve které oba stavíte na svém
jádru: Veetr na přístroji pro závodníka, pohár na regatě pro pořadatele
a rozhodčího. C zůstává jako doplněk, kdyby Veetr chtěl dál ukazovat
výsledky Orlíku. Pak ať je bere z čtecího API poháru, aby neexistovala
dvě různá pořadí. Kontakt s autorem je Filipův; tenhle posudek nikoho
nekontaktoval.

## 6. Rizika a otevřené otázky

- **Komu série patří: vyřešeno 12. 12. 2026.** Miloš přešel ke spolupráci
  s Filipem. Zbývá vztah s autorem Veetru: jezdí na Orlíku a ztratil
  rozhodčího. Tím je nápad C citlivější, ale i cennější, protože nabízí
  cestu, jak se nerozejít ve zlém. **Honzu Linharta osloví Miloš** (domluveno s Filipem 14. 12. 2026, dřív to měl udělat Filip sám)
  (12. 12. 2026: *„nemám potřebu mu bourat sny"*). Spolupráce, ne souboj.
- **Dvě pravdy o pořadí.** Viz bod C. Když Veetr zveřejní své body, budou
  se lišit od sešitu i od poháru.
- **Jednočlenný tým.** U Veetru je to riziko pro ně (bus factor 1),
  ale také rychlost. Pohár je na tom podobně.
- **Appka v telefonu.** Kdo vyhraje místo v telefonu závodníka (deník
  přes týden u Veetru, nebo regata u poháru), ten vyhraje i tracking.
  Veetr nativní appky zatím jen testuje (veetr.org/cs).
- **Neověřeno:** obsah veřejného adresáře závodů (backend 12. 12. neodpovídal),
  push a protesty ve Veetru mimo dokumentaci, stav nativních appek
  v obchodech, plány placené verze. Ceník na webu není.
- **Licence pro převzetí.** MIT dovoluje vzít kód i hardware. U nápadu A
  stačí ponechat copyright a text licence.

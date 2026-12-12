# SailAlign proti Orlickému poháru (12. 12. 2026)

Zdroje: [W] web sailalign.com a jeho stránky, tedy marketing;
[M] uživatelský manuál výrobce (`SailAlign_Regatta_management_user_manual.pdf`, v1.5.3);
[AS] App Store, `apps.apple.com/app/sailalign/id6743765668`;
[GP] Google Play, `com.sailalign.app`; [T] `sailalign.com/terms`,
[P] `sailalign.com/privacy`, [WN] `sailalign.com/whats-new`. U poháru je
uvedený soubor v kódu.

## 1. Verdikt

**SailAlign je doplněk na sousedním trhu, žádná hrozba: dává rozhodčímu
start a GPS na vodě, ale seriál, přihlášky, bodování ani český web
pořadatele neřeší.** Hrozbu hodnotím jako **nízkou**. S výchozím odhadem
„velmi vysoká“ nesouhlasím. Překrývá se jen den na vodě (start, OCS,
cíl, tracking), a právě tam má pohár zápis odladěný s rozhodčím (R19,
R33, R40). Zbytek SailAlign nemá vůbec. Aplikace je jen anglicky
[AS] a podle všeho ji dělá jeden člověk (Product Hunt: maker „Koko“).
První verze vyšla 10. 5. 2025 [WN] a má 500+ stažení [GP] a jedno
hodnocení [AS].

## 2. Funkce vedle sebe

| Funkce | SailAlign | Orlický pohár |
|---|---|---|
| Přihlášky | posádky zakládá RC ručně, veřejná přihláška ani startovné nejsou popsané [M] | přihláška do ročníku i na zastávku, vazba účtu k lodi třemi cestami (`Features/Serial`, `Features/Lode`) |
| Prezence | není popsaná | prezence u stolu, kapitán u stolu s QR do appky (`KapitanUStolu.cs`, `sprava/[serie]/prihlasky`) |
| Tracking | telefony, fronta bodů offline, každá posádka potřebuje účet [M] | telefony, pilot, okna závodního dne, Lodě na vodě (`tracker/`, `lib/lode-na-vode.ts`) |
| Start/odpočet | Master Clock přes WebSocket se stavem Synced/Degraded a driftem; délka 1–30 min; vlajky P, I, U, Black, AP, N, X [M][W] | odpočet podle ZPJ 26 s hlasem a klaksonem, odložení i odvolání; velitelský čas nezávislý na spojení (`odpocet.tsx`, `Velitel.cs`) |
| OCS | **automatický návrh z GPS** s confidence a vzdáleností za čárou, schvaluje RC; posádce telefon hlásí „OVER THE LINE“ [M][AS] | ruční klepnutí rozhodčího, záznam úkonů s odčiněním a vzetím zpět (`PredcasneStarty.cs`); z trasování se OCS nenavrhuje |
| Cíl a dojezdy | automatické průjezdy bran a cíle, „Approve all“, ruční časy, Reprocess [M] | klepání v cíli, návrh dojezdu z trasování podle směru protnutí, dva zapisovatelé s porovnáním (`CilZTrasovani.cs`, `cil.tsx`) |
| Bodování a škrty | jen pořadí podle času v PDF, seriál ani škrty nikde [W] | nízkobodový systém, škrty, seriál s verzí pravidel, ověřeno proti sešitu rozhodčího (`Features/Bodovani`) |
| Handicapy | nepočítá („does not calculate handicap-corrected rankings“) [W] | taky ne, jede se line honours; místo pro koeficient je připravené (PLAN, *Handicap*) |
| Protesty | nezmiňuje | podání z telefonu v lhůtě ZPJ 60.3(b), přílohy, rozhodnutí komise, tresty za jízdy (`Protesty.cs`, `PodaniProtestu.cs`) |
| Veřejné výsledky | PDF na Notice Board a pořadí ve Watch [W] | veřejný web s výsledky po rozjížďkách i seriálu a workflow uznání (`web/app/serie`) |
| Tabule/přenos | Watch v prohlížeči bez účtu, RC Dashboard [W] | tabule s režií a karuselem, živá mapa (`…/tabule/`) |
| Replay | přehrávání různou rychlostí, analýza rychlosti (nejlepší 30 s, ztráta po obratu) [W][GP] | zrychlená přehrávka dojeté rozjížďky (`web/lib/zaznam.ts`), bez analýzy |
| Deník a plavby | logbook, údržba lodi, sailing CV do PDF, NavTex/MSI, počasí [W][AS] | nic, pohár je o závodech |
| Push | nový závod, Notice Board, vlajky, jen pro odběratele [M] | vývěska, rozhodnutí kapitánovi, „déšť do hodiny“ z radaru ČHMÚ (`Features/Pocasi`) |
| Offline | hodiny jedou po první synchronizaci, záznam GPS, cache [W FAQ][M] | fronta úkonů v SQLite (`outbox.ts`), start přežije výpadek (R19) |
| Čeština | ne, jen angličtina [AS] | ano, i slovník pravidel |
| Cena | zdarma bez reklam; placené funkce „mohou přibýt“ [T §18]; strop flotily „fleet allowance“ bez čísla [M] | podíl na serveru ~5 €/měs., Apple 99 $/rok |
| Otevřenost dat | GPX a PDF, API žádné; export dat žádostí podle GDPR [P] | veřejné čtení API pro každý původ (CORS, GET), data a kód jsou naše |

Pozor na dvě věci. OCS, cíl a hodiny SailAlign známe jen z vlastní
dokumentace výrobce. Žádné číslo přesnosti GPS ani synchronizace hodin
neuvádí a nezávislou recenzi jsem nenašel. Deklarace o datech si
navzájem odporují: App Store uvádí „Data Not Collected“, Google Play
sběr polohy [AS][GP].

## 3. Co mají a my ne a jestli to potřebujeme

- **Automatický návrh OCS z GPS.** Potřebujeme, ale jen jako návrh. U ~15
  lodí na Orlíku startér OCS vidí, jenže druhá strana čáry je daleko
  a spor „byl jsem za čárou?“ se večer rozsoudí jen stopou. Data máme
  a máme i stejný vzor v cíli. Viz nápad 1.
- **Varování posádce „OVER THE LINE“ v telefonu.** Nepotřebujeme. Podle
  ZPJ posádka za start ručí sama a signál dává výbor. Telefon, který
  radí, mění pravidla hry, a navíc by visel na přesnosti GPS u přídě.
- **Viditelný stav synchronizace hodin (Synced/Degraded, drift).** Hodí se,
  levně. Viz nápad 2.
- **Analýza rychlosti v replay.** Hezká věc pro závodníky, ne pro pořadatele.
  Až po sezóně 2027.
- **Logbook, údržba, CV, NavTex, předpověď vln.** Nepotřebujeme. Jde
  o osobní jachting mimo seriál a na přehradě NavTex nemá smysl.
- **Vlajky P/I/U/Black jako volba sekvence.** Pohár jede podle vypsání
  a ZPJ 26. Rozšíření je věc vypsání, ne konkurence.

## 4. V čem je pohár silnější

- **Celý ročník, ne jeden den.** Přihlášky, prezence, seriál se škrty
  a verzí bodovacích pravidel, uznání výsledků a protesty. SailAlign
  končí u PDF s pořadím podle času.
- **Pravidla pořadatele, ne obecný nástroj.** Bodování je ověřené proti
  skutečnému sešitu rozhodčího (`SerieTests`), procedura podle jeho
  nahrávek (OPONENTURA-ROZHODCI.md).
- **Velitelský čas.** U SailAlign má autoritu server a „Degraded“ jen
  ukazuje, že se něco děje. U nás drží čas hlavní startér, převzetí
  velení jde přes žádost (R19). Vzniklo to z chyby, která pořadatelům
  jednou skutečně pokazila start.
- **Auditní stopa u OCS.** Úkon, odčinění a vzetí zpět jsou řádky, nic
  se nemaže (R40). SailAlign zápisy schvaluje, historii úprav nepopisuje.
- **Čeština a místní data:** radar ČHMÚ, vodočet Orlíku, blesky, tabule
  pro diváky na břehu.
- **Vlastnictví a přenositelnost.** Data jsou v naší databázi a SailAlign
  může kdykoliv zpoplatnit [T §18]. Strop flotily už teď má, jen bez
  čísla [M].

## 5. Co převzít

1. **Návrh OCS z trasování** (doporučuji). Je to zrcadlo `CilZTrasovani.cs`
   na startovní čáře: v okně kolem startovního signálu se hledá loď na
   kurzové straně čáry. Rozhodčímu se ukáže jako návrh, potvrdí ho
   klepnutím a zapíše se stávající cestou `PredcasneStarty.cs`, takže
   trasování navrhuje a nerozhoduje. Patří do nového
   `Features/Zavody/OcsZTrasovani.cs` (čisté funkce + testy), do
   endpointu vedle `PredcasneStartyEndpoints.cs` a do zobrazení na
   startovní obrazovce appky
   (`app/src/app/serie/[slug]/zavody/[zavod]/index.tsx`, `odpocet.tsx`).
   **Startovní obrazovka je odladěná (pravidlo 7)**, takže UI nejdřív jako
   srovnání teď × návrh. Odhad: výpočet a testy 1–2 dny, UI po schválení
   1–2 dny. Riziko: telefon v kapse kormidelníka je metry od přídě a OCS
   rozhodují metry. Návrh proto musí nést přesnost fixu a vzdálenost
   a pod prahem mlčet.
2. **Stav hodin v odpočtu.** Malý odznak „čas srovnaný / bez spojení
   N min“ u startéra i u druhého telefonu, z údajů, které appka už má
   (`cekajici-start.ts`, `api.ts`). Místo: `odpocet.tsx`, opět jako návrh
   (pravidlo 7). Odhad: půl až jeden den.
3. **Rychlost v přehrávce záznamu.** Nejlepší úsek a ztráta po obratu
   ke každé lodi ve zrychlené přehrávce (`web/lib/zaznam.ts`, `tabule/zaznam`).
   Na tabuli to ale smí přibýt jen tak, aby se nic nepřerovnalo (pravidlo 8).
   Odhad: 2–3 dny. Až po sezóně.

## 6. Rizika a otevřené otázky

- **Zdarma dnes, zítra nevíme.** Pokud SailAlign přidá český jazyk
  a seriálové bodování, stane se pro malé kluby bezplatnou alternativou.
  Na webu ani v [WN] se to zatím neobjevuje. Za půl roku zkontrolovat
  znovu.
- **Přesnost jejich OCS nikdo nezměřil.** Neznáme přesnost GPS ani
  synchronizace a výrobce sám přiznává závislost na kvalitě fixu
  a úsporném režimu baterie [M]. Než převezmeme nápad 1, chce to změřit
  na vlastních stopách z Orlíku, jak daleko je telefon od přídě a jak
  rychle fix plave.
- **Posádky s jiným nástrojem.** Kdyby posádka jela se SailAlign kvůli
  vlastnímu replay, poběží v jejím telefonu dvě GPS appky a baterie
  to nezvládne. Stojí za to zjistit, kdo z flotily co používá.
- **Neověřeno:** výše „fleet allowance“, ceník, API a hodnocení na
  Google Play [M][GP]. Účet jsem nezakládal, takže nic z toho není
  vyzkoušené, všechno je přečtené.

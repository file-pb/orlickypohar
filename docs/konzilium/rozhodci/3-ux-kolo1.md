# 3-ux — kolo 1


## Co je dobře
1. **Nabídka úkonů jde ze serveru, ne z odhadu klienta.** Přihlášky ročníku
   kreslí jen `p.moznosti` (`web/app/sprava/[serie]/prihlasky/page.tsx:315`),
   trať `smiPrijmout/smiHlasitHotovo` (`boje/[zavod]/stav-trati.tsx:103-151`),
   uznání `smiUznat` (`vysledky/[zavod]/uznani.tsx:52,119`). Vzor 5 („úkon se
   nabízí podle téhož pravidla jako server") tu platí doslova.
2. **`web/lib/co-smim.ts` je věrný opis `Prava.Smi`** (`co-smim.ts:51-88` ↔
   `Prava.cs:42-92`), včetně „rozhodčí není stupeň"; varianty Přihlášky
   ročníku / Oprávnění / Otázky odpovídají serveru. Nenašel jsem odkaz, který
   by rozhodčímu sliboval obrazovku a vrátil 403.
3. **Zmizelé tlačítko má větu, proč** („O téhle lodi rozhodl rozhodčí",
   `prihlasky/page.tsx:313`; „Hotovo, čeká na rozhodčího", `stav-trati.tsx:42`).
   Druhá strana ví, na koho čeká.
4. **Co teď nikdy není prázdné** — `NejblizsiRegata` (`[serie]/page.tsx:400-434`)
   i věta „žádná další regata není" s cestou dál.
5. **Blok Uznání** ukazuje podmínky najednou s odkazy (`uznani.tsx:101-105`);
   přeuznání pošle push „Opravené výsledky…" (`Zavody/Uznani.cs:121`) —
   ⚠️ R13 **vyvráceno** pro nové uznání (mezi vzetím zpět a ním push není).

## Co je špatně

- **R2/R4 — Kapitán stav ani důvod vrácení přihlášky ročníku nevidí; web
  to rozhodčímu slibuje.** Po vrácení stojí „Kapitán uvidí důvod"
  (`prihlasky/page.tsx:29`), formulář píše „Důvod (uvidí ho kapitán)" (`:340`).
  Kapitánské API stav nevydává: `MojeLodDto(LodId, Nazev, CisloPlachty, Role)`
  (`Lode/VazbaKLodi.cs:138`), `RegistraceLodiDto` jen stav při podání
  (`Serial/RegistraceLodi.cs:21`); žádná kapitánská obrazovka `KDoplneni`
  ročníku nečte (grep `web/app`, `app/src`). **Ověřeno.**
  - **Proč to vadí:** slepá cesta přesně podle vzoru 5. Rozhodčí vrátí, čeká,
    kapitán nic neví → telefonát „proč nejsem v poháru" (R4) vzniká z naší
    vlastní díry. `kDoplneni` v Co teď (`[serie]/page.tsx:379`) tak počítá lodě,
    které nikdy nepohnou.
  - **Návrh:** dokud kapitán důvod v „Moje lodě" (web i appka) nevidí, větu
    změnit na pravdivou („kapitánovi to zatím musíš říct sám") — a stavbu
    kapitánské strany dát před cokoliv dalšího v R2. → ZPETNE-REVIZE (kapitán,
    bod 3: slib je v závěru, na druhé straně neexistuje).

- **R11 — Protest založí pořadateli falešný úkol a rozhodčímu žádný.**
  `protestAkce` přepne rozjížďku do `KRevizi` s předvyplněným důvodem
  (`vysledky/akce.ts:59-69`). Co teď pak pořadateli ukáže „Opravit vrácené
  výsledky — Rozhodčí napsal, co je špatně" (`[serie]/page.tsx:230-240`) —
  přesně ta slova, kterým se protestní cesta vyhýbá (`akce.ts:54-57`). Karta
  se podmiňuje jen `Organizator` (`:231`), takže rozhodčí, který opravu podle
  ZAVER uznání bod 3 a `Workflow.OtevritSmiIRozhodci` (`Workflow.cs:150`)
  dokončuje sám, ji nemá.
  - **Proč to vadí:** dva lidé na jedné rozjížďce — pořadatel začne
    „opravovat" rozhodnutí protestu, rozhodčí po odchodu ze stránky nemá
    upomínku, že oprava visí. Rozjížďka v revizi zablokuje uznání.
  - **Návrh:** kartu revize dávat tomu, kdo ji vrátil (protest → rozhodčí,
    „Rozhodnutí protestu čeká na dopsání"), chybu v zápisu pořadateli; server
    k tomu potřebuje rozlišit důvod (protest vs. chyba) v `ZastavkaVysledkyDto`.

- **R12 — Karta „Uznat výsledky" není napojená na uznání.** Řídí ji
  `KPodpisu` po rozjížďkách (`[serie]/page.tsx:292-303`,
  `VysledkySprava.cs:86-96`), ne podmínky uznání. Objeví se tedy už během dne,
  kdy uznat nejde (ZAVER uznání bod 1: „až regata skončila"), a při jedné
  rozjížďce vede na její detail (`kRozjizdkam`, `:221-224`), kde blok Uznání
  není (grep `[cislo]/`). Vedle toho žije karta „Pustit ven" (`:309-322`)
  a tlačítko „Pustit ven a oznámit do telefonů" po rozjížďkách
  (`vysledky/[zavod]/page.tsx:642-658`) — ZAVER bod 6 ruční publikaci i push
  po rozjížďce ruší.
  - **Proč to vadí:** úkol, který po klepnutí nejde splnit, je horší než
    žádný; dva kanály pushů (po rozjížďce a při uznání) kapitánům.
  - **Návrh:** kartu ukazovat podle `jdeUznat || jdeUznatSeZkracenim`
    z uznání a vést vždy na `/vysledky/{zavod}#uznani`; „Pustit ven" vyřadit
    spolu se stavbou bodu 6.

- **R14 — Zástup za rozhodčího nemá cestu.** Přepínač „Výsledky smí uznat
  i pořadatel" je jen ve formuláři úprav (`kalendar/page.tsx:413-426`), který
  vidí `smiUpravit` = rozhodčí/správce (`:571`); v řádku regaty se stav
  přepínačů nikde nevypisuje (grep `kalendar/page.tsx:480-623`). Pořadatel
  se zapnutým přepínačem server pustí (`VysledkyEndpoints.cs:355-368`), ale
  Co teď mu kartu Uznat nedá (`[serie]/page.tsx:293` chce `Rozhodci`).
  ⚠️ **ověřeno.**
  - **Proč to vadí:** ráno, když rozhodčí leží, pořadatel neví, co smí, a ani
    neví, že má koho prosit (správce). Večer pak uznání najde jen náhodou.
  - **Návrh:** v řádku regaty (kalendář i pruh regaty) jedna věta „Zapisuje:
    …, uznává: …" a Co teď kartu podmínit `smiUznat` ze serveru, ne rolí.

- **R3 — Předání lodi: bez druhého klepnutí, bez upomínky, širší než závěr.**
  Dvě sousední tlačítka „Předat loď žadateli" (plné) / „Zamítnout"
  (`prihlasky/page.tsx:278-303`), žádné `DruheKlepnuti`. Žádost o loď, která
  už v poháru jede, nemění stav přihlášky (`Serial/PrevzetiLodi.cs:113-127`),
  takže se nepočítá do `ceka` (`PrihlaskyRocnikuSprava.cs:66`) → **Co teď
  o ní mlčí** a leží zahrabaná ve skupině „V poháru". Server pouští
  i pořadatele celého ročníku (`PrevzetiLodi.cs:67`) — závěr kapitána
  bod 4–5: S5 jen rozhodčí. ⚠️ „co starému majiteli zmizí" **zčásti
  vyvráceno**: převzetí jde jen u lodi, jejíž majitel účet nemá
  (`PrevzetiLodi.cs:98`), z účtu mu nic nezmizí; zmizí mu loď.
  - **Proč to vadí:** nevratný úkon (vzor 9) na jedno klepnutí; kupec čeká
    a rozhodčí o něm neví.
  - **Návrh:** žádost o převzetí jako vlastní karta v Co teď („Kupec žádá
    o loď X"); předání druhým klepnutím s větou „Loď X přejde od A k B".
    Rozpor práv → ZPETNE-REVIZE.

- **R5 — Trať „hotovo" se k rozhodčímu nedonese.** Stavitel nahlásí
  (`Boje/TratEndpoints.cs:73-76`), rozhodčí se to dozví jen na obrazovce trati:
  v Co teď karta není, push ani zpráva také ne (grep `TratSprava.cs`).
  - **Proč to vadí:** stavitel čeká na přijetí; rozhodčí obchází záložky
    (⚠️ „stav připravenosti" **ověřeno**).
  - **Návrh:** karta „Trať {regata} stojí — přijmout" v Co teď podle
    `smiPrijmout`. Celkový stav připravenosti nechávám ergonomii.

- **R6 — „Vyřídit přihlášky" počítá i ty, které čekají na kapitána.**
  `skupinaStavu` řadí `KDoplneni` do „ceka" (`web/lib/prihlasky.ts:92-97`),
  Co teď to sčítá (`[serie]/page.tsx:195`). Po vrácení karta nezmizí.
  - **Návrh:** počítat jen `Pozadavek`; `KDoplneni` zvlášť „u kapitánů" (`:379`).

- **R8/R5 — V den regaty rozhodčí bez role pořadatele vidí „Teď nic
  nečeká".** Karta „Zapsat dojezdy / Chystá se" je jen pro `Organizator`
  (`[serie]/page.tsx:266`), takže Miloš (startuje skoro vše) dostane
  `NejblizsiRegata` s „Teď nic nečeká" (`:432`). Rozprava (pravidlový
  okamžik) je pod Živé polohy (`tracker/[zavod]/page.tsx:212-229`) bez
  potvrzení — ⚠️ **ověřeno**.
  - **Návrh:** kartu dne regaty podmínit „pořadatel té regaty NEBO rozhodčí
    ročníku" a vést na otevření dne (rozpravu).

- **Výpadek dílčího zdroje se tváří jako klid.** Co teď kartu přihlášek,
  ročníku a otázek při chybě API tiše vynechá (`[serie]/page.tsx:194`
  `catch → 0`, `:342`, `:371` `stav !== "ok" → null`); zbude „Teď nic nečeká".
  - **Návrh:** při chybě řádka „Přihlášky se nenačetly — zkus znovu".

- **Appka: zastávkové pověření přebije ročníkové** (`app/src/lib/role.ts:62-66`):
  rozhodčí ročníku a zároveň pořadatel jedné regaty skončí vždy na ní, i v den
  jiné. Appka má vlastní kopii pravidel mimo `co-smim.ts` (`veliNekde`,
  `:48-50`, zná z webových rolí jen správce). **Návrh:** vybírat regatu podle data.

- **Kdo je obojí, dostane popisy pořadatele** (`co-smim.ts:182-190`: první
  platná varianta, pořadatel stojí první) — proti Rámci. Přehodit pořadí.

- **R2/R4 drobnosti (ověřeno):** obnova neodlišená od nové
  (`PrihlaskyRocnikuSprava.cs:10-31`); hromadné schválení, fotka/znak
  a hledání podle kapitána či plachty nejsou.

## Co bych potřeboval vědět
- **Filip:** smí převzetí lodi dál rozhodovat pořadatel celého ročníku
  (server dnes ano), nebo platí závěr kapitána „jen rozhodčí"?
- **5-jachting:** je rozhodnutí protestu práce, kterou pořadatel nemá vůbec
  vidět jako úkol, nebo má vědět, že se jeho zápis mění?
- **1-ergonomie:** stav připravenosti regaty (R5) — karta, nebo pruh?
- **9-rizika:** jsou předání a rozprava bez potvrzení pro vás nevratné?

## Čeho se nedotýkám
Vizuál a rozmístění na 390 pt (2-design, 1-ergonomie), slova stavů
„požadavek/potvrzená" (4-jazyk), praxe protestů a lhůt (5-jachting),
rozhodnutí o uznání a vodě z Rámce, `window.confirm` v cílovce
(`cil.tsx:345,388,422,484` — ověřeno, že tam je; dopad na vodě je ergonomie).

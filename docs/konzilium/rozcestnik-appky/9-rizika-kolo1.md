# Bezpečnost a rizika — kolo 1

Hájím, co se nedá vzít zpátky: spuštěná procedura, která po odpočtu sama
ohlásí start, OCS, trest, zrušená nebo přidaná rozjížďka. A cesty, bez kterých
člověk uvízne. Měřítko: **chráněno je jen to, co odmítne server**; obrazovka
chybu zmenšuje, ale nezaručuje.

## A. Sledování vs. řízení

### Co je dobře

- **Server hlídá každý úkon u vody.** Procedura (spustit, odložit, odvolat)
  prochází `SmiUVodyAsync` — pořadatel téhle zastávky, rozhodčí ročníku, nebo
  zaškrtnutý pomocník (`Features/Zavody/VysledkyEndpoints.cs:489`, `:895`).
  OCS chce rozhodčího (`PredcasneStartyEndpoints.cs:60`). Uznaná regata, zamčený
  zápis a konec dne start zastaví (`ZapisSprava.cs`, `ProceduraAsync`, hned na
  začátku).
- **Nevratné úkony až na jeden mají druhý krok:** zrušení rozjížďky chce důvod
  v modálu (`zavody/[zavod]/index.tsx:924`), OCS a trest jdou přes výběr lodi,
  odložení a odvolání přes potvrzení (`components/odpocet.tsx:1104`), vzetí zpět
  podržením a druhým potvrzením (`odpocet.tsx:1597`).
- **Ukázka nic neodesílá** a žije jen v paměti (`lib/ukazka.ts:56`, `:319`):
  omyl v ukázce nemá následek na serveru a studený start ji ukončí.

### Co je špatně

- **Nález 1 — obrazovka je volnější než server, a tím porušuje bod 6 rámce.**
  `veliNekde` stačí jedna velící role kdekoliv (`lib/role.ts:48`), ale server
  pouští procedury jen na vlastní zastávce (pořadatel), nebo v celém ročníku
  (rozhodčí). Pořadatel Zahájení sezóny, který si otevře Radavu ze Sledování,
  vidí *Spustit*, *Pojede se další?*, OCS, tresty i zrušení
  (`index.tsx:367–730`, všude `veliNekde(ja)`).
- **Proč to vadí** — v lepším případě tlačítka, která odmítne server (403 uprostřed
  regaty). V horším je odmítnout nemusí: **rozhodčí ročníku má právo na každou
  zastávku**, takže co pro něj vypadá jako „jen koukám na Radavu", je pro server
  platné řízení. Appka pro tuhle obrazovku žádné „jen koukám" nemá.
- **Návrh** — nahradit `veliNekde` pro obrazovku regaty funkcí `veliTady(ja, serie,
  zavod)` se **stejnými vstupy jako server** (`SmiUVody`: pořadatel téhle
  zastávky, rozhodčí ročníku, pomocník, správce) — stejně, jak to už dělá
  `smiStavet` (`role.ts:93`). Bez téhle podmínky čtenářský pohled.

- **Nález 2 — *Spustit* je jedno klepnutí a potom už to jede samo.** Tlačítko
  (`odpocet.tsx:1512–1523`) nemá potvrzení a po doběhnutí odpočtu appka sama
  ohlásí start (`odpocet.tsx:378–386`) → rozjížďka `Probiha`. **Server nemá
  časové okno:** `ProceduraAsync` neověřuje datum regaty ani otevřené okno
  závodního dne, jen uznání, zámek, stav procedury a konec dne. Panel se veliteli
  ukáže i u rozjížďky bez času (`odpocet.tsx:416`), a tak vypadá *celý ročník
  dopředu*.
- **Proč to vadí** — rozhodčí ročníku, který si v březnu prohlíží červnovou
  regatu, má pod palcem tlačítko, které spustí skutečnou proceduru a po pěti
  minutách zapíše start. Totéž *Pojede se další?* (`odpocet.tsx`, `Ohlaseni`):
  jedno klepnutí založí rozjížďku a server to pustí „od vypsání závodu", bez
  horní meze (`VysledkyEndpoints.cs:91`).
- **Návrh** — panel startu **neměnit** (bod 5 rámce; potvrzení u *Spustit* proto
  nenavrhuji, Filip ho 29. 10. výslovně odmítl, `odpocet.tsx:367`). Ochrana patří
  **před** panel: řízení se ukáže, jen když `veliTady` **a** regata je dnes
  (otevřené okno závodního dne). **Na serveru** pak totéž jako tvrdá podmínka
  pro `Spustit` a `PridejRozjizdku` — obrazovka smí být přísnější, server tu
  dnes není přísný vůbec.

- **Nález 3 — omyl bez signálu dorazí později.** Úkony startu se drží ve frontě
  a odešlou s časem stisku (`zapsanoV`, `VysledkyEndpoints.cs:130`;
  `lib/cekajici-start.ts`). Omylem klepnuté *Spustit* bez sítě, ze kterého
  člověk odejde, se zapíše, až telefon chytí signál — se zpětným časem.
- **Proč to vadí** — omyl je vidět až na serveru, kde ho už nikdo nečeká.
- **Návrh** — žádný zásah do fronty; stačí, že se k panelu „koukal" nedostane
  (nálezy 1 a 2).

- **Nález 4 — velitelský čas se u procedury nekontroluje.** Kdo je hlavní
  startér, hlídá server jen u ručního zápisu startu
  (`ZapisSprava.cs:724–729`, `ProcNesmiPrepsatStart`), u `ProceduraAsync` ne.
  Druhý rozhodčí na břehu tedy může odložit nebo odvolat start, který drží
  hlavní. Neověřoval jsem, jestli `Procedura.ProcNejde` druhé *Spustit* nad
  běžící procedurou odmítne — **ověřit**.
- **Proč to vadí** — dva telefony v řízení téže regaty jsou přesně ten stav, který
  vznikne, když se do řízení dostane každý, kdo kouká.
- **Návrh** — k rozhodnutí pro `5-jachting` a Filipa: má být procedura jen
  věcí velitele (`Velitel`), a slave jen kouká?

- **Nález 5 — přeskočený rozcestník vede rovnou do řízení.** `kamRovnou`
  (`lib/rozcestnik.ts:155`) pošle pořadatele jedné regaty po spuštění přímo do
  řízení; Sledování mu zbude v tečkách a vede **znovu do řízení**.
  V ukázce totéž (identita `Organizator`, `kebab.tsx:205` komentář).
- **Návrh** — Sledování vždy otevře čtenářský pohled (nový parametr cesty nebo
  vlastní obrazovka čtení). Do řízení se jde jen dlaždicí *Velím regatě*, nebo
  z `kamRovnou` — tedy záměrem, ne náhodou.

## B. Tři tečky

| # | Řádek | Verdikt | Proč (riziko) |
|---|---|---|---|
| 1 | Nová verze appky | **nechat, nahoře** | jediná viditelná cesta k nativnímu balíčku; respektuje zámky obrazovek (`verze-appky.tsx`, Alert s překážkami) |
| 2 | Domů | **nechat** | jediná cesta zpět z cíle bez řady gest (`nabidka.ts:23`) |
| 3 | Sledování | **nechat** | podlaha pro ty, kdo rozcestník nevidí; **musí vést do čtení, ne do řízení** (nález 5) |
| 4 | Moje lodě a posádka | nechat | bez rizika |
| 5 | Mám kód | **sloučit** do *Účet a nastavení* pro přihlášeného | nepřihlášený má tlačítko *Přihlásit*; přihlášený ho potřebuje ke **změně účtu** (předání telefonu u mola) — cesta nesmí zmizet, jen se přestěhovat |
| 6 | Klíč k lodi | přestěhovat do *Moje lodě a posádka* | bez rizika |
| 7 | Záznam trasy | **nechat** | cesta k **vypnutí** sdílení polohy; soukromí a baterie, nesmí být o tři obrazovky hlouběji |
| 8 | Účet a nastavení | nechat | sem jde 5, 10, 11, 12 |
| 9 | Ukázkový režim / Ukončit ukázku | zapnutí **přestěhovat** do Účtu; **Ukončit ukázku nechat v tečkách, dokud běží** | jinak zbývá jen studený start; zapomenutá ukázka v den regaty znamená, že skutečný start nikam neodejde |
| 10 | Ukázka pro závodníka | sloučit s 9, do Účtu | bez rizika |
| 11 | web | přestěhovat do Účtu | bez rizika |
| 12 | řádek s verzí | sloučit do popisu řádku 8 | duplicitní cesta na Účet |
| 13 | Zavřít | nechat | klepnutí vedle nemá popisek pro čtečku (`kebab.tsx:158`); Zavřít je jediný pojmenovaný terč |

Mimo jednotlivé řádky:

1. **Přepínač ukázky nehlídá zámky obrazovek.** Zapnutí i vypnutí ukázky
   (`kebab.tsx:224–245`) a *Ukázka pro závodníka* (`kebab.tsx:259–264`) zavolá
   `dismissAll` a `replace` bez dotazu na `lib/restart.ts`. Klepnutí uprostřed
   cíle nebo odpočtu zahodí stav, který žije jen v paměti — tutéž ztrátu, před
   kterou aktualizace varuje. Nejtvrdší nález v tečkách; řešení je táž kontrola
   překážek, kterou už má `nabidniAktualizaci`.
2. **V tečkách nesmí být nevratný úkon bez druhého kroku.** Dnes je tu jediný
   takový: přepnutí světa (ukázka ↔ server). Přesun do Účtu ho od palce vzdálí.
3. **Ukončení ukázky potřebuje dvě cesty**, ne nula: v tečkách a v proužku
   *UKÁZKA*. Zeštíhlení nesmí sebrat obě.
4. **Nabídka neříká, v jakém režimu je obrazovka.** Kdo je v řízení, neví z teček,
   jak se dostat „jen koukat". Až bude čtení oddělené, patří sem (nebo do
   hlavičky velitele) řádek *Jen sledovat* — dojem, k posouzení `3-ux`.
5. **`nabidka(_ja)` ignoruje roli schválně a je to v pořádku** — co rozlišuje role,
   patří na rozcestník. Riziko nevidím v počtu řádků, ale v tom, kam vedou.

## Co bych potřeboval vědět

- **Filip:** má server odmítnout *Spustit* a *Pojede se další?* mimo den regaty
  (okno závodního dne)? Bez toho je každá ochrana v appce jen přání.
- **Filip / `5-jachting`:** smí proceduru odložit nebo odvolat jiný rozhodčí než
  hlavní startér (nález 4)? A kouká rozhodčí ročníku na cizí zastávku v den
  regaty, nebo ji občas taky řídí (třeba za nemocného kolegu)?
- **`3-ux`:** jak se člověk z čtenářského pohledu záměrně přepne do řízení,
  aniž by to šlo omylem — dlaždicí, nebo tlačítkem na regatě?
- **`1-ergonomie`:** nepřidá oddělení čtení klepnutí veliteli v den regaty?
  `kamRovnou` ho do řízení posílá dál přímo; jinak to musí jít jedním klepnutím.

## Čeho se nedotýkám

- Panelu startu, odpočtu, cíle s dojezdy ani stavitele trati — **jak** vypadají
  a jak se ovládají (bod 5 rámce, `AGENTS.md` pravidlo 7). Všechny návrhy výš
  mění jen **komu a kdy** se řízení ukáže, a podmínky na serveru.
- Názvů položek a dlaždic (`4-jazyk`), délky nabídky v bodech (`1-ergonomie`).
- Fronty úkonů bez signálu (`cekajici-start.ts`) — chování je správné, chyba je
  v tom, kdo se k ní dostane.

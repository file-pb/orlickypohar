# Pokrytí scénářů rozhodčího — APPKA (5. 12. 2026)

Oponentní inventura: všechny obrazovky a úkony, které má v appce (`app/`)
rozhodčí, pomocník u startu a cíle a správce v roli rozhodčího. Úkony jsou
mapované na scénáře R1–R14 v `docs/konzilium/rozhodci/navrh/SCENARE.md`.
Cesty jsou relativní k `app/src/`, pokud není uvedeno jinak. Fakt má
soubor:řádek, dojem je označený jako **dojem**.

Legenda sloupců: **Potvrzení** = jestli úkon chce druhý krok, a jakým
způsobem (Modal / Alert / v obrazovce / ne). **Offline** = *fronta* (podrží
se a odešle se později), *lokálně + opakuje* (cíl: rozepsaný zápis
v telefonu, opakované odesílání), *ne* (jde přímo na server, bez signálu
selže s hláškou). Navigace bez zápisu má „—".

Kdo vůbec ovládání vidí: `veliNekde` = role `Rozhodci`, `Organizator` nebo
`Spravce` **kdekoliv** (`lib/role.ts:38,48-51`). Zaškrtnutý pomocník
(`kdePomaha`) se dostane jen ke stavbě (`lib/role.ts:116,181`).

---

## 1. Mapa obrazovka → úkony → R#

### O1 Rozcestník — `app/index.tsx`, `lib/rozcestnik.ts`

| # | Úkon (doslova) | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U1 | „Velím regatě“ | `lib/rozcestnik.ts:66` | — | — | R9 (oddíl Navigace) |
| U2 | „Stavím trať“ (i pomocník) | `lib/rozcestnik.ts:85` | — | — | **NEPOKRYTO** |

### O2 Panel velitele (regata) — `app/serie/[slug]/zavody/[zavod]/index.tsx` + `components/odpocet.tsx`

| # | Úkon (doslova) | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U3 | „Ohlásit rozjížďku“ | `odpocet.tsx:624`, obsluha `index.tsx:411-425` | ne | **ne**, schválně (`api.ts:961-973`) | R9 |
| U4 | „Zapsat čas startu“ → kolečko → „Zapsat“ / „Zrušit“ | `odpocet.tsx:1425,1484,1458`; `index.tsx:391-405` | Modal s volbou času | **ne** | R8 (jen zčásti: R8 popisuje rozpravu na webu) |
| U5 | „Spustit startovní proceduru“ | `odpocet.tsx:1519`; `index.tsx:274-319` | ne | fronta (`lib/cekajici-start.ts`, pokus po 10 s) | R9 |
| U6 | ohlášení startu (bez klepnutí, při nule) | `odpocet.tsx:366-374`; `index.tsx:376-385` | — | opakuje každý tik, jen v paměti | R9 |
| U7 | „Odložit start“ → „Odložit na HH:MM“ / „Odložit bez času“ / „Zpátky“, zkratky „+15 min“, „+30 min“, „+1 hod“ | `odpocet.tsx:1067,1118,1143,1165-1171` | Modal | odklad fronta; **nový čas ne** (`odpocet.tsx:1032-1033` → `index.tsx:391`) | R9 |
| U8 | „Všeobecné odvolání“ → „Provést“ / „Zpátky“ | `odpocet.tsx:1075,1171`; text `lib/start.ts:530-543` | Modal | fronta | R9 |
| U9 | „Opakovač dolů“ (+ okno „Zatím visí“) | `odpocet.tsx:1268,1291-1325,1319` | ne (okno jen informuje) | fronta | R9 |
| U10 | „OCS“ → výběr lodi (klepnutí = zápis) | `odpocet.tsx:1070`; `index.tsx:805,844`, `index.tsx:545-575` | výběr lodi je druhý krok, jinak ne | **ne** | R9 |
| U11 | čip „OCS · předčasný start“ = odčinila | `odpocet.tsx:1635-1656`; `index.tsx:599-612` | ne | **ne** | R9 (scénář odčinění nejmenuje) |
| U12 | „360°“ → výběr lodi | `odpocet.tsx:538-541`; `index.tsx:552` | jen výběr lodi | **ne** | R9 |
| U13 | „720°“ → výběr lodi | `odpocet.tsx:545-548`; `index.tsx:552` | jen výběr lodi | **ne** | R9 |
| U14 | čip trestu „…° · čas“ = vykonáno | `odpocet.tsx:1661-1687`; `index.tsx:261-269` | ne | **ne** | R9 (vykonání scénář nejmenuje) |
| U15 | „Zrušit rozjížďku“ → důvod (4 dlaždice) | `odpocet.tsx:1078`; `index.tsx:936,975-996`; důvody `lib/start.ts:522-527` | jen výběr důvodu, klepnutí = zrušení | **ne** | R9 |
| U16 | „Cíl — zapisovat dojezdy“ | `odpocet.tsx:487-495` | — | — | R10 |
| U17 | „Trať — změna úseku, značka chybí“ | `odpocet.tsx:501-509` | — | — | R9 |
| U18 | „Jedeme do přístavu“ → plachta, 5 důvodů, přepínač „Regata tím končí — zítra se nejede“, „Zpět“ | `odpocet.tsx:668`; `index.tsx:1042,1059-1083,1094-1124,1127`; důvody `lib/konec-dne.ts:26-41` | výběr důvodu v plachtě = odeslání | fronta (`lib/konec-dne-fronta.ts`) | R10 |
| U19 | „Vrátit — omylem“ | `odpocet.tsx:772`, Alert `odpocet.tsx:719-736` | Alert „Vrátit konec dne?“ | **ne**, schválně (`api.ts:1009-1012`) | R10 |
| U20 | „Povolit ‚Nerušit‘ na dobu procedury…“ | `odpocet.tsx:457-465` | — (systémové nastavení) | — | **NEPOKRYTO** |
| U21 | pilulka „velíš ty / velí X“ → „Převzít“ / „Zpátky“ | `index.tsx:1345-1386,1403-1480` | Modal | **ne** | **NEPOKRYTO** |

Mimo tabulku: obnova stažením (`index.tsx:624`), samočinná obnova po 30 s
(`index.tsx:250-259`), počet lodí s polohou (`index.tsx:206-234`).

### O3 Trať za jízdy — `app/serie/[slug]/zavody/[zavod]/trat.tsx`

| # | Úkon | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U22 | „Změna úseku“ (vlajka C · ZPJ 33) → kurz, „beze změny / delší / kratší“ → „Vyhlásit“ / „Zrušit“ | `trat.tsx:252-262,336-390,418,446` | Modal | **ne** | R9 |
| U23 | „Značka chybí“ (vlajka M · ZPJ 34) → poznámka → „Vyhlásit“ | `trat.tsx:264-274,393-407` | Modal | **ne** | R9 |
| U24 | „Odvolat“ u vyhlášeného úkonu | `trat.tsx:219-231` | ne | **ne** | R9 |

### O4 Cíl — `app/serie/[slug]/zavody/[zavod]/cil.tsx`

| # | Úkon | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U25 | klepnutí na dlaždici lodi = dojezd | `cil.tsx:425-450` | ne | lokálně + opakuje (`cil.tsx:266-341`) | R10 |
| U26 | „Vrátit“ (poslední klepnutí) | `cil.tsx:398-402` | ne | lokálně + opakuje | R10 |
| U27 | šipky „posunout výš / níž“ | `cil.tsx:515-528,873-898` | ne | lokálně + opakuje | R10 |
| U28 | „rozdělit“ shodu | `cil.tsx:495-501` | ne | lokálně + opakuje | R10 |
| U29 | „Beru“ návrh trasování | `cil.tsx:551-558` | ne | lokálně + opakuje | R10 (trasování scénář nejmenuje) |
| U30 | „Ne“ návrh trasování | `cil.tsx:562-569` | ne | jen v paměti | R10 |
| U31 | jméno → okno: „Vzít čas z trasování (…)“, „Dojela shodně s předchozí“ / „Zrušit shodu s předchozí“, „Smazat místo“, „Zpátky“ | `cil.tsx:686-738` | okno je výběr; „Smazat místo“ bez dalšího potvrzení | lokálně + opakuje | R10 |
| U32 | „Ukončit rozjížďku“ → „Ukončit“ / „Zpátky“ | `cil.tsx:586-593,743-819`; provedení `cil.tsx:623-630` | Modal | **ne** | R10 |
| U33 | „‹ Zpět na panel“ / nadpis jako zpět | `cil.tsx:133-137,369-378` | — | — | R10 |

### O5 Stavba a přijetí trati — `app/serie/[slug]/zavody/[zavod]/stavba.tsx`, `components/detail-znacky.tsx`, `components/prijeti-trati.tsx`

Rozhodčí ročníku sem smí (`lib/role.ts:109-115`) a smí víc než pomocník
(`lib/role.ts:120-152`).

| # | Úkon | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U34 | „Pípnout …“ | `stavba.tsx:985` | ne | fronta (`lib/stavba/fronta.ts`) | **NEPOKRYTO** |
| U35 | „Vybrat … z mapy“ | `stavba.tsx:1013` | ne | fronta | **NEPOKRYTO** |
| U36 | „Postavit prvek“ | `stavba.tsx:765-773` | ne | fronta | **NEPOKRYTO** |
| U37 | „Zahodit rozdělaný prvek“ | `stavba.tsx:723-724,750-751,775-776` | ne | lokálně | **NEPOKRYTO** |
| U38 | „Zkusit znovu“ / „Zahodit ‚…‘“ (dvojklep „Klepni ještě jednou — měření zmizí“) | `stavba.tsx:591-596,605` | v obrazovce (dvojklep) | fronta | **NEPOKRYTO** |
| U39 | „↑↓ Změnit pořadí“ / „Hotovo, pořadí sedí“ | `stavba.tsx:798-810,317-318` | ne | fronta | **NEPOKRYTO** |
| U40 | „Sebrat z vody“ | `detail-znacky.tsx:400-411` | ne | fronta | **NEPOKRYTO** |
| U41 | „Barva“ / „Tvar“ značení | `detail-znacky.tsx:425-482` | ne | fronta | **NEPOKRYTO** |
| U42 | „Projet znovu — přidá se na konec trati“ | `detail-znacky.tsx:544-575` | ne | fronta | **NEPOKRYTO** |
| U43 | „Pípni sem místo …“ / „Přesunout … z mapy“ | `detail-znacky.tsx:234-270,664` | ne | fronta | **NEPOKRYTO** |
| U44 | „Smazat prvek z trati“ → „Ano, smaž“ / „Nechat“ | `detail-znacky.tsx:596-629` | v obrazovce | fronta | **NEPOKRYTO** |
| U45 | „Hlásit hotovo“ / „Opraveno, hlásit hotovo“ | `prijeti-trati.tsx:217-218` | ne | **ne** (`stavba.tsx:281-282`) | R5 (je to úkon stavitele) |
| U46 | „Přijmout trať“ | `prijeti-trati.tsx:207` | **ne** | **ne** | R5 |
| U47 | „Vrátit…“ → důvod (4) → „Vrátit staviteli“ / „Zpět“ | `prijeti-trati.tsx:125-166,204`; důvody `lib/stavba/prijeti.ts:66-71` | dvoukrok v obrazovce | **ne** | R5 |
| U48 | „Odemknout na přestavbu…“ → „Ano, odemkni“ / „Nechat zamčené“ | `prijeti-trati.tsx:109-118`; `stavba.tsx:266-279` | v obrazovce | **ne** | **NEPOKRYTO** |
| U49 | „Ke startu N. rozjížďky ›“ | `prijeti-trati.tsx:96-98` | — | — | R5 |

### O6 Ročník / výběr regaty — `app/rocniky.tsx`, `app/serie/[slug]/index.tsx`, `app/serie/[slug]/stavba.tsx`

Jen navigace (`serie/[slug]/index.tsx:47`, `serie/[slug]/stavba.tsx:54`,
`rocniky.tsx:102`). Žádný úkon rozhodčího; mezi úkony se nepočítá.

### O7 Účet — `app/ucet.tsx`, `components/zvuk-nastaveni.tsx`

| # | Úkon | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U50 | „Hlásí“ / „Troubí“ (Zvuk na startu) | `zvuk-nastaveni.tsx:38-48`; `ucet.tsx:150` | ne | lokálně | **NEPOKRYTO** |
| U51 | „Přihlásit se kódem z webu“ / „Přihlásit znovu“ | `ucet.tsx:92`; `kebab.tsx:117` | — | **ne** (potřebuje web + síť) | **NEPOKRYTO** |

### O8 Kebab — `components/kebab.tsx`

| # | Úkon | Soubor:řádek | Potvrzení | Offline | R# |
|---|---|---|---|---|---|
| U52 | „Ukázkový režim“ / „Ukončit ukázku“ | `kebab.tsx:216` | ne | lokálně | **NEPOKRYTO** |

---

## 2. NEPOKRYTÉ úkony a mezery podle témat, s návrhem scénáře

### A. Procedura, vlajky, velení
- **Převzetí velení** (U21): přímo bez fronty; telefon, který o velení
  přišel, se to dozví „až se zeptá serveru“ (`index.tsx:1415-1416`).
- **Příprava telefonu** (U20, U50, U52): Nerušit, hlas/klakson, ukázka.
- **Chybí v appce úplně:** zkrácení dráhy, vlajka S (web má
  `web/lib/trat.ts:419`, `web/app/sprava/[serie]/boje/[zavod]/akce.ts:542`),
  vlajky Y a V (`docs/OPONENTURA-ROZHODCI.md:2686-2713`), rozlišení N / N nad
  H / N nad A při zrušení (jen čtyři důvody, `lib/start.ts:522-527`).
- **Návrh R15 — Velení přechází uprostřed procedury.** Hlavní startér má
  na startovním člunu 9 % baterie a do startu zbývá 3 minuty, druhý rozhodčí
  na cílovém člunu si velení bere. Kdo teď troubí, co slyší posádky, jak se
  to dozví první telefon a co když druhý nemá signál.
- **Návrh R16 — Ráno na molu: připravit telefon.** Půl hodiny před
  vyplutím: Nerušit, český hlas, klakson, platné přihlášení, zkouška
  v ukázce. Na vodě už se nic z toho nedá spravit.

### B. Odklady a zrušení
- **Odklad s novým časem není atomický:** odklad jde do fronty
  (`index.tsx:274-279`, odešle se až v efektu `283-319`), čas jde hned přímo
  (`odpocet.tsx:1032-1033` → `index.tsx:391-395`). Komentář říká „nejdřív
  odklad, pak čas, protože odklad ten starý čas maže“ (`odpocet.tsx:1028-1031`),
  jenže pořadí doručení to nezaručuje. **Dojem:** čas může dorazit dřív než
  odklad a odklad ho pak smaže. Je to potřeba ověřit na serveru.
- **Zrušení rozjížďky** (U15): klepnutí na důvod rovnou zruší, druhé
  potvrzení není (`index.tsx:978`), fronta také ne. Přitom je to „jediná
  nevratná věc“ (`odpocet.tsx:1711`).
- **Návrh R17 — Vítr padá za kopcem bez signálu.** Procedura běží, vítr
  zhasne, rozhodčí odloží, za 20 minut zruší a pak vyhlásí konec dne, a to
  všechno bez signálu. Co z toho se podrží, co spadne s hláškou a co uvidí
  posádky.

### C. Zkrácení a změna trati, stavba
- Zkrácení dráhy (S) v appce není. „Kratší“ v okně změny úseku je ZPJ 33,
  ne 32.1 (`trat.tsx:363-368`).
- Stavba a kontrola trati rozhodčím (U2, U34–U44) a **odemknutí na
  přestavbu** (U48) nemají scénář. R5 zná jen přijetí.
- **Přijmout trať** (U46) proběhne bez potvrzení a zamkne a zveřejní trať
  (`prijeti-trati.tsx:207`). Je to tatáž výhrada jako na webu v R5.
- **Návrh R18 — Zkrátit u návětrné bóje.** Druhé kolo, vítr slábne,
  rozhodčí stojí s člunem u bóje a jednou rukou drží vlajku S. Appka mu to
  dnes neumožní, musel by na web.
- **Návrh R19 — Ráno na vodě: trať z člunu.** Stavitel pípá, rozhodčí na
  vedlejším člunu kontroluje, vrací („Návětrná je moc blízko“) a přijme.
  Mezi rozjížďkami se stočí vítr, rozhodčí trať odemkne, bóji přesune
  a přijme znovu. To všechno ve chvíli, kdy pole čeká na vodě.

### D. Tresty a OCS
- **Omylem zapsaný trest nejde smazat:** `api.ts` nemá DELETE trestu
  (`api.ts:354-371,437-450`). „Vykonáno“ je jedno klepnutí bez potvrzení
  a bez možnosti vzít zpět (`odpocet.tsx:1661-1672`).
- **Tresty nejsou ve frontě, ačkoliv to komentář slibuje:** „na vodě se
  trest uloží hned, odeslat se dá až v signálu“ (`api.ts:347-349`). Ve
  skutečnosti jde volání přímo a při chybě se zobrazí hláška
  (`index.tsx:552,566-571`). Totéž platí pro OCS a odčinění.
- OCS v okně říká „Opravit se to dá v zápisu výsledků“ (`index.tsx:809`),
  jenže kódy se v appce zapsat nedají (viz E).
- **Návrh R20 — Trest omylem jiné lodi.** Dvě Luny vedle sebe, rozhodčí
  klepne 720° na špatnou a posádka křičí přes vodu. Jak to vrátí, než pole
  dopluje k bóji, a co z toho uvidí večer protestní komise.

### E. Cíl a dojezdy
- **Pomocník u cíle se do cíle nedostane:** tlačítko cíle dostane jen ten,
  kdo projde `veliNekde` (`index.tsx:702-706`). `VELI` pomocníka nezná
  (`role.ts:38`) a rozcestník mu nabídne jen stavbu (`rozcestnik.ts:63,81-98`).
  R10 přitom počítá s tím, že zapisuje „rozhodčí nebo zaškrtnutý pomocník“.
- **Kódy výsledku** (DNS, RET, DSQ…) se v cíli zapsat nedají. Appka umí
  jen pořadí a automatické DNF (`lib/cil.ts:352,360-366`). Kódy jsou jen na
  webu (`web/lib/kody.ts:23`).
- Znovu pustit časomíru umí jen web (`web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/cil/cil.tsx:484`).
- Ukončení rozjížďky (U32) jde bez fronty.
- **Návrh R21 — Pomocník sám na cílovém člunu.** Rozhodčí startuje na
  startovním člunu další skupinu a pomocník v cíli zapisuje dojezdy. Jedna
  loď odstoupí (RET) a dvě dojedou spolu. Pomocník má appku, ale cíl
  v ní nenajde.

### F. Konec dne
- Pokrytý dobře: fronta, Alert při vrácení, přepínač konce regaty. Konec
  dne, který dal pořadatel z břehu, uvidí velitel nejpozději za 30 s, push
  ani zvuk nepřijde (`index.tsx:93-100,250-259`).

### G. Komunikace s loděmi a týmem
- Rozhodčímu nechodí žádný push. Upozornění jsou jen veřejná, bez účtu
  (`lib/upozorneni.ts:8-12`). Nedozví se tedy, že „trať čeká na přijetí“,
  že „velení převzal X“ ani že „konec dne dal pořadatel“.
- Posádkám jdou jen pokyny komise, C a M (`app/zavodnik.tsx:242-262`).
  Nedá se poslat volná zpráva a nedá se přijmout hlášení protestu v cíli.
- **Návrh R22 — Loď v cíli hlásí protest.** Posádka v cíli volá „protest“
  na člun rozhodčího. Ten si to musí poznamenat k lodi a k času, aby to
  večer věděl (R11), a dnes nemá kam.

### H. Offline a přihlášení
- Bez fronty je 19 zápisových úkonů a jeden zčásti (oddíl 4). Platnost
  přihlášení se na vodě neobnoví: obnovuje se „kódem z webu“ (U51) a každý
  zápis bez přihlášení vyhodí `neprihlasen` (`api.ts:241,272,316,…`).
- **Návrh R23 — Celá rozjížďka za kopcem.** Start, OCS, dva tresty,
  vlajka C a ukončení, a to vše bez signálu, nebo s relací, která v poledne
  vypršela. Co rozhodčí uvidí jako „neodesláno“, co se ztratí a co musí
  zapsat znovu na břehu.

---

## 3. Rozpory mezi scénářem a appkou

| # | Scénář říká | Appka | Doklad |
|---|---|---|---|
| 1 | R9: appka umí „zkrácení trati“ | neumí. `api.ts` nemá `/zkraceni` a v appce je jen ZPJ 33 „kratší“ | `trat.tsx:363-368`; web `web/lib/trat.ts:419` |
| 2 | R9: „Tresty a úkony za jízdy jsou jen v appce; web pro ně UI nemá“ | platí jen o trestech. C/M a procedura jsou i na webu | `web/lib/ukony.ts`, `web/app/sprava/[serie]/boje/[zavod]/akce.ts`; procedura `web/…/[cislo]/cil/cil.tsx:604-706` |
| 3 | R10: dojezdy zapisuje „rozhodčí nebo zaškrtnutý pomocník“ | pomocník nemá cestu do cíle | `index.tsx:702-706`, `role.ts:38`, `rozcestnik.ts:63` |
| 4 | R10: `window.confirm` v `cil.tsx:345,388,422,484` | to je **webový** soubor. Appka má Modal jen u Ukončit (`cil.tsx:743-819`), „Smazat místo“ a „Vrátit“ jsou bez potvrzení | `cil.tsx:398-402,725-729` |
| 5 | (appka sama se sebou) | dialog „Časomíra se zastaví. Dojezdy a kódy jde dál dopisovat.“ a komentář „DNF se nezapíše — nepravda“, ale ukončení zapíše zbylým lodím DNF, a kódy se v appce dopisovat nedají | `cil.tsx:765-770` × `cil.tsx:624`, `lib/cil.ts:352,365`, `api.ts:788-789` |
| 6 | (komentář × kód) | trest „uloží se hned, odeslat se dá až v signálu“, ve skutečnosti bez fronty | `api.ts:347-349` × `index.tsx:552,566-571` |
| 7 | (komentář × kód) | odklad a čas „v daném pořadí“, ale odklad jde frontou a čas přímo | `odpocet.tsx:1028-1033` × `index.tsx:274-319,391-395` |
| 8 | Role na celý ročník (Kdo to je) | ovládání velitele se ukáže každému, kdo velí **kdekoliv**. Rozhodčí ročníku A je vidí i na regatě ročníku B a server odmítne až po klepnutí | `index.tsx:370,376,391,411,695-711`, `role.ts:48-51` |
| 9 | R8: rozprava je na webu (Živé polohy) | appka zapisuje čas rozpravy sama („Tohle je v datech rozprava“), otevřít den ale neumí | `odpocet.tsx:1401-1430` |

**Jen na webu, ačkoliv by na vodě patřily i do appky:** zkrácení dráhy
a jeho zrušení (`web/lib/trat.ts:419-428`), kódy výsledku v cíli
(`web/lib/kody.ts:23`), znovu pustit časomíru (`web/…/cil.tsx:484`),
rozprava a otevření dne a „Co je vidět“ (SCENARE R8).

**Jen v appce, ačkoliv by měly být vidět i na webu:** otáčkové tresty
a jejich vykonání (web je nezobrazuje, `web/lib/kody.ts:33` je jen
poznámka). Bez nich nemá večerní protest (R11) z čeho vycházet. Hlas,
klakson a odpočet patří do appky záměrně.

**Dojem:** z oddílu „Rozhodčí v appce — souhrnně“ vyplývá, že R2–R4, R6,
R7 a R11–R14 v appce nemají ani jeden úkon. Fronta lodí, telefonát kapitána,
klubovna a uznání jsou dnes jen na webu v mobilu. Appka to nikde neříká
a rozhodčí to může hledat v kebabu.

---

## 4. Počty

| Ukazatel | Počet |
|---|---|
| Obrazovek s úkonem rozhodčího | **7** (O1–O5, O7, O8), O6 je jen navigace. K tomu 9 modálních oken panelu velitele. |
| Úkonů celkem (U1–U52) | **52** |
| Pokryto scénářem | **34**, z toho 8 jen zčásti (U4, U11, U14, U24, U29, U45 a dvě navigační) |
| Nepokryto | **18** (U2, U20, U21, U34–U44, U48, U50–U52) |
| Zápisové úkony bez offline fronty | **19** (U3, U4, U10–U15, U19, U21–U24, U32, U45–U48, U51) **+ 1 zčásti** (U7: odklad frontou, nový čas ne) |
| Chybějící úkony, které by na vodě být měly (mimo 52) | zkrácení S, kódy v cíli, smazání trestu, vstup pomocníka do cíle, Y/V, poznámka o protestu |

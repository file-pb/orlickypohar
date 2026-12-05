# Rozhodčí — pokrytí scénářů API (5. 12. 2026)

Oponentní inventura: **každý endpoint, který smí volat rozhodčí ročníku**
(`Role.Rozhodci` v ročníku; správce ho pokrývá, `Identita/Prava.cs:82`),
namapovaný na scénáře R1–R14 z `docs/konzilium/rozhodci/navrh/SCENARE.md`.

- Cesty v tabulce jsou relativní k `src/OrlickyPohar.Api/Features/`;
  řádek je řádek `Map…` (a kde se právo kontroluje jinde, řádek kontroly).
- Prefix `…` = `/sprava/serie/{serie}`; `…/z/{zavod}` = `…/zastavky/{zavod}`;
  `…/v/{zavod}` = `…/vysledky/{zavod}`; `…/r/{c}` = `…/rozjizdky/{c}`.
- Vynechány veřejné GETy bez role a úkony kapitána pod `/ja/…`
  (ty rozhodčí smí jen jako kapitán své lodi, ne jako rozhodčí).
- „Pom.“ = zaškrtnutý pomocník u startu a cíle (`Zavody/PomocniciEndpoints.cs:41`).
  „Poř.“ = organizátor té regaty; „Poř.R“ = organizátor celého ročníku.
- Dopad: **N** = nevratné (maže, nebo nejde vzít zpět), **V** = veřejný dopad
  (web, tabule, push), **P** = odchází push (`Upozorneni.Zarad`).

Pravidlo, které všechno řídí: rozhodčí **není stupeň** — editor ani
organizátor ho neobsahují a rozhodčí neobsahuje organizátora
(`Identita/Prava.cs:80-88`). Proto rozhodčí nesmí nic, co je vázané jen
na `Role.Organizator` (seznam v oddílu 1b).

---

## 1. Tabulka úkonů rozhodčího (105)

### Kalendář, ročník, pořadatelé

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 1 | GET `…/zastavky` | `Zavody/KalendarEndpoints.cs:33` (kontrola :260) | Vypíše kalendář ročníku i s tím, co kdo smí. | Poř. kterékoliv regaty (čte) | — | R1 |
| 2 | POST `…/zastavky` | `Zavody/KalendarEndpoints.cs:40` (:111) | Založí regatu (plánovaná, nepublikovaná). | jen správce | — | R1 |
| 3 | PUT `…/z/{zavod}` | `Zavody/KalendarEndpoints.cs:47` (:133) | Uloží termín, údaje, bodování (škrty, koeficient, posun), přepínače *Pořadatel zapisuje* / *Pořadatel uznává*, uzávěrku, první vyzývací znamení, délku procedury (`Zavody/KalendarSprava.cs:122-144`). | jen správce | V, **P** při posunu termínu (`KalendarSprava.cs:455`); po uznání bodování zamčeno (`:432`) | R1, R14 |
| 4 | PUT `…/z/{zavod}/vypsani` | `Zavody/KalendarEndpoints.cs:59` (:151-153) | Uloží kolonky vypsání (místo, dráha, poslední start, uzávěrka, startovné, 1. vyzývací znamení, délka procedury; `KalendarSprava.cs:113-120`). | Poř. | V (po vypsání) | **NEPOKRYTO** |
| 5 | POST `…/z/{zavod}/stav` | `Zavody/KalendarEndpoints.cs:68` (:172-173) | Posune regatu: plánovaná ↔ termín platí, stáhne vypsanou zpět na termín, zruší (`Zavody/Kalendar.cs:42-46`). Vypsat a odjet smí jen pořadatel. | Poř. (vypsat/odjet) | V; zrušení **bez push** | R1 |
| 6 | GET `…` | `Serial/SerieSpravaEndpoints.cs:39` | Vrátí ročník a jestli je venku. | Poř. kterékoliv regaty | — | R1 |
| 7 | GET `…/poradatele/{p}` | `Poradatele/PoradateleEndpoints.cs:25` | Medailonek pořadatele (klubu). | Poř. v ročníku | — | **NEPOKRYTO** |
| 8 | PUT `…/poradatele/{p}` | `Poradatele/PoradateleEndpoints.cs:32` (:139) | Uloží medailonek; přejmenování přepíše jméno na všech regatách všech ročníků. | Poř. jeho regaty | V | **NEPOKRYTO** |
| 9 | PUT `…/poradatele/{p}/obrazek` | `Poradatele/PoradateleEndpoints.cs:41` | Nahraje obrázek pořadatele (autor + souhlas povinné). | Poř. jeho regaty | V | **NEPOKRYTO** |
| 10 | DELETE `…/poradatele/{p}/obrazek` | `Poradatele/PoradateleEndpoints.cs:50` | Odebere obrázek a smaže soubory. | Poř. jeho regaty | N, V | **NEPOKRYTO** |

### Oprávnění

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 11 | GET `…/opravneni` | `Sprava/OpravneniEndpoints.cs:39` (:173) | Vypíše oprávnění ročníku a regat; účty dostane jen správce. | správce | — | R1 |
| 12 | POST `…/opravneni` | `Sprava/OpravneniEndpoints.cs:47` (:222-225) | Udělí roli podle e-mailu — rozhodčí jen pořadatele a editora **jedné regaty** (`Sprava/Udeleni.cs:45-46`). | správce (vše) | — | R1 |
| 13 | DELETE `…/opravneni/{id}` | `Sprava/OpravneniEndpoints.cs:58` (:276-284) | Odebere oprávnění, které smí udělit. | správce | — | **NEPOKRYTO** |

### Lodě v ročníku

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 14 | GET `…/prihlasky` | `Serial/PrihlaskyRocnikuEndpoints.cs:27` (:62) | Přihlášky ročníku s frontami k vyřízení a čekajícím převzetím. | Poř.R | — | R2, R4 |
| 15 | PUT `…/prihlasky/{p}/stav` | `Serial/PrihlaskyRocnikuEndpoints.cs:35` | Schválí (s kategorií), vrátí, odmítne, deaktivuje, aktivuje loď; deaktivace přepočítá body ostatním i za odjeté regaty. | Poř.R (ne přes rozhodnutí rozhodčího) | V (pořadí poháru) | R2 |
| 16 | DELETE `…/prihlasky/{p}` | `Serial/PrihlaskyRocnikuEndpoints.cs:44` | Vyndá loď bez výsledků z ročníku i s jejími přihláškami na regaty. | Poř.R | **N** | R2 |
| 17 | POST `…/prihlasky/{p}/prevzeti` | `Serial/PrevzetiLodi.cs:64` (:158) | Přijme/zamítne převzetí lodi: žadatel se stane majitelem (`PrevzetiLodi.cs:198`). | Poř.R | jedno volání, bez potvrzovacího parametru | R3 |
| 18 | POST `…/lode/{lod}/kod` | `Lode/KodyEndpoints.cs:95` (:190-192) | Vystaví připojovací kód k lodi ročníku, která ještě nemá kapitána. | Poř.R | — | **NEPOKRYTO** |

### Přihlášky na regatu

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 19 | GET `…/z/{zavod}/lode` | `Zavody/PrihlaskyEndpoints.cs:30` (:102) | Lodě ročníku a jejich stav na regatě. | Poř. | — | R6, R7 |
| 20 | POST `…/z/{zavod}/lode` | `Zavody/PrihlaskyEndpoints.cs:35` (:160-166) | Přihlásí loď z ročníku nebo **novou** (stane se účastníkem ročníku). | Poř. do rozpravy | V | R6, R7 |
| 21 | DELETE `…/z/{zavod}/lode/{p}` | `Zavody/PrihlaskyEndpoints.cs:49` | Smaže nesmyslnou přihlášku i s lodí a osobami vzniklými jen kvůli ní. | Poř. do rozpravy | **N** | **NEPOKRYTO** |
| 22 | POST `…/z/{zavod}/lode/{p}/stav` | `Zavody/PrihlaskyEndpoints.cs:56` (:145-150) | Zapsat, potvrdit (prezence), vrátit, odmítnout, odhlásit, nedostavila se, **vyloučit** (jen rozhodčí, `Zavody/Prihlasky.cs:123`). | Poř. do rozpravy, ne přes rozhodnutí rozhodčího | V | R6, R7 |

### Pomocníci

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 23 | GET `…/z/{zavod}/pomocnici` | `Zavody/PomocniciEndpoints.cs:30` | Pořadatelé ročníku a kdo z nich pomáhá u startu a cíle. | Poř. (čte) | — | R5 |
| 24 | PUT `…/z/{zavod}/pomocnici/{u}` | `Zavody/PomocniciEndpoints.cs:41` (:80) | Zaškrtne/odškrtne pomocníka — jen někoho, kdo už je pořadatelem některé regaty ročníku (`Zavody/Pomocnik.cs:211-214`). | nikdo | — | R5 |

### Směrnice, vývěska

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 25 | GET `…/z/{zavod}/smernice` | `Smernice/SmerniceEndpoints.cs:30` | Vyvěšené verze směrnice. | Poř. | — | R5 |
| 26 | POST `…/z/{zavod}/smernice` | `Smernice/SmerniceEndpoints.cs:35` | Vyvěsí novou verzi PDF. | Poř. | V, bez push | R5 (jen kontrola) |
| 27 | POST `…/z/{zavod}/smernice/{v}/stazeni` | `Smernice/SmerniceEndpoints.cs:43` | Stáhne verzi z vývěsky, smaže soubor; důvod povinný. | Poř. | **N**, V | **NEPOKRYTO** |
| 28 | GET `…/z/{zavod}/zpravy` | `Zpravy/ZpravyEndpoints.cs:23` | Zprávy regaty včetně stažených. | Poř. | — | R8 |
| 29 | POST `…/z/{zavod}/zpravy` | `Zpravy/ZpravyEndpoints.cs:28` | Vydá zprávu na vývěsku (tabuli). | Poř. | V, bez push | R8 |
| 30 | POST `…/z/{zavod}/zpravy/{id}/stahnout` | `Zpravy/ZpravyEndpoints.cs:38` | Stáhne zprávu z tabule. | Poř. | V | R8 |

### Závodní den: okna, tracker, klíče, polohy

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 31 | GET `…/z/{zavod}/okna` | `Okna/OknaEndpoints.cs:23` | Okna závodních dnů. | Poř. | — | R8 |
| 32 | POST `…/z/{zavod}/okna/rozprava` | `Okna/OknaEndpoints.cs:28` | Rozpravou otevře závodní den (od teď se trackuje). | Poř. | zamyká přihlášky pořadateli a nastavení trackeru | R8 |
| 33 | POST `…/z/{zavod}/okna/uzavrit` | `Okna/OknaEndpoints.cs:38` | Uzavře den, vrátí co zůstalo otevřené. | Poř. | — | R8 |
| 34 | GET `…/z/{zavod}/tracker/nastaveni` | `Tracker/NastaveniEndpoints.cs:21` | Co vidí posádky a co jde ven. | Poř. | — | R8 |
| 35 | PUT `…/z/{zavod}/tracker/nastaveni` | `Tracker/NastaveniEndpoints.cs:28` (:84) | Změní zobrazení; po rozpravě jen rozhodčí a **jen zpřísnit**, s důvodem (`Tracker/NastaveniSprava.cs:46`). | Poř. do rozpravy | V | R8 |
| 36 | GET `…/z/{zavod}/tracker/nastaveni/zmeny` | `Tracker/NastaveniEndpoints.cs:37` | Kdo nastavení kdy měnil a proč (doklad ke sporu). | Poř. | — | **NEPOKRYTO** |
| 37 | GET `…/z/{zavod}/klice` | `Klice/KliceEndpoints.cs:123` (:146-148) | Spárované telefony celého pole. | Poř. | — | R8 |
| 38 | POST `…/z/{zavod}/klice/{k}/sledovani` | `Klice/KliceEndpoints.cs:131` | Odepne/připne telefon ze sledování. | Poř. | — | R8 |
| 39 | DELETE `…/z/{zavod}/klice/{k}` | `Klice/KliceEndpoints.cs:138` | Odebere klíč lodi natrvalo. | Poř. | **N** | R8 |
| 40 | GET `…/z/{zavod}/polohy` | `Polohy/PolohyEndpoints.cs:24` (:166-169) | Poslední poloha každé lodi. | Poř. | — | R8 |
| 41 | GET `…/z/{zavod}/r/{c}/zaznam` | `Polohy/PolohyEndpoints.cs:38` | Záznam rozjížďky pro revizi protestu, bez ohledu na přepínač přenosu. | Poř. | — | **NEPOKRYTO** |

### Trať

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 42 | GET `…/z/{zavod}/trat` | `Boje/TratEndpoints.cs:64` (:252) | Stav trati. | Poř., Pom. | — | R5 |
| 43 | POST `…/trat/hotovo` | `Boje/TratEndpoints.cs:73` (:267) | Hlásí, že trať stojí. | Poř. | — | **NEPOKRYTO** |
| 44 | POST `…/trat/prijeti` | `Boje/TratEndpoints.cs:79` (:278) | Přijme trať: zamkne a zveřejní. | nikdo | V | R5 |
| 45 | POST `…/trat/vraceni` | `Boje/TratEndpoints.cs:86` (:289) | Vrátí trať stavitelům s důvodem. | nikdo | V (stáhne) | R5 |
| 46 | GET `…/trat/prvky` | `Boje/TratEndpoints.cs:92` (:436) | Prvky trati v pořadí. | Poř., Pom. | — | R5 |
| 47 | POST `…/trat/prvky` | `Boje/TratEndpoints.cs:102` (:447) | Založí prvek trati. | Poř. | — | **NEPOKRYTO** |
| 48 | POST `…/trat/prvky/postav` | `Boje/TratEndpoints.cs:110` (:478) | Postaví prvek i se značkami jednou transakcí (appka, idempotentní klíč). | Poř., Pom. | — | **NEPOKRYTO** |
| 49 | PUT `…/trat/prvky/{p}` | `Boje/TratEndpoints.cs:121` (:495) | Přepíše prvek. | Poř. | — | **NEPOKRYTO** |
| 50 | DELETE `…/trat/prvky/{p}` | `Boje/TratEndpoints.cs:127` (:509) | Smaže prvek doopravdy. | Poř. | **N** | **NEPOKRYTO** |
| 51 | GET `…/trat/seznam` | `Boje/TratEndpoints.cs:134` (:323) | Tratě regaty na výběr. | Poř. | — | **NEPOKRYTO** |
| 52 | GET `…/trat/rozjizdky` | `Boje/TratEndpoints.cs:143` (:334) | Rozjížďky a která trať jim patří. | Poř. | — | **NEPOKRYTO** |
| 53 | DELETE `…/trat/{t}/rozjizdka` | `Boje/TratEndpoints.cs:152` (:344) | Odváže trať od rozjížďky; u odjeté chce `potvrzeno=true`. | Poř. | může rozkopat výsledky | **NEPOKRYTO** |
| 54 | DELETE `…/trat/{t}` | `Boje/TratEndpoints.cs:161` (:363) | Zahodí trať (přijatou ne). | Poř. | **N** | **NEPOKRYTO** |
| 55 | POST `…/trat/{t}/rozjizdka` | `Boje/TratEndpoints.cs:169` (:407) | Přiřadí volnou trať rozjížďce. | Poř. | — | **NEPOKRYTO** |
| 56 | POST `…/trat/{t}/klon` | `Boje/TratEndpoints.cs:178` (:419) | Naklonuje trať; rovnou přijatou smí jen rozhodčí (`Boje/Trat.cs:496`). | Poř. | V (klon přijatý) | **NEPOKRYTO** |
| 57 | POST `…/trat/dalsi` | `Boje/TratEndpoints.cs:187` (:299) | Založí další prázdnou trať. | Poř. | — | **NEPOKRYTO** |
| 58 | POST `…/trat/{t}/zkraceni` | `Boje/TratEndpoints.cs:198` (:382) | Zkrátí trať u jedoucí rozjížďky. | nikdo | V, bez push | R9 |
| 59 | DELETE `…/trat/{t}/zkraceni` | `Boje/TratEndpoints.cs:206` (:396) | Zruší zkrácení. | nikdo | V | R9 |
| 60 | POST `…/trat/prestavba` | `Boje/TratEndpoints.cs:211` (:312) | Odemkne přijatou trať na přestavbu (veřejně „přestavuje se“). | Poř. | V | **NEPOKRYTO** |

### Bóje

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 61 | GET `…/z/{zavod}/boje` | `Boje/BojeEndpoints.cs:36` (:258-261) | Bóje regaty, volitelně s historií. | Poř. | — | **NEPOKRYTO** |
| 62 | POST `…/boje` | `Boje/BojeEndpoints.cs:43` | Pípne polohu postavené/přenastavené bóje. | Poř. (ne Pom.) | — | **NEPOKRYTO** |
| 63 | POST `…/boje/{b}/sebrana` | `Boje/BojeEndpoints.cs:53` | Označí bóji za sebranou. | Poř. | — | **NEPOKRYTO** |
| 64 | PUT `…/boje/{b}/znaceni` | `Boje/BojeEndpoints.cs:57` | Přepíše barvu, tvar, druh, poznámku. | Poř. | — | **NEPOKRYTO** |
| 65 | POST `…/boje/{b}/fotky` | `Boje/BojeEndpoints.cs:68` | Přiloží fotku bóje. | Poř. | — | **NEPOKRYTO** |
| 66 | GET `…/boje/uklid` | `Boje/BojeEndpoints.cs:80` | Kolik historie je k zahození. | Poř. | — | **NEPOKRYTO** |
| 67 | POST `…/boje/uklid` | `Boje/BojeEndpoints.cs:88` | Zahodí historii, na které nic nevisí. | Poř. | **N** | **NEPOKRYTO** |
| 68 | DELETE `…/boje/{b}` | `Boje/BojeEndpoints.cs:97` | Zahodí jeden záznam historie. | Poř. | **N** | **NEPOKRYTO** |
| 69 | DELETE `…/boje/{b}/fotky/{f}` | `Boje/BojeEndpoints.cs:107` | Odebere fotku bóje. | Poř. | **N** | **NEPOKRYTO** |

### Na vodě: úkony a tresty za jízdy

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 70 | GET `…/z/{zavod}/r/{c}/ukony` | `Zavody/UkonyZaJizdyEndpoints.cs:24` | Vyhlášené úkony za jízdy. | Poř. | — | R9 |
| 71 | POST `…/ukony` | `Zavody/UkonyZaJizdyEndpoints.cs:30` (:67) | Vyhlásí změnu úseku (C) nebo chybějící značku (M). | nikdo | V?, **bez push** | R9 |
| 72 | DELETE `…/ukony/{u}` | `Zavody/UkonyZaJizdyEndpoints.cs:43` (:80) | Odvolá úkon, jen dokud se jede. | nikdo | — | R9 |
| 73 | GET `…/z/{zavod}/r/{c}/tresty` | `Zavody/TrestyZaJizdyEndpoints.cs:23` | Uložené otáčkové tresty. | Poř. | — | R9 |
| 74 | POST `…/tresty` | `Zavody/TrestyZaJizdyEndpoints.cs:28` (:67) | Uloží lodi otáčkový trest. | nikdo | bez push | R9 |
| 75 | POST `…/tresty/{t}/vykonan` | `Zavody/TrestyZaJizdyEndpoints.cs:38` (:80) | Zapíše, že loď trest odkroužila. | nikdo | — | R9 |
| 76 | DELETE `…/tresty/{t}` | `Zavody/TrestyZaJizdyEndpoints.cs:45` (:93) | Odvolá trest, jen dokud se jede. | nikdo | — | R9 |

### Výsledky, start, cíl, uznání

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 77 | GET `…/vysledky` | `Zavody/VysledkyEndpoints.cs:82` (:1022) | Regaty ročníku a kolik výsledků je venku. | Poř. kterékoliv regaty | — | R11 |
| 78 | GET `…/v/{zavod}` | `Zavody/VysledkyEndpoints.cs:89` | Rozjížďky regaty a co s nimi kdo smí. | Poř. | — | R11 |
| 79 | POST `…/v/{zavod}/rozjizdky` | `Zavody/VysledkyEndpoints.cs:93` (:590-594) | Ohlásí další rozjížďku. | Poř. | — | **NEPOKRYTO** |
| 80 | GET `…/v/{zavod}/velitel` | `Zavody/VysledkyEndpoints.cs:106` (:419) | Kdo velí startu. | Poř., Pom. | — | R9 |
| 81 | POST `…/v/{zavod}/velitel` | `Zavody/VysledkyEndpoints.cs:118` (:431) | Převezme velení startu (doklad kdo a kdy). | Poř., Pom. | — | R9 |
| 82 | POST `…/v/{zavod}/r/{c}/procedura` | `Zavody/VysledkyEndpoints.cs:132` (:448) | Spustí proceduru, odloží (AP), všeobecně odvolá (`Zavody/Procedura.cs`). | Poř., Pom. | **P** u odložení a odvolání (`Zavody/ZapisSprava.cs:834`) | R9 |
| 83 | GET `…/r/{c}/cil-z-trasovani` | `Zavody/VysledkyEndpoints.cs:144` (:468) | Dojezdy podle stopy z telefonů (návrh). | Poř., Pom. | — | R10 |
| 84 | POST `…/r/{c}/start` | `Zavody/VysledkyEndpoints.cs:156` (:482) | Zapíše (i přepíše) start rozjížďky. | Poř., Pom. | — | R9, R10 |
| 85 | POST `…/r/{c}/konec` | `Zavody/VysledkyEndpoints.cs:164` (:504) | Zastaví časomíru (lodě bez dojezdu → DNF) nebo ji pustí. | Poř., Pom. | doklad okolností | R10 |
| 86 | PUT `…/r/{c}/papir` | `Zavody/VysledkyEndpoints.cs:175` (:534) | Nahraje fotku papírového zápisu. | Poř., Pom. | — | R10 |
| 87 | GET `…/r/{c}/navrhy` | `Zavody/VysledkyEndpoints.cs:193` (:682) | Snímky zápisu od jednotlivých zapisovatelů. | Poř., Pom. | — | R10 |
| 88 | GET `…/v/{zavod}/r/{c}` | `Zavody/VysledkyEndpoints.cs:213` (:617) | Zápis rozjížďky (všechny lodě, výsledky). | Poř. kterékoliv regaty | — | R10, R11 |
| 89 | PUT `…/r/{c}/vysledky` | `Zavody/VysledkyEndpoints.cs:220` (:639, :889-921) | Uloží celou sadu výsledků (pořadí/kód vč. OCS, DSQ…), s revizí proti souběhu. | Pom., správce; Poř. jen s přepínačem | — | R10, R11 |
| 90 | POST `…/r/{c}/stav` | `Zavody/VysledkyEndpoints.cs:229` (:770-778) | Workflow: návrh→**schváleno** (zamčeno), schváleno→**k revizi** (důvod), z revize→návrh, →**zrušeno** (důvod) i ze schválené (`Zavody/Workflow.cs:108-116,132-155`). Potvrdit smí jen správce. | Poř. (návrh, zrušit otevřenou) | V (zrušení vyndá z poháru), bez push | R9 (zrušení), R11, R13 |
| 91 | POST `…/r/{c}/protestni-lhuta` | `Zavody/VysledkyEndpoints.cs:236` (:746) | Zkrátí protestní lhůtu s důvodem. | nikdo | — | R11 |
| 92 | POST `…/r/{c}/pohar` | `Zavody/VysledkyEndpoints.cs:245` (:799-805) | Zařadí/vyndá rozjížďku z poháru (u podepsané jen rozhodčí). | Poř. u otevřené | V (pořadí) | **NEPOKRYTO** |
| 93 | POST `…/r/{c}/publikace` | `Zavody/VysledkyEndpoints.cs:252` (:826-828) | Pustí výsledky rozjížďky ven nebo stáhne. | nikdo | V, **P** (`Zavody/VysledkySprava.cs:429`) | **NEPOKRYTO** (jen karta „Pustit ven“ v navigaci) |
| 94 | GET `…/v/{zavod}/uznani` | `Zavody/VysledkyEndpoints.cs:264` | Podmínky, lhůta, souhrn a historie uznání. | Poř. kterékoliv regaty | — | R12 |
| 95 | POST `…/v/{zavod}/uznani` | `Zavody/VysledkyEndpoints.cs:271` (:355-369) | Uzná regatu: zamkne, pustí ven, snímek pořadí, push. | Poř. s *Pořadatel uznává* | V, **P** (`Zavody/UznaniSprava.cs:203`) | R12, R14 |
| 96 | POST `…/v/{zavod}/uznani/zpet` | `Zavody/VysledkyEndpoints.cs:282` | Vezme uznání zpět s důvodem. | Poř. s přepínačem | V, **bez push** (`UznaniSprava.cs:219` nic nezařazuje) | R13 |
| 97 | POST `…/v/{zavod}/konec-dne` | `Zavody/KonecDneEndpoints.cs:83` (:116) | Jedeme do přístavu: odloží/vyřadí nejeté, uzavře den; rozhodčímu navíc zamkne dojeté (`Zavody/KonecDneSprava.cs:61,126`). | Poř. (bez zámku) | V | R10 |
| 98 | DELETE `…/v/{zavod}/konec-dne` | `Zavody/KonecDneEndpoints.cs:94` | Vrátí konec dne do 15 min (`Zavody/KonecDne.cs:110`). | Poř. | — | R10 |

### Oponentura (otázky k aplikaci)

| # | Metoda a cesta | Soubor:řádek | Co dělá | Kdo další | Dopad | R# |
|---|---|---|---|---|---|---|
| 99 | GET `…/oponentura` | `Oponentura/OponenturaEndpoints.cs:34` | Sady otázek se stavem odpovědí. | Poř.R (čte) | — | **NEPOKRYTO** |
| 100 | GET `…/oponentura/{sada}` | `Oponentura/OponenturaEndpoints.cs:45` | Sada i s odpověďmi. | Poř.R (čte) | — | **NEPOKRYTO** |
| 101 | PUT `…/{sada}/otazky/{kod}` | `Oponentura/OponenturaEndpoints.cs:52` (:207) | Zapíše volby a text odpovědi. | nikdo | — | **NEPOKRYTO** |
| 102 | POST `…/{sada}/otazky/{kod}/nahravky` | `Oponentura/OponenturaEndpoints.cs:58` | Nahraje hlasovou odpověď. | nikdo | — | **NEPOKRYTO** |
| 103 | GET `…/{sada}/nahravky/{id}` | `Oponentura/OponenturaEndpoints.cs:67` | Vydá nahrávku. | Poř.R | — | **NEPOKRYTO** |
| 104 | DELETE `…/{sada}/nahravky/{id}` | `Oponentura/OponenturaEndpoints.cs:71` | Smaže nahrávku. | nikdo | **N** | **NEPOKRYTO** |
| 105 | POST `…/{sada}/dokonceni` | `Oponentura/OponenturaEndpoints.cs:75` | „Mám to“ / vzít zpět. | nikdo | — | **NEPOKRYTO** |

### 1a. Zaškrtnutý pomocník — co z toho smí

Podmnožina řádků 42, 46, 48, 78, 80–89 (`Zavody/Pomocnik.cs:134-160,188-189`;
`Zavody/VysledkyEndpoints.cs:848-869`): velení, procedura, start, konec,
papír (nahrát), návrhy (číst), zápis dojezdů, čtení a stavba prvku trati.
**Nesmí** pípnout bóji (`Boje/BojeEndpoints.cs:258-261`), konec dne
(`KonecDneEndpoints.cs:140-148`), workflow, pohár, publikaci, listinu.
Pomocníkem může být jen pořadatel některé regaty ročníku
(`Zavody/Pomocnik.cs:211-214`) — dobrovolník bez role musí napřed dostat
pořadatele nějaké regaty (řádek 12), a tím dostane celou tu regatu.

### 1b. Co rozhodčí (bez další role) NESMÍ, ačkoliv to s jeho prací souvisí

| Úkon | Soubor:řádek | Kdo smí |
|---|---|---|
| Startovné lodi | `Zavody/PrihlaskyEndpoints.cs:44` (:73) | Poř. |
| Poznávací znak lodi na regatě | `Zavody/VysledkyEndpoints.cs:187` (:574) | Poř. |
| Smazat fotku papírového zápisu | `Zavody/VysledkyEndpoints.cs:184` (:560) | Poř. |
| Uložit snímek z papíru | `Zavody/VysledkyEndpoints.cs:200` (:695) | Poř. |
| Použít snímek zapisovatele (přepsat výsledky) | `Zavody/VysledkyEndpoints.cs:208` (:719) | Poř. |
| Vypsat regatu / označit odjetou | `Zavody/Kalendar.cs:44` | Poř. |
| Zveřejnit regatu, ročník, výsledky regat | `Zavody/KalendarEndpoints.cs:75` (:190); `Serial/SerieSpravaEndpoints.cs:46,53` | správce |
| Potvrdit výsledky (Potvrzeno) | `Zavody/Workflow.cs:114` | správce |
| Lodě a kapitáni (kapitán, kategorie, vazby) | `Lode/KapitanstviEndpoints.cs:81` | správce |
| Články o regatě | `Clanky/ClankySpravaEndpoints.cs:446,466` | editor/organizátor |
| Založit sadu oponentury | `Oponentura/OponenturaEndpoints.cs:195` | správce |

---

## 2. Nepokryté úkony podle témat a návrhy scénářů (43)

**A. Stavba a správa trati, bóje, přiřazení k rozjížďce** — ř. 43, 47–57, 60, 61–69 (21 úkonů).
Nejvíc nepokrytého místa: rozhodčí je podle kódu plnohodnotný stavitel
(`Boje/TratEndpoints.cs:572-575`), SCENARE ho vidí jen jako toho, kdo trať přijme.
- *Návrh R15 — Ráno na člunu staví trať sám.* Pořadatel nedorazil, rozhodčí
  s jedním pomocníkem pípá bóje z člunu (mokro, jedna ruka), skládá prvky,
  hlásí hotovo a sám ji přijme — kdo hlídá, že stavitel a přijímající je
  tentýž člověk? Lodě čekají u startu.
- *Návrh R16 — Druhá rozjížďka jinudy, vítr se otočil.* Mezi rozjížďkami
  (10 minut) rozhodčí naklonuje trať, přesune jednu bóji (přestavba),
  přiřadí trať další rozjížďce; nesmí omylem odvázat odjetou trať
  (`?potvrzeno=true`, ř. 53).
- *Návrh R17 — Úklid po regatě.* Doma, bez spěchu: sebrané bóje, zahození
  historie (nevratné, ř. 67–68), fotky bójí.

**B. Termíny, vypsání a první vyzývací znamení** — ř. 4.
- *Návrh R18 — Pořadatel nestihl vypsání.* Týden před regatou chybí
  uzávěrka, startovné a 1. vyzývací znamení; rozhodčí je smí vyplnit
  (`KalendarEndpoints.cs:151-153`), ale vypsat (stav) nesmí. Telefon
  pořadateli, sám u počítače.

**C. Rozjížďky a pohár** — ř. 79, 92.
- *Návrh R19 — Přidat rozjížďku na vodě a vyndat ji z poháru.* Fouká,
  stihne se třetí rozjížďka; rozhodčí ji ohlásí z člunu. Večer rozhodne, že
  podepsaná rozjížďka do poháru nepatří (ř. 92) — pořadí poháru se změní
  všem.

**D. Zveřejnění výsledků mimo uznání** — ř. 93.
- *Návrh R20 — Pustit ven jednu rozjížďku, než je regata uznaná.* Večer
  v klubovně kapitáni chtějí průběžné výsledky; rozhodčí pustí rozjížďku
  ven (odchází push) a ráno ji vrací k revizi. Jak to souvisí s „Uznat“
  a s kartou „Pustit ven — X“?

**E. Protesty a doklady** — ř. 36, 41.
- *Návrh R21 — Projednání protestu nad záznamem tras.* Večer, notebook,
  protestující a protestovaný u stolu: rozhodčí otevře záznam rozjížďky
  (ř. 41) a historii nastavení „kdo koho viděl“ (ř. 36). Tlak: lhůta,
  emoce, nikdo nechce čekat.

**F. Vývěska a směrnice** — ř. 27.
- *Návrh R22 — Chybná směrnice visí.* Ráno v den regaty se zjistí chyba
  v PDF; rozhodčí stáhne verzi (nevratně, kopie u kapitánů zůstávají),
  vyvěsí novou a vydá zprávu na tabuli. Push nepřijde nikomu.

**G. Přihlášky na regatu — mazání** — ř. 21.
- *Návrh R23 — Duplicitní přihláška hosta.* U stolu vznikla loď dvakrát;
  rozhodčí smaže nesmyslnou přihlášku i s lodí a osobami (nevratné).

**H. Oprávnění — odebrání** — ř. 13.
- *Návrh R24 — Pořadatel se vzdal.* Klub regatu předal jinému; rozhodčí
  odebere pořadatele regaty a udělí nového. Co se stane s rozpracovaným
  vypsáním a pomocníky?

**I. Lodě — připojovací kód** — ř. 18.
- *Návrh R25 — Loď bez kapitána u stolu.* Nová loď registrovaná rozhodčím
  nemá účet; rozhodčí vystaví připojovací kód a kapitán ho naťuká
  v appce, než odjede na vodu.

**J. Medailonky pořadatelů** — ř. 7–10.
- *Návrh R26 — Před sezónou doplnit klub.* Rozhodčí doplní medailonek
  a obrázek pořadatele; přejmenování přepíše jméno na všech regatách všech
  ročníků (`PoradateleEndpoints.cs:36`).

**K. Oponentura (otázky k aplikaci)** — ř. 99–105.
- *Návrh R27 — Odpovědět na otázky k aplikaci.* Karta „Co teď“ ji nabízí
  (SCENARE ř. 37), scénář žádný. Gauč, mobil, hlasové odpovědi;
  rozhodčí chce skončit a říct „mám to“.

Bez návrhu (nejsou rozhodčího úkony, ale stojí za zmínku): push/oznámení
rozhodčí sám nevydává — jde jen jako vedlejší účinek ř. 3, 82, 93, 95;
okna, náklady a import rozhodčí nemá (`Naklady/NakladyEndpoints.cs:18`
správce, `Import/ImportEndpoints.cs:50` token).

---

## 3. Rozpory mezi SCENARE a kódem

1. **R10 — „porovnání snímků od víc zapisovatelů, papír jako záloha“.**
   Rozhodčí snímky číst smí (`Zavody/VysledkyEndpoints.cs:682`) a papír
   nahrát smí (:534), ale **použít snímek** (:719), **uložit snímek z papíru**
   (:695), **smazat fotku papíru** (:560) a **nastavit znak** (:574) smí jen
   pořadatel. Rozhodčí sám v cíli porovná, ale nemůže převzít.
2. **R10/R11 vs. dělba rolí v kódu.** `Zavody/Workflow.cs:36` („Zapsat
   a schválit nesmí dělat tentýž člověk“) a `VysledkyEndpoints.cs:872-874`
   („Rozhodčí ne — ten zápis ověřuje“) tvrdí, že rozhodčí nezapisuje. Kód
   ho pouští k zápisu (`VysledkyEndpoints.cs:902-921`,
   `Zavody/Pomocnik.cs:158-160`) i ke schválení (`Workflow.cs:114`) — tentýž
   člověk zapíše, schválí, zveřejní a uzná. SCENARE R10 to bere jako
   normu; komentáře v kódu ne.
3. **R1 „vypsat smí jen pořadatel“** — pravda jen o stavu (`Kalendar.cs:44`).
   Obsah vypsání rozhodčí vyplnit smí (`KalendarEndpoints.cs:151-153`).
   SCENARE vyznívá, že rozhodčí s vypsáním nemá co dělat.
4. **R3 „Vidí rozhodčí, komu loď bere…“** — převzetí jde jen u lodi, jejíž
   majitel **nemá účet** (`Serial/PrevzetiLodi.cs:102,194`, věta `UzMaUcet`
   :46-47). Starému majiteli tedy nezmizí přístup přes účet; obava SCENARE
   míří vedle. Klíče ani vazby ostatních uživatelů k lodi se ale nemažou
   (`PrevzetiLodi.cs:186-215`) — to je skutečná mezera (dojem: staré
   telefony posádky zůstanou spárované).
5. **R8 „Co je vidět (po rozpravě mění jen rozhodčí)“** — kód je přísnější:
   po rozpravě smí rozhodčí **jen zpřísnit**, rozšířit nikdo
   (`Tracker/NastaveniSprava.cs:37,46`).
6. **R14 „Pořadatel musí zapsat i uznat“** — přepínače přepne jen rozhodčí
   nebo správce (`KalendarEndpoints.cs:133`), pořadatel sám ne. A ani se
   zapnutými přepínači pořadatel nesmí: přijmout trať
   (`TratEndpoints.cs:278`), zkrátit trať (:382), úkony a tresty
   (`UkonyZaJizdyEndpoints.cs:67`, `TrestyZaJizdyEndpoints.cs:67`), zkrátit
   lhůtu (`VysledkyEndpoints.cs:746`), schválit / k revizi
   (`Workflow.cs:114`), vyloučit (`Prihlasky.cs:123`), zaškrtnout pomocníka
   (`PomocniciEndpoints.cs:80`), zamknout konec dne
   (`KonecDneEndpoints.cs:116`). Bez rozhodčího tedy **veřejná trať
   nebude** a na vodě chybí celé R9. SCENARE R14 to zužuje na zápis a uznání.
7. **R13 „Dozví se o opravě kapitáni?“** — fakt: vzetí uznání zpět push
   nepošle (`UznaniSprava.cs:219` bez `Zarad`), nové uznání ano (:203).
   Stejně bez push: zrušení regaty (ř. 5), zrušení rozjížďky (ř. 90),
   zkrácení trati, úkony C/M, tresty, zpráva na vývěsce — jediné `Zarad`
   jsou `KalendarSprava.cs:455`, `VysledkySprava.cs:429`,
   `UznaniSprava.cs:203`, `ZapisSprava.cs:834`.
8. **R9 „předčasný start“** — v API není samostatný úkon; je to kód OCS
   v sadě výsledků (`Zavody/Zavod.cs:226`, ř. 89). Individuální odvolání
   (vlajka X) model nezná; procedura umí jen spustit/odložit/odvolat
   všeobecně (`Zavody/Procedura.cs`).
9. **R10 „Dojezdy zapisuje rozhodčí nebo zaškrtnutý pomocník“** — neúplné:
   i správce a pořadatel se zapnutým přepínačem (`Pomocnik.cs:158-160`).
10. **R2 „Dá se schválit víc najednou?“** — fakt: hromadný endpoint
    neexistuje, jen `PUT …/prihlasky/{p}/stav` po jedné lodi
    (`PrihlaskyRocnikuEndpoints.cs:35`).
11. **Popisy endpointů vs. kód** (ne SCENARE, ale zavádí každého, kdo čte
    OpenAPI): „Měnit smí jen pořadatel“ (`PrihlaskyEndpoints.cs:33`) —
    rozhodčí mění (:145-150); „Měnit ho smí jen pořadatel regaty“
    (`VysledkyEndpoints.cs:217`) — rozhodčí i pomocník zapisují; „Pořadatel
    regaty“ u papíru a návrhů (:181, :197) — pouští i rozhodčího
    a pomocníka (:534, :682).

---

## 4. Počty

| | Počet |
|---|---|
| Úkonů (endpointů) rozhodčího celkem | **105** |
| Pokryto scénářem R1–R14 | **62** |
| Nepokryto | **43** |

Z nepokrytých: trať a bóje 21, oponentura 7, medailonky 4, ostatní po 1–2
(vypsání, rozjížďka, pohár, publikace, záznam pro protest, historie
nastavení, stažení směrnice, smazání přihlášky, odebrání oprávnění,
připojovací kód). Ř. 90 je jeden endpoint s pěti přechody; počítán jednou.
Mapování „pokryto“ znamená, že scénář úkon jmenuje nebo je jeho jádrem,
ne že ho rozebírá do hloubky (u ř. 26, 81, 94 je pokrytí jen dotykem).

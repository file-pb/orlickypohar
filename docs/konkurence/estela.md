# eStela × Orlický pohár

Posudek 12. 12. 2026. Zdroje o eStela: web `estela.co/en`, dokumentace
`docs.estela.co`, App Store (`apps.apple.com/us/app/estela-regatta-gps-tracker/id722427893`).
Google Play se načíst nepodařilo, nezávislé recenze nejsou dohledané.
Zdroje o poháru: kód v tomto repozitáři (cesty u řádků).

## 1. Verdikt

**eStela je pro pohár doplněk, ne náhrada: je to tracker a přehrávač
s pořadím podle času, zatímco pohár je správa seriálu od přihlášky po
pořadí ročníku. Hrozba nízká** — s výchozím odhadem „střední" nesouhlasím.
Jedinou funkcí, kterou umí lépe, je přehrávač (vítr, laylines, analýza
úseků); přihlášky, start podle ZPJ, cíl s rozhodčím, bodování se škrty,
protesty ani češtinu nemá doložené. Pro ~15 lodí stojí ročně nejméně
730 € (sezónní licence), tedy zhruba dvanáctinásobek rozpočtu celé
hračkárny. Zdarma jen do 5 lodí denně, což pohár nesplní.

## 2. Funkce vedle sebe

„Mkt" = jen z marketingu webu, „neověřeno" = v dokumentaci nenalezeno.

| Funkce | eStela | Pohár |
|---|---|---|
| Přihlášky | Neověřeno. Lodě zakládá pořadatel ve „Fleet", hromadně CSV nebo API; jachtaři se neregistrují, dostanou klíč (docs: *account-setup*, *transmitting-location-data*) | Ano: přihláška do ročníku i na zastávku, vazba účtu k lodi e-mailem, kódem nebo nárokem (`Features/Serial`, `Features/Lode`) |
| Prezence | Neověřeno | Ano: karta přihlášek, kapitán u stolu s QR do appky (`Features/Lode/KapitanUStolu.cs`, `web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx`) |
| Tracking | Ano, telefony, BLE anemometr volitelně, import GPX/FIT/NMEA… (App Store 3.7.1, 3.10.0). Interval polohy neuveden | Ano, telefony; veřejný výdej jen při běžící rozjížďce a povolení rozhodčím (`Features/Polohy/PolohyEndpoints.cs`) |
| Start / odpočet | Plánovaný čas startu, odpočet ve vizualizaci, celoobrazovkový odpočet v appce (App Store 3.12.0); pursuit start z CSV (docs: *pursuit-races*). Signály a OCS neověřeno | Ano: procedura podle ZPJ 26, hlas, klakson, odložení, odvolání (`app/src/lib/start.ts`, `odpocet.tsx`) |
| Cíl a dojezdy | Průjezdy značkami z GPS, „Termination Area" (docs: *post-race-analysis*); rozhodčí v cíli neověřen | Ano: klepání rozhodčího, návrh dojezdu z trasování, dva zapisovatelé a jejich porovnání (`…/zavody/[zavod]/cil.tsx`, `…/[cislo]/porovnani`) |
| Bodování a škrty | Neověřeno; živé pořadí jen podle uplynulého času | Ano: body z rozjížděk, kódy podle A5.2, škrty, seriál, verze pravidel (`Features/Bodovani`), ověřeno proti sešitu rozhodčího (`SerieTests`) |
| Handicapy | Ano: ToT a ToD s ratingem z certifikátu (TCC, GPH, PHRF), korigovaný čas jen po závodě (docs: *rating-and-handicap-racing*) | Ne; boduje se pořadím uvnitř kategorie (`Features/Bodovani/Bodovani.cs`) |
| Protesty | Neověřeno | Ano: protesty, přílohy, tresty za jízdu, projednání nad mapou (`Features/Zavody/Protesty.cs`, `TrestyZaJizdySprava.cs`) |
| Veřejné výsledky | Portál klubu na subdoméně, seznam sezení (docs: *tracking-portal*) — jde o tracking, ne výsledkové listiny | Ano: web s výsledky a pořadím ročníku, serverový render |
| Tabule / přenos | Overlay pořadí pro OBS/vMix, obnova 1 s (docs: *broadcast-overlay*) | Ano: tabule s karuselem, semaforem a polohami (`web/app/serie/[slug]/zavody/[zavod]/tabule/`); OBS overlay ne |
| Replay | Ano: vítr, laylines, zóna tří délek, analýza úseků a VMG (docs: *real-time-tracking*, *post-race-analysis*) | Zrychlená přehrávka rozjížďky na tabuli, ~30 s, body po 15 s (`PolohyEndpoints.cs`, `tabule/zaznam`); bez větru a analýzy |
| Deník a plavby | Neověřeno (jen import stop) | Ne; trasy jen k rozjížďkám (`Features/Trasy`) |
| Push | Neověřeno | Ano: Expo push, zprávy regaty, „déšť do hodiny" z radaru ČHMÚ (`Features/Upozorneni`, `Features/Pocasi`) |
| Offline | Ano: polohy až 7 dní lokálně, dohraje se (docs: *transmitting-location-data*) | Ano: fronta úkonů v SQLite pro start, stavbu trati i body trasy (`app/src/lib/outbox.ts`) |
| Čeština | Ne: web EN/ES/FR/IT/NL (`estela.co/en/language`), App Store jen EN | Ano, včetně kódu domény |
| Cena | Akce 300 € + 6 €/loď/den; sezóna 730 €/rok + 1,22 €/loď/den; zdarma do 5 lodí/den (web `#pricing`, docs: *plans-and-pricing*) | Provoz v rámci hračkárny ~5 €/měsíc; rozpis na `web/app/sprava/naklady` |
| Otevřenost dat | Export GPX/CSV, REST API v2 s tokenem (docs: *using-the-estela-api*); podmínky vlastnictví dat neověřeny | Veřejné čtení bez tokenu s CORS, OpenAPI, GPX trati; data v naší databázi |

Rozpor v jejich dokumentaci: *starting-and-stopping* mluví o „měsíčním
limitu aktivních sezení", *plans-and-pricing* říká, že bezplatná úroveň
kvótu nemá. Po dosažení limitu licence nejde spustit další závod.

## 3. Co mají a my ne

- **Přehrávač s větrem a laylines.** Hezké pro diváky a trenéry. Pohár ho
  nepotřebuje: na Orlíku nemáme měřený vítr na trati a pro ~15 lodí
  seriálu není publikum, které by laylines četlo. Nízká priorita.
- **Analýza úseků (VMG, efektivita, časy průjezdů).** Kapitány by bavila
  po závodě. Data na to máme (trasy, prvky trati), chybí jen výpočet
  a obrazovka. Střední hodnota, viz nápad A.
- **Handicapy ToT/ToD.** Pohár jede po kategoriích a rozhodčí handicap
  nepoužívá. Nepotřebujeme, dokud se pravidla seriálu nezmění.
- **Overlay pro OBS/vMix.** Přenos videem se na Orlíku nedělá; tabule
  pokrývá totéž pro místo konání. Nepotřebujeme.
- **BLE anemometr, import stop z cizích zařízení, pursuit start.** Okrajové.
- **Portál klubu na vlastní subdoméně.** Máme vlastní web, tedy víc.

## 4. Co máme my a oni ne

- **Celý den regaty v jedné aplikaci:** přihláška → prezence → start podle
  ZPJ → cíl s rozhodčím → uznání → bodování → seriál. eStela končí
  u stopy a času.
- **Bodování seriálu podle skutečných pravidel rozhodčího**, se škrty,
  koeficientem zastávky a verzí pravidel, ověřené proti jeho sešitu.
- **Rozhodčí je autorita, ne GPS.** Dojezd z trasování je jen návrh,
  rozhoduje klepnutí; dva zapisovatelé se porovnají.
- **Protesty a tresty** v systému, s mapou při projednání.
- **Čeština a doména** (rozjížďka, zastávka, kódy ZPJ) bez překladu.
- **Push a místní znalost:** vodočet Orlíku, radar ČHMÚ, blesky.
- **Řízené soukromí polohy:** posádky vidí jen sebe, veřejnost jen během
  rozjížďky a s povolením rozhodčího. U eStela je odkaz veřejný (docs:
  *real-time-tracking*).
- **Cena a vlastnictví:** desetiny procenta jejich licence, data u nás.

## 5. Co převzít

**A. Časy úseků po rozjížďce** (doporučuji). Pro každou loď časy průjezdů
prvky trati a rychlost na úseku, z dat, která už máme (`Features/Trasy`,
`Features/Boje/PrvekTrati.cs`). Patří na veřejnou stránku rozjížďky pod
výsledky (`web/app/serie/[slug]/zavody/[zavod]/vysledky/`) a do appky
k výsledkům lodi. Výpočet na webu, ne v API (pravidlo *Převod dat pro
zobrazení*). Odhad: 2–3 dny včetně testu nad nanečisto daty. Kapitáni
dostanou důvod nechat tracker zapnutý, a to zlepší i návrhy dojezdu v cíli.

**B. Overlay pořadí jako průhledná stránka** pro případné streamování:
varianta tabule bez pozadí a karuselu (`…/tabule/` s parametrem). Pozor na
pravidlo 8, *Tabule bez regrese*: přidat novou cestu, stávající
nepřerovnávat. Odhad: 1 den. Jen kdyby někdo stream skutečně chtěl.

**C. Plánovaný automatický start trackingu** 15 min před startem
rozjížďky (eStela: docs *starting-and-stopping*). U nás by to bylo
v `app/src/lib/sledovani.ts` podle času z kalendáře. Odhad: 1–2 dny,
víc na iOS kvůli povolení polohy na pozadí. Ušetří „zapomněl jsem zapnout".

## 6. Rizika a otevřené otázky

- **Riziko je klub, ne produkt:** kdyby některý pořadatel zastávky začal
  eStela používat sám (do 5 lodí zdarma), posádky by měly dva trackery
  v telefonu a baterie by šla dolů dvakrát.
- Interval polohy, OCS, bodování se škrty, protesty a přihlášky v jejich
  dokumentaci nejsou — mohou existovat v nečtených stránkách
  (*termination area*, *course setup*). Před rozhodnutím o A je to jedno;
  pro úplnost by stálo za to dočíst.
- Google Play (hodnocení, instalace) a firma za produktem neověřeny;
  v App Storu jediné hodnocení a jako prodejce fyzická osoba, poslední
  verze 3.12.1 z 22. 11. Na ukázkách převažují španělské kluby.
- Podmínky vlastnictví dat a doba uchování neověřeny (Terms nečteny).
- Česká lokalizace v appce pro Android neověřena; web ani App Store ji
  nemají.

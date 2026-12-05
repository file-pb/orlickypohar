# Dodatek — kolo 2

Přečti sedm cizích posudků `dodatek-1/*-kolo1.md` a pak tohle. Filip je
mimo kolo: otázky jemu rozhoduj podmíněně.

## Moderátor
- Zadání tvrdilo, že nepřihlášený v appce vidí rozcestník s dlaždicí
  *Sledování*; **3-ux a 1-ergonomie to vyvrátili** — s jedinou dlaždicí jde
  appka rovnou do kalendáře a přihlášení je jen v nabídce (`rozcestnik.ts:154`).
  Vada zadání, nálezy platí.
- Čím to začalo: Filip *„u stolu to musí totálně rychle odsýpat, bude tam
  fronta“*. Řešení, které vrací psaní nebo čekání ke stolu, je proti zadání.

## Shoda — zapíšu bez hlasování (ozvi se jen při nesouhlasu)
1. **Tři pruhy:** *ve frontě* na vlastním telefonu (QR u vchodu a na stole →
   přihláška do poháru i na dnešní regatu najednou, `?zavod=`, heslo,
   souhlas, znak/fotka; známá loď se ve frontě přihlásí sama — A3);
   *u stolu* jen pohled na člověka a loď, kategorie, startovné, **jeden plný
   úkon, nic se nepíše**; *mimo stůl* appka a první poloha.
2. Plánovaný průvodce *Nová loď u stolu* (3–6 min) zůstává jen jako
   **záloha bez chytrého telefonu / bez dat**, u druhého kraje stolu.
3. **Pořadatel nikdy nezakládá účet za kapitána** (zná by heslo).
4. Registrace a převzetí jen na webu; v appce **prohlížeč jen systémový**
   (`openAuthSessionAsync`), nikdy WebView (9-rizika 6).
5. **A2:** dlaždice *Moje loď* podle **stavu**, ne jen v den regaty; je-li
   jediná, appka se otevře rovnou na ní (0 K); *Účet* bez „Zatím nic“.
6. **A3** v appce: *Co teď → Přihlásit {loď} na {regata}* → kormidelník
   předvyplněný, souhlas → 3 K; **stejná verze souhlasu jako web, hlídaná
   kontrolou** (znění ze serveru nebo `kontrola-souhlasu.py` i pro appku).
7. Appka dostane **plné tlačítko** a **štítek stavu** stejný jako web.
8. **Cedule A4** u vchodu a na stole, čitelná ze 2 m, text na konstantě
   slovníku (tiskne se až po pohár × série).
9. Opravy: fotka lodi do **soukromého** úložiště (`Fotky/Uloziste.cs:18`
   je veřejné — 9-rizika 8); limit na IP **na nárazy**, ne na tempo jednoho
   (jinak zablokuje celou klubovnu za jednou Wi-Fi — 9-rizika 3).

## Sporné body

### A. Jak pořadatel u stolu najde člověka a loď
- **1-ergonomie, 5-jachting, 3-ux:** nahoře seznam *Přišli dnes* / *nové,
  čeká*, nejnovější první, nad ním hledání (GET, bez JS).
- **9-rizika, 2-design, 7-psycholog, 4-jazyk:** obrazovka *„Ukaž u stolu“*
  (lístek: velký název lodi + QR / kód platný jen dnes), pořadatel naskenuje
  → otevře se řádek. Schvalovat podle jména je pomalé i nebezpečné.
**Kdo:** 1, 3, 5, 9, 2. Jedno řešení, nebo pořadí (primární / záloha).
**9:** stačí kód platný jen dnes proti vyfocení cizího lístku?

### B. Jeden úkon u stolu — jak se jmenuje a co dělá
- 1-ergonomie: *Schválit, zapsat a potvrdit prezenci* (nová) / *Potvrdit
  prezenci* + zaplaceno (známá).
- 5-jachting: *Zapsat* (nová) / *Přítomna, zaplaceno* (známá).
- 4-jazyk: jedno *Potvrdit prezenci* pro všechny.
**Kdo:** 4, 1, 5, 3. Jedno slovo (nebo dvě podle stavu) a co jedním
klepnutím vznikne (schválení do poháru, zápis, prezence, startovné).

### C. Párování appky na témže telefonu
- **3-ux, 1-ergonomie, 8-pr:** na konci webu *Otevřít v appce*
  (`orlickypohar://napojit?kod=`), appka kód uplatní sama, 1 K.
- **9-rizika 5:** vlastní schéma může odchytit cizí appka; párování má začít
  **v appce** (appka vyrobí tajemství, otevře web systémovým prohlížečem,
  návrat přes ověřený odkaz).
**Kdo:** 9, 3, 1. Jedna cesta, která je 1–2 K **a** bezpečná.

### D. A1 — kde pozvat nepřihlášeného v appce
- **2-design, 8-pr, 7-psycholog:** dlaždice *Jezdím pohár* nad podlahou.
- **1-ergonomie 3:** dlaždice by porušila pravidlo jediné možnosti (fanoušek
  by byl po spuštění poslán do registrace) → pozvánka **nahoře na *Sledování***
  a na *Mám kód*.
**Hlasují:** 1, 2, 3, 7, 8. Rovnost rozsekne moderátor.

### E. Kdy se ověří, že poloha chodí
- 5-jachting: na **rozpravě kormidelníků** (rozhodčí přečte lodě bez polohy).
- 7-psycholog, 1, 3: pípnutí kapitánovi na telefon + ikonka v řádku u stolu.
**Kdo:** 5, 7, 3. Nejspíš obojí — potvrďte, nebo vyberte.

### F. Nová loď a známá loď bez rozhodčího u stolu
- 5-jachting: pořadatel zapíše s navrženou kategorií, rozhodčí má do
  rozpravy seznam *nové lodi dnes* a kategorii smí změnit.
- 9-rizika 4: předání lodi u stolu jen když dosavadní majitel stojí vedle
  nebo zvedne telefon; S5 jen rozhodčí (hlavní závěr bod 5).
- 3-ux 2: zápis bez telefonu → doma „už v evidenci“; cesta: účet a převzetí
  S4, které smí i pořadatel.
**Kdo:** 5, 9, 3. Jedno pravidlo pro: novou loď, převzetí, zápis bez telefonu.

### G. iPhone (8-pr 2, 4-jazyk 5)
Appka dnes pro iPhone není (rozhodnutí o Apple Developer Programu čeká na
Filipa). **Kdo:** 8, 4, 3. Co musí říct cedule, konec registrace a lístek,
**je-li** iPhone a **není-li**.

## Co napsat
Do `dodatek-1/<session>-kolo2.md`, do **100 řádků**: Kde ustupuju · Kde držím ·
Kde jsme se shodli · Nové z cizích posudků · Podmínka (nejvýš dvě).

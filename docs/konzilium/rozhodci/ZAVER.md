# Závěr konzilia nad rolí rozhodčího (5. 12. 2026)

Osm oborů, tři kola. Druhá role řady (po kapitánovi). Podklady:
`ZADANI.md`, `navrh/SCENARE.md` (R1–R14), posudky `<obor>-kolo{1,2,3}.md`,
zadání kol `KOLO2.md`, `KOLO3.md`.

**Zadání, proti kterému se měřilo** (Filip): *přehlednost, jednoduchost,
efektivita, polidštění — doménu nepřestavujeme.* Rozhodčí pracuje ve čtyřech
prostředích: zima u počítače, klubovna s frontou, člun, večer po regatě.

## Hlavní zjištění o dnešku (ověřeno v kódu)

- **Nástroj rozhodčímu lže o druhé straně.** „Kapitán uvidí důvod“
  (`prihlasky/page.tsx:29,77,340`) — kapitán stav ani důvod nevidí nikde
  (`VazbaKLodi.cs:138`). Rozhodčí vrátí a čeká, kapitán neví, vznikne
  telefonát (R4).
- **Předání lodi je nejtěžší rozhodnutí s nejmenší ochranou:** jedno
  klepnutí, plné tlačítko vedle *Zamítnout*, bez věty o následku, ne v jedné
  transakci, bez zápisu kdo a kdy; vazby a klíče jiných účtů zůstanou
  (`PrevzetiLodi.cs:178-226`; změřili shodně 3-ux a 9-rizika).
- **Co teď ukazuje role, ne úkoly:** *Uznat výsledky* vede na rozjížďku, kde
  uznat nejde, a ukáže se i když uznat nejde; rozhodčí bez role pořadatele
  má v den regaty „nic nečeká“; protest dá pořadateli falešný úkol
  a rozhodčímu žádný; trať „hotovo“ ani žádost o předání se nedonesou;
  výpadek API vypadá jako klid (`[serie]/page.tsx`).
- **Hledat jde jen očima** — přihlášky ročníku ani regaty nemají hledání
  ani kotvu po úkonu; fronta 12 lodí = 12× totéž s rolováním (R2, R4, R7).
- **Pravidlové okamžiky bez ochrany:** *Rozprava* a *Uzavřít závodní den*
  pod „Živé polohy“, bez potvrzení; trest a OCS bez signálu se ztratí
  (`app/src/lib/api.ts:354`).
- **Zástup za rozhodčího** = dva přepínače schované v kalendáři, které
  pořadatel nevidí.
- **Slovník se rozjíždí podle role:** týž stav je *zapsaná / čeká na
  potvrzení / potvrzená*, výsledky *zamčeno / u rozhodčího / potvrzeno /
  uznáno*; *Požadavek* je slovo modelu.
- **Doména (5-jachting):** protestní lhůta běží po rozjížďkách, zatímco
  lodě jedou další; otáčky z megafonu nemají oporu v PS; vypsání slibuje
  odvolání, kód ho popírá; lhůta pro změny bodování chybí.

## Co se mění

### 0. Hned, nezávisle na pořadí stavby
**Pravdivá věta místo „Kapitán uvidí důvod“** (`prihlasky/page.tsx:29,77,340`):
„Kapitánovi to zatím řekni sám“ + jméno a telefon kapitána. Podmínka podpisu
4-jazyk a 7-psycholog, souhlas 3-ux. Moderátor to v kole 2 zařadil jako
zpoždění stavby — to bylo málo: je to nepravda, ne nedodělek.

### 1. Co teď podle úkolů, ne podle role
**Shoda.** Každá karta se ukazuje podle téhož příznaku, podle kterého úkon
projde na serveru (`jdeUznat`, `smiUznat`, `smiPrijmout`), ne podle role:
- *Uznat výsledky {regata}* podle `jdeUznat`, vždy na `/vysledky/{z}#uznani`;
- *Rozhodnutí protestu čeká na dopsání* tomu, kdo vrátil (protest →
  rozhodčí, chyba v zápisu → pořadatel) — server rozliší důvod;
- *Otevřít závodní den* v den regaty i rozhodčímu bez role pořadatele;
- *Trať {regata} stojí — přijmout*; *{Jméno} koupil {loď} a žádá o ni*;
- *K doplnění* se nepočítá do *Vyřídit přihlášky* (čeká na kapitána);
- chyba API = řádek „nenačetlo se — zkus znovu“, ne „nic nečeká“;
- kdo je pořadatel i rozhodčí, dostane popisy rozhodčího (`co-smim.ts:182`).
Hierarchie (2-design): úkol, na který čeká protějšek, vizuálně první;
navigační dlaždice pod úkoly.

### 2. Hledání a kotva
**Shoda.** Pole *Loď, plachta nebo kapitán* nahoře na přihláškách
**ročníku i regaty** (GET, bez JS); po každém úkonu kotva na **další
čekající** kartu. Cíl u stolu: 1 P + 1 K na kapitána, žádné rolování.

### 3. Fronta lodí do poháru
**Shoda.** Štítek *obnova*; *Schválit obnovy beze změny (N)* jen pro stejný
účet + stejnou loď + stejnou kategorii bez žádosti o předání, jména
vypsaná bez rozbalení. Nové lodě po jedné. *Schválit* je plné tlačítko
karty; dotykové cíle 44 px, mezery 8 px (dnes ≈32 a 6 px); červená až ve
druhém klepnutí (dnes 34× červené *Deaktivovat…*).

### 4. Předání lodi
**Rozhodl Filip (5. 12. 2026), přebíjí hlas H2 (β 7 : 1):** *„Když někdo
koupí loď, tak samozřejmě bez posádky, to dá rozum. Nejsme rejdaři, ale
sportovci. Kupujeme materiál, ne lidi.“* Platí tedy **α**.

Nikdy samo jako plné tlačítko; 2 K (druhé klepnutí) s větou, kdo loď
dostane a že všichni dosavadní (kapitáni i posádka) přístup ztratí.
**Jedna transakce:** nový majitel, zrušení **všech vazeb a všech klíčů**
jiných účtů, zápis předchozího majitele, kdo a kdy. Nový majitel si
posádku pozve sám. Převzetí lodi bez účtu majitele (S4) smí dál i pořadatel
ročníku (závěr kapitána); *jen rozhodčí* platí pro S5 a musí stát na
serveru (3-ux vzal svůj nález z kola 2 zpět).

### 5. Ráno u stolu: host a pohár
**Shoda + hlas H4 (α 8 : 0).** Novou loď u stolu zapíše **pořadatel na
regatu jako hosta** (štítek *host*); do poháru ji rozhodčí schválí stranou
**před uznáním regaty** — v bloku Uznání se to nabídne; neschválená jede
regatu jen jako host a uznané pořadí ostatních se nepohne. Oprava: zápis
pořadatele na regatu dnes loď rovnou schválí i do poháru
(`PrihlaskySprava.cs:339-344`), proti Rámci 2. → **zpětná revize kapitána.**

### 6. Otevřít závodní den
**Shoda.** Úkon se jmenuje *Otevřít závodní den* (rozprava je jen jeden
z důvodů; druhý den regaty se nekoná). Jediné plné tlačítko stránky,
karta v Co teď. **Appka ho sama neotevře (rozhodl Filip 5. 12. 2026):**
když rozhodčí spouští první vyzývací znamení a den není otevřený, appka ho
upozorní; teprve když to odmávne (potvrdí), den se otevře a znamení zazní.
Potvrzení je v telefonu a nečeká na server — otevření dne jde do fronty
k odeslání (odpočet nesmí čekat na server, `OPONENTURA-ROZHODCI.md:525`). *Uzavřít závodní den* za druhé klepnutí s větou
o následku (telefony přestanou posílat polohu; nové otevření založí další
den).

### 7. Zástup za rozhodčího
**Shoda.** Jeden úkon *Zastoupit mě na této regatě* → komu; přepne oba
existující přepínače, zapíše kdo a kdy. Na okně regaty pro rozhodčího
i pořadatele řádek „Zapisuje: … · uznává: …“ se jmény a telefony. Spustit
smí rozhodčí nebo správce. **Nevzniká role rozhodčího na regatu** (Rámec 1;
kdyby ano, zpět do konzilia — výhrada 9-rizik).

### 8. Na vodě a v cíli
**Shoda + hlas H3 (β 6 : 2).** Trest a OCS do fronty k odeslání s časem
klepnutí (jako konec dne). `window.confirm` v cílové obrazovce nahradit
potvrzením v obrazovce — systémový dialog zastaví překreslování hodin
u odložení a odvolání startu (1-ergonomie; nikdo neměřil, při stavbě
ověřit). Nesouhlas: 3-ux, 8-pr (nechat, web je záloha appky).
Odpočet a cíl podle nastavení telefonu, bez nastavení světle (Filip
5. 12.; 2-design chtěl světle vždy).

### 9. Slovník stavů napříč rolemi
**Shoda + hlas H1 (α 7 : 1).**

| Stav | Kapitán, rozhodčí i veřejnost |
|---|---|
| `Pozadavek` | **čeká na zapsání** (nesouhlas 1-ergonomie: *nová přihláška*, kratší) |
| `Prihlasena` | **zapsaná** |
| `Potvrzena` | **po prezenci** (pojem *prezence* zůstává) |
| `Zrusena` | tlačítko **Odhlásit {loď}** |
| výsledky | jen **předběžné / uznané**; *zamčeno*, *u rozhodčího*, *potvrzeno* z obrazovek pryč |
| sloveso pro regatu | **zapsat** (*přijmout* patří trati) |

**Jedna mapa stavů, slovo + barva, pět významů** (čeká na tebe · čeká na
druhého · v pořádku · platí venku · mimo hru), ze které čte správa, veřejný
web, tabule i appka; `slovnik.test.ts` jiný literál nepustí (vzory ze
závěru kapitána bod 6 + *Požadav*, *žadatel*, *potvrzen* mimo prezenci
a e-mail). Podmínka podpisu 2-design a 4-jazyk. Počítadla jednou funkcí
`tvar(n, …)`.

### 10. Co se dozví kapitán a veřejnost
**Shoda.** Žádná veřejná změna stavu bez věty proč; dotčený kapitán ji
vidí nejpozději s veřejností.
- Vyloučení: štítek s důvodem nebo jen kód ve výsledku (ZPJ 69) — nikdy
  dnešní cejch bez důvodu pod „Přihlášené, ještě ne na listině“
  (`sekce-lode.tsx:107-122`).
- Důvod vzetí uznání zpět veřejně (API ho už vydává, web ho skrývá).
- Deaktivace nad uznanou regatou jen s řádkem v pruhu.
- Při vzetí zpět žádný push; push po novém uznání řekne co a proč.
- Push na `zavod:`, který nikdo neposlouchá (`ZapisSprava.cs:799-839`) —
  oprava; appka musí znát *předběžné/uznané* a číst klepnutí na push.
- *Pustit ven* a push po rozjížďce vyřadit podle závěru uznání (bod 6).

### 11. Protest
**Shoda.** *Zapsat rozhodnutí protestu* povinně se jmény těch, kdo seděli
v komisi (5-jachting ustoupil od stran a pravidla jako povinných).

## Zpětné revize (do `role/ZPETNE-REVIZE.md`)
1. **Kapitán, nová loď u stolu** (dodatek-1, bod 3): pořadatel zapíše hosta,
   rozhodčí schválí do poháru před uznáním (bod 5 výš).
2. **Kapitán, bod 3 a 1:** pravdivá věta hned (bod 0); stav a důvod na
   kartě lodi zůstává prioritou fáze 1.
3. **Uznání výsledků, protestní lhůta** (hlas H5, **8 : 0**): lhůta pro celý
   závodní den — 2 h od dojezdu poslední lodi poslední rozjížďky dne nebo
   od AP nad A; zkracuje se jednou za den.
4. **Kapitán, bod 4–5:** předání podle bodu 4 výš — loď bez posádky,
   všechny vazby a klíče jiných účtů pryč (rozhodl Filip).

## Co čeká na Filipa
1. ~~Smí appka otevřít den sama?~~ **Rozhodnuto:** ne sama — upozorní
   rozhodčího, po jeho potvrzení se den otevře a znamení zazní (bod 6).
2. ~~Tmavý režim na vodě?~~ **Rozhodnuto (Filip 5. 12.):** obrazovky na
   vodě se řídí nastavením telefonu; když telefon režim neurčí, světle.
3. ~~Správce jako rozhodčí?~~ **Rozhodnuto:** ano, záměr (Filip 5. 12.);
   zápis „rozhodl rozhodčí“ u správce zůstává.
4. **Pořadí:** krok 0 hned; pak Co teď + hledání (body 1–2) — nepotřebují
   změnu modelu.

## Co čeká na Miloše (výhrada 5-jachting — poslat výslovně)
- Je regata vypsaná pod ČSJ? Vypsání slibuje odvolání (`Vypsani.cs:150`),
  kód ho popírá (`Protesty.cs:9`).
- Otáčky z megafonu: stojí v papírových PS? Bez věty v PS (ZPJ 44, 86.1(b))
  neobstojí; posádce ukazovat „uložen“, ne „nevykonán“.
- Lhůta pro celý den, lhůta pro změny bodování (ZPJ 90.3(e)).
- Kdo sedí v protestní komisi — jen hlavní rozhodčí, nebo tři?
- Telefon na palubě povinný a zákaz informací o soupeřích (ZPJ 41) do PS.
- Vyloučení podle ZPJ 69 bez zpětného DNE (jeho „odjeté zůstávají“).
- Kolik lodí přijde k prezenci za ráno a jak dlouhé je okno?

## Pořadí stavby
0. Pravdivá věta (bod 0). **Jeden edit.**
1. **Bez změny modelu:** Co teď podle úkolů (1) · hledání a kotva (2) ·
   dotykové cíle a červená (3) · *Otevřít/Uzavřít den* potvrzení a název (6)
   · mapa stavů + slovník + test (9) · push `zavod:` (10).
2. **Malé změny API:** předání v transakci (4) · host bez auto-schválení (5)
   · zástup jedním úkonem se zápisem (7) · fronta trestů a OCS (8) ·
   důvod protestu/chyby v revizi (1) · obnova beze změny hromadně (3).
3. **Po Milošovi:** protestní lhůta pro den, PS a vypsání (zpětná revize 3).

## Co se při stavbě zapomene první
- **ergonomie:** kotva a hledání i na **přihláškách regaty** (fronta u stolu),
  cíle 44 px; cesty R2, R7, R12 změřit v K/P/S před stavbou i po ní —
  co číslo zvýší, nestaví se.
- **design:** mapa stavů i na přihláškách ročníku (dnes 34× šedé *v poháru*);
  červená jen ve druhém klepnutí; rozvržení ověří Filip na telefonu venku.
- **UX:** karty podle příznaku serveru, ne role; každý slib druhé straně
  musí existovat dřív, než ho obrazovka vysloví.
- **jazyk:** `slovnik.test.ts` dřív než první nový stav — jinak se slovník
  rozejde pošesté.
- **jachting:** lhůty, otáčky, telefon a odvolání do PS a vypsání, ne jen
  do kódu.
- **psycholog:** jméno a kontakt u každé čekající věci (host, vrácená loď,
  zástup).
- **PR:** všechno z bodu 10 i do appky — je to kanál, kterým se dozví
  nejvíc lidí.
- **rizika:** zrušení klíčů a vazeb v téže transakci jako předání; trest
  a OCS do fronty.

## Zapsané nesouhlasy
- **1-ergonomie k H1:** *nová přihláška* (kratší štítek). Prohráno 1 : 7.
- **3-ux a 8-pr k H3:** nechat `window.confirm`. Prohráno 2 : 6.
- **H2 přebil Filip na α** (posádka se s lodí nekupuje); většina oborů
  hlasovala β, 5-jachting α.
- **2-design:** rozvržení na 390 pt neviděl vykreslené — podepisuje
  s ověřením na telefonu po stavbě.

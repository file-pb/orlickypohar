# Závěr konzilia — vstup návštěvníka (7. 12. 2026)

Osm oborů, tři kola, 24 posudků. Tenhle soubor shrnuje, co z nich platí.

- Nesouhlas je zapsaný, ne zahlazený.
- Kde shoda nevyšla, rozhodl moderátor, a u bodu to stojí.

**Podklady:**
- `ZADANI.md`;
- posudky `<obor>-kolo{1,2,3}.md`;
- zadání kol `KOLO2.md` a `KOLO3.md`;
- `docs/konzilium/vstup-kapitana/ZAVER.md`.

**Měřítko** je věta zadavatele: *„Mělo by to i odlišit člověka, co chce
přihlásit loď, a nebo jen fandit, aby se nám neregistrovali lidé, co
nakonec nemají loď.“* Žádné rozhodnutí níž neotevírá obecnou registraci
bez lodi.

## Typy příchozích a jejich nejkratší cesta

| Kdo | Odkud přichází | Co chce | Účet | Cesta |
|---|---|---|---|---|
| Fanoušek, rodina | Google, WhatsApp, odkaz z regaty | kdy se jede, kdo vede, mapa | ne | úvod: živá věta a pořadí hned pod hero (0 klepnutí) |
| Nový kapitán | lednová výzva, doslech | přihlásit loď | vznikne s přihláškou | výzva vede rovnou na `/prihlaska`; na úvodu tlačítko *Přihlásit loď do poháru 2027* |
| Vracející se kapitán | záložka, appka, výzva | Moje lodě, přihláška | má | hlavička *Účet* s `?kam=`; z úvodu vede na *Moje lodě* |
| Stálé jádro posádky | kód z kapitánova telefonu | vidět loď u sebe | vznikne s kódem | `/pripojeni` s ověřeným kódem: jméno, e-mail, heslo, *Přidat se do posádky {LOĎ}* |
| Přibraný na jednu regatu | pozvánka od kapitána | poslat trasu | ne | pozvánka telefonu bez účtu |
| Host na jednu regatu | vypsání, pořadatel | zkusit jednu regatu | ne | zápis v klubovně; jen věta u přihlášky (G11) |

## Co se mění

### 1. V hlavičce bude slovo *Účet* místo *Přihlásit*

Shodli se 4, 5 a 7 v kole 2; 2 změřil, že se vejde (32 px).

**Proč:** jachtař čte *přihlásit (se)* jako přihlášku do závodu.
- Doložil to 5 z vypsání; 4 našel totéž v naší nápovědě (`napoveda/page.tsx:103`).
- *Účet* člověku bez účtu řekne, že tam nepatří, a ten začne hledat
  jiné dveře.
- To funguje jen tehdy, když ty jiné dveře existují (bod 3).

Odkaz nese `?kam=` aktuální stránky. Z úvodu vede na *Moje lodě* (G1).

**Pravidlo pro slovník a test (4):**
- *účet* a *přihlášení* jsou podstatná jména;
- *loď* stojí vždycky se slovesem a předmětem (*přihlásit loď do poháru
  / na regatu*);
- holé *Přihlásit* se nepíše nikde;
- sloveso *přihlásit se* jen tam, kde je na obrazovce pole hesla.

### 2. Přihlašovací stránka: textový řádek nad formulářem, spodní blok pryč

Hlasování kola 3 dopadlo 4 : 1 (pro 1, 2, 3, 7; proti 8).

**Jak k tomu došlo:** v kole 2 byl kruhový ústup.
- 2 přešel k řádku nahoře a 7 k bloku dole.
- V kole 3 se 7 vrátil, protože jeho důvod padl spolu s ústupem 2.

**Proč:** člověk bez účtu se o sobě dozví dřív, než narazí na pole, která
vyplnit nemůže.
- Majitele účtu to stojí asi 46–50 pt posunu.
- *Přihlásit se* zůstane v prvním okně, na y 449–494. Změřil to 1
  vložením do DOM na 390 × 844.
- Správce hesel pole vyplní bez klepnutí navíc.

**Výsledný tvar:**
- Řádek je text s odkazy, bez rámečku a bez tlačítka, nejvýš na dva
  řádky.
- Nese nejvýš tři identity: *Fandíš* (účet nepotřebuješ) · *Chceš s lodí
  jet pohár?* → `/prihlaska` · *Máš kód od kapitána?* → `/pripojeni`.
- Při `?kam=` stojí nad formulářem věta, proč tu člověk je (7, 3).
  Například z `/pripojeni`: „Přihlas se a přidáme tě do posádky — kód
  máme schovaný.“
- Plné *Přihlásit se* zůstane jedinou plnou plochou (2).

### 3. Úvod: jedno obrysové tlačítko kapitána, a jen když ročník přijímá přihlášky

**Tvar:** hlasování 5 : 0 (1, 2, 3, 7, 8). Tlačítko *Přihlásit loď do
poháru 2027* stojí pod živou větou v hero.
- Cestu fanouška nese živá věta a pořadí hned pod hero (y ~409).
- Řádek se dvěma cestami by stál 88 pt místo 44 a nic by nepřidal.
- Tři cesty padly: posádka na úvod nechodí, QR ji vede rovnou na
  `/pripojeni`.

**Kdy se tlačítko ukazuje:** podle stavu ročníku, ne podle data. Shoda
kola 2, hlasování kola 3 (2, 5, 8).

| Fáze | Tlačítko |
|---|---|
| ročník přijímá přihlášky, do první regaty | výrazný obrys |
| od první regaty do konce přihlášek | druhotné |
| **v den regaty** | **schované**, úvod patří živé větě a mapě |
| mimo přihlášky | věta „Přihlášky do poháru 2028 se otevřou v lednu“ |

Hero má bílý obrys na závoji, jinde je to `.tlacitko.druhotne` (2).
**Znění je všude jedno, ze slovníku:** `prihlasitLodDoPoharu(rok, lod?)`.
Platí pro hero, ročník, ⋮ *Závodím* (první položka), řádek
na přihlášení, nadpis `/prihlaska`, náhled odkazu i výzvu (2, 4, 8).

### 4. Posádka: účet jen z kapitánova kódu, který se zamluví před poli

Shoda kola 2 (1, 3, 5, 7, 9).
- **Kudy se posádka rozdělí:** u kapitána (*vstup-kapitana* bod 8,
  *Bude loď vidět u sebe* × *Jen poveze telefon*), ne na první obrazovce
  posádky.
- Člověk s telefonem neumí pravdivě odpovědět, jestli je stálý (7).

**Tok:**
1. Kód se ověří a **zamluví** dřív, než se ukážou pole.
2. Obrazovka řekne: „Kód platí. Loď {LOĎ} na tebe počká, dokud formulář
   nedopíšeš.“
3. Účet se přihlásí hned, ověřovací mail se ověřuje později. Do
   15 minut platnosti kódu se vejít nemusí.
4. Vytvoření účtu a uplatnění kódu proběhne v jednom požadavku (9).

**Pravidla:**
- Bez platného kódu se formulář účtu neukáže.
- Žádná cesta posádky nevede na přihlášku lodi.
- Žádost bez kódu (`pozadejOLod`) účet nezakládá nikdy.
- **Strop kódu:** kapitán zadá počet účtů na téže obrazovce, kde kód
  vystavuje (výchozí 1, ovládání − 1 +). Nové účty uvidí v *Kdo se mnou
  jezdí* a může je odebrat (9, 1, 5). Dnes kód strop nemá
  (`KodySprava.cs:79`).

**Nápis:** *Přidat se do posádky {LOĎ}*. Menu a nadpis `/pripojeni`:
*Přidat se do posádky*. Účet je věta pod tlačítkem: „S tím ti vznikne
účet, jen pro tuhle loď.“
- **Rozhodl moderátor, není to shoda.** 4 přijal *do posádky* od 3, a 3
  zároveň přijal *k posádce* od 4.
- Platí *do posádky*, protože je to přesně fráze kapitána (*Přidat do
  posádky*). Obě strany pak mají jedno sousloví.

**Chyby kódu mají vlastní pravdivou větu, bez viny pro člověka (7):**
- kód vypršel;
- kód vyčerpal strop („Kód už použil někdo jiný. Požádej kapitána o nový,
  je to běžné.“);
- kód nikdy neplatil.

### 5. Papír u prezence nezakládá účty — moderátorská syntéza

Hlasování kola 3 bylo 4 : 1 pro pozvánku telefonu (1, 5, 7, 9).
**3** nesouhlasil s doloženou námitkou: pozvánka telefonu patří jedné lodi
a vydává ji kapitán po schválení (*vstup-kapitana* bod 12). Jeden papír
pro celé startovní pole ji nést nemůže. **Oba argumenty jsou pravdivé.**

Proto:
- **Pozvánku telefonu rozdává kapitán svým přibraným lidem**, ne pořadatel
  papírem.
- **Pořadatelův papír na stole, pokud vůbec bude,** nese jen adresu
  `/pripojeni` bez kódu a větu „Kód ti ukáže kapitán v telefonu“ (3).
  Kód z papíru účet nezaloží, protože žádný nenese.
- **Dokud není appka pro iPhone**, pozvánka telefonu otevře na každém
  telefonu webovou stránku, která řekne pravdu. Na iPhonu například
  „appka je zatím jen pro Android“ (7). Odkaz nesmí skončit v obchodě,
  kde appka není.
- QR pro trasu pořadatel nerozdává (5, 1).

Je to **syntéza, ne shoda**. Celou ji nikdo neposoudil.

### 6. „Účet s tímhle e-mailem už existuje“: nejdřív heslo, pak pravda

Hlasování kola 3 bylo 5 : 0 (1, 3, 4, 7, 9).
- **Jak k tomu došlo:** v kole 2 byl kruhový ústup. 9 ustoupil k pravdě,
  zatímco 3, 4 a 7 se posunuli k utajení.
- **Rozhodla cena.** Utajení by stálo přerušení přes poštu u **každého
  nováčka**. Rozepsaná loď přitom žije jen v cookie na 30 min
  (`odeslat/route.ts:28`). Mail otevřený v Gmailu by ji ztratil (3).

**Tok:**
1. Nejdřív se zkusí přihlásit se zadaným heslem
   (`prihlaseni-heslem.ts:165`). Když sedí, pokračuje se s lodí a hláška
   se vůbec neukáže (9).
2. Když heslo nesedí, ukáže se pravdivá hláška (4, 7): „Na tenhle e-mail
   už u poháru účet je — možná jsi přihlášku začal dřív. Přihlas se svým
   heslem, vyplněná loď počká půl hodiny. Heslo nepamatuješ? Nastav si
   nové.“
3. Majitel adresy dostane mail **„Přihláška lodi s tvým e-mailem“**, bez
   slov *potvrď* a *ověř* (4).
4. Pokus se počítá do limitu na adresu i na IP (bod 7).

### 7. Limity: oprava IP a limit před poštou — podmínka stavby

Ověřil 9 v konfiguraci, moderátor dodatečně na serveru: Traefik má
`FORWARDEDHEADERS_TRUSTEDIPS` s rozsahy Cloudflaru.

**Co je špatně:** `web/lib/limit-ip.ts:22` bere první položku
`X-Forwarded-For`, a tu píše klient.
- Poctivý návštěvník dostane svou IP.
- Skript, který podvrhne hlavičku, limit obejde.
- Nepřihlášený POST na `…/prihlaska/odeslat` mine i zónu `render` v nginx
  (`deploy/cache/default.conf:90–93`).
- Jediná skutečná brzda je Traefik: 30 požadavků za sekundu na IP.

**Co se mění:**
1. **`ipZPozadavku` čte `cf-connecting-ip`**, stejně jako Traefik
   a nginx. Je to jeden řádek.
2. **Limit na IP i na e-mailovou adresu v Postgresu**, ne v paměti
   procesu. Na adresu nejvýš 1 mail za 24 h, na IP strop, a obojí
   **před** voláním `zalozUcet`.
3. **Proč je to podmínka:** platforma od 6. 12. drží na poštu ze Zitadelu
   globální strop 30 mailů za hodinu (`platform/scripts/egress.sh`,
   `6a9f8df`).
   - Skript se ~30 přihláškami za hodinu ho vyčerpá všem.
   - Ověřovací mail ani obnova hesla pak nedojdou nikomu, a obrazovka
     přitom řekne „poslali jsme ti mail“.

Dokud body 1 a 2 neplatí, nestaví se nic dalšího, co posílá poštu na
zadanou adresu: mail z bodu 6 ani účet posádky.

### 8. Úklid účtů bez lodi — dřív než kód posádky a dřív než výzva

Shoda kola 2 (9; 3 a 7 to podepřeli i jako opravu zážitku).
- **Úklid:** jednou denně se smaže účet, který nemá vazbu k lodi, žádnou
  čekající přihlášku ani žádost a je starší 7 dní.
- Počet smazaných se ukáže ve správě.
- Teprve to číslo rozhodne, jestli se vyplatí přestavba pořadí (loď
  nejdřív, účet po ní).
- Neúspěšné přihlášení po založení účtu (`odeslat/route.ts:170–172`)
  dostane vysvětlení a předvyplněné jméno, ne holé přihlášení (3).

### 9. Lišty partnerů a počasí na třech formulářích nebudou

Shoda kola 2 (1, 2, 8; 9 bez námitky).
- Týká se `/prihlaseni`, `/prihlaska` a `/pripojeni`.
- **Změřeno na produkci `a5de9cbc`, 390 × 844** (2, 7, 8 shodně): z tlačítka
  cesty bez účtu je nad lištou partnerů vidět **12 pt ze 45**.
- Slib partnerům obstojí (8). Platí za zobrazení na sdílených stránkách,
  ne na úkonových, a logo přes tlačítko jim škodí.
- Písemný slib „na každé stránce“ v repozitáři není. Kdyby existoval,
  rozhoduje smlouva.

### 10. Opravy bez sporu (G1–G11)

1. *Účet* v hlavičce s `?kam=`.
2. Úvod a ⋮ *Závodím* dostanou cestu k přihlášce lodi (bod 3).
3. Na `/serie/2027` místo šedé věty `.tlacitko.druhotne`.
4. `pozadejOLod` nepřihlášenému nelže „Přihlášení vypršelo“ a *Kód nemáš?*
   se mu nenabízí. Text: „K žádosti potřebuješ účet. Řekni si kapitánovi
   o kód a přidej se do posádky s ním.“ (4)
5. Obrazovky neslibují „výzvu na úvodní stránce“, dokud tam není.
6. *Moje lodě* nepřihlášenému nabídne tři cesty: „Svoje lodě uvidíš po
   přihlášení.“
7. Slova *registrace* a *potvrdit* zmizí z obrazovek. Test se rozšíří
   o `/(?<!\p{L})[Rr]egistrac/u`.
8. Vlastní texty se upraví podle pravidla z bodu 1.
9. Česká stránka pro 429 s *Zkusit znovu*. Strop v nginx zůstává.
10. Náhled odkazu `og:*`:
    - obrázek je fotka z Orlíku, ne snímek s daty;
    - popis regaty se skládá z dat;
    - `/prihlaska` má vlastní titulek s tímtéž zněním jako tlačítko.
11. Věta před přihláškou (5 ověřil, že je pravdivá): „Přihláškou do poháru
    nic neplatíš. Startovné se platí na každé regatě u zápisu. Nemusíš jet
    všechny regaty; vynechaná se počítá jako neúčast. Licenci svazu
    nepotřebuješ, jede se podle závodních pravidel a na vlastní
    nebezpečí.“ Obsah může změnit odpověď na otázku 1 níž.

Mail z přihlášky vrací člověka k rozepsané lodi. Nad formulářem přihlášky
je odkaz *Už máš účet?* (3).

## Pořadí stavby

1. **Slovník a test** (bod 1, G7, G8). Musí vzniknout dřív než nové věty,
   jinak se rozjedou (4).
2. **Opravy bez pošty:**
   - hlavička *Účet*;
   - přihlašovací stránka (2);
   - úvod (3);
   - lišty (9);
   - G2–G6, G9–G11.
3. **Limity** (bod 7), **úklid** (bod 8) a počítadlo zahozených mailů ve
   správě.
4. **Až potom věci, které posílají poštu:** mail majiteli (bod 6) a účet
   posádky s kódem (bod 4).

## Co se nemění

- **Rámec:** účet vzniká jen s přihláškou lodi nebo s kapitánovým kódem.
  Fanoušek účet nepotřebuje.
- **Rozhodnutí *vstup-kapitana*:** jeden formulář přihlášky, slovník,
  kapitána určuje správce ročníku.
- **Host do rozcestníku nepatří** (2, 7, 8, 5). Je to věta u přihlášky
  a zápis v klubovně.
- **15 minut platnosti kódu** se neprodlužuje (9). Řeší to zamluvení
  (bod 4).

## Co čeká na Filipa

1. **Výchozí jazyk instance Zitadel na češtinu.** Stránka *Welcome back!*
   pro nepřihlášeného je anglicky. Je to nastavení u poskytovatele, ne
   kód. Do té doby se k odkazu „pokračuj na stránce účtů“ připíše
   „(zatím anglicky)“ (4).
2. **Úklid produkce před lednovou výzvou** (8, podmínka):
   - pruh *Ukázková data*;
   - zkušební lodě „ZKOUŠKA — smazat“ a „test3“;
   - „Právě se jede 4. rozjížďka“ na Jarním větru v prosinci (vada
     stavu).
   - Facebook a WhatsApp drží první náhled odkazu v mezipaměti.
3. **Strop pošty 30 za hodinu** (bod 7) tiše zahazuje. Správa má ukázat
   počet zahozených spojení (`egress.sh --stav`, DPT=587) (9). Konzilium
   doporučuje zachovat strop a doplnit limit před poštou, ne strop
   zvednout.

## Co čeká na Miloše (a Filipa)

1. **Platí v roce 2027 dál zápis lodi u stolu v klubovně?** Do roku 2026
   platilo „Předregistrace není“ (`OPONENTURA-ROZHODCI.md:442`).
   - Výzva i věta G11 to buď nabídnou, nebo výslovně napíšou, že
     přihláška předem přes web je nově jediná cesta.
   - Do odpovědi výzva neodchází (5).
2. **Ve výzvě psát `orlickypohar.klihovka.cz/prihlaska`**, ne adresu úvodu
   ani `/serie/2027/prihlaska`. Krátká adresa přežije i příští rok (8).

## Co se při stavbě zapomene první

- **Ergonomie:** po stavbě přeměřit i v nejnižším skutečném okně, tedy
  **390 × 664** (Safari s lištami), vedle 390 × 844 a 360 × 780. Dnešní
  záplata prošla ve 844 a na telefonu ne.
- **Design:** kontrast bílého obrysu v hero proti nejsvětlejšímu místu
  všech tří fotek, ve světlém i tmavém vzhledu.
- **UX:** věta podle `?kam=` na přihlášení. Bez ní obě větve skončí na
  obecném přihlášení, a z toho se dnes jde k přihlášce lodi, kterou
  člověk nemá.
- **Jazyk:** staré věty s holým *přihlásit (se)*, které z nových obrazovek
  nejsou vidět:
  - `napoveda/page.tsx:103`;
  - `moje-lode/page.tsx:132`;
  - `prihlasky/page.tsx:142`.
  - Opraví je jen test, a proto musí vzniknout první.
- **Jachting:** odpověď Miloše, jestli zápis u stolu platí, ještě před
  výzvou.
- **Psycholog:** vlastní pravdivá věta pro každou chybu kódu (vypršel,
  vyčerpaný, neplatný) a věta „proč tu jsi“. Nikdo nevidí, že chybí.
- **PR:** náhled `/prihlaska` a úklid produkce dřív, než odejde výzva.
- **Rizika:** zahozený mail nad stropem je tiché selhání. Úklid účtů bez
  lodi musí běžet dřív, než se otevře kód posádky.

## Zapsané nesouhlasy

- **8 k bodu 2:** drží blok pod formulářem. Až hlavička řekne *Účet*,
  budou sem chodit hlavně lidé s účtem a cestu bez účtu ponesou úvod
  a výzva. **Přijato bylo:** řádek nahoře (4 : 1), protože nese i člověka
  z `?kam=` a lidi s účtem stojí jen posun.
- **1 k bodu 5:** dokud appka není pro iPhone, je pozvánka telefonu cesta
  jen pro posádku s Androidem.
  - Safari na iPhonu po zhasnutí displeje přestane posílat polohu. Je to
    známé chování iOS, v tomhle běhu neměřené.
  - Papír ani pozvánka to nesmí zamlčet. Přijato jako podmínka v bodu 5.
- **3 k bodu 5:** hlasoval pro papír s adresou `/pripojeni` bez kódu.
  Zapracováno do syntézy.
- **3 k bodu 6** (podmíněná, platí jen pokud by se návrh někdy otočil
  k utajení): stavět ho jedině s lodí uloženou na serveru, ne v cookie.

### Rozhodl Filip 11. 12. 2026 večer

- **Web půjde ven s ostrými daty do lednové výzvy**, zatím pod dnešní
  adresou `orlickypohar.klihovka.cz`. Vlastní doména se rozhodne
  s Milošem; do té doby se nic nekupuje ani nepřesměrovává.
- **Ročník 2027 se zveřejní i s nejistými termíny.** Výzva bez cíle nemá
  kam vést — bez něj by lidé přišli na ročník 2026 a neměli kam kliknout.
- **Zkušební data na produkci se smažou** (lodě „ZKOUŠKA — smazat"
  a „test3", vymyšlený průběh Jarního větru). Filip to odsouhlasil
  výslovně; skutečných dat se to netýká.
- **Strop pošty 30 zpráv za hodinu zůstane a před poštu přijde fronta,
  která dávkuje.** Pošle se, co se do stropu vejde, počká hodinu a půl
  a jede další dávka — *„tím nic neztratíš a všechny maily odejdou"*.
  U těchhle výzev na hodině nezáleží. Ve správě bude vidět, kolik mailů
  zrovna čeká.

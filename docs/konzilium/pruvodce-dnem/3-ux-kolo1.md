# 3-ux — kolo 1

## Co je dobře

1. **Fáze dne už jednou z dat odvodit šly** — tabule (`obrazovka.tsx:311-319`)
   bez nového stavu v API. Průvodce nemusí čekat na endpoint „fáze dne".
2. **Okno regaty má adresu a nikdo na ní nebydlí** (`zavod/[zavod]/page.tsx`
   jen přesměruje, `co-smim.ts:427`); drobečky už vedou tam.
3. **Dílčí osy jsou hotové** (rozjížďka, trať, přihlášky, brána) — průvodce
   je osa z jejich verdiktů, obsah znovu nekreslí.
4. **Vzory z Lodí živě a brány**: tah jen ze živého zdroje (závěr bod 7)
   a podmínky uznání na serveru (`Uznani.cs:217-278`). Průvodce je čte,
   nemá je podruhé.

## Co je špatně

- **Nález** — Den nemá jednu pravdu o tom, co je na řadě (*Mezery* 1).
  Průvodce složený ve webu z pěti volání ukáže fázi z chvíle načtení,
  a podle `SCENARE-OVLADANI.md` ř. ~880–895 platí bez výjimky: *po vlastní
  akci se obrazovka obnoví, po cizí nikdy*. Filipova cesta je ale cesta
  cizích akcí: start, dojezdy a „Jedeme do přístavu" dělá appka.
- **Proč to vadí** — Rozhodčí, který nechal počítač otevřený od rána, se
  vrátí k „Otevřít den". Průvodce se špatnou fází navádí na špatný úkon,
  a to je horší než žádný.
- **Návrh** — Fázi odvozovat na jediném místě (`web/lib/den-regaty.ts`, jako
  `karta-rozjizdky.ts`) při každém načtení a u fáze napsat, z kdy je
  („stav z 14:02"). Ve fázi *Na vodě* se obnovuje stejnou cestou jako
  přehled pole (`/snimek`, 5 s) a tah se po návratu přepne sám. Když jedna
  složka nepřijde, fáze je „nevím, …se nepodařilo načíst", ne odhad
  z výchozí hodnoty.

- **Nález** — Předávka mezi zařízeními je pro web neviditelná. „Jedeme do
  přístavu" web nespustí ani neukáže (*Kroky dne* 6, *Mezery* 6);
  `DuvodKonceDne`, `KonecDnePuvodniKonecOkna` a 15 min na vrácení nejsou
  nikde. Opačným směrem (web → appka) průvodce neřekne, co appka uvidí:
  appka okno jen čte a před otevřením hlásí „čeká na rozpravu".
- **Proč to vadí** — Filipovo *„přejde zase k počítači"* stojí na tomhle
  předělu. Bez něj průvodce neví, že den přešel na břeh, a rozhodčí neví,
  jestli „Jedeme do přístavu" doletělo (offline fronta).
- **Návrh** — Předěl jako zastávka osy s časem a důvodem: *„Do přístavu
  14:02 (rozhodčí, v appce) · vrátit jde do 14:17 · záznam skončí 15:32"*.
  Data API má; chybí-li v DTO, je to aditivní pole. U *Otevřít den* věta
  *„od teď appka zaznamenává; start řídíš v appce"*.

- **Nález** — Rozprava není v datech, je to otevření okna (*Mezery* 2,
  `POST …/okna/rozprava`). Filip popisuje *„otevřu den, … pak by se měla
  rozsvítit rozprava"* jako dva kroky.
- **Proč to vadí** — Dvě zastávky = jednu nemá z čeho rozsvítit: buď klepnutí
  navíc (proti zadání), nebo svítí podle hodin a lže.
- **Návrh** — Jedna zastávka *Otevřít den* („obvykle při rozpravě", závěr
  Lodí živě bod 11), kontroly v *Přípravě*. Nový stav jen když Filip potvrdí,
  že se rozprava a otevření dne v praxi rozcházejí.

- **Nález** — Tentýž úkon by měl dvě místa: *Otevřít / Uzavřít den* jsou
  podle závěru Lodí živě v Lodích na vodě (body 11–12), uznání v bráně,
  *Odjeto / Zveřejnit* v patě. Průvodce, který je „taky umí", je zkopíruje.
- **Proč to vadí** — Dvě místa = dvě věty následku a dvě sady práv, jedna
  zastará (srov. Z3). A které tlačítko je „to pravé"?
- **Návrh** — Úkon má jedno místo. Průvodce vlastní jen úkony dne, které
  jinde nebydlí: *Otevřít den* a *Uzavřít den* se z Lodí na vodě stěhují
  sem a Lodě na vodě zůstanou čistý přehled pole. Ostatní kroky jsou na
  průvodci **odkaz s verdiktem** do karty („Trať · přijatá ✓", „Rozjížďka 3
  · čeká na schválení → karta"). Karta má odkaz *Zpět na den*.

- **Nález** — Role nejsou na jednom zařízení. Ve fázi *Na vodě* je rozhodčí
  v appce a u počítače zůstal pořadatel, nebo nikdo. Pořadatel nesmí uznat
  (bez `poradatelUznava`), rozhodčí podle webu nesmí uzavřít den (Z3, ač ho
  API pustí, *Mezery* 10).
- **Proč to vadí** — Osa pro každou roli rozbije den na dva příběhy;
  společná osa bez jména tahu vyzve pořadatele k úkonu, který server odmítne.
- **Návrh** — Jedna osa pro všechny a u tahu vždy **kdo**: *„na tahu jsi ty"*
  s tlačítkem, nebo *„čeká se na rozhodčího — v appce"* bez tlačítka.
  Rozhodčí a pořadatel v jedné osobě vidí obojí jako svoje. Pomocník
  průvodce nepotřebuje, má cílovou obrazovku.

- **Nález** — Den (okno, `den`) a regata (uznání, *Odjeto*, publikace) jsou
  dvě úrovně; vícedenní pohled chybí a automat po 2 dnech se neohlásí
  (*Mezery* 11, 12).
- **Proč to vadí** — U dvoudenní regaty by osa večer prvního dne nabídla
  uznání, které patří na konec, nebo ráno začala znovu od přípravy.
- **Návrh** — Osa regaty nese osu dne: nahoře *Den 1 z 2 · uzavřený ·
  Den 2 · na řadě*, pod tím osa dnešního dne. Zastávky *Uznání → Odjeto →
  Zveřejnit* se rozsvítí jen v posledním dni. Termín automatu je viditelný
  dopředu („jinak se uzavře samo 11. 12. v 18:00").

- **Nález** — Kontroly „jestli to legislativně držím" by slibovaly víc, než
  software ví. Vypsání obsah nekontroluje (*Mezery* 4), souhlas s pravidly se
  nevynucuje (*Kroky* 1), protest nemá záznam (*Mezery* 8).
- **Proč to vadí** — Zelené „vše splněno" z dat, která to netvrdí, dá
  jistotu, kterou nikdo neověřil; web bránící kroku, který API pustí, není
  kontrola (Z3).
- **Návrh** — Každá kontrola nese, odkud ví: **brání** jen to, co vynucuje
  server. **Upozorní** to, co web vidí z dat („směrnice nevisí"). Co nevidí
  nikdo, je **připomínka** bez fajfky („protesty: hlídá se jen lhůta").
  Výčet pravidel nechávám 5-jachting.

- **Nález** — Dnešní průchod: šest obrazovek správy a appka (Vypsání,
  Směrnice, Přihlášky, Trať, Lodě živě, appka, Rozjížďky s branou, znovu Lodě
  živě, pata), mezi nimi jen pruh úkonů bez stavu (`pruh-ukonu.tsx:33`).
  Počítáno z *Kroků dne*, klepnutí neměří 3-ux.
- **Proč to vadí** — Kterou obrazovku otevřít teď, musí rozhodčí vědět sám;
  přesně to „vést mě dnem" chybí, a nic neřekne, že je hotovo.
- **Návrh** — Průvodce jako jediný vstup do regaty (místo `kamNaRegate`),
  pruh úkonů zůstane. Měřítko makety: z průvodce ke každému úkonu dne
  **jedním klepnutím** a z karty zpět taky jedním.

- **Nález (rámec 4)** — Start z počítače proti Z1 je druhé místo pro úkon
  s velitelským časem (R19): dvě místa, dvě pravdy o startu.
- **Návrh** — Nerozhoduji. Jestli ano, tak jen jako *převzetí velení* se
  stejným zámkem jako v appce a průvodce ukáže, **kdo velí** (*Mezery* 9).

## Můj návrh průvodce

**Bydlí v okně regaty** (varianta b). Osa regaty po dnech, pod ní osa dne,
věta „na koho se čeká", nejvýš jedno tlačítko tahu, pod tím verdikty karet
jako řádky s odkazem. Pruh úkonů zůstává.

1. **Příprava** — Trať · Přihlášky · Směrnice · Telefony s verdiktem
   a značkou brání / upozorní / připomínka. Tah: *Otevřít den* (závěr bod 11).
2. **Na vodě** — verdikt pole z Lodí na vodě (věta, pás počtů, odkaz),
   pás rozjížděk, kdo velí. Tah: **nikdo na webu** — *„řídí appka"*. Obnova 5 s.
3. **Do přístavu** — předěl s časem, důvodem a 15min vrácením; z appky.
4. **U počítače** — rozjížďky ke schválení, protestní lhůta, uznání. Tah:
   rozhodčí, odkaz do karty; pořadatel vidí *„čeká se na rozhodčího"*.
5. **Uzavření** — *Uzavřít den* (závěr bod 12, `zbylo` vypsané); v posledním
   dni Uznáno → Odjeto → Zveřejnit. Konec *„Hotovo."* bez dalšího tlačítka.

Odklad a zrušení žijí v pásu rozjížděk; vrácené „Jedeme do přístavu" vrátí
fázi 3 → 2 samo z dat; zrušená regata = osa zešedne, věta s důvodem.

## Co bych potřeboval vědět

- **Filip:** Kdo sedí u počítače, když je rozhodčí na vodě, pořadatel
  nebo nikdo? Podle toho má fáze *Na vodě* na webu tah, nebo jen stav.
- **Filip:** Nastává rozprava bez otevření dne nebo naopak? Jestli ne,
  rozprava je jen popisek zastávky, ne stav.
- **5-jachting:** Které kontroly před otevřením dne musí bránit a které
  jen upozornit? Ptám se kvůli kategoriím brání / upozorní / připomínka.
- **9-rizika:** Smí web bránit krokem, který API pustí? Já říkám ne,
  takové pravidlo musí na server, jinak je to druhé Z3.
- **1-ergonomie:** Vejde se osa regaty, osa dne a řádky verdiktů na 1280 px
  bez rolování, a jak na telefonu?
- **4-jazyk:** Jméno průvodce a zastávek, hlavně předělu *Do přístavu*
  (je to stav, ne úkon).

## Čeho se nedotýkám

- Klepnutí a rozvržení (1-ergonomie), vzhled osy (2-design), jména (4-jazyk),
  výčet kontrol (5-jachting), nevratnost (9-rizika), důvěra (7-psycholog).
- Appku a tabuli (pravidla 7 a 8). Start z počítače jen komentuji.

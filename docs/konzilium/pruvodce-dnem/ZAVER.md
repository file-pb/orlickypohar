# Závěr konzilia „Průvodce dnem regaty" (9. 12. 2026)

U stolu bylo sedm oborů a proběhla tři kola: ergonomie, design, UX, jazyk,
jachting a ČSJ, psycholog, rizika. Posudky leží v tomhle adresáři,
podklad je `PODKLADY.md`, zadání `ZADANI.md`.

**Čím to začalo.** Filip na maketu Lodí na vodě odpověděl, že má-li být
panel průvodcem dne, má rozhodčího **vést**: *„předtím, než otevřu den,
jaký je stav … rozprava … ověřovat stavy, jestli to legislativně držím …
navigovat na vyhodnocení výsledků a ve finále uzavření dne — a pak už se
jde do hospody na pivko"*, a *„ať je to co nejkratší, ať má co nejméně
práce, ať je to co nejvíc jasné"*. Podle téhle věty se poměřovalo všechno
níž.

**Jednou větou:** okno regaty, které dnes jen přesměruje, se stane **Dnem
regaty**. Nahoře má osu pěti zastávek, pod ní kartu té, která svítí,
a v ní nejvýš jedno tlačítko, to, které je na řadě. Den končí zastávkou
*Hotovo*, kterou rozsvítí data, ne klepnutí.

## Rozhodnutí

### 1. Kde: okno regaty, jméno „Den regaty"

- Bydlí na `sprava/[serie]/zavod/[zavod]`, místo dnešního přesměrování
  (`kamNaRegate`, `co-smim.ts:427`). Obrazovka nepřibude, jen se naplní
  ta prázdná (7 : 0).
- V pruhu úkonů je **Den** na prvním místě. Přihlášky, Trať, Rozjížďky,
  Lodě na vodě, Vypsání a Směrnice zůstávají jako cíle odkazů a každá
  dostane odkaz **Zpět na den**, který vede rovnou na aktuální fázi.
- Jméno „průvodce" je jméno funkce. Na obrazovce stojí **Den regaty**.
- Je **jeden pro všechny role**. Kdo je na tahu, je zvýrazněný, ostatní
  vidí „čeká se na …". Jméno na tahu stojí v prvním pádu za dvojtečkou
  („Na tahu: Jana Nováková · …"), aby se nic neskloňovalo strojem.

### 2. Osa dne: Příprava · Rozprava · Na vodě · Výsledky · Hotovo

Hlasováno **4 : 3 pro pět zastávek** (H1). Proti byli 1-ergonomie, 2-design
a 3-ux: Přípravu i Rozpravu odškrtne tentýž doklad, otevřené okno. Pro byli
4, 5, 7 a 9: Příprava je Filipova vlastní část dne, má jiného hráče na tahu
(pořadatele) a hlavně **ráno nesvítí zastávka s nevratným tlačítkem**
(7-psycholog). Z prohraného názoru platí podmínka 2-design: **Příprava se
vyplní jen spolu s Rozpravou**, nikdy nezůstane prázdná za plnou Rozpravou
kvůli visícímu upozornění.

| Zastávka | Co v ní je | Na tahu | Odškrtne ji |
|---|---|---|---|
| **Příprava** | dlaždice kontrol: vypsání, směrnice, trať, listina, telefony, velitel a pomocník; brání / upozorní | pořadatel (trať přijímá rozhodčí) | otevřené okno |
| **Rozprava** | tlačítko **Otevřít den** s druhým klepnutím, viditelnost poloh ve stejném formuláři | ten, kdo otevírá | otevřené okno, pod zastávkou čas |
| **Na vodě** | kdo velí, pás rozjížděk, verdikt pole z Lodí na vodě + odkaz; **bez tlačítka**, „Na tahu: appka na vodě · 2. rozjížďka jede" | appka | *Jedeme do přístavu* |
| **Výsledky** | hlava: *do přístavu 15:12 · vrátit jde do 15:27* a co vrácení nevrátí; rozjížďky ke schválení, lhůta, **brána uznání** | rozhodčí | uznáno (poslední den) / lhůta dne uplynula |
| **Hotovo** | souhrn dne, bez tlačítka | nikdo | data |

- **Jedeme do přístavu není zastávka.** Je to předěl: značka `kotva` na
  spojnici mezi *Na vodě* a *Výsledky* (obrys `--pozor-pismo`, dokud jde
  vrátit, pak plná) a zároveň hlava fáze Výsledky. Moderátorská syntéza
  2-design a ostatních.
- **Gramatika stavů** (2-design, 7 : 0 už v kole 2):
  - plná = hotovo;
  - velká s prstencem = na řadě;
  - obrys `--tlumeny` = čeká, **ne `--linka`** (1,32 : 1 na slunci zmizí);
  - čárkovaný obrys s **?** = neznámo.

  Barva je jen třetí kanál.
- Stavy se jmenují **hotovo · na řadě · čeká · neznámo**, stejně jako na
  ose rozjížďky.
- Jména zastávek jsou **časy dne**, ne události. „Rozprava proběhla"
  ani „všichni v přístavu" se netvrdí, protože to data nevědí (4-jazyk).

### 3. Vícedenní regata: osa dne, regata jako hlavička

- Hlavní je osa dne. Nad ní je jeden řádek **„2. den ze 2"**, který místo
  nezabere (1-ergonomie, 7 : 0).
- **Hotovo svítí každý den** (H3, 7 : 0). V den, který není poslední, se
  rozsvítí, když nic nevisí a uplynula **lhůta za ten den**. Věta:
  **„1. den hotový · zítra rozprava 9:30 · uznání po 2. dni"**. Ikona
  `hotovo`, `pohar` až po uznání v posledním dni.
- **Protestní lhůta se počítá po dnech.** Dnes se bere maximum přes celou
  regatu (`Uznani.cs:174-175`), takže v sobotu večer se žádná lhůta
  neukáže. Bez téhle opravy rozsvítí H3 Hotovo prvního dne bez lhůty
  (podmínka 5-jachting).
- **Číslo dne se bere z kalendáře** (`Datum…DatumKonce`), ne z `okno.Den`
  (`OknaSprava.cs:95`). Okno zavřené a znovu otevřené týž den počítadlo
  posune (9-rizika).
- `DatumKonce` je nepovinné (`Zavod.cs:333`). Vícedenní regata bez
  vyplněného konce by si zablokovala druhý den, proto Příprava upozorní:
  „regata má 1 den — jede se i zítra?" (5-jachting).

### 4. Jeden nevratný úkon naráz

- V Dni regaty je **vždy nejvýš jedno nevratné tlačítko**, to, které je na
  řadě. Ostatní se nevykreslí, ani šedé (7 : 0, třetí cesta mezi 9-rizika
  a ostatními).
- Tlačítko nese **ikonu a jméno svého úkonu** (*Otevřít den*, *Uznat
  výsledky*), nikdy „Pokračovat".
- Druhé klepnutí jde přes `druhe-klepnuti.tsx`, **rozbalí se pod první**,
  ne na jeho místo. Je odsazené, má ≥ 44 px a **jmenuje předmět** (regatu
  a den) **a každý zámek**, který úkon zamkne.
- Tlačítko tahu stojí **nad dlaždicemi kontrol a nad ohybem**, při 390 pt
  i při 1280 × 800. Pět dlaždic zabere ~220 px a tlačítko pod nimi by
  spadlo (1-ergonomie, 2-design).
- Tlačítka visí na příznacích `smi*` z API, ne na právech opsaných
  v `co-smim.ts` (9-rizika). Ta se už jednou rozešla (Z3).
- **Formulář tahu nese fázi, ze které byl vykreslen.** Vidí-li server jinou,
  nic neudělá a vrátí Den s aktuální fází. Jinak počítač nechaný otevřený
  od rána ukáže po návratu z vody *Otevřít den* na místě tahu
  (1-ergonomie). Automatická obnova se s nevratným tlačítkem nesmí potkat.

### 5. Otevřít den (zastávka Rozprava)

- Jeden úkon. Rozprava a otevření dne jsou v datech totéž a nové
  potvrzení rozpravy nevzniká (7 : 0).
- **Věta druhého klepnutí jmenuje listinu jako první zámek**, protože
  Lodě živě ji vynechaly (9-rizika):
  *„Otevřít den Zkušební regaty (sobota 12. 12.)? Startovní listinu pak mění
  jen rozhodčí. Posádky uvidí jen sebe, ven nic. Telefony od teď posílají
  polohu."* Upozornění z Přípravy, která visí, stojí ve stejné větě.
- **Brání jen omyl, a to na serveru** (fakta potvrzená v kole 3; kontroly
  vrací server ve tvaru `podminky` jako u uznání):
  1. regata zrušená;
  2. regata mimo stav `Vypsany` a `Odjety` (odjetou pustit musí, jezdí se
     i na ní, `KonecDneSprava.cs:177`);
  3. dnešek (Praha) mimo `Datum…DatumKonce ?? Datum`, **bez ±1 dne**,
     protože 24hodinovka přetéká koncem okna (`Uzavirani.cs:52-54`);
  4. regata už uznaná (cesta ven: vzít uznání zpět).

  Věta odmítnutí jmenuje regatu a den: *„Nejde: Zkušební regata je
  12.–13. 12., dnes je 9. 12."*
- **„Okno už běží" brána není.** Druhá rozprava dnes záměrně vrací běžící
  okno (`OknaSprava.cs:66-69, 87-88`). Souběh dvou požadavků naráz řeší
  **`ZamekRegaty`** kolem otevření, stejně jako u konce dne. Dnes tam je
  `CountAsync + 1` bez zámku (oprava 9-rizika v kole 3, 3-ux souhlasí).
- **Jen upozorní:** směrnice nevyvěšená (ZPJ 25.1 ji chce před závoděním,
  ne před rozpravou), trať nepřijatá (ZPJ 27.1, do vyzývacího znamení),
  nevyřízené přihlášky, velitel, pomocník, souhlasy, telefony.
- Viditelnost poloh se volí **v témž formuláři** jako druhé klepnutí.
  Samostatné *Uložit* zmizí (Lodě živě, bod 11).

### 6. Hotovo a slovo „uzavřít"

- **Tlačítko „Uzavřít den" nevzniká** (7 : 0). Slovo mělo v kódu tři
  významy (zavření okna poloh, konec na vodě, Filipův konec dne)
  a v průvodci by sliboval pivo v půli odpoledne.
- **Zavření okna se jmenuje _Ukončit záznam poloh_.** Smí ho jen
  pořadatel, na Lodích na vodě. V Dni regaty je to stav *„záznam poloh
  skončí 16:42"*. **Mění se tím bod 12 závěru Lodí živě.**
- **Odjeto se k uznání nepřibalí.** Uznání je vratné, Odjeto u pohárové
  regaty ne (`Kalendar.ProcNejdeZpetZOdjete`). Dělá ho *Jedeme do přístavu*
  s „regata končí", jinak automat (9-rizika).
- **Hotovo rozsvítí data**: uznáno (poslední den), nebo lhůta dne uplynula
  a nic nevisí. Jinak zastávka řekne, co visí a na koho se čeká.
- **Věta Hotova: „Den je hotový. Nic na tebe nečeká."** (H6, 6 : 0,
  2-design se zdržel.) Bez přípitku od softwaru: „Na zdraví" nad dnem
  s převrženou lodí vyzní necitlivě (7-psycholog).

### 7. Uznání: brána se stěhuje do Dne regaty

H2 skončilo **3 : 3**:
- pro (a), v průvodci: 1-ergonomie, 2-design a 9-rizika, ten s podmínkou;
- pro (b), v bráně: 3-ux, 5-jachting a 7-psycholog;
- 4-jazyk se zdržel.

**Moderátorské rozhodnutí, syntéza:** brána uznání se do zastávky
*Výsledky* **přestěhuje celá jako táž komponenta** (`brana.tsx`, dlaždice,
osa lhůty, agenda, zápis protestu, `BlokUznani`) nad týmž `GET …/uznani`.
Z karty Rozjížďky tlačítko *Uznat* **zmizí** a zůstane tam stav s odkazem
*Zpět na den*. Tím platí podmínka 9-rizika (jedno místo), i to, co hájila
strana (b): u uznání je na očích celý podklad, žádná kopie se nerozejde
a úkon má jedno místo. Klepnutí navíc odpadá. Tlačítko zní **Uznat
výsledky**.

- **Prohlášení o protestech** (H5, 7 : 0): věta, kterou rozhodčí stvrdí
  samotným úkonem, ne zaškrtávátko: *„Uznávám. Žádný protest ani žádost
  o nápravu nečeká na projednání."* Věta se **uloží do historie uznání**
  (`UdalostUznani`), jinak po sporu není doklad (9-rizika).
- **Zkrácení lhůty** smí znít jen *„všechny lodě se vzdaly protestu"*.
  Pravidla lhůtu zkrátit nedovolují: dává ji směrnice a protest podaný
  v původní lhůtě zůstává platný (ZPJ 90.2(c), 5-jachting). Pod tím věta
  *„protest podaný do 17:12 platí — uznání pak vezmi zpět"*.
- **Skóre „5 z 5" po splnění zmizí** a nahradí ho věta *„Z dat je všechno
  splněno. Jestli neleží protest, víš jen ty."* (výhrada 7-psycholog;
  moderátor ji přijímá, protože brána o protestech opravdu neví).
- Po uznání stojí řádek *„žádost o nápravu bodování do 24 h po vyvěšení
  výsledků (ZPJ 90.3(e)) — pak vezmi uznání zpět"*.

### 8. Odkud fáze: web na jednom místě, hranice ze serveru

H4 dopadlo **4 : 2 pro (a)**, 4-jazyk se zdržel.

- Fázi skládá **web na jediném místě** (`web/lib/den-regaty.ts`) podle
  pořadí „nejsilnější důkaz vyhrává": Hotovo > Výsledky > Na vodě >
  Rozprava > Příprava.
- Skládá ji **ve tvaru, jaký by vrátilo API**: každá zastávka
  `{stav: hotovo | na_rade | ceka | neznamo, podleCeho, cas}`, kontroly jako
  `podminky`. Až fázi převezme server, obraz se nezmění (2-design).
- **Pravidlové hranice** (kontroly, `smi*`, lhůta, zámek listiny, brána
  uznání) vrací server a web je nepočítá. To je podmínka, se kterou
  5-jachting a 7-psycholog (hlas b) (a) přijali.
- **Pod fází stojí „podle čeho" a čas snímku** („2. rozjížďka jede od
  11:04 · stav z 11:42").
- **Rozpor os** (jede se, ale den není otevřený, takže telefony
  nezaznamenávají) **nahradí verdikt fáze** jedinou výstražnou větou
  s tahem *Otevřít den*. Start okno nepotřebuje (`KonecDneSprava.cs:244-253`).

### 9. Neznámo není zelená

Platí pro osu, dlaždice, bránu i Hotovo (7 : 0, podmínka 2, 3, 7 a 9):

- žádné ✓, fáze ani Hotovo z údaje, který server výslovně neposlal;
- co se nenačetlo, je **neznámo s časem**, nikdy dřívější fáze;
- **dnešní vada:** brána ukáže ✓ u skupiny podmínek, kterou server
  nepošle (`brana.tsx:42-44`, `uznani.tsx:73,85`). Dnes je to jen skrytá
  past, protože server posílá všech pět skupin, ale Den regaty by z toho
  skládal svou zelenou;
- dlaždice `.rz-pd` dostanou čtvrtý tvar *neznámo* (dnes jen ok / čeká /
  ne, `globals.css` ř. 7532–7536);
- **sabotážní zkouška** `den-regaty.ts`: chybí-li kterákoli složka, vyjde
  „neznámo".

### 10. Start z počítače (Z1): doporučení držet, rozhodne Filip

- 5-jachting: ZPJ 26 bere časy z **vizuálních znamení** a OCS (29.1, 30)
  vidí jen ten, kdo je na čáře. Start ze břehu existuje, ale pak stačí
  appka v telefonu na břehu.
- 9-rizika: dva zdroje velení znamenají dvě pravdy o čase startu (R19).
- 7-psycholog a 3-ux vidí jedinou výhodu (nemusí se běžet k telefonu)
  proti nejistotě, kdo právě velí.

**Doporučení: Z1 držet** a Filipovo „klidně z počítače" splnit větou
v zastávce Na vodě: *„Start řídí appka, i ze břehu."*

### 11. Lodě na vodě v Dni regaty

- Lodě na vodě zůstávají **samostatnou obrazovkou**. Zastávka *Na vodě*
  z nich nese verdikt pole jednou větou a odkaz.
- **Otevřít den** se z nich stěhuje do Dne regaty.
- **Ukončit záznam poloh** zůstává na nich (jen pořadatel).
- Ze závěru Lodí živě se mění body 7 (tlačítko tahu podle fáze), 11
  (Otevřít den bydlí v Dni regaty) a 12 (Uzavřít den → Ukončit záznam
  poloh). Ostatní body platí dál.

## Mimo web (server)

Bez těchhle změn by Den regaty sliboval víc, než API drží:

1. **Brána otevření dne** se čtyřmi omyly z bodu 5, ve tvaru `podminky`.
2. **`ZamekRegaty` kolem otevření dne** (souběh, `OknaSprava.cs:87-107`).
3. **Vrácení otevřeného dne do 15 min**, pokud ho Filip schválí (otázka 2):
   jen dokud nepadl start, nepřišla trasa a nikdo nesáhl do listiny.
   Okno smaže, odemkne nastavení, listinu a počítadlo dne. Zapíše se do
   okolností dne. Poloviční vrácení ne.
4. **Lhůta po dnech** (`Uznani.cs:174-175`).
5. **Prohlášení o protestech do historie uznání.**
6. **Zkrácení lhůty** přeformulovat na „všechny lodě se vzdaly protestu".
7. Příznaky `smi*` pro tah Dne regaty, ať web neopisuje práva.
8. Z3 ze závěru Lodí živě: uzavření okna jen pořadatel i na serveru.

## Co se při stavbě zapomene první

- **1-ergonomie:** formulář tahu nese fázi, ze které byl vykreslen.
  Tlačítko tahu stojí nad dlaždicemi a nad ohybem a potvrzení se rozbalí
  pod první klepnutí.
- **2-design:** čekající zastávka nesmí převzít obrys `--linka`
  z `.rz-osa`, patří jí `--tlumeny`. Neznámo potřebuje čtvrtý tvar i
  v `.rz-pd`.
- **3-ux:** každá karta, na kterou Den vede, dostane *Zpět na den*. Na
  `den-regaty.ts` patří sabotážní zkouška „chybí složka → neznámo".
- **4-jazyk:** staré věty („Závodní den uzavřený. Mezi dny se
  nesleduje.", `tracker/[zavod]/page.tsx:165-167`, `ZavodniDen`, nápověda,
  maketa Lodí na vodě) se přepíšou na *Den otevřený* a *Záznam poloh
  ukončený*. Počty se skládají jednou funkcí (*ze 2 / z 5*).
- **5-jachting:** nikde „vše vyřízeno" podle lhůty. O protestech mluví jen
  prohlášení v *Uznat výsledky*. Lhůta se počítá po dnech.
- **7-psycholog:** sabotáž „chybějící údaj ≠ ✓". Věta nad splněnou bránou
  místo „5 z 5".
- **9-rizika:** brána otevření a vrácení do 15 min na serveru, ne ve webu.
  Druhé klepnutí *Otevřít den* jmenuje listinu jako první zámek.

## Dodatek 14. 12. 2026: jízdní řád se 14 kroky

Na schůzce Filipa s Milošem (`docs/PRUCHODY.md`, rozhodnutí O6) platí
**jízdní řád se 14 kroky na čtyřech místech** (varianta B). Pět zastávek
osy výš zůstává jako hrubé členění. Kroky jsou podrobnější a dnes je
počítá `web/lib/den-regaty.ts`:

| Místo | Kroky |
|---|---|
| Před regatou | 1 Vypsání · 2 Přihlášky · 3 Plachetní směrnice |
| Ráno v přístavu | 4 Prezence lodí · 5 Telefony na lodích · 6 Kdo uvidí polohy · 7 Rozprava · otevřít den |
| Na vodě | 8 Trať · 9 Rozjížďky · 10 Jedeme do přístavu |
| Po návratu | 11 Výsledky rozjížděk · 12 Protestní lhůta · 13 Uznání výsledků · 14 Vyhlášení |

S rozhodnutími z 14. 12. (`docs/USE-CASES.md`, DR1):

- **Krok 2:** přihlášky se schvalují předem, v okně regaty (PL6, PL7).
- **Kroky 8 a 9:** trať a rozjížďky se dají připravit už při vypsání, v kroku 1
  (VR6). Na vodě se pak jen mění.
- **Krok 12:** protestní lhůta běží 2 h od dojezdu poslední lodi rozjížďky
  (O5). Tím je zodpovězená otázka 6 níž.
- **Krok 13:** pořadatel uznává jen tehdy, když má regata zapnutý přepínač
  *Pořadatelský tým smí i uznat výsledky* (UR9).

## Otázky pro Filipa

1. **Start z počítače (Z1):** držet „start jen z appky, i ze břehu"?
   Doporučení: **ano** (bod 10).
2. **Omylem otevřený den vrátit do 15 min**, dokud nepadl start? Doporučení
   7 : 0: **ano**. Bez toho je rozprava jediný úplně nevratný úkon dne:
   zamkne listinu napořád.
3. **Konec dne je zastávka Hotovo** (uznáno, nebo lhůta dne uplynula)
   a tlačítko „Uzavřít den" zmizí. Zavření záznamu poloh se jmenuje
   *Ukončit záznam poloh*. Souhlas?
4. **Otevíráš den na počítači, nebo i telefonem v přístavu?** Rozhodne,
   jestli celý Den regaty musí fungovat při 390 pt, nebo stačí
   *Na vodě* a *Výsledky*. Maketa kreslí obojí.
5. **Kdo sedí u počítače, když je rozhodčí na vodě**: pořadatel, nebo nikdo?
6. **Protestní lhůta ve směrnici poháru**: od posledního dojezdu rozjížďky,
   dne, nebo od signálu „dnes už ne"? Podle toho se měří lhůta po dnech.

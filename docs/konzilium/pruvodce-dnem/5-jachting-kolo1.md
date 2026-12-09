# 5-jachting — kolo 1

Pravidla k měřítku zadání přidávají jediné: **průvodce nesmí tvrdit „držíš to“,
kde to data nevědí, a nesmí brzdit, kde pravidla nebrzdí.** ZPJ 2025–2028.

## Co je dobře

1. **Rozprava = otevření dne** (`PLAN.md:1785`, `:10789`). Tak to chodí: všichni
   pohromadě, setne se start, zkontroluje listina (`OPONENTURA-ROZHODCI.md:213-214`).
2. **Listina zamčená rozpravou** odpovídá rozpisu: *„Po rozpravě už nesmí“*
   (`OPONENTURA-ROZHODCI.md:384`). Dál ji mění jen rozhodčí. Správně.
3. **Protestní lhůta drží uznání** (`Uznani.cs:265-280`) a zkracuje se v témž
   kroku s důvodem — přesně jako v praxi („nikdo nic nemá, jdem vyhlašovat“).
4. **Plánovaný start nežádá přijatou trať, skutečný ano** (`PLAN.md:9792-9794`),
   jak chce ZPJ 27.1: trať nejpozději s vyzývacím znamením, ne na rozpravě.
5. **Jedeme do přístavu = AP nad A** (`rozhodci-2/ZAVER.md`, bod 2, Z3): úkon,
   který se na vodě dělá vlajkou tak jako tak.

## Co je špatně

- **Nález** — Brána uznání neví o protestech, jen o lhůtě (`brana.tsx:25-37`,
  pět dlaždic; mezera 8 v `PODKLADY.md:61`; `PLAN.md` „aplikace pořád neví,
  jestli nějaký protest visí“). Po uplynutí lhůty jsou všechny dlaždice zelené.
- **Proč to vadí** — Podaný protest se musí projednat (ZPJ 63) a uznání před
  projednáním zamkne pořadí, které se pak mění „Vzít uznání zpět“. Průvodce,
  který po lhůtě ukáže „vše hotovo, uznej“, lže přesně v jediném bodě, kde
  rozhodčí nese odpovědnost. `rozhodci-2/ZAVER.md` už rozhodl, že projednávaná
  žádost o nápravu blokuje uznání — data k tomu ale nejsou.
- **Návrh** — bez evidence protestů, do druhého klepnutí uznání **prohlášení**: „Žádný protest ani žádost o nápravu neleží neprojednaná.“
  Průvodce ji ukáže jako šestou dlaždici „ověřuješ ty“, jiným tvarem než
  dlaždice z dat. Krok navíc to není.

- **Nález** — Lhůta se měří od posledního dojezdu **celé regaty**
  (`Uznani.cs:174-175`, `Max(PosledniDojezd)`), ne po dnech.
- **Proč to vadí** — Směrnice ji obvykle váže na *poslední rozjížďku dne*
  (nebo signál „dnes se už nezávodí“, je-li později). U dvoudenní regaty má
  posádka na protest z prvního dne lhůtu do soboty večer, ale průvodce v sobotu
  večer žádnou lhůtu neukáže a v neděli ukáže jednu společnou. Rozhodčí
  v sobotu neví, jestli smí zavřít protestní místnost.
- **Návrh** — průvodce v neděli nemění bránu; v sobotu večer ukáže větu
  „lhůta za den 1 do 19:40“ odvozenou z dojezdů toho dne. Bez nového stavu.

- **Nález** — Návrh fází *Příprava → Rozprava → … → Uzavření* (`ZADANI.md:81`)
  má „Uzavření“ jako zastávku rozhodčího.
- **Proč to vadí** — Pro rozhodčího konec dne už je jen *Jedeme do přístavu*
  (Z3, `rozhodci-2/ZAVER.md:320-326`); okno zavře server po 90 min, regatu
  automat po 2 dnech (`Uzavirani.cs`). Zastávka, kde rozhodčí nic nedělá, je
  krok navíc. Skutečný konec dne u rozhodčího je **uznání** (a vyhlášení).
- **Návrh** — poslední zastávka je *Uznáno*; uzavření okna je stav v patě,
  úkon jen pořadateli (rozhodnutí Z3 se tím nemění).

- **Nález** — Kontroly před rozpravou (mezera 3, `PODKLADY.md:53-55`) se
  v zadání skládají do jedné řady (směrnice, trať, listina, velitel,
  pomocníci, souhlasy, telefony; `ZADANI.md:85-88`).
- **Proč to vadí** — Skoro nic z toho pravidla před rozpravou nevyžadují (tabulka
  níž). Blokující kontrola u rozpravy by zastavila den kvůli zvyku — a rozprava
  se v klubovně děje ústně, ať aplikace chce nebo ne. Rozhodčí pak buď kontrolu
  obejde, nebo otevře den pozdě a lodě jedou bez záznamu.
- **Návrh** — u rozpravy **nic nebrání**, jen upozornění. Brání jen to, co
  brání už dnes, a jinde: skutečný start bez přijaté trati (appka).

| Kontrola | Co říká předpis | U rozpravy | Před 1. startem |
|---|---|---|---|
| Směrnice dostupná | ZPJ 25.1: dostupná dřív, než loď začne závodit | upozorní | upozorní¹ |
| Vypsání úplné | ZPJ 25.1: před přihláškou — v den regaty pozdě | nic | nic |
| Nevyřízené přihlášky | rozpis: po rozpravě se nepřihlašuje | **upozorní** (zámek!) | – |
| Trať přijatá | ZPJ 27.1: do vyzývacího znamení | nic | brání (appka, už je) |
| Plánovaný čas startu | zvyk, setne se na rozpravě; J1.1(6) | nabídne pole | – |
| Velitel, pomocník | zvyk | informace | appka (velení) |
| Souhlasy | doklad, ne branka (R9, „na vlastní nebezpečí“) | informace | – |
| Telefony lodí | zvyk („zapněte trackery“) | informace „3 lodě bez telefonu“ | – |

¹ Fyzická vývěska je dnes tabule v klubu (`PLAN.md:6344-6347`); appka je
vývěskou jen tam, kde to říká směrnice (`PLAN.md:1565`). Aplikace tedy neví,
jestli je směrnice vyvěšená — smí jen upozornit, nikdy zablokovat ani zezelenat.

- **Nález** — Ústní změny na rozpravě: průvodce rozpravy svádí k „co se řekne, platí“.
- **Proč to vadí** — Změna směrnice musí být písemně na oficiální vývěsce
  v čase daném směrnicí, ústně jen na vodě a jen když to směrnice dovoluje
  (ZPJ 90.2(c)). Ústní posun trati nebo škrtu na rozpravě je napadnutelný
  v protestu.
- **Návrh** — ve fázi Rozprava odkaz „Vyvěsit změnu směrnice“ (existující
  `smernice/[zavod]`, nová verze = nový záznam). Žádný nový úkon.

- **Nález** — AP nad H (odklad, další znamení na břehu) průvodce nemá kde ukázat;
  web nezná ani *Jedeme do přístavu* jako stav (mezera 6).
- **Proč to vadí** — AP nad H je přesně Filipovo „přistane a jde k počítači“, jen
  den nekončí. Web, který ukazuje „na vodě“, zatímco komise sedí v klubovně,
  pošle pořadatele na molo. Po AP nad A musí web říct „do přístavu v 15:12,
  vrátit jde do 15:27“, jinak rozhodčí u počítače neví, jestli lhůta běží.
- **Návrh** — fáze *Na vodě* má dva podstavy odvozené z dat appky: „jede se“
  a „odloženo, znamení na břehu“. Bez nového stavu v API, je-li odklad zapsaný.

- **Nález** — Návrat lodí po *Jedeme do přístavu* nikdo nekontroluje.
- **Proč to vadí** — V praxi se počítá, že se všichni vrátili; Lodě na vodě
  to umějí z poloh, průvodce to nepoužije.
- **Návrh** — ve fázi *Návrat a lhůta* řádek „na vodě ještě 2 lodě“ z mapy Lodí
  na vodě. Upozornění, ne brána.

## Můj návrh průvodce

Bydlí v **okně regaty** (`sprava/[serie]/zavod/[zavod]`): je to adresa dne,
dnes jen přesměruje. Karty zůstávají, průvodce do nich vede a vrací se.
Pět zastávek, každá podle dat, žádný nový stav kromě věty z bodu 1:

1. **Příprava** — kdo na tahu: pořadatel. Vidět: směrnice (verze, kdy
   vyvěšená), listina s nevyřízenými, trať (stav), telefony. Vše upozornění.
2. **Rozprava** — tah: kdo otevírá den. Tlačítko *Otevřít den* (= rozprava),
   v druhém klepnutí věta „zamkne listinu; dál ji mění jen rozhodčí“ a pole
   pro předpokládaný start. Odkaz „vyvěsit změnu směrnice“.
3. **Na vodě** — tah: appka. Web ukazuje, neovládá (Z1): kdo velí, rozjížďky
   (plánovaná / jede / dojetá / zrušená), odklad AP nad H. Lodě na vodě jako
   oddíl nebo odkaz. Dojezdy z webu jdou dál.
4. **Návrat a lhůta** — po AP nad A: čas, okno pro vrácení, protestní lhůta
   (u vícedenní za dnešek), lodě ještě na vodě, rozjížďky čekající na
   podpis. Tah: rozhodčí u karet rozjížděk.
5. **Uznáno** — brána (pět dlaždic + prohlášení „neprojednané nic neleží“),
   zkrácení lhůty s důvodem. Po uznání věta „žádost o nápravu bodování do
   24 h po vyvěšení výsledků (ZPJ 90.3(e)) — vezmi uznání zpět“. Pak pivo.

Vícedenní regata: zastávky 2–4 se opakují po dnech („den 2 ze 2“), 5 je
jednou na konci. Zrušený den (AP nad A bez dojezdu) přeskočí 4 rovnou na
„zítra rozprava“.

**Z1 — start z počítače.** Nerozhoduji, stanovisko: ZPJ 26 bere časy
z **vizuálních znamení**, na zvuk se nehledí; startovní čára je u člunu
komise a OCS (29.1, 30) vidí jen ten, kdo je na čáře. Počítač vlajku
nevytáhne a čáru nevidí. Start ze břehu existuje (čára od mola), ale tehdy
stačí appka v telefonu na břehu — appka na vodu nepotřebuje. Druhý zdroj
startu na webu by zdvojil velitelský čas (R19). **Doporučuji Z1 držet**
a Filipovo „klidně z počítače“ splnit větou v průvodci: „Start řídí appka,
i ze břehu.“

## Co bych potřeboval vědět

- **Filip/Miloš:** jak zní ve směrnici poháru protestní lhůta — od posledního
  dojezdu rozjížďky, dne, nebo od signálu „dnes už ne“? Podle toho se měří.
- **Filip:** je appka podle směrnice 2027 oficiální vývěskou? Jen pak smí
  „směrnice vyvěšená“ v průvodci něco znamenat.
- **Filip:** startuje se někdy ze břehu (čára od mola)? Jestli ne, Z1 nemá
  protiargument.
- **9-rizika:** prohlášení „neprojednané nic neleží“ jako součást druhého
  klepnutí — stačí, nebo chcete ho mít zvlášť a vratné?
- **3-ux:** odvodí se AP nad H z dat appky, nebo je jen v textu důvodu?

## Čeho se nedotýkám

Klepnutí (1-ergonomie), vzhled (2-design), jména fází (4-jazyk; „Návrat
a lhůta“ je pracovní), role (3-ux), psychologie zelené (7-psycholog).
Evidenci protestů nenavrhuji — samostatná věc, ne průvodce.

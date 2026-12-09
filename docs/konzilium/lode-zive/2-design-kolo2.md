# 2-design — kolo 2

## Kde ustupuju

- **A — šest značek je moc. Ustupuji: tvar nese tři úrovně, ne šest
  stavů** (odpověď na otázku 3-ux z kola 1). Šest tvarů je legenda
  k naučení, a tu na člunu nikdo číst nebude. Nová gramatika:
  | úroveň | lodička | stavy |
  |---|---|---|
  | v pořádku | plná | hlásí se (později v cíli, s piktogramem `cil`) |
  | pozor | obrysová | stárne |
  | výstraha | obrysová, přeškrtnutá, červená | **jediný** výstražný stav |
  | mimo | ztlumená | bez telefonu, odepnutá (+ `odpojit`), vzdala (+ kód) |
  Co je uvnitř úrovně, rozliší **slovo nebo kód vedle lodičky**, ne další
  tvar. Červená tak existuje na obrazovce jednou a nevyhasne z nadužívání
  (habituace — 7-psycholog, nález 3 kola 1).
- **Ztlumení „mimo" je správně, ale ne pro „mlčí"** — to z kola 1 držím
  (viz níž). Ustupuji v tom, že „bez telefonu" a „odepnutá" **smějí** být
  ztlumené: nejsou poplach, jsou úkol na břehu (3-ux, bod shody 10).
- **Záznam: souhrn pole v něm neschovat, ale sbalit do jednoho řádku**
  (3-ux). Měl jsem ho skrýt; jenže poplach z vody nesmí zmizet jen proto,
  že někdo projednává protest. Sbalený řádek je tlumený, mimo rámeček
  záznamu, aby se nepletl do minulosti.
- **Přepínač živě/záznam**: dvě záložky *Živě · Záznam* (4-jazyk) místo
  mých segmentů — totéž, jedno jméno.
- **Oprava vlastní tabulky z kola 1**: „stárne" v `--pozor` neprojde.
  Změřeno z tokenů: `--pozor` #e8900c na `--papir` **2,49 : 1**
  (WCAG 1.4.11 chce 3 : 1). Tah lodičky ve světlém režimu musí být
  `--pozor-pismo` (#a05d00); tmavý režim `--pozor` 7,69 : 1 projde.

## Kde držím

- **A — výstražný stav: jinak. Beru 9-rizika „ztratila se" jako cíl,
  ale do příznaku ze serveru nese výstrahu „mlčí".** Design potřebuje
  jediný výstražný tvar teď, ne až po změně API. Dokud snímek neumí
  „v okně už hlásila", je výstražná každá loď s telefonem, která mlčí
  (bez telefonu a odepnutá jsou poznatelné z klíčů → „mimo"). Až příznak
  doteče, výstrahu dostane jen „ztratila se" a „mlčí, ještě nevyplula"
  spadne do „pozor". Tvar se nemění, mění se jen, kdo ho dostane.
  Slovo: *mlčí* (4-jazyk) — kratší pod lodičkou; „tracker" (5-jachting)
  nese řádek („tracker mlčí 4 min") tam, kde je místo. Nikdy „nehlásí se".
- **„Mlčí" se nesmí ztlumit.** `opacity: .6` (`globals.css` ř. 5238) dává
  textu 4,48 : 1 a `--tlumeny` 2,54 : 1 (kolo 1). Výstraha musí být
  nejsilnější prvek v poli, ne nejslabší.
- **Obrys řádku jako nositel stáří zrušit.** 1,38 : 1 / 2,38 : 1 (kolo 1);
  nikdo ze šesti to nerozporoval. Stáří nese tvar lodičky + číslo.
- **B — pořadí podle úrovně, třída jako štítek.** Výstraha vlevo / nahoře,
  pak pozor, pak mimo, zdravé poslední. Skupiny komise (5-jachting) beru
  **jen v rozsahu, který data umějí**: jede / v cíli / kód z rozjížďky
  (bod C). „U startu / na trati / v přístavu" do první stavby ne —
  geometrie přístavu neexistuje a kreslit odhad jako skupinu by tvrdilo
  „v přístavu" bez dat. Patří do slova u lodi, ne do seskupení.
- **B — 7-psycholog: zdravé jménem nevypisovat. Souhlas, s jednou
  podmínkou**: celé pole je vidět jako **flotila lodiček** (obraz, ne
  jména), jména jen u čekajících. Bez flotily by „nikdo nečeká" vypadalo
  stejně jako „nic se nenačetlo".
- **B — vejde se do 390 × 844?** Spočteno: hlava regaty do y ≈ 290
  (1-ergonomie). Verdikt jedním řádkem `--pismo-velke` ~36 px. Flotila:
  lodička 20 px + mezera 3 px v šířce ~358 px = 15 na řádek; 35 lodí
  = 3 řádky ≈ 70 px. Listina čekajících nejvýš 3 řádky po 48 px (≥ 44 px
  terč) + „a další 2 ›" ≈ 180 px. Tlačítko tahu 45 px. Součet
  ≈ 290 + 36 + 70 + 180 + 45 + mezery 60 = **≈ 680 px < 844**. Mapa začne
  pod ohybem — v souladu s 1-ergonomie (`touch-action: none` až pod tahem).
- **D — „Kde" na řádku zůstane jen u čekajících.** U lodě, která mlčí,
  je poslední známé místo to jediné, s čím rozhodčí vyjíždí; u zdravé ho
  ukazuje mapa. Tvar podle 5-jachting („u 2", „mezi 2 a 3"), bez trati
  „1,2 km JZ od startu" (4-jazyk) — s desetinnou čárkou.
- **G — „Lodě na vodě"** (4-jazyk). Po revizi obrazovka ukazuje pole,
  ne body na mapě; „Lodě živě" je jméno přepínače, ne obrazovky. Délka
  12 znaků se do úzké dlaždice vejde (dnes „Lodě živě" 10). Hlasuju tak
  v kole 3.

## Kde jsme se shodli

Body shody 1–10 beru celé. Za design k nim jen tvar:
- verdikt (bod 1) je **jediný prvek větší než tělo textu** — šest `h2`
  po 31 px (1-ergonomie) zmizí, sbalené řádky mají velikost těla;
- tlačítko tahu (bod 2) má barvu úkonu jen ono; nic jiného na první
  obrazovce nemá plnou výplň;
- rámeček záznamu (bod 7) v `--ukon-polohy`: 5,17 : 1 světlý, 3,68 : 1
  tmavý — obojí ≥ 3 : 1, projde jako netextová grafika.

**C** jednou větou: moderátorova `/snimek` skládající polohy + klíče +
dojezdy mi stačí — značky „v cíli" a „mimo" pak mají zdroj a kreslí se;
bez něj ne. **E, F** nechávám 9-rizika a 1-ergonomie; vizuálně jen:
odebrání klíče, zůstane-li, přes `druhe-klepnuti.tsx`, ne vlastní `details`.

## Nové, co vylezlo z cizích posudků

- **Zamrzlé stáří (7-psycholog, 9-rizika) je i designová vada**: obraz
  kreslí zelenou nad daty, o kterých nic nevíme. Odpověď na otázky
  7-psycholog a 9-rizika z kola 1 („jak přebít zelenou, ale ne při
  každém pětivteřinovém výpadku"):
  - **práh**: pruh až po třech nepovedených obnovách (> 15 s), zmizí
    s prvním úspěchem; žádná animace, žádné blikání;
  - **pruh**: plná plocha `--pozor` s písmem `#1a1d21` jako `.rz-z.ted.jede`
    (6,79 : 1 světlý, 7,84 : 1 tmavý), přes celou šířku nad verdiktem,
    text s číslem: „Data z 10:42 · před 6 min";
  - **stav „neznámo" má vlastní tvar** (otázka 9-rizika): všechny lodičky
    přejdou na **čárkovaný obrys v `--tlumeny`**, verdikt zešedne. Zelená
    a červená zmizí obě — o žádné lodi nic netvrdíme;
  - **„poloha nedůvěryhodná"** (podvržená, z budoucnosti): obrysová lodička
    s **otazníkem** místo přeškrtnutí — úroveň „pozor", ne výstraha.
- **Nadpisy jako odpovědi (4-jazyk)** sedí s hierarchií: sbalený řádek
  nese stav větou („Kdo polohy uvidí · zamčeno 8:40") a ikonu `zamek`;
  nadpis oddílu jako samostatný prvek odpadá.
- **Rozbitý checkbox „Co je vidět"** (kolo 1, snímek) — po sbalení zůstane
  uvnitř; 1-ergonomie naměřil řádky 316 × 46, terč tedy drží, vada je jen
  zarovnání. Opravit při přestavbě, ne zvlášť.
- **Tokeny**: přestavba smí dluh stupnice jen zmenšit — `.tracker-rezim-popis`
  0,9 em (`globals.css` ř. 5200) odejde s přepínačem. Nové lodičky
  převzít z `svg.rp-l*` (ř. 7828–7833), ne kopírovat do `tracker-*`.

## Podmínka

Revize obstojí jen tehdy, když na obrazovce je **jediný výstražný tvar
s kontrastem ≥ 3 : 1 na slunci** a když se při nejistých datech zelená
přestane kreslit — všechno ostatní je ladění.

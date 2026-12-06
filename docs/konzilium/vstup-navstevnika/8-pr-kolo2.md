# PR a marketing — kolo 2

Produkce i API vydávají `/verze` = `a5de9cbc`. Měřeno 7. 12. 2026 na
`/prihlaseni/login`, 390 × 844, nic neodesláno.

**Přihlašovací stránka, změřeno (spor C):** formulář končí poznámkou
o heslu na y 470–539. Blok *Ještě nemáš účet?* je na 563–813, nadpis na
580–611, tlačítko *Přihlásit loď a založit účet* na **768–813**. Lišta
partnerů (`position: fixed`) začíná na **780**. Z tlačítka je tak nad lištou
vidět **12 pt ze 45**. Lišta počasí na téhle stránce není, kulaté *nahoru*
stojí na 724–768 vpravo. Odhady 1-ergonomie (763–808) a 2-design (740–785)
seděly s odchylkou do 30 pt.

## Kde ustupuju

- **C, úvod: dvě cesty → jedno obrysové tlačítko (2-design).** Cestu
  fanouška už nese živá věta v hero (*Další: Jarní vítr* → regata,
  *Vedou* → pořadí, `page.tsx:149–177`). Můj řádek „Kdy se jede a kdo vede →“
  by ji jen zopakoval. Tlačítko *Přihlásit loď do poháru 2027* pod živou
  větou dává dohromady přesně ty dvě cesty, které jsem chtěl, a fotku
  přebíjí míň. Ustupuji v tvaru, ne v obsahu: kapitán musí mít na úvodu
  slovo *loď*.
- **Kolo 1, bod 6 (appka) beru jako slabší.** Ve sporech se neobjevil
  a nikdo ho nepodpořil. Nechávám ho jako jednu větu na `/appka`, ne jako
  podmínku.

## Kde držím

- **C, úvod: tři cesty ne (proti 3-ux).** Posádka na úvod nechodí. QR
  i odkaz od kapitána ji vedou rovnou na `/pripojeni` (2-design souhlasí,
  5-jachting to popisuje u stolu). Kdo přijde z Googlu nebo z doslechu, je
  fanoušek nebo majitel lodi. Třetí položka *Mám kód* by na první
  obrazovce každého fanouška nutila číst, co ho netýká. Navíc by
  slibovala cestu, která dnes končí zdí (spor A). **Když se rozhodne proti
  mně**, ať je *Mám kód* aspoň textový odkaz pod tlačítkem, ne třetí
  rovnocenná cesta, a ukáže se až po vyřešení sporu A.
- **C, kdy výzva svítí: jen dokud ročník přijímá přihlášky, a ne v den
  regaty (s 2 a 5, proti 1).** V den regaty a večer po ní posílá posádka
  odkaz rodině do WhatsAppu. Kdo pak přijde na úvod, chce mapu a výsledek,
  a tlačítko pro kapitány je pro něj šum na nejcennější ploše, kterou web
  má. Mimo dobu přihlášek tlačítko slibuje něco, co `/prihlaska` odmítne.
  Místo něj tam patří věta *Přihlášky do poháru 2028 se otevřou v lednu*
  (s 3-ux bodem 3). **Když se rozhodne celoročně (1)**, škoda je malá:
  jeden obrys navíc. Ale aspoň v den regaty ať ustoupí.
- **C, kolik identit: na úvodu nejvýš dvě, fanoušek a loď.** Host na jednu
  regatu (5, bod 4) patří k přihlášce na regatu a do bloku na přihlášení,
  ne na úvod. Jeho cesta vede přes vypsání a pořadatele, ne přes web.
  Na přihlašovací stránce stačí tři (fandíš · máš loď · jedeš s někým),
  a ta třetí až ve chvíli, kdy spor A dá posádce kam jít.
- **C, přihlašovací stránka: s 2-design** (blok pod *Přihlásit se*, nad
  poznámkou o heslu). Posunem o výšku poznámky (69 pt + okraj) se tlačítko
  dostane na ~y 690–735, tedy celé nad lištu partnerů. Plné *Přihlásit se*
  zůstane nejtěžší a vracející se kapitán nic neztratí. Řádek **nad**
  formulářem (1, 7) by byl v pořádku jen tehdy, kdyby v hlavičce zůstalo
  holé *Přihlásit*. Až spor B dá účtu jednoznačné slovo, bude sem chodit
  míň lidí bez účtu a blok se stane pojistkou. Pojistka nemá přebít
  dveře, kterými chodí ti, kdo účet mají.

## Kde jsme se shodli

- **F — lišta partnerů na třech formulářích: ano, slib obstojí.** Partneři
  platí za to, že je vidí fanoušci a závodníci na úvodu, regatě, pořadí
  a tabuli, tedy na stránkách, které se sdílejí a čtou opakovaně.
  `/prihlaseni`, `/prihlaska` a `/pripojeni` jsou úkonové stránky:
  navštíví je málokdo a jednou, a právě tam lišta zakrývá tlačítko
  (změřeno: z *Přihlásit loď a založit účet* vidět 12 pt ze 45). Logo
  přes tlačítko poškodí partnera víc, než mu dá jedno zobrazení.
  Podmínka: lišta zůstane na všech ostatních veřejných stránkách.
  Písemný slib „na každé stránce“ jsem v repozitáři nenašel
  (`partneri.tsx`, komentář v `layout.tsx` mluví jen o veřejnosti);
  kdyby ho Filip nebo Miloš partnerům dali, rozhodne smlouva.
- **G 1–9, 11: potvrzuji bez námitky.** U G2 je to se změnou tvaru podle
  sporu C (obrysové tlačítko). U G11 platí, že věta o závazku smí vyjít,
  jen když ji 5-jachting potvrdí. Z pohledu PR je to nejsilnější věta
  pro nováčka, ale jen pokud je pravdivá.
- **G10 — náhled odkazu: potvrzuji a doplňuji, co musí splnit:**
  1. obrázek je fotka z Orlíku (hero), **ne snímek obrazovky s daty**:
     ukázkové pořadí by se v klubových skupinách šířilo i po úklidu,
     protože FB a WhatsApp náhledy dlouho drží v mezipaměti;
  2. popis regaty se skládá z dat (název, datum, místo) stejně jako živá
     věta, takže nikdy neslibuje víc než stránka;
  3. `/prihlaska` dostane vlastní titulek i popis. Je to odkaz, který
     půjde ve výzvě (viz níž), takže jeho náhled je reklama poháru na
     celý rok.
- **4-jazyk bod 7 (*Pohár 2027* místo *Ročník 2027* v hlavičce):**
  podporuji. Nováček hledá slovo, které slyšel. Jméno značky tím
  neotvírám, jde jen o slovo pro soutěž v daném roce.

## Nové, co vylezlo z cizích posudků

- **Odpověď na 3-ux a 5-jachting („kam vede odkaz z FB a z výzvy“):** výzva
  rozhodčího má vést **rovnou na `/prihlaska`**, ne na úvod. Krátká adresa
  už existuje, přesměruje na nejnovější ročník a bez otevřeného roku řekne,
  kdy se otevře (3-ux, *Co je dobře* 1). Sdílené odkazy v sezóně vedou na
  **stránku regaty** (mapa, výsledky). Úvod tedy dostává hlavně lidi
  z Googlu a z doslechu. Proto na něm stačí jedno tlačítko kapitána
  a veškeré úsilí o náhled patří `/prihlaska` a regatě, ne úvodu.
  Podmínka pro Miloše: ve výzvě psát `orlickypohar.klihovka.cz/prihlaska`,
  ne adresu úvodu a ne `/serie/2027/prihlaska`. Krátká adresa přežije
  i příští rok.
- **Tlačítko na přihlášení a stejné slovo všude (navazuje na 4-jazyk
  bod 3 a ZAVER vstup-kapitana, PR):** výzva, tlačítko na úvodu, nadpis
  `/prihlaska` i titulek náhledu ať říkají totéž: *Přihlásit loď do poháru
  2027*. Dnes jsou tři podoby (*Přihlásit loď a založit účet*, *Založit
  účet a přihlásit loď*, titulek *Přihláška do poháru 2027*). Člověk, který
  klepl na náhled s jedním slovem a přistál na nadpisu s jiným, zaváhá,
  jestli je tam, kam klepl.

## Podmínka

1. **Než se pošle lednová výzva:** náhled `/prihlaska` s fotkou a vlastním
   popisem (G10), úvod bez pruhu *Ukázková data* a bez zkušebních lodí
   (úklid z moderátorova zápisu). První sdílení se v klubových skupinách
   zapamatuje i s náhledem. Opravit ho potom nejde, mezipaměť FB
   a WhatsAppu drží starý.
2. **Tlačítko kapitána na úvodu má slovo *loď* a ne *Přihlásit* bez
   předmětu.** Jinak úvod dál posílá kapitána i fanouška do stejných dveří,
   a to je přesně to, čím zadání začalo.

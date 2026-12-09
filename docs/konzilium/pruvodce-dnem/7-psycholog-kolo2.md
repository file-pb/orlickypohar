# 7-psycholog — kolo 2

## Kde ustupuju

- **S1 (b) – „Do přístavu“ jako předěl, ne jako zastávka.** V kole 1 jsem
  ho měl jako první větu fáze *U počítače*. Ustupuju v názvu, ne ve věci:
  přijímám jméno *Výsledky* (4-jazyk) a předěl je **hlavička té fáze**,
  ne další zastávka: „Do přístavu 15:12 · vrátit jde do 15:27“. Zastávka
  bez úkonu je pro člověka další „co tu mám udělat?“. Potřebuje jen
  potvrzení, že systém jeho klepnutí z vody vzal (offline fronta,
  `index.tsx:425-470`). Na to stačí věta.
- **S1 (c) – jméno poslední zastávky.** Ustupuju od *Uzavření* k **Hotovo**
  (4-jazyk). *Uzavřít* je v kódu zavření záznamu poloh (`page.tsx:228-231`)
  a to přichází **před** výsledky. Člověk, který zavře „den“ ve tři
  odpoledne, si odnese pocit konce nad neuznanými výsledky. To je přesně
  ta falešná úleva, před kterou varuji.
- **S2 – nevratná tlačítka v průvodci.** V kole 1 jsem to nechal stranou.
  Ustupuju od 9-rizika k **třetí cestě** níž: obava ze zvyku ruky je moje
  (maketa `lode-na-vode.html:322`, kolo 2 Lodí živě), ale řeší ji
  **jedno tlačítko naráz**, ne jiná obrazovka.

## Kde držím

- **S1 (a) – Rozprava je zastávka.** Držím, ve tvaru od 4-jazyk: zastávka
  *Rozprava*, úkon *Otevřít den*, odškrtne ji otevřené okno. Filip ji
  jmenuje jako milník dne. Osa, která jeho milník nemá, mu nesedí na
  představu a bude ji v hlavě překládat. Překlad je práce navíc.
- **S1 – rozplétání „uzavřít“.** Jedno slovo, jeden význam:
  - **Uzavřít den** = jen Filipův význam, poslední krok;
  - zavření okna se v průvodci jako úkon nejmenuje. Je to stav „polohy
    se zaznamenávají do 16:42“, následek *Jedeme do přístavu*. Kde zůstane
    tlačítko (Lodě na vodě, pořadatel), jmenuje se **„Ukončit záznam
    poloh“** (4-jazyk);
  - **Hotovo** se rozsvítí **z dat, ne klepnutím**: uznáno, zveřejněno,
    záznam skončil, nic nevisí. Jinak řekne, co visí a na koho se čeká.
    Pocit hotovo musí být doložený, ne vyrobený tlačítkem.
- **S3 – vrátit omylem otevřený den: doporučuji ano**, do 15 min, když
  nepadl start ani nepřišla trasa. Důvody z oboru:
  1. Rozprava je dnes **jediný úplně nevratný úkon dne**
     (`PrihlaskySprava.cs:716-721`) a stojí na začátku, v nejhorší zátěži:
     slip, lidé, vítr. Nevratnost v té chvíli rodí strach z tlačítka
     a lidé ho začnou odkládat. Pak lodě jedou bez záznamu.
  2. **Stejný mentální model** jako *Jedeme do přístavu* („15 min na
     vrácení“). Jedno pravidlo si člověk zapamatuje, dvě různá ne.
  3. Podmínka: vrácení **řekne, co nevrátí** (ponaučení z 9-rizika bod 4,
     `KonecDneSprava.cs:176-216`). Slib vratnosti, který vrátí jen půlku,
     je zelená, která lže, jen v jiném kabátě.
- **S3 – brání jen omyl** (9-rizika bod 2): regata zrušená nebo nevypsaná,
  den mimo termín. Zbytek upozorní. Držím z kola 1: blok kvůli zvyku dělá
  z průvodce poručníka a lidé ho začnou obcházet (5-jachting k tomu má
  stejné stanovisko, tabulka v jeho kole 1).
- **S4 – fáze z jednoho místa.** Kde se počítá, je věc 3-ux a 9-rizika.
  Z mého oboru dvě podmínky, a ty držím:
  1. **chybějící složka = „neznámo“, ne výchozí hodnota.** Složená zelená
     z pěti volání, kde jedno spadne, je přesně případ `brana.tsx:42-44`;
  2. pod fází **„podle čeho“ a „stav z 14:02“** (9-rizika, 3-ux). Člověk
     důvěřuje tvrzení, u kterého vidí důvod a stáří.

  Proto se kloním k **API s `podminky` ve tvaru uznání**: jedna pravda,
  kterou web jen kreslí, se hůř rozejde než pět, které web skládá.
  Rozpor os (9-rizika bod 3, „Jede se, ale den není otevřený“) má být
  vlastní viditelný stav. Je to nepříjemná pravda, ale pravda.
- **S5 – uznání a protesty.** Odpovídám 9-rizika na větu místo „vše
  v pořádku“:
  - nad bránou, když jsou podmínky z dat splněné: **„Z dat je všechno
    splněno. Jestli neleží protest, víš jen ty.“** Ne „vše v pořádku“,
    ne „5 z 5“ bez dovětku;
  - **prohlášení do druhého klepnutí *Uznat*** (5-jachting): ano, ale jako
    **věta, kterou rozhodčí stvrdí samotným úkonem**, ne zaškrtávátko.
    Zaškrtávátko se po třetí regatě odklikává bez čtení a navíc říká
    „nevěříme ti“. Věta: „Uznávám. Žádný protest ani žádost o nápravu
    nečeká na projednání.“ Odpovědnost zůstane tam, kde je, u rozhodčího,
    a je pojmenovaná;
  - šestá dlaždice „ověřuješ ty“ (5-jachting) jen tehdy, když **nikdy
    nezezelená sama**. Jinak ji nechci;
  - zkrácení lhůty: **řádka v témž druhém klepnutí** s důvodem (už dnes,
    `uznani.tsx` fieldset). Samostatný vratný krok přidá rozhodnutí
    a uznání je vratné tak jako tak (`UznaniSprava.cs:228-242`).
- **S6 – hlavní je osa dne, regata je hlavička** („2. den ze 2“). Člověk
  žije dnešní den. A přidávám **„hotovo“ i za den, ne jen za regatu**:
  večer prvního dne „1. den hotový · zítra rozprava 9:30 · uznání až po
  2. dni“. Bez toho jde rozhodčí spát s pocitem, že něco nechal otevřené
  (neuznáno, lhůta). Lhůtu za den (5-jachting) beru, ukáže se v téže větě.

## Kde jsme se shodli

- Okno regaty, jeden průvodce pro všechny role, tah zvýrazněný, Na vodě
  bez tlačítka (shoda 1–3). Ten poslední bod zbavuje rozhodčího na motoráku
  strachu, co se mezitím překlikalo na břehu (můj bod 6 z kola 1).
- **Tři stavy hotovo / čeká / neznámo** (shoda 5).
- **S7 – „Den regaty“**: souhlas, „Průvodce“ zní jako dozor. Z1: souhlasím s 5 a 9.

## Nové, co vylezlo z cizích posudků

- **Skóre „X z 5“ je samo o sobě slib** (`uznani.tsx:73,85`). Spolu
  s 5-jachting (brána neví o protestech) z toho plyne: „5 z 5“ člověk čte
  jako „hotovo, uznej“. Návrh: skóre zmizí, když jsou všechny splněné,
  a nahradí ho věta z S5. Dokud něco chybí, skóre pomáhá (vidím postup).
- **Druhé klepnutí musí jmenovat předmět**, nejen následek: „Otevřít den
  regaty Zkušební, so 14. 6. — zamkne listinu 11 lodí“. Omyl u cizí regaty
  (9-rizika bod 2) je chyba pozornosti pod tlakem a proti ní funguje jen
  jméno předmětu, které oko zachytí. Věta „Opravdu?“ nefunguje.
- **Třetí cesta k S2:** v průvodci **vždy nejvýš jedno plné tlačítko,
  a to to, které je na řadě.** Ostatní úkony jsou stav nebo odkaz.
  Každé nevratné má druhé klepnutí s **jinou větou a jiným předmětem**,
  takže ruka ze zvyku netrefí *Uzavřít* místo *Otevřít*: v jedné chvíli
  na stránce vůbec nejsou obě. Na kartách zůstanou úkony jako stav
  (3-ux: jeden úkon, jedno místo).
- **Tón „Hotovo“** (1-ergonomie „Hotovo. Na zdraví.“, 2-design `pohar`):
  dojem, že pohár k tomu sedí. Věta ale musí být **věcná a pak teplá**:
  „Den je hotový. Nic na tebe nečeká.“ Přípitek od softwaru nad dnem,
  kde se třeba převrhla loď, by vyzněl necitlivě. Doporučuji bez něj.

## Podmínka

**Žádné ✓, žádné „Hotovo“ a žádná fáze z údaje, který server výslovně
neposlal.** Co chybí, je „neznámo“ s časem a důvodem. Bez toho za návrhem
nestojím, protože první zelená, která zalže, rozhodčího naučí průvodci
nevěřit.

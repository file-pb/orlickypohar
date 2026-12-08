# 5-jachting — kolo 1

Podklady: Závodní pravidla jachtingu 2025–2028 (World Sailing, překlad ČSJ;
dále ZPJ), Soutěžní řád ČSJ, vzorové Vypsání závodu a Plachetní směrnice
World Sailing, dnešní kód. Kde píšu o praxi klubových regat bez předpisu,
označuji to **(odhad praxe)**. Čísla článků Soutěžního řádu ČSJ cituji
z paměti, před závěrem je potřeba je ověřit v platném znění.

## Co je dobře

1. **Pravidlo 2: rozhoduje přihláška lodi, ne vlastnictví.** Odpovídá ZPJ:
   na závod se přihlašuje *loď* (ZPJ 75, přihlášení do závodu) a na palubě
   je „odpovědná osoba“ určená tím, kdo loď přihlásil (ZPJ 46), ne nutně
   majitel. Pohár taky boduje loď přes celoroční přihlášku
   (`docs/PLAN.md:76`, „nositel bodů“), takže kdo ten den sedí kde, výsledky
   nemění. Pravidlo jde s oborem i s modelem bodování.
2. **Pravidlo 6: stálá posádka a posádka na regatu jsou dvě věci.** V praxi
   existuje obojí: loď má „kmenovou“ posádku a na konkrétní regatu bere
   výpomoc **(odhad praxe)**. Že výpomoc nezůstane loď v Mých lodích, sedí:
   jedna jízda z nikoho člena posádky nedělá.
3. **Kormidelník jako osoba v přihlášce na regatu** (`Zavod.cs:762`,
   `PrihlaskySprava.cs:455–476`) je správně oddělený od majitele. Výsledky
   klubových regat a žebříčky ČSJ vedou kormidelníka, ne majitele.
4. **Posádka vázaná na `Ucast`, ne na `Prihlaska`.** Komentář u `Ucast`
   (`Zavod.cs:742–744`) říká, že kormidelník se mezi zastaveními mění. To je
   pravda a totéž platí pro posádku ještě víc.
5. **Otevřená otázka na výměny mezi rozjížďkami** je položená správně.
   Na ní pravidlo 1 v dnešním znění padá (viz níže).

## Co je špatně

- **Nález** — Pravidlo 1 („na jedné regatě nejvýš k jedné lodi“) tvrdí
  o jachtingu víc, než platí. Neporušitelné je jen to, že **v jedné
  rozjížďce** je člověk fyzicky na jedné lodi. ZPJ přestup mezi rozjížďkami
  nezakazují. Omezuje ho až Vypsání závodu nebo Plachetní směrnice
  (vzorová formulace World Sailing: náhrada závodníka jen se souhlasem
  závodní komise), případně pravidla třídy. Regata Orlického poháru má víc
  rozjížděk (`Rozjizdka` v datovém modelu, 13 rozjížděk v ročníku 2026,
  `docs/PLAN.md:44`).
- **Proč to vadí** — Pravidlo by zakázalo situaci, kterou předpis dovoluje:
  loď po první rozjížďce vzdá (porucha, odjezd) a její člen posádky dojede
  odpoledne na jiné lodi. Na klubové regatě je to vzácné, ale skutečné
  **(odhad praxe)**. Pak by appka buď blokovala zápis, nebo by trasa odpolední
  rozjížďky patřila ranní lodi.
- **Návrh** — Pravidlo 1 přeformulovat na „**v jedné rozjížďce nejvýš
  k jedné lodi**; na regatě je to výchozí stav, změnu mezi rozjížďkami
  zapíše pořadatel nebo rozhodčí s časem, od kdy platí“.

- **Nález** — Pravidlo 5: „prezence druhé lodi to zastaví“.
- **Proč to vadí** — Prezence je v praxi potvrzení, že *loď* startuje.
  Zastavit prezenci lodi kvůli jménu v posádce znamená fakticky odmítnout
  loď na startu. To ZPJ svěřují jen pořadateli s důvodem (ZPJ 76, vyloučení
  lodí) a rozpor v zápisu posádky takovým důvodem není. Pořadatel u stolu
  prezence s frontou lodí to neudělá, obejde to **(odhad praxe)**.
  A konflikt bude často jen překlep nebo jmenovec.
- **Návrh** — Prezence lodi projde vždy. Konflikt se ukáže u **osoby**
  („Jan Novák je zapsaný i na lodi A“) a vyřeší se přesunem osoby,
  ne zastavením lodi.

- **Nález** — Pravidlo 3 a 4 počítají s tím, že u prezence vznikne seznam
  posádky. V praxi klubových regat se u prezence zapisuje loď, plachtové
  číslo, kormidelník (nebo odpovědná osoba), podpis prohlášení
  o odpovědnosti a nanejvýš **počet osob na palubě** kvůli bezpečnosti.
  Jména všech členů posádky se zapisují spíš výjimečně **(odhad praxe)**.
  Dnešní systém to potvrzuje: posádka je volný text a „dneska se jen
  vypisuje“ (`Zavod.cs:765–768`), úkon opravy u prezence neexistuje
  (`docs/konzilium/vstup-kapitana/ZAVER.md`, bod 10).
- **Proč to vadí** — Prázdná posádka bude běžný stav, ne chyba. Pokud se
  podle ní řídí, za kterou loď telefon posílá trasu, většina lodí poveze
  telefony, o kterých pravidlo nic neví.
- **Návrh** — Do návrhu dopsat větu: „Nezapsaná posádka je normální.
  Pravidlo zasahuje jen u osoby, která je zapsaná na regatě u jiné lodi,
  než ke které patří trvale.“

- **Nález** — Pravidlo 2, věta „kapitán, který svou loď půjčil“. V jachtingu
  „kapitán“ (skipper, ZPJ 46 *odpovědná osoba*) je ten, kdo loď **ten den**
  vede. Kdo loď půjčil, je **majitel**, ne kapitán.
- **Proč to vadí** — Text pravidla, který by šel do nápovědy nebo
  k pořadateli, by jachtaři četli obráceně: kapitán lodi B je ten den host.
- **Návrh** — V textu pravidla psát „majitel (nebo stálý kapitán) lodi A,
  který ten den jede na lodi B“. Pojmenování v appce nechávám jiným,
  dodávám jen oborové výrazy: *majitel*, *odpovědná osoba / skipper*,
  *kormidelník*, *člen posádky*, *náhrada člena posádky* (výměna mezi
  rozjížďkami). „Háček“ je hovorový výraz z dvojposedových lodí, pro
  kajutové lodě se spíš říká *předák*; „host“ oborový pojem není, říká se
  „jede s námi jako posádka“ nebo *výpomoc* **(odhad praxe)**.

- **Nález** — Otevřená otázka „kdo smí zapsat koho“. Podle ZPJ 75 a 46
  přihlášku včetně posádky dělá ten, kdo loď přihlašuje, a odpovídá za ni
  odpovědná osoba. Pořadatel u prezence zapisuje, co mu řekne skipper.
  Že by se člen posádky zapisoval do cizí lodi sám, v jachtingu zvykem
  není **(odhad praxe)**.
- **Proč to vadí** — Pokud by se host zapisoval sám kódem, vzniká zápis,
  za který neodpovídá nikdo z lodi. To je opak toho, jak přihláška v oboru
  funguje.
- **Návrh** — Zapisuje skipper (kapitán v appce) nebo pořadatel u prezence.
  Kód od hosta je nanejvýš **potvrzení**, že je to on, ne zápis. Host musí
  jít zapsat **bez účtu**, jako dnes kormidelník (`PrihlaskySprava.cs:458–460`):
  výpomoc na jednu regatu účet mít nebude.

- **Nález** — 24hodinový závod (`docs/PLAN.md:126`). U dlouhých závodů se
  posádky střídají a lidé přistupují a odcházejí i během závodu, podle
  propozic **(odhad praxe)**. Pravidlo 4 („prezence je okamžik, kdy to
  platí“) tam zamrazí stav, který během závodu přestane platit.
- **Proč to vadí** — Trasa a příslušnost osoby k lodi by se rozešly právě
  na závodě, kde se trasa sleduje nejdéle.
- **Návrh** — Prezence je okamžik, **od kdy** zápis platí, ne kdy se
  uzavře. Změnu posádky po prezenci jde zapsat s časem.

## Co bych potřeboval vědět

- **Filip:** Vypisují propozice Orlického poháru něco k náhradě členů
  posádky nebo kormidelníka mezi rozjížďkami? Pokud ne, platí jen ZPJ a ty
  přestup nezakazují. Pokud ano, pravidlo 1 má citovat propozice.
- **Filip:** Zapisuje se dnes u prezence počet osob na palubě nebo jména?
  Pokud jen počet, je to ověřitelná praxe, na které stojí můj třetí nález.
- **Filip:** Jak se na 24h závodě střídají posádky podle propozic?
- **3-ux:** Unese tok prezence „loď projde, osoba se přesune“ bez zastavení
  fronty u stolu?
- **9-rizika:** Je pro vás přijatelný host bez účtu, zapsaný jménem
  skipperem, když nikdy nesmí být spárovaný se jmenovcem s účtem
  (podmínka z bodu 10 vstupu kapitána)?
- **7-psycholog:** Kapitán, který jede jinde, je v jachtingu běžná věc
  (majitel půjčí loď synovi a jede s kamarádem). Má to vliv na to, jak se
  mu konflikt sdělí?

## Čeho se nedotýkám

- Techniky provedení: jak telefon pozná loď, párování, `KlicLodi`, API.
- Pojmenování v appce a podoby obrazovek; dodávám jen oborové výrazy.
- Počtu kroků a rozvržení prezence (1-ergonomie, 2-design).
- Osobních údajů posádky a nezletilých na palubě (9-rizika).
- Velitelského času a startu, ten je mimo diskusi (rámec, bod 2).

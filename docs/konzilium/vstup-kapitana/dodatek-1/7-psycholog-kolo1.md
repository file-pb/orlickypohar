# psycholog — dodatek 1, kolo 1

Hájím nováčka ve frontě a u stolu (cizí klubovna, za zády čekající lidi) a nováčka v appce
(stáhl ji, protože chce závodit). Opírám se o kód, `VSTUP-LODI.md` (*Nová loď u stolu*)
a o principy čekání (D. Maister, *The Psychology of Waiting Lines*, 1985): čekání s činností
utíká rychleji, nejisté a nevysvětlené se táhne, čekání *před* obsluhou je nejhorší. Sekundy
jsou odhad, ne měření.

## Co je dobře

1. **Zápis u stolu je schválení** (Rámec 3). U stolu tak nováček zažije přijetí okamžitě, z ruky
   člověka. Online ho čeká týden ticha. Silnější uvítání pohár nemá.
2. **Heslo si kapitán píše sám na svém telefonu** (plán, krok 3). Pod tlakem by heslo nadiktované
   přes stůl bylo první, co zapomene, a hned i únik.
3. **Pořadatel vidí, že poloha chodí** (plán, krok 5). Kdo odchází od stolu jistý, že to funguje,
   v sobotu na vodě nepanikaří. Potřeba je správná, jen nesmí stát u stolu (níž).
4. **Rozcestník appky odpovídá na „co dnes budeš dělat“ a nikdy nekončí zdí** (`lib/rozcestnik.ts:4–7`,
   `:47–53`). Pro kapitána je to správný tvar, jen ho zatím nezná.

## Co je špatně

**1. Průvodce u stolu dělá z fronty zkoušku před publikem (UC7).**
- **Nález** — *Nová loď u stolu* (`VSTUP-LODI.md`): pořadatel zapíše loď (4 pole) a kapitána
  (3), kapitán píše heslo, instaluje appku, čeká se na polohu. Odhad 3–6 min na nováčka.
- **Proč to vadí** — Pod pozorováním a tlakem se pracovní paměť zúží: pomalejší psaní, překlepy
  a heslo vymyšlené za stolem se zapomene, a bez pošty je to slepá ulička S13 (`ZAVER.md` 13).
  Stud („kvůli mně stojí fronta“) vede k odkývání čehokoli, souhlasu i kategorie. Fronta za ním
  čeká *před* obsluhou a bez činnosti, tedy nejhůř.
- **Návrh** — U stolu jen práce pořadatele: podívat se na člověka a loď, kategorie, startovné,
  *Zapsat*. Cíl pod 40 s. Všechno psaní a čtení přesunout do fronty na kapitánův telefon (bod 2).

**2. Fronta je mrtvý čas, který může pracovat pro nováčka (UC7).**
- **Nález** — Samoobsluha ve frontě v plánu není a nic nováčkovi neřekne, co ho čeká.
- **Proč to vadí** — Neznámý postup je nejistá čekárna. Co bude potřebovat (plachta? peníze?),
  zjistí až u stolu, a zdrží dvakrát.
- **Návrh** — Cedule s QR u vchodu a ve frontě: *„Jsi tu poprvé? Naskenuj, vyplň loď a sebe,
  přečti si podmínky. U stolu pak jen ukážeš telefon. Startovné {částka}.“* QR vede na
  `/prihlaska?zavod=…` (registrace z bodu 2 závěru), konec ukáže kód *„Ukaž u stolu“*. Fronta
  dostane činnost a cíl. Souhlas (~90 slov, `SouhlasPravidel`) se čte ve frontě, ne s pořadatelem
  nad hlavou, kde je informovaný jen formálně.

**3. Čekání na polohu nesmí držet stůl (UC7, krok 5).**
- **Nález** — Krok 5 plánu čeká u stolu, až se rozsvítí *„poloha přišla před 5 s“*.
- **Proč to vadí** — Telefon nereaguje a fronta se dívá. Ujištění (Filipovo *pípnutí*) se mění
  ve zkoušku a člověk začne klepat naslepo.
- **Návrh** — Pípnutí na kapitánův telefon: *„Poloha dorazila ✓ — jsi připravený“*. Pořadatel
  to uvidí později v seznamu. Bez zelené věta *„Zkus to venku, kde chytá signál; kdyby to nešlo,
  dojdi po frontě ke stolu.“* Odchází s úkolem, ne s neúspěchem.

**4. Nováček bez chytrého telefonu nebo bez dat potřebuje důstojnou pomalou cestu (UC7).**
- **Nález** — Plán krok přeskočí jako *nedokončeno*, ale neříká, kdo a kde to dokončí.
- **Proč to vadí** — Starší jachtař, kterého „odbaví“ přede všemi, si to pamatuje jako ponížení.
- **Návrh** — Zapsat ho, jak je (loď, jméno, telefon), a jednou větou: *„Účet ti dodělám po
  rozpravě, nebo si ho založíš doma z odkazu.“* Na kartě lodi **nejvýš jedna** nedokončená věc
  jako další krok (*„Spáruj appku — 2 minuty“*), ne seznam selhání.

**5. Předem přihlášená loď: kapitán musí u stolu slyšet, že o něm vědí (UC7).**
- **Nález** — Cesta B řadí předem přihlášené nahoru, ale kapitán to umí ukázat jen tak, že
  řekne jméno lodi a čeká, až ho najdou.
- **Proč to vadí** — Kdo se přihlásil z domu a u stolu ho hledají, příště doma nic neudělá.
- **Návrh** — Na kartě lodi (web i appka) v den regaty kód *„Ukaž u stolu“*. Po načtení vidí
  *„LUNA — prezence potvrzena“* i kapitán na svém telefonu, ne jen pořadatel v seznamu.

**6. Riziko: online cesta začne vypadat hůř než klubovna (UC1 × UC7).** U stolu je schválení
hned, online týden „čeká na rozhodčího“. Lidé se naučí chodit rovnou do klubovny a fronta naroste.
**Návrh:** konec online registrace řekne výhodu (*„Na regatě u stolu jen ukážeš telefon.“*)
a fronta musí vidět, že předem přihlášení projdou rychle.

**7. A1 — appka nováčka bez účtu nepozve, vypráví mu hádanku.**
- **Nález** — Nepřihlášený čte *„Nikdo není přihlášený. Na webu se přihlas a v Můj účet ti svítí
  QR a kód…“* (`app/src/app/ucet.tsx:86–92`). Rozcestník mu dá jen *Sledování*
  (`rozcestnik.ts:122–127`). Hledáček v `mam-kod.tsx:275` předpokládá druhou obrazovku:
  *„Namiř na QR kód v Mém účtu na webu.“* Kdo má jen telefon, vlastní obrazovku nenaskenuje.
- **Proč to vadí** — Chce závodit a slyší „dívej se“. Věta předpokládá účet i druhé zařízení,
  které nemá, a mluví o systému („nikdo“), ne o něm. Odnese si, že závodit se tu nedá.
- **Návrh** — Dlaždice *„Jezdím pohár — přihlásit loď“* → `/prihlaska` v prohlížeči v appce, na
  konci **Otevřít v aplikaci** (`orlickypohar://`), které appku rovnou přihlásí. Přechod appka →
  web → appka láme důvěru („jsem pořád u nich?“), takže stejný vzhled a automatický návrat jsou
  podmínka. Jméno podle úkolu: *„Přihlásit appku“*, ne „spárovat“ ani „klíč“.

**8. A2 — stav lodi musí být na první obrazovce appky, ne v Účtu.**
- **Nález** — Dlaždice nesou *„popis, ne stav“* (`rozcestnik.ts:59–63`); push o schválení není.
- **Proč to vadí** — Bez pošty a pushe se na stav dívá otevřením appky, tedy na první obrazovku.
  Najde-li jen *Sledování*, usoudí, že se nic neděje, i když je dávno schválený.
- **Návrh** — Dlaždice *„LUNA · čeká na rozhodčího od 12. 1.“*, po schválení hlavní *„LUNA ·
  přihlásit na Jarní vítr“*. Stejný štítek a slova jako karta webu (`ZAVER.md` 1), jinak dvě
  znění téhož stavu zase rozbijí důvěru.

**9. A3 — přihláška z appky: souhlas a uzavření.**
- **Nález** — Tři klepnutí podle moderátora, souhlas dlouhý (`SouhlasPravidel`).
- **Proč to vadí** — Dlouhý text se na telefonu odklepne nečtený a po odeslání hrozí ticho.
- **Návrh** — Souhlas jedna věta s rozbalením znění (při stejné verzi *„podmínky jako minule“*).
  Po odeslání dlaždice *čeká na zapsání* → *ve startovní listině*. U vrácení **důvod v appce**
  před *Otevřít na webu*: slepý odkaz ve chvíli zklamání se čte jako odbytí.

## Jak to má vypadat (čtyři měřítka)

- **UC7 nová loď:** cedule → QR → registrace a souhlas na vlastním telefonu ve frontě (~3 min,
  ale v čase čekání) → *„Ukaž u stolu“* → pořadatel načte, podívá se, kategorie, startovné,
  *Zapsat* (**≤40 s, 2–3 klepnutí pořadatele**) → na telefonu *„Ve startovní listině ✓“* →
  stranou *Otevřít v aplikaci* → *„Poloha dorazila ✓“*. Za stolem se nepíše nic.
- **UC7 známá / předem přihlášená:** kód z karty → načíst → *Potvrdit prezenci* (**≤10 s,
  1 klepnutí**) → potvrzení na obou telefonech.
- **A1:** dlaždice *Jezdím pohár* → web v appce → registrace → *Otevřít v aplikaci* → rozcestník
  s dlaždicí lodi. Žádné druhé zařízení a žádné opisování.
- **A2:** otevřu appku a první dlaždice řekne stav, datum a další krok. Nula klepnutí ke stavu.
- **A3:** dlaždice *Přihlásit LUNU na Jarní vítr* → kormidelník předvyplněný → souhlas →
  *Přihlásit* (**3 K**) → dlaždice se přepne na *čeká na zapsání*.

## Co bych potřeboval vědět

- **Filip / 5-jachting:** Kolik nováčků přijde na regatu a kolik minut je od otevření klubovny
  do rozpravy? Podle toho stačí jedna fronta, nebo je potřeba „rychlá linka“ pro připravené.
  Platí se startovné u stolu hotově? Pak je to nejdelší úkon, který tam zbude.
- **9-rizika:** Stačí kód *„Ukaž u stolu“*, nebo hrozí, že ho někdo vyfotí a ukáže za cizí loď?
- **1-ergonomie / 8-pr:** Ověř odhad ≤40 s u stolu; text cedule ve frontě.

## Čeho se nedotýkám
Průvodce pořadatele jako celek, klepnutí a cíle (1-ergonomie), vzhled (2-design), znění
(4-jazyk), bezpečnost kódu a samoobsluhy (9-rizika), technika deep linku.

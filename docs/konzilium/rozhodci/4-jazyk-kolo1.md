# Názvosloví a čeština — kolo 1

## Co je dobře
1. **Štítek ≠ tlačítko je zásada v kódu**: `STAVY_UCASTI` (`web/lib/prihlasky.ts:31`)
   i `STAVY` (`web/lib/vysledky.ts:46`) nesou zvlášť `stitek` a `tlacitko`;
   `Record` hlídá, že nový stav nezůstane bez jména. Na tom jde slovník postavit.
2. **Věty následku** u úkonů rozhodčího (`sprava/[serie]/prihlasky/page.tsx:54-94`)
   říkají, co se stane s pořadím a body; *Deaktivovat* × *Vyndat* odlišené větou.
3. **Nápis podle směru** (`prihlasky/[zavod]/page.tsx:888-891`, `vysledky.ts:113-129`):
   *Zrušit prezenci*, *Otevřít k opravě*, *Vrátit do hry* — ne jedno slovo pro dva kroky.
4. **Protest má vlastní jméno** (*Zapsat rozhodnutí protestu*,
   `vysledky/[zavod]/page.tsx:675`, štítek *opravuje se* `:434`).

## Co je špatně

**1. Stav lodi na regatě má tři jména podle toho, kdo se dívá (R6, R7).**
- **Nález** — Týž stav `Prihlasena`: rozhodčí/pořadatel vidí *zapsaná*
  (`web/lib/prihlasky.ts:35`), veřejnost a kapitán *čeká na potvrzení*
  (`serie/[slug]/zavody/[zavod]/sekce-lode.tsx:122`). Stav `Potvrzena`:
  štítek *potvrzená* (`prihlasky.ts:40`), tlačítko *Potvrdit prezenci* (`:41`),
  zpět *Zrušit prezenci* (`prihlasky/[zavod]/page.tsx:890`), venku *Zatím žádná
  potvrzená loď* (`sekce-lode.tsx:63`), počítadlo *z toho N potvrzených* (`:283`).
  Ověřeno, ⚠️ R6 platí.
- **Proč to vadí** — kapitán volá „píše mi to *čeká na potvrzení*, co mám
  potvrdit?“, rozhodčí na obrazovce žádné „potvrzení“ nevidí, jen *zapsaná*.
  Slovník kapitána (ZAVER bod 6) říká: *zapsaná* a *prezence*; „potvrdit“ jen
  prezence a e-mail. Dnes je to obráceně — venku chybí *zapsaná* a štítek
  prezence nese *potvrzená*.
- **Návrh** — štítky: *zapsaná* · *na místě* (po prezenci) všude, i venku
  (`sekce-lode.tsx` čte z `STAVY_UCASTI`, ne vlastní řetězec); počítadlo
  „z toho N na místě“.

**2. „Požadavek“ je pořád na obrazovce rozhodčího (R6).**
- **Nález** — `prihlasky.ts:50-51` štítek *požadavek*, tlačítko *Požadavek*;
  vedle štítek *z účtu kapitána, stačí zapsat* (`prihlasky/[zavod]/page.tsx:662`).
  Ověřeno. Slovník kapitána ho výslovně vyřazuje a chce ho v testu.
- **Proč to vadí** — slovo modelu; rozhodčí neví, jestli „požadavek“ je
  žádost kapitána, nebo úkol pro něj. Tlačítko *Požadavek* neříká, co se stane.
- **Návrh** — štítek *nová přihláška*, tlačítko (pokud vůbec) *Vrátit mezi
  nové*; dodatkový štítek zkrátit na *z účtu kapitána*.

**3. Hláška slibuje, co se nestane: „Kapitán uvidí důvod“ (R2).**
- **Nález** — `prihlasky/page.tsx:29` (*Kapitán uvidí důvod.*) a `:77`
  (*Kapitán uvidí důvod a přihlášku opraví.*), popisek pole `:340`
  (*uvidí ho kapitán*). *Moje lodě* (`web/app/moje-lode/page.tsx`) stav ani
  důvod přihlášky do poháru neukazuje vůbec — ověřeno grepem, ⚠️ R2 platí.
- **Proč to vadí** — tón lže. Rozhodčí čeká na opravu, která nepřijde,
  a na telefonát „proč nejsem v poháru“ odpovídá „vždyť to vidíš“.
  Je to přesně slepá cesta podle vzoru 5 ze ZADANI-ROLE.
- **Návrh** — dokud karta lodi s důvodem (ZAVER kapitána bod 1, 3) neexistuje,
  věta „Důvod si uložíš; kapitánovi ho zatím řekni sám — {jméno, telefon}“.
  Po stavbě karty vrátit dnešní znění. Jedno pravidlo: věta o druhé straně
  se píše až s obrazovkou druhé strany.

**4. Stav výsledků: čtyři slovníky pro jednu věc (R10–R13).**
- **Nález** — `Schvaleno` = *zamčeno* (`vysledky.ts:72`), na tabuli *u rozhodčího*
  (`tabule/obrazovka.tsx:864`); `KRevizi` = *v revizi* / *opravuje se*
  (`vysledky/[zavod]/page.tsx:434`) / *přepisuje se* (tabule `:866`);
  `Potvrzeno` = *potvrzeno* (správa i tabule); regata *uznáno* (`page.tsx:394`),
  veřejně *předběžné / uznané*; `Eliminovano` *zrušená* × *zrušeno*.
- **Proč to vadí** — kapitán v hospodě čte *u rozhodčího*, rozhodčí v telefonu
  *zamčeno* a nepozná, že jde o totéž; *potvrzeno* se srazí s prezencí
  (nález 1) a s uznáním — co je konečné, *potvrzeno*, nebo *uznáno*?
  Hláška `page.tsx` u revize: „zamkne uznání regaty — i když už byl
  potvrzený“ míchá obojí v jedné větě.
- **Návrh** — pro veřejnost i rozhodčího jen dvě slova o platnosti:
  *předběžné* / *uznané*; stav zápisu jen ve správě a jen *zapisuje se* ·
  *zamčeno* · *opravuje se* · *zrušená*. *Potvrzeno* z obrazovky pryč
  (ve správě i na tabuli se zobrazí jako *uznáno*), *v revizi* nahradit
  *opravuje se* i u chyby v zápisu (důvod řekne proč).

**5. „Odhlásit“ jako úkon rozhodčího nad lodí (R6, R7).**
- **Nález** — `prihlasky.ts:46` tlačítko *Odhlásit*; v hlavičce *Odhlásit se* (`profil.tsx:136`).
- **Proč to vadí** — jedno sloveso, dva úkony; a navíc rozhodčí loď
  neodhlašuje, zapisuje, že **kapitán odřekl**.
- **Návrh** — tlačítko *Loď odřekla*, štítek *odřekla* (nebo zůstat
  *odhlášená*, ale tlačítko vždy s objektem: *Odhlásit {loď}*).

**6. „Pustit ven“ a „zveřejnit“: dvě role, dva úkony, stejná slova (R1, R12).**
- **Nález** — karta Co teď *Pustit ven — {regata}* = publikace rozjížděk
  rozhodčím (`[serie]/page.tsx:312`); kalendář „potvrdit termín i pustit ji
  ven“ = zveřejnění regaty správcem (`kalendar/page.tsx:218`); štítky
  *venku předběžně* / *nezveřejněno* (`vysledky/[zavod]/page.tsx:437-439`,
  `kalendar/page.tsx:487`).
- **Proč to vadí** — ⚠️ R1 ověřeno i jazykově: rozhodčí nepozná, jestli
  „ven“ je jeho úkon, nebo čeká na správce. Vzor 4 chce jméno toho, na koho se čeká.
- **Návrh** — *zveřejnit* jen pro regatu a ročník (správce, a tak to i psát:
  „čeká na zveřejnění — {správce}“); pro rozjížďky *Ukázat výsledky venku*
  a štítek *jen ve správě* místo *nezveřejněno*.

**7. „Potvrdit“ mimo prezenci a e-mail (R1).** `co-smim.ts:253` „potvrdit
a posunout termín“, `kalendar/page.tsx:218`, výsledky *Potvrdit* (`vysledky.ts:77`)
— proti slovníku kapitána bod 6, třetí význam slovesa v jedné záložce. Návrh:
*Termín platí* jako tlačítko i štítek (stav se tak už jmenuje).

**8. Číslovky rozbité v kartách Co teď (R5, R11, R12).**
- **Nález** — `[serie]/page.tsx:237` „5 rozjížďky k revizi“ (pro ≥5 má být
  *rozjížděk*); `:298` „5 z 8 rozjížděk mají“ (pro ≥5 *má*); `:316`
  „2 zapsaných rozjížděk nikdo neuvidí“ (pro 2–4 *zapsané rozjížďky*).
  Opačně u lodí a otázek to správně je.
- **Proč to vadí** — karta je první věc dne; chyba v čísle zní jako stroj (měřítko 4).
- **Návrh** — jedna funkce `tvar(n, [1, 2–4, 5+])` v `lib/` pro všechna počítadla.

**9. Předání lodi mluví úředně a nejasně (R3).**
- **Nález** — *Předat loď žadateli* / *Zamítnout* (`prihlasky/page.tsx:292,299`);
  hlášky „Loď je předaná na účet žadatele. Je teď její majitel.“ a
  „Loď zůstala, komu patřila.“ (`:33-34`).
- **Proč to vadí** — rozhodčí s majitelem v telefonu potřebuje slyšet jména:
  „její majitel“ se dá číst k lodi i k žadateli; *žadatel* je slovo spisu.
  *Zamítnout* je mimo slovník (*Odmítnout*). Následek pro starého majitele
  (ztráta klíčů, posádky) věta neříká — ⚠️ R3 ověřeno.
- **Návrh** — *Předat {loď} — {kdo}*; *Nechat {loď} u {majitel}*; hláška
  „{kdo} je teď majitel {lodi}. {Majitel} k ní ztratil přístup.“

**10. Dva „konce dne“ s různými jmény (R8, R10).** Web *Uzavřít závodní den*
jen vypne záznam poloh (`tracker/[zavod]/page.tsx:203`); skutečný konec dne
a zámek zápisu je v appce *Jedeme do přístavu* / „Konec dne“
(`app/src/components/odpocet.tsx:668,722`). S *Rozprava — otevřít den* (`:229`)
to rozhodčí čte jako pár, který není. Návrh: *Přestat zaznamenávat polohy*.

**11. Slovník není jedna konstanta a test hlídá jen „podepsat/ověřit“.**
- **Nález** — `web/testy/slovnik.test.ts:22` má tři vzory; ZAVER kapitána
  bod 6 chtěl přidat „zaregistr-“, „do ročníku“, „Požadavek“, „potvrdí“
  u regaty — nepřidáno. Stavy se jmenují na pěti místech (`prihlasky.ts`,
  `prihlasky-rocniku.ts:27`, `SKUPINY` v `prihlasky/page.tsx:38`,
  `sekce-lode.tsx:122`, `ZAPIS` v `obrazovka.tsx:862`). Živý doklad:
  `serie/[slug]/registrace/page.tsx:68` „přihlášená do ročníku“.
- **Proč to vadí** — každý nález výš vznikl tím, že někdo napsal stav vlastním
  řetězcem. Bez testu se vrátí.
- **Návrh** — test rozšířit o vzory ze ZAVER bod 6 plus *Požadav*, *žadatel*,
  samostatné *potvrzen* mimo prezenci/e-mail; a druhý test: každý štítek stavu
  na obrazovce pochází z jedné mapy (žádný literál „čeká na …“ mimo ni).

**12. Drobnosti.** `API odpovědělo {status}.` dál v `prihlasky.ts:113`,
`prihlasky-rocniku.ts:48`, `vysledky.ts:146` (ZAVER kapitána bod 14 ruší) →
„Server teď neodpověděl. Zkus to za chvíli.“ · 403 „spravuje její pořadatel“
(`prihlasky.ts:111`) vidí i rozhodčí s vyšší mocí → říct proč ne teď ·
záložka *Přihlášky ročníku* (`co-smim.ts:299`) → *Lodě v poháru 2027*.

## Co bych potřeboval vědět
- **5-jachting:** *prezence*, nebo „hlásit se u stolu“ (štítek *na místě*, nález 1)?
  A je *potvrzeno* jiný okamžik než *uznáno* (nález 4)?
- **3-ux:** bez karty lodi má hláška kapitánovi nic neslibovat (nález 3)?
- **9-rizika:** co starý majitel ztratí — do věty následku, nebo do potvrzení (nález 9)?
- **8-pr:** *u rozhodčího* na tabuli — pomáhá divákovi, nebo stačí *předběžné*?

## Čeho se nedotýkám
Rozvržení a klepnutí (1-ergonomie, 2-design); tok a slepé cesty (3-ux) — u nálezu 3
jen tón; věcnost pravidel a protestů (5-jachting); potvrzovací kroky
a `window.confirm` (9-rizika) — jejich texty jsou česky v pořádku.

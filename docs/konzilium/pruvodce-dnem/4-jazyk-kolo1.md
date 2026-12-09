# 4-jazyk — kolo 1

## Co je dobře

- **Osa rozjížďky mluví podstatnými jmény jedné řady**: *Trať · Start · Cíl ·
  Výsledky · Zámek* (`karta-rozjizdky.ts` ř. 19–28). Je to hotový vzor pro
  osu dne: krátká, nesklání se a čte se jako průběh.
- **Tlačítka regaty mají sloveso a předmět, popis říká následek**: *Potvrdit
  termín*, *Vypsat závod* (`kroky-regaty.ts` ř. 27–29).
- **„Otevřít den“ s poznámkou „obvykle při rozpravě“** (závěr Lodí živě,
  bod 7). Úkon je pojmenovaný podle účinku, ne podle porady, která se nemusí
  konat.
- **„Jedeme do přístavu“ je věta rozhodčího, ne systému.** Appka se nemění
  (pravidlo 7) a web ji má citovat doslova.
- **Brána uznání píše „nejde uznat“ se seznamem podmínek** (`uznani.tsx`
  ř. 16–20). Je to hotový tvar pro kontroly, které brání.

## Co je špatně

- **Nález** — **„Uzavření dne“ znamená u Filipa a v kódu dvě různé věci.**
  Filip: *„navigovat na vyhodnocení výsledků a ve finále uzavření dne — a
  pak už se jde do hospody“*. Uzavření je u něj **poslední** krok, až po
  výsledcích. V kódu *Uzavřít závodní den* zavírá **okno záznamu poloh**
  (`OknoRegaty.ZavrenoV`, PODKLADY krok 10). Dělá se hned po návratu, nebo
  samo 90 min po *Jedeme do přístavu*, tedy **před** výsledky. Konec má
  navíc další tři jména: API `konec-dne` = *Jedeme do přístavu*
  (`DuvodKonceDne`), *Odjeto* (`StavZavodu`, pata) a *Uznat výsledky regaty*.
- **Proč to vadí** — průvodce, který nakonec nabídne „Uzavřít den“, slíbí
  Filipovi pivo. Ve skutečnosti tím jen vypne polohy, které už jsou dávno
  vypnuté. Naopak kdo zavře „den“ v půli odpoledne, myslí si, že skončil,
  a výsledky zůstanou neuznané. Čtyři slova pro konec znamenají čtyři
  otázky „už je hotovo?“.
- **Návrh** — „uzavřít den“ dát **jen Filipovu významu**, tedy poslednímu
  kroku průvodce (výsledky uznané, poslední den regaty → *Odjeto* se udělá
  s ním). Okno záznamu se v průvodci nejmenuje jako úkon. Je to následek
  *Jedeme do přístavu* a ukáže se jako stav **„polohy se zaznamenávají do
  17:50“**. Tlačítko „Uzavřít den“ v Lodích na vodě (závěr, bod 12) se tím
  přejmenuje na **„Ukončit záznam poloh“**. To je spor se závěrem Lodí
  živě a nesmlouvám s ním.

- **Nález** — **Rozprava a otevření dne jsou u Filipa dva kroky, v datech
  jeden.** *„Předtím, než otevřu den … Pak by se měla rozsvítit další část,
  třeba rozprava“*. Tlačítko je dnes jedno (`POST …/okna/rozprava`)
  a rozprava nemá stav (PODKLADY, *Mezery* 2).
- **Proč to vadí** — zastávka „Rozprava“, kterou nejde odškrtnout, na ose
  věčně svítí jako „na řadě“, nebo se odškrtne sama otevřením dne. V obou
  případech osa tvrdí něco, co se nestalo.
- **Návrh** — zastávka se jmenuje **„Rozprava“** jako čas dne a úkon v ní
  je **„Otevřít den“**. Odškrtne se otevřením, protože jiný doklad data
  nemají. Pod ní stojí poznámka „obvykle při rozpravě“. Vlastní stav
  rozpravy bez dat nevymýšlet. Kdyby ho API jednou dostalo, zastávka si
  nechá jméno a změní se jen to, čím se odškrtne.

- **Nález** — **Výsledky mají pět sloves pro čtyři stupně, a na tabuli ještě
  jiná.** Správa: *zapisuje se → Zamknout zápis / zamčeno → Potvrdit /
  potvrzeno* (`lib/vysledky.ts` ř. 47–80). Regata: *Uznat výsledky*.
  Tabule: *čerstvé z vody / u rozhodčího / potvrzeno* (`obrazovka.tsx`
  ř. 886–888). Filip říká *vyhodnocení*. V enumu je *Schvaleno*
  s popiskem „zamčeno“.
- **Proč to vadí** — když slovo průvodce („3 rozjížďky neschválené“) nesedí
  se štítkem karty, kam vede („zamčeno“), hledá rozhodčí jiné tlačítko.
- **Návrh** — průvodce přebírá **slova karty, na kterou vede**: *zamknout*
  (rozjížďka), *uznat* (regata). „Potvrdit“ a „schválit“ v průvodci
  nepoužívat. Fáze se jmenuje **„Výsledky“**, ne „Vyhodnocení“, aby to
  sedělo s osou rozjížďky. Tabule zůstává (pravidlo 8).

- **Nález** — **„X z Y“ v kódu ignoruje předložku ze.** `{n} z {m}`
  v `tracker/page.tsx` ř. 411, `prihlasky/…/karta.tsx` ř. 187,
  `vyber-trati.tsx` ř. 90. Vychází „3 z 3“, „2 z 7“, „12 z 14“. Správně je
  *ze 3, ze 7, ze 14, ze 2, ze 6* (ze tří, sedmi, čtrnácti, dvou, šesti),
  ale *z 5, z 8, z 10*. Opravuji tím i sebe: v Lodích živě (kolo 1) jsem
  větu ř. 411 chválil.
- **Proč to vadí** — průvodce bude počty skládat na každé zastávce („den
  2 ze 2“, „telefony 11 ze 14“), takže chyba bude všude.
- **Návrh** — jedna funkce `zeZ(n)` vedle funkce na tvary 1 / 2–4 / 5+.
  Na stísněném místě (pás, dlaždice) zlomek **„11/14“**, který se
  nesklání vůbec.

- **Nález** — **Věty „na koho se čeká“ budou skloňovat jména.** Karta
  rozjížďky čeká na „tebe“ nebo na „vodu“ (`Kdo`, ř. 31). Průvodce dne ale
  bude čekat na lidi z různých rolí („na pořadatele“, „na Miloše“, „na
  Janu“). Akuzativ jmen se strojově dělá špatně (Jana → Janu, Jan → Jana,
  Filip Burda → Filipa Burdu).
- **Proč to vadí** — „čeká se na Jana Novák“ je chyba, kterou vidí každý.
- **Návrh** — tvar **„Na tahu: Jana Nováková · zamknout 2. rozjížďku“**.
  Jméno stojí v prvním pádu za dvojtečkou a úkon v infinitivu, takže se nic
  nesklání. Pro tebe **„Na tahu: ty · otevřít den“**, pro vodu **„Na tahu:
  appka na vodě · 3. rozjížďka běží“**.

- **Nález** — **„Den“ znamená tři věci**: okno záznamu (*Den {o.den}*,
  `tracker/page.tsx` ř. 273), závodní den vícedenní regaty (*Mezery* 11)
  a kalendářní den („dnes se nic nezaznamenává“). Na vícedenní regatě pak
  „uzavřít den?“ znamená pokaždé něco jiného.
- **Návrh** — **den = závodní den regaty**, pořadovým číslem **„2. den
  ze 2“**. Okno se dnem nejmenuje, je to „záznam poloh“.

- **Nález** — **„Legislativně“** je Filipovo slovo. Pravidla nejsou zákon
  a kontrola, která „legislativně nedrží“, zní jako porušení zákona tam,
  kde jen nevisí směrnice.
- **Návrh** — kontroly ve dvou tvarech podle váhy: **brání** „Nejde,
  dokud: směrnice nevisí · trať není přijatá“ (tvar brány uznání);
  **upozorní** „Jde, ale: 2 lodě bez souhlasu s pravidly“. U předpisu
  kód, nepřekládat (*ZPJ 32.1*, *SI 4*). Zvyk kód nedostane, takže se
  nebude tvářit jako předpis.

## Můj návrh průvodce

**Jméno: „Den regaty“.** Bydlí v okně regaty (možnost b), takže pruh úkonů
má na prvním místě *Den* a ostatní karty zůstávají jako cíle odkazů.
„Průvodce“ je jméno funkce, ne obsahu, a dopadl by stejně jako „Tracker“.

Osa, podstatná jména jedné řady (navazuje na *Trať · Start · Cíl*):

| zastávka | úkon tahu (sloveso + předmět) | odškrtne ji |
|---|---|---|
| **Příprava** | *Přijmout trať*, *Vyvěsit směrnice* (odkazy) | kontroly „nejde, dokud“ prázdné |
| **Rozprava** | **Otevřít den** · „obvykle při rozpravě“ | otevřené okno |
| **Na vodě** | žádný; „Na tahu: appka na vodě · 2. rozjížďka běží“ | *Jedeme do přístavu* |
| **Výsledky** | *Zamknout 3. rozjížďku* → *Uznat výsledky* | uznáno |
| **Hotovo** | **Uzavřít den** (poslední den regaty i *Odjeto*) | uzavřeno |

- Stav zastávky třemi slovy, sdílenými s osou rozjížďky: **hotovo · na řadě
  · čeká**.
- Zastávka *Na vodě* vede na **Lodě na vodě**. Stejná slova na ose i
  v názvu obrazovky, takže se odkaz nemusí vysvětlovat.
- Po *Jedeme do přístavu* stojí web **neosobně**: *„Do přístavu od 16:20 ·
  vrátit jde do 16:35“*. Appka mluví v první osobě, protože ji drží ten,
  kdo jede, počítač tak mluvit nemá.
- Poslední zastávka je *Hotovo*, ne *Konec dne* (`konec-dne` je v API
  *Jedeme do přístavu*) ani *Uzavření* (dnes zavírá okno).

## Co bych potřeboval vědět

- **Filip**: je „uzavření dne“ v tvé větě až po uznání výsledků, nebo vypnutí
  poloh po návratu? Na tom visí první nález i jméno poslední zastávky.
- **Filip**: jsou *otevřít den* a *rozprava* dva kroky, nebo jeden úkon
  popsaný dvěma slovy?
- **5-jachting**: má část dne před rozpravou vlastní slovo (registrace,
  přejímka)? A co je „úvod závodu“: varovný signál, nebo první start?
- **9-rizika**: vadí „Uzavřít den“ na konci, když slouží zároveň jako
  *Odjeto*?

## Čeho se nedotýkám

- Navigace a počet klepnutí (1-ergonomie, 3-ux); které kontroly brání a co
  předepisuje ZPJ nebo ČSJ (5-jachting, 9-rizika). Já dodávám jen jméno
  a tvar věty.
- Start z počítače proti Z1. Kdyby vznikl, tlačítko nesmí znít jako to
  v appce.
- Barvy a tvary stavů zastávek (2-design); appka a tabule beze změny.

# jachting na Orlíku — dodatek 1, kolo 1

Časy a počty jsou **odhady z praxe**, ne měření (ročník 2026: 37 lodí, `PLAN.md:44`).

## Jak prezence v klubovně doopravdy probíhá
- **Okno:** ráno 60–90 minut (ve vypsání třeba „prezence 8:00–9:30“), pak rozprava kormidelníků a start.
  Po rozpravě vede startovní listinu jen rozhodčí (`Prihlasky.cs:42–61`). Většina lidí dorazí v
  posledních 30 minutách, takže **fronta vzniká ve špičce**, ne rovnoměrně.
- **Kolik lodí:** na regatu odhadem 15–30 lodí. U stolu stojí **jeden člověk za loď** (kormidelník nebo
  majitel), posádka mezitím chystá loď na slipu. Ve špičce je fronta 8–12 lidí.
- **Složení fronty:** zhruba 80–90 % jsou lodě známé a schválené, z toho část přihlášená předem. Nových
  lodí je 0–3 na regatu, hostů na jeden den 0–2. **Fronta stojí na penězích a na výjimkách, ne na
  známých lodích.**
- **Co se u stolu děje:** startovné (většinou hotově, vracení drobných je nejdelší položka), zápis lodi,
  podpis nebo souhlas, hlášení „dneska kormiduje Petr“, výdej plachetních směrnic, otázky („kde je
  start“). Doklady (VMP, technický průkaz) jen na požádání (souhlas V3).
- **Kdo sedí u stolu:** v praxi **pořadatel** (oddíl), tedy peníze a zápis. Hlavní rozhodčí bývá poblíž,
  ale chystá trať a rozpravu. Rozhodčí u stolu proto není samozřejmost.
- **Záloha:** papírová prezenční listina na stole je zvyk. Signál na Orlíku kolísá a wifi v klubovně
  není jistota (ověřit, Filip). Návrh, který bez dat zastaví frontu, v praxi neobstojí.

## Co je dobře
- **Rozprava jako hranice** (`Prihlasky.cs:42`): odpovídá ZPJ i zvyku. Po rozpravě rozhoduje rozhodčí.
- **Upozornění „bez souhlasu s pravidly: n z m“** ve správě regaty
  (`sprava/[serie]/prihlasky/[zavod]/page.tsx:298–306`). Přesně to pořadatel před rozpravou potřebuje
  vědět najednou, ne po řádcích.
- **Souhlas daný mimo web se nevynucuje a nedosazuje** (`:372–382`). Loď domluvená telefonem u startu
  musí jít zapsat a zápis nesmí předstírat podpis, který nebyl.

## Co je špatně

**1. Plánovaný průvodce „Nová loď u stolu“ drží stůl 3–5 minut na jednu loď.**
- **Nález** — `VSTUP-LODI.md:256–265`: pořadatel zapíše loď a kapitána, pak QR, heslo, stažení appky,
  spárování a čekání na „poloha přišla před 5 s“, to vše u stolu.
- **Proč to vadí** — stažení appky na slabém signálu trvá minuty, první poloha desítky vteřin. Dvě nové
  lodi ve špičce = 6–10 minut, kdy stojí fronta deseti lidí a ti nestihnou rozpravu.
- **Návrh** — ověření polohy **na rozpravu kormidelníků, ne ke stolu**. Na rozpravě jsou všichni
  kormidelníci pohromadě a rozhodčí přečte z obrazovky lodě, od kterých poloha nepřišla („Bára, Anička,
  zvedněte ruku“). Appka se stahuje mimo stůl.

**2. Startovné a prezence jsou dnes dva úkony.**
- **Nález** — správa regaty má *Potvrdit prezenci* a zvlášť startovné (`startovneAkce`, `:26`, a popis
  řádku na `:776`).
- **Proč to vadí** — u známé lodi dvě klepnutí místo jednoho, násobeno 25 loděmi.
- **Návrh** — u lodi přihlášené předem jedno plné tlačítko **„Přítomna, zaplaceno“**. Jen výjimky
  („přítomna, platí později“) budou v rozbalení. Ve vypsání věta „startovné přesně, prosím“, která
  ušetří drobné (zvyk, stojí nula vývoje).

**3. Hlavní páka je dostat lidi do stavu „přihlášená předem“ ještě ve frontě.**
- **Nález** — známá schválená loď, která se z webu nepřihlásila, se dnes zapisuje u stolu. Pořadatel pak
  navíc dosazuje souhlas zaškrtnutím „kapitán mi potvrdil“ (`:381`).
- **Proč to vadí** — z ~25 s je ~45 s a souhlas „slovně přes stůl“ je slabší doklad než klepnutí kapitána.
- **Návrh** — **QR na zdi a na stole: „Přihlas loď na dnešní regatu, ještě než dojdeš ke stolu“**. Vede
  na přihlášku na regatu (A3, v appce nebo na webu): loď vybraná, kormidelník předvyplněný, souhlas. U
  stolu pak loď stojí nahoře mezi přihlášenými předem a zbývá jen bod 2.

**4. Nová loď: u stolu má zůstat jen pohled na člověka a loď, kategorie a peníze.**
- **Nález** — průvodce má pořadatele psát loď i kapitána. Rámec 1 přitom vylučuje formulář bez účtu.
- **Proč to vadí** — psaní pěti polí za někoho trvá ~90–120 s a je to nejčastější zdroj překlepů v názvu
  a plachtě (ty pak hledá podobnost lodí).
- **Návrh** — nováček ve frontě z QR vyplní **přihlášku do poháru 2027 i přihlášku na dnešní regatu
  najednou** (příchod z regaty se nese, závěr bod 2, `?zavod=`) na svém telefonu, i s heslem a fotkou
  nebo poznávacím znakem. Trvá to 3–5 min, ale ve frontě. U stolu ho pořadatel najde nahoře jako „nová,
  čeká“, podívá se na loď a člověka, potvrdí nebo změní kategorii a jedním úkonem *Zapsat* loď schválí,
  zapíše a označí jako přítomnou a zaplacenou. Odhad ~40–60 s včetně peněz.
- **Bez chytrého telefonu nebo bez dat:** pořadatel zapíše loď bez účtu (název, plachta nebo znak,
  kategorie, jméno, telefon), ~60–90 s; účet si dodělá doma kódem z *Moje lodě*. Takové zápisy a hosté
  patří k druhému kraji stolu nebo k druhému člověku, aby neblokovali řadu známých lodí.

**5. Kategorii u nové lodi rozhoduje rozhodčí, ale u stolu sedí pořadatel.**
- **Nález** — rámec 3 a 4 hlavního závěru: kategorii potvrdí nebo změní rozhodčí, rozhodčí má vyšší moc.
- **Proč to vadí** — bez rozhodčího u stolu nová loď čeká, nebo kategorii odhadne pořadatel bez kontroly.
- **Návrh** — pořadatel zapíše s kategorií, kterou loď navrhla. Rozhodčí má **před rozpravou** jeden
  seznam „nové lodi dnes“ a kategorii může změnit. Do rozpravy, ne potom (po startu by se měnilo
  pořadí).

**6. Kormidelník se hlásí u stolu a musí jít změnit na jedno klepnutí.**
- **Nález** — závěr bod 10 dává kormidelníka do přihlášky. U stolu se ale často mění („syn nemohl, jedu
  já“) a úkon pro pořadatele chybí (`napoveda/page.tsx:748`).
- **Proč to vadí** — do výsledků regaty se zapíše člověk, který nejel.
- **Návrh** — v řádku lodi u stolu kormidelník jako text, klepnutím přepsatelný, s nabídkou lidí, kteří
  s lodí jezdí. Nejlepší je, když ho kapitán změní sám ve frontě (bod 3).

## Co musí pořadatel a rozhodčí u stolu vidět, a co ne
- **Vidět, v pořadí obrazovky:** nahoře *přihlášené předem* a *nové, čeká*, pod tím hledání podle jména
  a plachty (2–3 písmena). U řádku: loď, plachta nebo znak (u nové i fotka), kategorie, kormidelník,
  stav (předem / schválená / nová / host), zaplaceno, souhlas ano–ne. Úkon jeden, plný.
- **Vidět najednou nad seznamem:** kolik lodí je přítomno z přihlášených, kolik bez souhlasu a kolik
  nových čeká na kategorii od rozhodčího.
- **Nevidět u stolu:** potvrzení e-mailu, historii změn stavu, účty a vazby, celý seznam 37 lodí ročníku
  bez hledání, mapu ani polohy (ty patří na rozpravu, bod 1).
- **Po prezenci (role rozhodčího):** zbylé přihlášené, které nepřišly, jedním úkonem jako nedostavené.

## Průchody kapitána (návrh, odhady)
- **UC7 nováček v klubovně:** QR na zdi → přihláška do poháru i na dnešní regatu na vlastním telefonu
  (ve frontě, ~4 min) → u stolu „jsem Jan, loď Modrá Laguna“ → pořadatel *Zapsat* (1 K, kategorie
  předvybraná) + peníze (~45 s) → stažení appky a přihlášení u lodi → na rozpravě rozhodčí ověří, že
  poloha chodí. Doma: nic, pokud účet vznikl ve frontě; jinak *dokončit účet* z *Moje lodě*.
- **Známá loď, přihlášená předem (z appky nebo z QR ve frontě):** u stolu jméno lodi → *Přítomna,
  zaplaceno* (1 K) + peníze → ~20–30 s, nic se nepíše.
- **A1:** dlaždice „Jezdím pohár: přihlásit loď“ musí fungovat i v klubovně jako cesta z bodu 4.
- **A2 čeká / schválený:** v den regaty potřebuje kapitán vidět jedno: „Dnes Jarní vítr — přihlášen /
  nepřihlášen → *Přihlásit*“, a od čtvrtka do soboty ráno nic jiného.
- **A3 přihláška z appky:** na Orlíku se o účasti rozhoduje v pátek večer nebo v sobotu ráno u vody,
  takže appka je to správné místo. Kormidelník předvyplněný a přepsatelný, souhlas, 3 klepnutí. Tím
  vznikne „přihlášená předem“ z bodu 3.

## Co bych potřeboval vědět
- **Miloš:** kolik lodí stojí ve špičce u stolu, sedí u stolu rozhodčí (bod 5) a jde startovné QR platbou?
- **Filip:** wifi v klubovnách na Orlíku? Bez ní musí samoobsluha z QR počítat s mobilními daty kapitána
  a zápis bez telefonu (bod 4) musí jít vždycky.
- **3-ux / 1-ergonomie:** jestli se kombinovaná přihláška „do poháru i na dnes“ (bod 4) vejde do jedné
  obrazovky na 390 pt.
- **9-rizika:** QR na zdi vede na veřejnou registraci a dá se vyfotit. Stačí limit na IP a strop
  čekajících lodí (závěr bod 14)?

## Čeho se nedotýkám
Celý průvodce pořadatele a appka rozhodčího (budoucí role), vzhled QR a dlaždic (2-design), znění textů
(4-jazyk), technika párování appky a nahrávání fotky, platby přes web (mimo rozsah).

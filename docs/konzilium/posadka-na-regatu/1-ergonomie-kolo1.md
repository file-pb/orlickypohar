# 1-ergonomie — kolo 1

Měřím cestu: kolik klepnutí, kolik psaní, kolik lidí musí být u toho a kde
se hledá. Makety nejsou, takže obrazovky na 390 pt neměřím. Počty kroků níže
jsou vyčtené z toku v kódu, ne naklepané na zařízení; kde je to odhad, píšu to.

## Co je dobře

- **Pravidlo 6 (žádná trvalá vazba k cizí lodi) ubírá hledání.** Dnes kód
  *Kód do posádky* (`karta.tsx:663–681`, role `Posadka`, `PripojovaciKod.cs:156`)
  nechá hostovi loď B v Mých lodích natrvalo. Každá další regata pak znamená
  vybírat ze dvou lodí, z nichž jedna je cizí. Pravidlo 6 ten seznam drží
  krátký.
- **Pravidlo 4 váže změnu na úkon, který už existuje.** Prezence je dnes jedno
  klepnutí *Na místě* vpravo mimo rozbalovač (`karta.tsx:466–469`, `515–528`).
  Když přepnutí trasy na loď z přihlášky nastane samo tímhle klepnutím, nepřibude
  pořadateli žádný úkon. Podmínka: přepnutí musí opravdu nastat samo, bez
  potvrzování na telefonu.
- **Pravidlo 2 bere přihlášku, kterou kapitán stejně vyplňuje.** Formulář
  přihlášky už má pole *Kormidelník* předvyplněné přihlášeným (0 polí navíc
  v obvyklém případě, `prihlaska/page.tsx:175–186`, ZAVER bod 10). Posádka
  vedle ní je přirozené místo, ne nová obrazovka.

## Co je špatně

- **Nález** — Pravidlo 4 počítá s tím, že telefon „patří člověku“, ale dnes
  patří lodi a drží **jediný** klíč. `uplatni` přepíše starý klíč novým
  (`app/src/lib/klic.ts:92–99`, komentář „telefon patří jedné lodi“) a klíč
  o člověku zná nanejvýš volné jméno (`KlicLodi.cs:47–51`). Scénář: kapitán
  lodi A jede jako host na B. A není přihlášená, takže jeho telefon s klíčem A
  dostane `MimoOkno` a nenahraje nic (`TrasySprava.cs:118–121`). Aby jel za B,
  musí kapitán B otevřít appku, loď, vydat pozvánku a ukázat QR (odhad 4 kroky
  a psaní jména), host naskenuje (odhad 2–3 kroky). Tím přijde o klíč A
  a po regatě totéž obráceně. **Dva lidé a dvě párování na jednu hostovskou
  regatu**, na molu, před startem. Server o tom, kdo drží telefon, neví nic,
  takže „telefon posílá za loď, u které je člověk zapsaný“ dnes nemá z čeho
  vycházet.
- **Proč to vadí** — Párování před každou regatou je přesně ten opruz, kvůli
  kterému je klíč trvalý (`KlicLodi.cs:16–19`). Kdo ho neudělá, nemá trasu
  a nikdo mu to neřekne, protože prázdný stav appky je pro „bez klíče“ i „dnes
  nejedeš“ stejný (`zavodnik.tsx:116–125`).
- **Návrh** — Klíč pro hosta vydávat **na regatu**, ne natrvalo: druhé místo
  v telefonu vedle domácího klíče, platné jen v okně té regaty a pak samo
  zaniklé. Host naskenuje jednou, zpátky neudělá nic, klíč A mu zůstane.

- **Nález** — Pravidlo 5 („prezence druhé lodi to zastaví“) staví tvrdou zeď
  do nejrušnější chvíle u stolu. Scénář: Jana je zapsaná v posádce A
  (kapitán to vyplnil před týdnem), dnes ráno přesedla na B. Pořadatel klepne
  u B *Na místě* a dostane odmítnutí. Oprava znamená najít řádek A v seznamu,
  rozbalit detail, upravit posádku (dnes na kartě posádka jde jen číst,
  `karta.tsx:601–605`, úprava neexistuje), uložit, vrátit se k B a klepnout
  znovu. Odhad 6–7 klepnutí, hledání v seznamu a psaní, zatímco čeká fronta.
- **Proč to vadí** — Konflikt bude častý právě tam, kde návrh spoléhá na
  přihlášku podanou dny předem. Zeď se pak obchází tak, že pořadatel Janu u B
  prostě nezapíše, a pravidlo 1 tím mlčky padá.
- **Návrh** — Místo odmítnutí jedno tlačítko v hlášce: **„Jana jede na B —
  přesunout a potvrdit“**. Jedno klepnutí ji odebere z A a potvrdí B; kdo to
  udělal, se zapíše. Zastavit jen tehdy, když je A už po prezenci.

- **Nález** — Pravidlo 3 (posádka jako seznam osob) zvedá cenu přihlášky.
  Dnes je posádka jedno textové pole (`prihlaska/page.tsx:187–190`). Seznam
  osob znamená pro každého člena přidat řádek a napsat jméno i příjmení
  (stejné dělení jako u kormidelníka, `PrihlaskySprava.cs:466–471`). U posádky
  tří lidí odhadem 2–3 klepnutí a 6 polí místo jednoho, a to **každou regatu
  znovu**, protože formulář nic nepředvyplňuje (`placeholder` bez
  `defaultValue`).
- **Proč to vadí** — Posádka se přes sezónu většinou nemění (to je argument
  trvalého klíče, `KlicLodi.cs:16–19`). Psát tutéž posádku osmkrát za ročník
  je práce, kterou kapitán vynechá, a otevřená otázka zadání sama říká, že
  nezapsání je dnes běžné.
- **Návrh** — Posádku předvyplnit z poslední přihlášky téže lodi (jinak ze
  stálé posádky `VazbaKLodi`) tak, jako je předvyplněný kormidelník. Obvyklý
  případ pak stojí 0 polí; host se jen připíše a nepřítomný odklepne.

- **Nález** — Otevřená otázka „kdo zapisuje“ má ergonomicky jasnou odpověď,
  kterou návrh nevyslovil: pořadatel u prezence je nejdražší místo. Detail
  řádku má dnes až pět formulářů pod sebou (startovné, kód, přechody stavů,
  důvody, smazání, `karta.tsx:645–760`) a hlavní úkon je schválně mimo něj.
  Zápis posádky u stolu by jako jediný úkon vyžadoval psaní jmen pod časovým
  tlakem.
- **Proč to vadí** — Každé jméno psané u stolu prodlužuje frontu u všech lodí,
  ne jen u té s hostem.
- **Návrh** — Zapisuje kapitán v přihlášce (a host sám kódem na regatu,
  jedním naskenováním); pořadatel u prezence jen potvrzuje a řeší konflikt
  tlačítkem z předchozího bodu. Psaní jmen u stolu nestavět.

- **Nález** — Pravidlo 4 neříká, co telefon dělá, když posádka zapsaná není.
- **Proč to vadí** — Bez výchozího chování dostane každý takový telefon buď
  nic (`MimoOkno`), nebo nějakou otázku na displeji ve chvíli, kdy má člověk
  ruce na otěžích.
- **Návrh** — Výslovně: nezapsaná posádka = telefon jede za loď svého
  klíče jako dnes, bez otázky a bez kroku navíc.

## Co bych potřeboval vědět

- **5-jachting:** Mění se posádka mezi rozjížďkami téhož dne tak často, že
  „přesunout a potvrdit“ bude potřeba i po prezenci, nebo stačí řešit to
  u prezence?
- **9-rizika:** Snese klíč omezený na okno regaty vaše pravidla o vydávání
  klíčů (dnes smí i posádka, `KliceSprava.cs:60–63`)? Kdo ho smí vydat hostovi?
- **3-ux:** Kde v toku kapitána B vzniká pozvánka hosta, aby to nebyla třetí
  cesta vedle *Kód do posádky* a klíče k telefonu?
- **Filip:** Má host na regatu vůbec účet? Bez účtu ho seznam osob nepozná
  napříč loděmi (pravidlo 1), s povinným účtem host před první regatou
  registruje — to je nejdražší jednorázová cesta celého návrhu.

## Čeho se nedotýkám

- Jak odlišit hosta od stálé posádky na pohled a jak konflikt vypadá (2-design).
- Jestli toky po rolích dávají smysl a co ukazují prázdné stavy (3-ux).
- Jestli „jeden člověk, jedna loď na regatu“ platí podle závodního řádu
  (5-jachting).
- Osobní údaje posádky a riziko chybné veřejné trasy (9-rizika).
- Důvěra hosta, že ho tracker neukáže na cizí lodi (7-psycholog).

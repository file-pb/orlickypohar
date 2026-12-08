# 3-ux — kolo 1

## Co je dobře

1. **Pravidlo 2 (rozhoduje `Ucast`, ne vlastnictví)** míří na místo, kde už
   dnes leží celé chování regaty: okno trasy (`Okna/OknaSprava.cs` ř. 191–203),
   klíče na regatě (`Klice/KliceSprava.cs` ř. 284, 323) i snímek poloh se ptají
   na účast, ne na vazbu k lodi. Nové pravidlo tedy nezavádí druhý zdroj pravdy.
2. **Pravidlo 6 (host bez trvalé vazby)** zavírá díru v právech: kód
   *Přidat se do posádky* dává vždy roli `Posadka` (`Lode/PripojovaciKod.cs`
   ř. 156) a `Posadka` smí trvale vydávat klíče k té lodi
   (`Klice/KliceSprava.cs` ř. 59–63). Host z jedné regaty tak dnes umí za
   rok spárovat další telefon s cizí lodí. Pravidlo 6 to odstraní.
3. **Pravidlo 5 chce, aby rozhodčí viděl proč.** Projekt už má vzor
   „chyba je věta, ne kód“ (`Prihlasky.cs`, `RozhodlRozhodci`, `PoRozprave`);
   konflikt dvou lodí do něj zapadne bez nového druhu hlášky.
4. **Pravidlo 3 (osoby místo textu)** je jediná cesta, jak se posádky
   „ptát“ — komentář u `Ucast.Posadka` (`Zavod.cs` ř. 760–764) s tím počítá
   výslovně. Není to nový směr, je to odložený krok.

## Co je špatně

- **Nález** — Pravidlo 4 („telefon posílá trasu za loď, u které je *člověk*
  zapsaný“) nemá na serveru z čeho vzniknout. Kanál trasy zná jen klíč, ne
  člověka: `KlicLodi` nese `LodId`, text `Jmeno` a `VydalUcetId` — kdo klíč
  *vydal*, ne kdo telefon drží (`Klice/KlicLodi.cs` ř. 33, 51–55; komentář
  ř. 12–14: *„systém nemusí ověřovat, kdo ten člověk je“*). Uplatnění
  pozvánky účet držitele nezapisuje (`KliceSprava.cs` ř. 121–126). Trasa se
  zakládá výhradně podle `klic.LodId` (`Trasy/TrasySprava.cs` ř. 119–130).
- **Proč to vadí** — Filipův původní scénář (kapitán A sedí na B, jeho
  telefon spárovaný s A posílá trasu) žádné pravidlo o přihlášce nevyřeší,
  dokud server neví, čí je telefon. Jede-li A ten den s jinou posádkou, ukáže
  veřejná mapa pod jménem A dráhu lodi B. To je přesně chybná veřejná trasa.
- **Návrh** — Doplnit do návrhu bod 7: *„Klíč spárovaný z přihlášeného účtu
  nese účet držitele. Je-li ten účet v okně regaty zapsaný v posádce jiné
  lodi, server polohy z toho klíče za původní loď nepřijme a telefonu vrátí
  větu proč.“* Klíč bez účtu zůstává jako dnes a pravidlo se na něj nevztahuje
  — a návrh to má říct nahlas.

- **Nález** — Pravidlo 4 a 5 berou prezenci (`Potvrzena`) jako okamžik
  platnosti, ale trasa běží už od stavu `Prihlasena`: `NaZavode =
  [Prihlasena, Potvrzena]` (`OknaSprava.cs` ř. 75–76, `PolohySprava.cs`
  ř. 179–180). Navíc účast z importu a z dojezdů vzniká rovnou jako
  `Potvrzena` (`Zavod.cs` ř. 775) a prezence tak u části lodí vůbec neproběhne.
- **Proč to vadí** — Mezi přihláškou a prezencí (typicky ráno na molu) by
  platilo staré párování, tedy právě chvíle, kdy se posádky přesedají. A loď,
  která „přeskočí“ prezenci, nikdy neprojde kontrolou z pravidla 5.
- **Návrh** — Platnost svázat s oknem regaty, ne s přechodem stavu: pravidlo
  1 se kontroluje při každém zápisu posádky do účasti ve stavu z `NaZavode`,
  ať ho udělal kdokoli a kdykoli.

- **Nález** — U prezence dnes posádku nikdo zapsat nemůže. `Ucast.Posadka`
  plní jen přihláška kapitána (`PrihlaskySprava.cs` ř. 476) a import
  (`Import/ImportHandler.cs` ř. 552). Jakmile je loď přihlášená, kapitán
  dostane *„Se změnou se ozvi pořadateli“* (`PrihlaskySprava.cs` ř. 433)
  a pořadatel na kartě prezence posádku jen čte (`karta.tsx` ř. 601–608),
  žádný endpoint ji nemění.
- **Proč to vadí** — Otevřená otázka „co když u prezence posádku nezapíše“
  má dnes odpověď „nemá kde“. Pravidlo 5 by zastavovalo prezenci na
  obrazovce, která konflikt nemá čím vyřešit; pořadatel na molu skončí
  u slepé hlášky.
- **Návrh** — Zápis posádky na regatu dát dvěma rolím: kapitánovi lodi do
  rozpravy (dnešní zámek `PoRozprave`) a pořadateli/rozhodčímu u prezence,
  se stejnou hierarchií jako stavy (`RozhodlRozhodci`). Host sám kódem ne —
  viz otázky.

- **Nález** — Pravidlo 5 řeší konflikt *zastavením prezence druhé lodi*.
  `PrepniAsync` dnes žádnou kontrolu napříč loděmi nemá
  (`PrihlaskySprava.cs` ř. 316–355) a „vítěz“ by byl ten, kdo přišel na
  prezenci dřív.
- **Proč to vadí** — Scénář: kapitán A si do přihlášky z minula opsal háčka
  Petra, který dnes jede na B. A je potvrzená v 9:10, B přijde v 9:20
  a prezenci nedostane — trestá se loď, která to má správně. Navíc pokud A
  potvrdil rozhodčí, pořadatel u B ji podle `RozhodlRozhodci` ani neopraví
  a fronta na molu stojí.
- **Návrh** — Neblokovat, ale přesunout: prezence B projde a hláška zní
  *„Petr Novák je zapsaný i u lodi A. Jede dnes na B?“* s jedním potvrzením,
  které ho z A odebere a zapíše změnu do historie účasti (`Zaznamenej`).
  Blokovat jen tam, kde u A rozhodl rozhodčí — a pak poslat na rozhodčího.

- **Nález** — Pravidlo 1 jde vynutit jen u lidí s účtem. Jméno mimo účet
  se ukládá jako `Osoba` **bez účtu** a s osobou s účtem se záměrně nikdy
  nepáruje (`PrihlaskySprava.cs` ř. 455–474, ochrana proti jmenovci).
  Dva zápisy „Jan Novák“ jsou tedy dvě různé osoby.
- **Proč to vadí** — Konflikt se nikdy neukáže pro hosta bez účtu, nebo se
  ukáže falešně, kdyby se párovalo jménem. Rozhodčí pak vidí kontrolu, která
  tvrdí „bez konfliktu“, a věří jí.
- **Návrh** — Napsat do pravidla 1 výslovně: *„kontroluje se jen u osob
  s účtem; osoba bez účtu se vypíše, ale konflikt se u ní nehlídá“*. Rozhraní
  to pak musí přiznat (u osoby bez účtu žádná zelená fajfka).

- **Nález** — Pravidlo 6 bere hostovi B z Mých lodí (`Lode/Parovani.cs`
  ř. 164–168 staví seznam jen z `VazbaKLodi`), ale nikde neříká, kde host
  uvidí, že *dnes* jede na B a že jeho telefon posílá za B (nebo neposílá).
- **Proč to vadí** — Prázdný stav: host otevře appku, B tam není, A tam je
  a jeho telefon za A ten den neposílá (bod 7 výše). Bez věty „dnes jedeš na
  B, telefon posílá za B / neposílá“ to vypadá jako porucha a člověk začne
  telefon párovat znovu.
- **Návrh** — Do návrhu přidat: v okně regaty ukáže appka účtu, za kterou
  loď ho regata vede, i když k ní nemá vazbu; mimo okno nic.

- **Nález** — Pravidlo 6 neříká, co s existujícími vazbami `Posadka`
  vzniklými kódem (`PuvodVazby.Kod`).
- **Proč to vadí** — Bez migrace platí pravidlo jen pro nové hosty a staří
  dál vydávají klíče k cizím lodím (bod 2 v „Co je dobře“).
- **Návrh** — Kód dál zakládá trvalou posádku (stálí háčci to potřebují),
  host na jednu regatu jde jinou cestou; staré vazby nechat a nechat je
  kapitána projít v přehledu posádky. Konkrétní volbu nechávám kolu 2.

## Co bych potřeboval vědět

- **5-jachting:** Je výměna posádky mezi rozjížďkami téhož dne běžná?
  `Ucast` je na závod (den), ne na rozjížďku — pravidlo 1 „na regatě“ ji
  v datech vyjádřit neumí. Potřebuju vědět, jestli to systém má umět, nebo
  jen nespadnout.
- **9-rizika:** Souhlasíš, že klíč má nést účet držitele (bod 1 nálezů)?
  Je to nový osobní údaj u telefonu.
- **1-ergonomie:** Kolik kroků unese pořadatel u prezence na zápis posádky
  a na potvrzení přesunu z druhé lodi? Na tom stojí, jestli mé „neblokovat,
  přesunout“ jde na molu.
- **Filip:** Musí host mít účet? Z UX pohledu doporučuju ne — ale pak se
  s ním smiřme jako s osobou, u které systém konflikt ani trasu nehlídá.
- **Filip:** Kdo smí zapsat do posádky osobu *s účtem* bez jejího vědomí?
  Navrhuju kapitán a pořadatel ano, ale osoba to v appce uvidí a může se
  z posádky odhlásit (obdoba `SledujSamAsync` u klíče).

## Čeho se nedotýkám

- Jak vypadá odlišení hosta od stálé posádky a hláška konfliktu (2-design).
- Počty kroků a ovládání jednou rukou (1-ergonomie).
- Zda „jeden člověk, jedna loď“ odpovídá ČSJ a praxi (5-jachting).
- Ochrana osobních údajů posádky a útoky přes cizí zápis (9-rizika), kromě
  toho, kde se právo na serveru rozchází s rozhraním.
- Důvěra a zátěž lidí (7-psycholog).

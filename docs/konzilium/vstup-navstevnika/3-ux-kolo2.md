# UX — kolo 2

Produkce běží `a5de9cbc` (`/verze`, 7. 12.). **Přihlášení změřené při 390 × 844:**
formulář y 195–446, *Přihlásit se* 384–429, poznámka o heslu 470–539, blok
*Ještě nemáš účet?* 563–813, jeho tlačítko **768–813**, lišta partnerů
(`fixed`) od **780** → z tlačítka je vidět 12 pt ze 45. Odhady 1-ergonomie
(763–808) i 2-design (740–785) seděly; rezerva 70 pt u 2-design ne (níž).

## Kde ustupuju

- **C, úvod: tři cesty → dvě** (8-pr bod 4). Posádka na úvodu nepřistává —
  QR i odkaz od kapitána vedou rovnou na `/pripojeni` (2-design se ptal
  správně). Třetí cesta by na úvodu zabrala pracovní paměť všem kvůli lidem,
  kteří tam nejsou. Na úvodu: *Kdy se jede a kdo vede* · *Máš loď? Přihlásit
  loď do poháru 2027*. Tvar (řádek, nebo obrysové tlačítko 2-design) nechávám
  designu — tok je v obou stejný.
- **C, výzva jen v době přihlášek** (2, 5, 8) — ustupuji z celoročního
  řádku, **pokud** mimo dobu přihlášek stojí na stejném místě věta, kdy se
  otevřou. Prázdné místo by lhalo stejně jako dnešní „výzva bude na úvodu“.
- **E: „neříkat“** (9-rizika bod 4) — ustupuji, **s podmínkou**: mail
  majiteli adresy musí existovat dřív, než se hláška změní (viz Podmínka).
  Moje kolo 1 „obrazovka nesmí lhát“ tím drží: obrazovka řekne pravdu
  o tom, co se stalo (poslali jsme mail), jen neřekne, komu adresa patří.

## Kde držím

### A. Posádka: účet s platným kódem — ano, a dělí se u kapitána, ne u pozvaného
- **Proti 5-jachting (3):** souhlasím, že přibraný na jednu regatu účet
  nepotřebuje. Jenže rozdělení „přibraný → telefon, jádro → účet“ už padlo
  **na straně kapitána** (ZAVER *vstup-kapitana* bod 8: *Bude loď vidět
  u sebe v appce* → kód · *Jen poveze telefon* → pozvánka). Pozvaný tedy na
  první obrazovce nic nevolí: kdo dostal kód, je stálé jádro a potřebuje
  účet; kdo dostal pozvánku telefonu, na `/pripojeni` vůbec nepřijde. Tím
  odpadá i obava, že QR vyrábí účty přibraným.
- **Co otevírá QR z papíru u prezence:** kód platí 15 min
  (`PripojovaciKod.cs`), takže **tištěný papír kód nést nemůže** —
  vytištěný předem je mrtvý (na to se ptala i 1-ergonomie). Papír ať nese
  jen adresu `/pripojeni` a větu „Kód ti ukáže kapitán v telefonu“. Skutečné
  QR s kódem je to, které kapitán ukáže z *Moje lodě*.
- **K 7-psycholog (15 min):** tři pole (jméno a příjmení, e-mail, heslo)
  se do čtvrt hodiny vejdou; nepovinné je jen to, co čas stojí navíc.
  Proto: kód se ověří **před** zobrazením polí (9-rizika bod 6), ověřovací
  mail připojení **neblokuje** (přijde potom) a když kód mezitím vyprší,
  pole zůstanou vyplněná a hláška řekne „Kód vypršel. Kapitán ti vystaví
  nový jedním klepnutím — vyplněné počká.“
- **Když se rozhodne proti mně** (posádka účet nedostane vůbec): pak
  `/pripojeni` nemá nepřihlášenému co nabídnout a musí to říct na první
  obrazovce, ne až po klepnutí — a kapitánova volba *Bude loď vidět u sebe*
  z ZAVER bodu 8 nemá kam vést. Kdo ji pak zruší, musí to napsat.
- **Slovo (4-jazyk se ptal):** z obou stran týž kořen — kapitán *Přidat do
  posádky*, pozvaný *Přidat se do posádky {loď}*. *Připojit se k lodi*
  bych nechal jen jako nadpis stránky, ne jako tlačítko.

### C. Přihlašovací stránka: jedna řádka nad formulářem, ne blok pod ním
- Měření výš: blok **pod** poznámkou je pod lištou. Přesun **nad** poznámku
  (2-design) dá tlačítku 768 − 69 ≈ 699–744 — vejde se, ale s rezervou
  ~36 pt, ne 70; v Safari s jeho lištou dole pravděpodobně nevejde (dojem).
- Proto držím s 1-ergonomie a 7-psycholog řádku **nad** formulář: posune
  formulář o ~50 pt (*Přihlásit se* by skončilo kolem 480, pořád v prvním
  okně). Námitku 2-design, že plné tlačítko musí zůstat nejtěžší, to
  neporušuje: řádka jsou dva textové odkazy, ne tlačítko.
- **Nejvýš tři identity a jen na téhle stránce:** fandím · mám loď · mám kód
  od kapitána. Posádka sem doopravdy přichází (přesměrování z `/pripojeni`,
  `akce.ts:22`), na úvod ne. **Host na jednu regatu** (5-jachting bod 4)
  sem nepatří: účet nepotřebuje a na přihlášení nemá proč klepnout. Patří
  k přihlášce na regatu a do věty pod výzvou na úvodu, je-li výzva vidět.
- **Kdo přišel z `/pripojeni`, rozcestník nevidí,** ale větu „Přidáváš se do
  posádky — kód máme schovaný. Nemáš účet? Založíš ho s kódem.“ (7-psycholog
  bod 2). Jinak ho záplata pošle na přihlášku lodi — dnes se to děje.

## Kde jsme se shodli

- **A:** bez kódu žádný formulář účtu; *Kód nemáš?* nepřihlášenému neukazovat
  (1, 3, 7, 9; G4).
- **Celé G (1–11) potvrzuji bez námitky.** K G6 přesné tři cesty: *Máš účet?
  Přihlas se* · *Máš loď? Přihlásit loď do poháru 2027* · *Máš kód od
  kapitána? Přidat se do posádky*. K G11 jen tolik: věta musí stát **nad**
  poli, jinak je to uklidnění po rozhodnutí (7-psycholog).
- **D je oprava, ne spor** — odpověď moderátorovi:
  dnes, když se po založení účtu nepovede přihlášení
  (`odeslat/route.ts:162–171`), skončí člověk na `/prihlaseni` s prázdným
  polem jména a **bez jediné věty**. Pod formulářem mu záplata nabídne
  *Přihlásit loď a založit účet* — a protože si myslí, že se nic nestalo,
  klepne. Druhý pokus skončí na „Účet s tímhle e-mailem už existuje“ nebo
  (po E) na mailu, kterému nerozumí. Loď mezitím čeká v cookie 30 min
  (`odeslat/route.ts:28`) a pak zmizí. **Návrh:** v té větvi poslat
  `?jmeno={e-mail}` a důvod; přihlášení pak nahoře řekne „Účet máš
  založený. Přihlas se e-mailem a heslem, které jsi právě zadal — loď pak
  odešleme.“ a rozcestník schová. Heslo se znovu napíše, nic víc.

## Nové, co vylezlo z cizích posudků

- **Mail z E musí člověka vrátit do rozdělané přihlášky.** Loňský kapitán,
  který zapomněl na účet, dostane mail; odkaz v něm musí vést na přihlášení
  s `kam` = přihláška a loď předvyplnit. Rozepsaná loď je jen v cookie
  prohlížeče na 30 min — otevře-li mail v jiné appce (Gmail na telefonu
  otevírá vlastní prohlížeč), loď je pryč a vyplňuje znovu. Ověřit, ne
  předpokládat; jinak mail z E obnoví účet, ale ztratí přihlášku.
- **„Už máš účet? Přihlas se“ na přihlášce stojí až u odeslání**
  (`serie/[slug]/prihlaska/page.tsx:403–411`, pod 11 poli). Nejlevnější
  ochrana před případem E je mít tuhle větu i **nad** formulářem: loňský
  kapitán se pozná dřív, než napíše e-mail.

## Podmínka

1. **Než se postaví cokoliv, co posádku pošle na přihlášení, musí existovat
   cesta ven:** buď účet s platným kódem, nebo pravdivá věta na první
   obrazovce `/pripojeni`. Dnešní stav (záplata svádí posádku k přihlášce
   lodi) je horší než obojí.
2. **Hláška z E se nezmění dřív, než chodí mail majiteli adresy s odkazem,
   který vrátí do přihlášky.** Bez něj loňský kapitán uvízne potichu.

# Jachting na Orlíku — kolo 2 (druhý běh)

## Kde ustupuju

- **S1, troubení hned po klepnutí.** Přijímám (b) od 3-ux: autoritou je
  server (`OPONENTURA-ROZHODCI.md:600-604`). Nový telefon začne troubit až
  po potvrzení, do té doby vysílačka. Moje (c) tím nepadá, viz Kde držím.
- **S5, co je doklad — shoda s 9-rizika.** Doklad k protestu a nápravě
  (ZPJ 28, 31, 62, 66) je **poloha značky v době, kdy rozjížďka jela**,
  a **trasy lodí**. Polohy z přestavby, které ve vodě při žádné jízdě
  nestály, doklad nejsou. Server drží záznam, na který ukazuje prvek trati,
  a ten, který stál ve vodě při přijetí (`BojeEndpoints.cs:88-104`). Zahazovat
  zbytek kdykoli je tedy v pořádku a od „až po uznání“ ustupuji, za dvou
  podmínek:
  (1) drží se i poloha značky posunuté **za jízdy** (C podle ZPJ 33, M podle
  34), nejen ta z přijetí;
  (2) trasy lodí (`PolohyEndpoints.cs:38`) se nemažou před koncem lhůty pro
  změny bodování. Obojí ať 9-rizika ověří v `UklidAsync`.
- **S6, odklad z řádku lodi.** Přijímám námitku 3-ux: odklad je úkon komise
  nad startem, ne reakce na jeden telefon. Komise na Orlíku kvůli utopenému
  telefonu neodkládá. Odklad zůstane na panelu velitele. V řádku lodi
  kontakt a odkaz na panel, ne tlačítko AP. Moje „ano“ k otázce Den 10 platí
  jen v tom smyslu, že **věta na vývěsce nesmí nahradit AP**: když komise
  odkládá, ukáže AP a posádky ho dostanou jako odklad.

## Kde držím

- **S1, syntéza (b) + (c) + (d) + zpět schované (7-psycholog).** Na
  pravidlech: startovní znamení je vlajka na startovním člunu a zvuk jen
  upozorňuje (Závodní znamení, ZPJ 26). I po potvrzení tedy má troubit jen
  telefon na **startovním** člunu (jedna otázka při převzetí: „Jsi na
  startovním člunu?“). Telefon na cílovém člunu velí tiše, zapisuje
  a odpočítává. Bod (d) od 9-rizika je pro mě podmínka: úkony starého
  velitele po převzetí server odmítne a starý telefon to ohlásí vibrací.
  *Vzít velení zpět* do rozbalení s větou „jen po domluvě vysílačkou“.
  *Přesvědčilo by mě:* doklad, že klakson telefonu posádky na čáře neslyší;
  pak (c) odpadá.
- **S2, dva úkony** — do čísla od 3-ux a 9-rizika držím dva. Oborově jde
  o dvě různé chvíle. AP nad A končí starty dne. Lodě se ale pak ještě
  hodinu vracejí do přístavu a sledování je pro komisi bezpečnostní přehled
  („na vodě jsou ještě 2 lodě“, `R08-T-Uzavrit`). Pokud kód ukáže, že konec
  dne sledování nevypíná, jsou to dva úkony i v datech. Pokud ho vypíná, je
  to chyba proti praxi, ne důvod mít jen jeden úkon.
- **S9, do doby, než Miloš vypíše časové okno: DNF s výčtem a možností
  změny, ne lodě bez kódu.** Loď bez kódu blokuje uznání a večer o ní stejně
  někdo rozhodne, jen bez kontextu z vody. DNF bez okna je rozhodnutí komise,
  proti kterému má loď nárok na nápravu. Proto ho dialog musí jmenovat
  (dnes jmenuje, `R10-A-Ukoncit`) a u každé lodi nabídnout DNS, DNC nebo
  „ještě jede, zpět“. Jakmile bude v PS okno (ZPJ 35, A5.1), dialog k tomu
  napíše „okno vypršelo v …“.
- **S11, formulář *Trest / Náprava (RDG) / Zamítnut / Neplatný*.** Držím.
  Většina klubových protestů skončí zamítnutím nebo neplatností a i to se
  stranám oznamuje (ZPJ 65.1). Upozornění „soudíš vlastní rozhodnutí“
  přijímám od 7-psychologa v té nejmírnější podobě: ZPJ 63.4 střet zájmů
  nezakazuje, jen ho musí člen komise ohlásit a strany se mohou vyjádřit.
  Proto jedna věta „Žádost o nápravu míří na tvé rozhodnutí (OCS 11:00).
  Řekni to stranám, nebo přizvi druhé jméno“. Nic neblokovat. Krytí v datech
  ať potvrdí 3-ux a 9-rizika. Moje hypotéza: kód zapsaný na vodě nese, kdo ho
  dal (`OkolnostRozhodnuti.cs`, `DruhRozhodnuti.ZapisKodu`), takže stačí
  porovnat se jmény komise.

## Kde jsme se shodli

- **S8 přijímám celé** a doplňuji, co chybí:
  1. **Skupiny.** R26 počítá s více starty („startuje 3. skupinu“). AP a N
     nad třídní vlajkou platí jen pro tu skupinu (Závodní znamení). Při
     víc skupinách proto volba „celý start / jen skupina X“, jinak nic.
  2. **Po N bez další vlajky** vyzývací znamení padá minutu po stažení N.
     Řádek s časem tedy jako u AP: „N dolů … · vyzývací …“.
  3. **AP nad A a N nad A** jsou samy konec startů dne. Konec dne nabídnout
     jako důsledek, ne jako druhé rozhodnutí. Nápis tlačítka podle volby
     (7-psycholog) beru.
  4. **Všeobecné odvolání** nabízet jen v minutě po startu, později ne.
- **Pravidla 1–6 z moderátorského zápisu** podepisuji. U bodu 4 oborově:
  push ani pokyn v appce **nejsou znamení**. Žádná věta nesmí naznačit, že
  „nepřišla zpráva“ je důvod k nápravě. Platí vlajka a vývěska.
- **Nové scénáře:** přípravná vlajka, OCS loď se vrátila, protest komise
  a RDG, Y, náprava proti rozhodčímu, rozhodčí soudí svůj klub (ZPJ 63.4),
  vícedenní regata — všechny patří k rozhodčímu. U vícedenní regaty běží
  protestní lhůta pro každý den zvlášť. Námitku nemám.

## Nové, co vylezlo z cizích posudků

1. **„Vrátit zrušenou rozjížďku do hry“** (4-jazyk nález 2, 9-rizika,
   `R32-M-Vyradit`, `Workflow.cs:198-219`). Rozjížďka zrušená vlajkou N podle
   ZPJ výsledky nemá; jet se může jen znovu (nový start). Obnovit výsledky
   zrušené rozjížďky jde oborově jen ze dvou důvodů: zrušení bylo omyl
   v zápisu (vlajka N nikdy nevisela), nebo o tom rozhodla komise při
   nápravě (ZPJ 64.2). Úkon tedy jen s volbou jednoho z těch dvou důvodů.
   Větu 6 ze zápisu („večer ji vrátit lze, jen s dojezdy“) tím upřesňuji.
2. **Zpráva z fronty s časem rozhodnutí** (8-pr nález 5). Oborově souhlas:
   odklad, který dorazí po novém startu, do telefonů nemá jít. Rozhodující je, co viselo na člunu, a v datech čas klepnutí.
3. **Dva velitelé bez signálu** (9-rizika). Pravidla řeší, co viselo na
   startovním člunu. V datech platí čas klepnutí velitele, jak říká
   OPONENTURA. Úkon telefonu, který velení v tu chvíli neměl, zůstane
   v záznamu jako odmítnutý, nesmaže se. Komise ho může potřebovat při
   nápravě.

## Podmínka

S8 (odklad před startem, zrušení po něm, s časem stažení vlajky) a S9 (DNF
jen jmenovitě a s možností změny, dokud v PS není okno) musí jít do závěru.
Bez nich appka učí rozhodčího signály a kódy, které podle ZPJ neobstojí.

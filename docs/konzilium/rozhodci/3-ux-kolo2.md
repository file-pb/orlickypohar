# 3-ux — kolo 2

`S/` = `src/OrlickyPohar.Api/Features/`, `W/` = `web/app/sprava/[serie]/`.

## Kde ustupuju

**B — fakt o předání: 9-rizika má pravdu, moje věta byla neúplná.** Změřeno:
- `RozhodniAsync` (`S/Serial/PrevzetiLodi.cs:178-226`) zapisuje jen čtyři
  věci: nárok (`:187-189`), `lod.MajitelId` (`:198`), vazbu žadateli
  (`:200-213`) a zamítnutí ostatních žádostí (`:216-221`). Cizích
  `VazbyKLodim` ani `db.Klice` se nedotkne; v souboru není `Remove`.
- Brána `:194` (a `:98` u žádosti) hlídá jen `Lod.Majitel.UserId`, tedy
  osobu majitele, ne vazby. Loď s majitelem bez účtu přitom mívá vazby
  jiných lidí:
  - kormidelník, kterému párování e-mailem dá vazbu `Kapitan`
    (`S/Lode/Parovani.cs:83-89`) a účet přiváže k jeho vlastní osobě
    (`:149-153`);
  - kapitán, kterého ručně určí správa (`S/Lode/Kapitanstvi.cs:290-310`);
  - posádka připojená kódem (`S/Lode/PripojovaciKod.cs:101`).
- Klíč patří lodi a platí trvale (`S/Klice/KlicLodi.cs:17,33,54`).
- **Výsledek:** dosavadní **majitel** (osoba bez účtu) v aplikaci nic
  neztratí. **Kapitáni, posádka i klíče ale zůstanou u lodi i po
  předání.** Nikomu nic nezmizí, ani tomu, komu by mělo.
- Přijímám proto návrh 9-rizika: jedna transakce, odebrání vazeb
  Majitel/Kapitán, zneplatnění klíčů a věta se **jmény** těch, kdo přístup
  ztratí. Výčet vezme aplikace z dat, rozhodčí ho jen přečte. Nepřibude
  mu rozhodnutí, takže se to vejde do 2 K od 1-ergonomie. Jestli odchází
  i posádka, rozhodne Filip. Já bych ji nechal.

**H — `window.confirm`.** Přijímám 1-ergonomie a 9-rizika: úkony jsou
vzácné, data se neztratí a web je v cíli jen zálohou appky.

## Kde držím

**A — nová loď u stolu: varianta 5-jachting, ne *Odložit k rozhodčímu*.**
V kole 1 nezaznělo, že loď zapsaná na regatu **pořadatelem** je tím dnes
rovnou schválená i do poháru (`S/Zavody/PrihlaskySprava.cs:339-344`).
Zastaví to jen předchozí rozhodnutí rozhodčího
(`S/Serial/PrihlaskyRocniku.cs:116-119`). Server tedy závěr kapitána
(„nová loď u stolu jen rozhodčí“) dnes nedrží.
- **Návrh:** zápis pořadatelem nechá přihlášku ročníku v *Čeká*. Večer ji
  rozhodčí najde v kartě *Schválit lodě do poháru*, která už existuje
  (`W/page.tsx:366-383`). Nevznikne pojem, pruh ani tlačítko.
- *Odložit k rozhodčímu* přidává stav a pruh, a to je proti zadání.
- Předání se u stolu nedělá, proběhne večer s výčtem z B.
- **Do ZPETNE-REVIZE kapitána:** „u stolu zapíše pořadatel, do poháru
  schválí rozhodčí“.
- Přesvědčilo by mě, kdyby body za regatu nešly přepočítat zpětně.

**B (dál) — pořadatel ročníku předávat nesmí.** Server ho dnes pustí
(`PrevzetiLodi.cs:64-67,158`), podle závěru kapitána je S5 jen pro
rozhodčího. Brána patří na server (vzor 5). Rozhodčí má vidět **všechny**
žadatele. Dnes vidí jen prvního (`S/Serial/PrihlaskyRocnikuSprava.cs:222-228`,
`FirstOrDefault`) a druhý žadatel dostane „rozhodčí zamítl“
(`PrevzetiLodi.cs:50`), o čemž rozhodčí neví.

**D — zástup: jeden úkon přijímám, na viditelnosti trvám.** *Zastoupit mě
pořadatelem* (1-ergonomie) přepne oba přepínače naráz na 2 K. Ubírá to
rozhodování, Rámec drží (role na regatu nevzniká). Musí k tomu platit:
1. v řádku regaty, který vidí i pořadatel, stojí „Zapisuje: … · uznává: …“;
2. karta *Uznat* v Co teď se řídí `smiUznat`, ne rolí (`W/page.tsx:293`);
3. pořadatel bez práva vidí jméno a telefon rozhodčího i správce (vzor 4);
4. přepnutí se zapíše, kdo a kdy (9-rizika).

Když rozhodčí leží, přepne správce. Návrh 5-jachting „Zastoupit (komu)“ se
jménem konkrétního člověka by byl role na regatu, a ta je proti Rámci.

**C — „Otevřít závodní den“.**
- Jméno beru od 5-jachting.
- Karta v Co teď v den regaty rozhodčímu i pořadateli, dokud den není
  otevřený. Tím zmizí „Teď nic nečeká“ (`W/page.tsx:266,432`).
- Appka smí den otevřít sama prvním vyzývacím znamením. Je to pojistka, ne
  úkon navíc. Podmínka: obrazovka řekne, kdo a kdy den otevřel.
- Plné tlačítko (2-design) ano. *Uzavřít den* na druhé klepnutí.

**E — jedno slovo pro kapitána i rozhodčího.** Měřítko: stav pozná ten, kdo
volá, i ten, kdo hovor bere.
- `Pozadavek` → **čeká na přijetí**. „Nová“ dává smysl jen rozhodčímu.
- `Prihlasena` → **zapsaná** (slovník kapitána z Rámce).
- `Potvrzena` → **na místě**. *Prezentovaná* je žargon.
- výsledky → **předběžné / uznané** (ZAVER uznání bod 7). Procesní stavy
  jen ve správě.
- `Zrusena` → **odřekla**.

**F — veřejnost.** Kam vede push, tam musí být vidět proč. Důvod vzetí
uznání zpět patří veřejně do pruhu (8-pr), API ho už vydává. Druhý kanál
„jen dotčeným“ zakládat nechci. U vyloučené lodi rozhodne jachting
(ZPJ 69). Holý cejch bez věty ale ne.

**G — obnovy hromadně: ano, ale úzce.** Do dávky jen tentýž účet, tatáž
loď, tatáž kategorie a loni schválená. Pozná to server, dnešní DTO to
nenese (`PrihlaskyRocnikuSprava.cs:10-31`). Kdo se v čemkoli liší, čeká
po jedné. Věta vyjmenuje jména.

**I — lhůta pro den do zpětné revize uznání: souhlasím.** Rozhodčí dnes
zkracuje lhůtu třikrát, po rozjížďkách.

## Kde jsme se shodli
Body 1–7 shody kola 1. U bodu 3 doplňuji: karty se řídí příznaky serveru
(`jdeUznat`, `smiUznat`, `smiPrijmout`), ne rolí.

## Nové, co vylezlo z cizích posudků
1. **Správce se zapíše jako rozhodčí** (9-rizika; `S/Identita/Prava.cs:82`,
   štítek `W/prihlasky/page.tsx:260`). Kapitán pak volá Milošovi kvůli
   rozhodnutí, které Miloš neudělal. Štítek má nést skutečnou roli.
2. **Souběžní žadatelé o loď** (9-rizika, viz B).
3. **Zápis na regatu = schválení do poháru** (viz A). Mění výchozí bod
   sporu A.

## Podmínka
Co teď i každé tlačítko se nabízí podle téhož příznaku, podle kterého úkon
pustí server. Každý slib druhé straně („kapitán uvidí“, „staří kapitáni
ztratí přístup“) musí na druhé straně existovat dřív, než ho obrazovka
vysloví.

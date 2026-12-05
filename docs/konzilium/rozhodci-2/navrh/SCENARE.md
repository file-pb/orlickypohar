# Rozhodčí Orlického poháru — úplné scénáře (druhý běh, 5. 12. 2026)

Pohled: *„Jsem rozhodčí ročníku. Mám na starosti, aby se jelo podle pravidel,
aby v poháru byly jen lodě, které tam patří, a aby výsledky platily.“*

**Proč druhý běh.** První konzilium (`docs/konzilium/rozhodci/`) posuzovalo
14 scénářů, které moderátor sepsal z mapy kódu. Filip po něm namítl, že
nepokrývají všechno, co rozhodčí dělá na webu i v appce. Inventura v kódu mu
dala za pravdu:

| Vrstva | Úkonů rozhodčího | Pokryto R1–R14 | Nepokryto | Doklad |
|---|---|---|---|---|
| API | 105 | 62 | 43 | `pokryti/api.md` |
| web | 129 na 21 obrazovkách | 76 | 53 | `pokryti/web.md` |
| appka | 52 na 7 obrazovkách + 9 oken | 34 (8 zčásti) | 18 | `pokryti/appka.md` |

Tahle sada má **35 scénářů**: původních 14 opravených podle inventury a 21
nových. Ke každému je uvedeno, **kde se odehrává a na čem** — návrh se kreslí
a posuzuje na tom zařízení, kde se úkon doopravdy dělá:

- **M** — monitor, web, 1280–1440 px (doma, klubovna s notebookem)
- **T** — telefon, web v prohlížeči, 390 pt (gauč, stůl v klubovně, cestou)
- **A** — appka, 390 pt, jedna ruka, slunce, mokro, slabý signál (voda)

Tučné písmeno je hlavní zařízení; ostatní musí fungovat, ale neurčují
rozvržení.

**Co je rozhodnuté a neotvírá se** (závěr prvního běhu, `rozhodci/ZAVER.md`,
a závěry, na které odkazuje): pravdivá věta o vrácení (bod 0, nasazeno),
Co teď podle příznaku serveru (1), hledání a kotva (2), fronta a obnovy (3),
předání bez posádky v jedné transakci (4, Filip), host u stolu a schválení
před uznáním (5), Otevřít závodní den — appka upozorní, rozhodčí potvrdí,
pak znamení (6, Filip), zástup jedním úkonem (7), tresty a OCS do fronty,
potvrzení v obrazovce, na vodě podle telefonu jinak světle (8, Filip),
slovník a mapa stavů (9), co se dozví kapitán a veřejnost (10), protest se
jmény komise (11); uznání výsledků (`uznani-vysledku/ZAVER.md`); pyramida
autority a odpočet bez serveru (`docs/OPONENTURA-ROZHODCI.md`). Druhý běh je
**přebírá** a otevře je jen tehdy, když je nový scénář vyvrátí — a musí to
říct výslovně.

Tušené díry jsou ⚠️ — **ověř je v kódu, nepřebírej je.** Cesty jsou relativní
ke kořeni repa; web `/sprava/[serie]`, API `/sprava/serie/{serie}`.

## Kdo to je a kde pracuje

- **Jeden až dva lidé na ročník** (hlavní rozhodčí Miloš). Role platí na
  celý ročník (`Sprava/Udeleni.cs:31`); uděluje ji správce. Rozhodčí sám
  uděluje pořadatele a editora na regatu.
- **Má vyšší moc než pořadatel** (`Prava.cs:78-89`); kdo je obojí, jedná
  jako rozhodčí. Správce smí jako rozhodčí (rozhodl Filip, 5. 12.).
- **Bez rozhodčího regata nejede celá.** Ani se zapnutými přepínači
  *Dojezdy smí zapisovat* a *Výsledky smí uznat* pořadatel nesmí přijmout
  trať (`TratEndpoints.cs:278`), zkracovat, ukládat tresty, zkrátit lhůtu,
  vyloučit loď, zaškrtnout pomocníka ani zamknout konec dne (`api.md` 1b).
- **Rozhodčí je i plnohodnotný stavitel trati** (`TratEndpoints.cs:572-575`):
  smí pípat bóje, skládat prvky, klonovat, přiřadit, přestavět — a trať,
  kterou sám postavil, sám přijmout.
- **Čtyři prostředí:**

| Kdy | Kde | Zařízení | Tlak |
|---|---|---|---|
| zima, jaro | doma | M, T na gauči | dávka práce, telefonáty kapitánů |
| ráno v den regaty | klubovna, stůl, molo | T, A | fofr u stolu; start za 30 minut |
| na vodě | člun | A | procedura nečeká, jedna ruka, signál přichází a odchází |
| večer po regatě | klubovna, doma | M, T | protesty, opravy, uznání; kapitáni čekají v telefonu |

- **Protějšky:** kapitán, pořadatel, stavitel trati, pomocník u startu
  a cíle, druhý rozhodčí (velení na jiném člunu), správce, fanoušek.

## Navigace dnes

Web: `/sprava` → ročník → **Co teď** (karty úkolů) a záložky Co teď ·
Regaty · Kalendář · Zápis výsledků · Přihlášky ročníku · Oprávnění. Regata
má pruh Rozjížďky · Přihlášky · Vypsání · Směrnice · Trať · Živé polohy
(`web/lib/co-smim.ts`). Do správy se vstupuje i štítkem z veřejné stránky
regaty (z pushe, z odkazu) — `web.md` S21.

Appka: rozcestník → *Velím regatě* → panel velitele se vstupy start / cíl /
trať; stavba trati; účet (zvuk, hlas, Nerušit). Kalendář, přihlášky, uznání
ani protesty v appce nejsou. **Rozhodčímu nechodí žádný push**
(`app/src/lib/upozorneni.ts:8-12`).

---

## Před sezónou

### R1 — Postavit kalendář ročníku · **M**
Zima, doma. Rozhodčí založí regaty, termíny, pořadatele a parametry
bodování.
Dnes: Kalendář (`kalendar/page.tsx`) — založit, upravit, stav plánováno ↔
termín platí ↔ zrušeno; škrty, koeficient, procesní děj, vyhodnocení;
přepínače **Dojezdy smí zapisovat** a **Výsledky smí uznat**
(`kalendar/page.tsx:393,413`) zapne jen rozhodčí nebo správce
(`KalendarEndpoints.cs:133`). Vypsat smí jen pořadatel
(`KalendarEndpoints.cs:221`), zveřejnit jen správce. Komunitní akce mimo
pohár (`web.md` I).
⚠️ Tři role na „regata je venku“ — ví rozhodčí, na koho čeká?
⚠️ Okruhová regata s nulou škrtů — hlídá to někdo?

### R2 — Fronta lodí do poháru · **M**, T
Zima: 12 přihlášek do poháru 2027. Vyřídit za večer.
Rozhodnuto (bod 3). Dnes viz první běh; navíc fotka a poznávací znak lodi
(`VysledkyEndpoints.cs:574` jen pořadatel), kategorii po schválení mění jen
správce (`web.md` ř. 9).
Posoudit: rozvržení na **monitoru** (seznam a detail vedle sebe, nebo
karta pod kartou?) a dávkové schválení obnov.

### R3 — Předání lodi novému majiteli · **M**, T
Rozhodnuto (bod 4, Filip: bez posádky, jedna transakce).
Oprava podle inventury: převzetí dnes jde **jen u lodi, jejíž majitel nemá
účet** (`PrevzetiLodi.cs:102,194`); skutečná díra jsou **klíče a vazby
ostatních uživatelů**, které při převzetí zůstanou (`:186-215`).
Posoudit: obrazovka druhého klepnutí na M i T; co uvidí dosavadní posádka.

### R4 — Kapitán volá „proč nejsem v poháru?“ · **T**, M
Telefon v práci, odpověď do 30 s. Pravdivá věta nasazena (bod 0), hledání
rozhodnuto (bod 2).
Posoudit: najde rozhodčí loď podle kapitána nebo plachty na telefonu
a vidí totéž, co kapitán, stejnými slovy?

### R15 — Pořadatelé a oprávnění · **M**
Březen: klub vyměnil předsedu, jiný klub regatu předal. Rozhodčí odebere
pořadatele a udělí nového; doplní medailonek klubu.
Dnes: *Odebrat* roli jedním klepnutím bez potvrzení
(`opravneni/page.tsx:329-336`); roli nejde dát e-mailu, který se nikdy
nepřihlásil (`:228-231`); přejmenování pořadatele přepíše jméno na všech
regatách všech ročníků (`PoradateleEndpoints.cs:36`); *Odebrat fotku* bez
potvrzení (`sprava/obrazek.tsx:96-101`).
⚠️ Co se stane s rozpracovaným vypsáním a pomocníky odebraného pořadatele?

### R16 — Loď bez kapitána s účtem · **T**, M
Rozhodčí zaregistroval loď za kapitána, který účet nemá. Vystaví
připojovací kód, kapitán ho naťuká v appce (`api.md` I, ř. 18).
⚠️ Kde rozhodčí kód najde, jak ho předá a kdy vyprší?

---

## Před regatou

### R5 — Týden před regatou: je regata připravená? · **M**, T
Jedním pohledem: vypsaná, směrnice venku, trať, pomocníci, přihlášky.
Dnes: šest záložek, žádný stav připravenosti; *Přijmout trať* zamkne
a zveřejní bez potvrzení (vratné, `stav-trati.tsx:151`); trať „hotovo“ se
k rozhodčímu nedonese (rozhodnuto bodem 1: karta v Co teď).

### R17 — Program dne a vypsání · **M**
Pořadatel nevyplnil uzávěrku, startovné, **čas prvního vyzývacího znamení**
a délku procedury. Rozhodčí kolonky vyplnit smí
(`KalendarEndpoints.cs:59,151-153`), *Vypsat závod* zmáčknout nesmí
(`lib/kroky-regaty.ts:29`). První znamení je jediný údaj, který se
vyhlašuje dopředu (`Zavod.cs:397-403`); starty jednotlivých rozjížděk
vznikají až na rozpravě.
⚠️ Úkon „uznat vypsání“ (`co-smim.ts:493`) neexistuje.
⚠️ Kde se kapitán dozví čas prvního znamení a jeho změnu? (push jde při
posunu termínu — `api.md` ř. 5)

### R18 — Směrnice a vývěska · **M**, T
Den před regatou: v PDF směrnice jsou cizí telefonní čísla, nebo chyba
v programu. Rozhodčí stáhne verzi s důvodem (nevratné, kopie u kapitánů
zůstávají), vyvěsí opravenou, napíše zprávu na tabuli.
Dnes: stažení a zpráva na vývěsce bez pushe (`api.md` F, ř. 27).
⚠️ Dozví se kapitán, který si stáhl starou verzi?

### R6 — Přihlášky na regatu a hosté · **M**, T
Rozhodnuto (body 5, 9). Navíc podle inventury: smazání přihlášky odnese
i loď a osobu (`prihlasky/[z]/page.tsx:732-734`, nevratné); aktivace
deaktivované lodi; kontakt na kapitána.

### R19 — Pomocník u startu a cíle · **T**, A
Ráno v klubovně se nabídne člověk z vedlejšího klubu, že bude klepat
v cíli. Start za 20 minut.
Dnes: zaškrtnout jde jen toho, kdo už je pořadatelem některé regaty
ročníku (`Pomocnik.cs:211`, `prihlasky/[z]/page.tsx:525-531`). Na webu
pomocník nemá cestu — API posílá `kdePomaha` (`schema.d.ts:8865`), web ho
nečte. V appce se do cíle nedostane: cíl dostane jen ten, kdo velí
(`index.tsx:702-706`, `role.ts:38`), rozcestník mu nabídne jen stavbu
(`rozcestnik.ts:63`).
⚠️ Úkon, který R10 předpokládá, dnes pomocník provést nemůže.

---

## Den regaty

### R20 — Ráno na molu: připravit telefon · **A**
Půl hodiny před vyplutím: Nerušit, český hlas, klakson, platné přihlášení,
zkouška v ukázkovém režimu. Na vodě už nic z toho nespraví.
Dnes: nastavení v účtu (`ucet.tsx`, `zvuk-nastaveni.tsx`); přihlášení se
na vodě neobnoví, obnovuje se kódem z webu a zápis bez něj skončí
`neprihlasen` (`api.ts:241,272,316`).
⚠️ Pozná rozhodčí na molu, že mu přihlášení v poledne vyprší?

### R7 — Klubovna: stůl a fronta · **T**, M
Rozhodnuto (body 2, 5). Kdo sedí u stolu, kdo řeší výjimky stranou.

### R8 — Rozprava, rozjížďky a otevření dne · **T**, A, M
Rozhodnuto (bod 6). Navíc: založení rozjížděk „do poháru“ ráno (S8).
⚠️ Web má *Uzavřít závodní den* (zavírá sledování poloh), appka *Jedeme do
přístavu* (konec dne) — dva úkony, nebo dvě jména jednoho?

### R21 — Ráno na vodě: trať z člunu · **A**
Stavitel pípá bóje, rozhodčí na vedlejším člunu kontroluje, vrací
(„návětrná je moc blízko“) a přijme. Nebo pořadatel nedorazil a rozhodčí
staví sám s pomocníkem — a sám přijme.
Dnes: stavba, kontrola, přijetí v appce (`stavba.tsx`, `prijeti-trati.tsx:207`
bez potvrzení); totéž na webu (`boje/[z]/*`, 17 úkonů, 12 nepokrytých).
Přijetí má dvě jména: *Přijmout trať* a *Schválit trať* (`web.md` ř. 10).
⚠️ Kdo hlídá, že stavitel a přijímající je tentýž člověk?

### R22 — Vítr se stočí: přestavba a trať pro další rozjížďku · **A**, T
Mezi rozjížďkami (10 minut) se vítr stočí o 40°. Rozhodčí odemkne trať na
přestavbu, přesune návětrnou, naklonuje trať, přiřadí ji 2. rozjížďce,
přijme — startovní čára čeká.
Dnes: přestavba, klon, přiřadit, odvázat (`TratEndpoints.cs:143-211`);
odvázání odjeté trati chrání `?potvrzeno=true`; na webu běhá mezi S8 a S16.
⚠️ Najde přestavbu a přiřazení na jedné obrazovce?

### R9 — Na vodě: procedura, vlajky, zkrácení · **A**
Rozhodnuto (bod 8, `OPONENTURA-ROZHODCI.md`). Oprava podle inventury:
věta „úkony za jízdy jsou jen v appce“ neplatí — web má proceduru,
převzetí velení, vlajky C a M i zkrácení (`prvky.tsx:227-263,857-899`,
`cil.tsx:563-737`); jen v appce jsou tresty. **Zkrácení dráhy (vlajka S)
v appce není** (`web/lib/trat.ts:419`); „Kratší“ v appce je změna úseku
podle ZPJ 33 (`trat.tsx:363-368`). Chybí vlajky Y a V.

### R23 — Velení přechází uprostřed procedury · **A**
Hlavní startér má 9 % baterie, do startu 3 minuty; druhý rozhodčí na
cílovém člunu si velení bere. Kdo troubí, co slyší posádky, jak se to
dozví první telefon a co když druhý nemá signál.
Dnes: převzetí jde přímo bez fronty; telefon, který velení ztratil, se to
dozví „až se zeptá serveru“ (`index.tsx:1415-1416`). Ovládání velitele vidí
každý, kdo velí kdekoli — kontrola není vázaná na regatu (`role.ts:48-51`).

### R24 — Odklad a zrušení bez signálu · **A**
Procedura běží, vítr zhasne za kopcem. Rozhodčí odloží s novým časem,
za 20 minut zruší, pak vyhlásí konec dne — bez signálu.
Dnes: odklad jde frontou, nový čas přímo (`index.tsx:274-279` proti
`:391-395`), komentář spoléhá na pořadí (`odpocet.tsx:1028-1031`) — čas může
dorazit dřív a odklad ho smaže (**neověřeno na serveru**). Zrušení
rozjížďky: klepnutí na důvod rovnou ruší, bez druhého potvrzení a bez fronty
(`index.tsx:978`), přestože je to „jediná nevratná věc“ (`odpocet.tsx:1711`);
chybí rozlišení N / N nad H / N nad A.

### R25 — Trest omylem jiné lodi · **A**
Dvě Luny vedle sebe, rozhodčí klepne 720° na špatnou; posádka křičí přes
vodu.
Dnes: trest **nejde smazat** — API nemá DELETE (`api.ts:354-371,437-450`);
*Vykonáno* je jedno klepnutí bez potvrzení a bez zpět
(`odpocet.tsx:1661-1672`). Trest, OCS a odčinění jdou **bez fronty**
(`index.tsx:552-571`), ačkoli komentář slibuje opak (`api.ts:347-349`) —
rozhodnuto bodem 8, ale oprava trestu ne.
⚠️ Co z omylu uvidí večer protestní komise? Web tresty nezobrazuje.

### R10 — Cíl a konec dne · **A**, T
Dojezdy zapisuje rozhodčí nebo pomocník; porovnání zápisů; papír jako
záloha; konec dne.
Oprava podle inventury: `window.confirm` je ve **webové** cílové obrazovce
(`web/.../cil/cil.tsx:345,388,422,484`), ne v appce. Kódy DNS, RET, DSQ jdou
zapsat **jen na webu** (`web/lib/kody.ts:23`). Dialog *Ukončit rozjížďku*
v appce říká „Dojezdy a kódy jde dál dopisovat“ (`cil.tsx:770`), ale zbylým
lodím zapíše DNF (`cil.tsx:624`, `lib/cil.ts:360-366`). Snímky zapisovatelů
rozhodčí přečte, ale použít je, uložit snímek z papíru a nastavit poznávací
znak smí jen pořadatel (`VysledkyEndpoints.cs:560,574,695,719`) — přestože
komentáře tvrdí, že rozhodčí nezapisuje, a kód ho jinde pustí
(`Workflow.cs:36,114`). Karta *Zapsat dojezdy* chodí jen pořadateli regaty
(`[serie]/page.tsx:263`).
Konec dne, který dal pořadatel z břehu, uvidí velitel nejpozději za 30 s,
bez zvuku (`index.tsx:93-100`).

### R26 — Pomocník sám na cílovém člunu · **A**
Rozhodčí startuje další skupinu, pomocník v cíli zapisuje. Jedna loď
odstoupí (RET), dvě dojedou spolu. Viz R19: pomocník cíl v appce nenajde,
RET v appce nezapíše.

### R27 — Loď hlásí protest v cíli · **A**
Posádka v cíli volá „protest“ na člun rozhodčího. Rozhodčí si to musí
poznamenat k lodi a času, aby to večer věděl (R11). Dnes nemá kam;
posádkám jdou jen pokyny komise, C a M (`app/zavodnik.tsx:242-262`).

### R28 — Loď, která se objevila až na vodě · **A**, M
Na startu se připojí nepřihlášená loď bez čísla. Rozhodčí ji v cíli přidá
jako novou, dá jí poznávací znak „žlutý spinakr“; večer zjistí, že pohár ji
zná pod jiným jménem, a duplicitní přihlášku smaže (odnese loď i osobu).

### R29 — Telefon lodi se nehlásí · **A**, T
Mezi rozjížďkami dvě lodě na mapě zmizely; jedna posádka telefon utopila.
Rozhodčí odepne telefon ze sledování, klíč odebere natrvalo, na vývěsku dá
„start 2. rozjížďky se odkládá o 30 minut“ (`web.md` E, `tracker/[z]`).

### R30 — Fouká, stihne se rozjížďka navíc · **A**, T
Rozhodčí ohlásí třetí rozjížďku z člunu (přidání rozjížďky,
`VysledkyEndpoints.cs:93`) a přiřadí jí trať (R22).
⚠️ Jde přidat rozjížďku z appky, nebo jen z webu?

---

## Po regatě

### R11 — Protest · **M**, T
Rozhodnuto (bod 11, komise jménem; komisi upřesní Miloš). Oprava podle
inventury: zkrácení protestní lhůty na kartě rozjížďky **už neexistuje**,
jen v uznání (*Uznat a zkrátit lhůtu*, `uznani.tsx:233-258`). Doklady
k projednání: záznam tras rozjížďky (`PolohyEndpoints.cs:38`), historie
nastavení trackeru (`NastaveniEndpoints.cs:37`), tresty z vody (web je
nezobrazuje), poznámka z cíle (R27). *Zapsat rozhodnutí protestu* bez
potvrzení.
Posoudit: projednání u stolu nad notebookem — protestující a protestovaný
vidí totéž.

### R31 — Výsledky ven před uznáním a chybná čísla venku · **T**, M
Večer kapitáni chtějí průběžné výsledky; rozhodčí pustí rozjížďku ven
(odchází push, `VysledkyEndpoints.cs:252`). Pak zjistí prohozené lodě:
skryje rozjížďku, opraví z papíru, převezme rozdíly z telefonu, pustí
znovu. Zpráva v telefonech zůstane (`[z]/page.tsx:649-651`).
Závěr uznání (bod 6) *Pustit ven* a push po rozjížďce vyřazuje — ⚠️ kód
je má dál; posoudit, co z toho zbude.

### R12 — Uznat výsledky regaty · **M**, T
Rozhodnuto (`uznani-vysledku/ZAVER.md`). Oprava: karta *Uznat výsledky*
v Co teď vede při jedné otevřené rozjížďce na její zápis
(`[serie]/page.tsx:302`), blok uznání je jen na stránce regaty (`:265`) —
rozhodnuto bodem 1, ověřit v návrhu.

### R13 — Chyba po uznání · **M**, T
Týden po regatě volá kapitán: špatná plachta v cíli. *Vzít uznání zpět…*
s důvodem, oprava, nové uznání. Push při vzetí zpět nejde (rozhodnuto
bodem 10: ani nemá; po novém uznání ano, s důvodem).

### R32 — Vyřadit rozjížďku z poháru · **M**
Večer rozhodčí rozhodne, že podepsaná rozjížďka do poháru nepatří
(`VysledkyEndpoints.cs:245`) — pořadí poháru se změní všem. Nebo vrátí
zrušenou rozjížďku do hry.
⚠️ Vidí rozhodčí před klepnutím, komu se pořadí pohne?

### R33 — Kolik zpráv dostane kapitán · průřez **A** (kapitán), M
Pustit ven a oznámit u každé rozjížďky, pak uznání, pak oprava a nové
uznání. Push jde dnes při posunu termínu, odkladu, všeobecném odvolání,
zveřejnění rozjížďky a uznání; nejde při vzetí uznání zpět, zrušení regaty
nebo rozjížďky, zkrácení trati, C a M, trestech, zprávě na vývěsce
(`api.md` ř. 5). Push na `zavod:` nikdo neposlouchá (bod 10).
Posoudit: celou řadu zpráv za jeden den očima kapitána.

### R14 — Rozhodčí na regatě není · **T**, M
Rozhodnuto (bod 7: zástup jedním úkonem). Rozšíření podle inventury:
pořadatel ani se zástupem nesmí trať, tresty, zkrácení, vyloučení,
pomocníka, konec dne (`api.md` 1b). Zástup jen přepne zápis a uznání.
⚠️ Stačí to, nebo regata bez rozhodčího jede bez veřejné trati a bez trestů
— a ví to pořadatel ráno?

### R34 — Úklid po regatě · **M**
Doma, bez spěchu: sebrané bóje, zahození historie trati (nevratné, *Zahodit
je*, *Zahodit záznam* bez druhého klepnutí), fotky bójí, *Odebrat z trati
i z vody* (`web.md` ř. 8).

---

## Mimo pohár

### R35 — Otázky k aplikaci · **T**
Večer v Co teď „7 otázek čeká na tvou odpověď“; odpovídá hlasem na gauči
(oponentura, 7 úkonů, `api.md` K). Je to fronta od vývojáře, ne práce pro
pohár — patří vedle uznání do Co teď?

---

## Průřezy — posoudit napříč scénáři

1. **Bez signálu.** 19 zápisových úkonů v appce je bez fronty (`appka.md`
   oddíl 4). Které z nich musí jít frontou (bod 8 rozhodl tresty a OCS)?
2. **Push rozhodčímu.** Nechodí žádný. Trať čeká na přijetí, velení převzal
   jiný, konec dne dal pořadatel, kapitán žádá o loď.
3. **Dělba rozhodčí × pořadatel v cíli a ve výsledcích** si v kódu
   odporuje (R10).
4. **Nevratné úkony bez druhého klepnutí:** zrušení rozjížďky (appka),
   *Odebrat* roli, *Zahodit* historii, *Odebrat z trati i z vody*, smazání
   přihlášky, *Vykonáno* u trestu.
5. **Slova:** přepínače v kalendáři se jmenují jinak, než o nich mluví
   lidé; *Přijmout* × *Schválit trať*; *Uzavřít závodní den* × *Jedeme do
   přístavu* (bod 9 platí, doplnit).
6. **Tři zařízení:** u každého scénáře posoudit hlavní zařízení; monitor
   není natažený telefon a appka není web v kapse.

## Nepravdy na obrazovce dnes — kandidáti na krok 0

Vzor ze zadání rolí: *nepravda na obrazovce je krok 0*, nečeká na pořadí
stavby. Ověřeno v kódu při sepisování:

1. Dialog *Ukončit rozjížďku* v appce: „Dojezdy a kódy jde dál dopisovat“
   (`cil.tsx:770`), ale zbylým lodím se zapíše DNF (`lib/cil.ts:364-366`)
   a kódy v appce dopsat nejdou.
2. Komentář i chování trestu: „na vodě se trest uloží hned, odeslat se dá
   až v signálu“ (`api.ts:347-349`) — trest jde přímo, bez signálu skončí
   hláškou a ztratí se (`index.tsx:548-571`). Oprava rozhodnuta (bod 8),
   zatím nepostavena.
3. OCS v okně: „Opravit se to dá v zápisu výsledků“ (`index.tsx:809`) —
   v appce se kódy zapsat nedají (z inventury, neověřeno).

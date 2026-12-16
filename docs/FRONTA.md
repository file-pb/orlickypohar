# Fronta: co se má vzít (11. 12. 2026)

> **Srovnání 16. 12. 2026.** Novější seznam je
> [USE-CASES.md](USE-CASES.md), oddíl *Zbytky po stavbě*; kde se liší, platí
> on. Z položek níž už neplatí:
> - **B, přípravná vlajka (R39):** zamítnuto, startuje se jen pod P (ST7).
> - **C2, pokyn komise před startem:** nasazeno (DR10, PR #612 a #653).
> - **C2, push o zkrácení dráhy:** nasazeno (ST6, ZA1, PR #616 a #621).
> - **D, zkouška stavitele:** platí, ale detail značky se přestavěl
>   (PR #622, #654) a balíček z Play musí být z 15. 12. nebo novější.
>
> Dál platí: jméno poháru, doména a prezence (Miloš), tři otázky v
> [OTAZKY.md](OTAZKY.md), ověření ve skupině D a odložené věci ve skupině E.

Jeden řádek na každou věc, která doopravdy zbývá — ze **všech** řezů, ne jen
z jednoho. U každé je to jediné, co o ní potřebuješ vědět dřív, než ji vezmeš:
**kdo nebo co ji drží**, a kde se dnes dá vidět, že hotová není.

**Odkud se to sbíralo.** `OPONENTURA-ROZHODCI.md` (49 nálezů, R1–R41 a K1–K8),
`konzilium/stavitel-trati/ZAVER.md` (jedenáct rozhodnutí a čtyři vady),
`PLAN.md` oddíl *Fronta k 20. 10.*, `SCENARE-OVLADANI.md` a otevřená hlášení
na GitHubu. Tyhle dokumenty zůstávají **zdrojem** — zdůvodnění nálezu, stav
Milošova požadavku (`STAV-RESENI.md`) ani pořadí kroků u startu
(`SOUPIS-A-PLAN-START.md`) se sem nepřepisují.

**Proč to drží všechno pohromadě.** Fronty byly čtyři a každá v jiném
dokumentu, s jiným datem a jiným dělením. Z žádné z nich nešlo přečíst větu
*„vezmi si tohle"*, protože ani jedna neviděla ostatní tři.

**Mez poctivosti.** Řádek odsud odejde jedině tak, že je věc **doložená
v kódu nebo nasazená**. Cesty a čísla řádků níž byly ověřené proti `main` na
commitu `0b00bb36` (22. 11.); **skupiny A, C, D a F jsou přepsané 11. 12.
proti `bcbb9858`**, zbytek je starší. Co ověřené není, je **u toho
napsané** — a jedna položka ve skupině E je právě to ověření.

**Co se 11. 12. změnilo nejvíc:** skupina A už prázdná není a skupina C,
kde do 9. 12. stálo „nic", drží dnes sedmnáct otázek. Konzilia od začátku
prosince přibývala rychleji, než se tenhle soupis přepisoval.

**Druhá mez, na kterou se přišlo až odpoledne 11. 12.:** soupis se sbíral
ze **závěrů konzilií**, ne z toho, co která sesše rozestavěla. Sesše, která
staví revizi webu, měla osm otevřených věcí, ze kterých tady nestála ani
jedna — po její archivaci by je nikdo nenašel. Doplněné jsou ve skupinách
A (dvě opravy v kódu), B (jméno od Miloše), C (body 17 a 18) a E (sedm věcí
mimo revizi). **V kódu jsem je neověřoval**; stojí to u nich. Zbytek
projektu má tutéž díru — co drží jiné sesše, tady není.

---

## A) Nic to nedrží — dá se vzít hned

Od 22. 11. tu stálo „skupina A je prázdná". Dnes prázdná není: **čtyři
rozhodnutí z 5.–6. 12. nejsou postavená** a nikdo na ně nečeká (ověřeno
v kódu 11. 12.). Jsou malá a jdou vzít v jedné dávce.

| Co | Odkud | Kde je vidět, že to není |
| --- | --- | --- |
| **Pořadatel smí odškrtnout pomocníka** u své regaty (R38) | `konzilium/rozhodci-2/ZAVER.md`, *Rozhodl Filip 5. 12.* | `PomocniciEndpoints.NastavAsync` pouští jen rozhodčího (`:80`) a komentář pod ním pořád obhajuje opak |
| **Řádek „Y · pokyn v appce"** v tabulce zpráv (R41) | tamtéž, *Rozhodl moderátor* | slovo „pokyn" je jen v závěru konzilia |
| **Pilulky *zrušená · odmítnutá · vyloučená · zamítnutá* šedé „mimo hru"**, ne červené | tamtéž | „mimo hru" není v `globals.css` ani v žádné `.tsx` |

**12. 12.:** R38 a pilulky „mimo hru" jsou v main (`44dd33ee`, 11. 12.).
**R46 postavený 12. 12.:** upozornění o přesunu nese větu ze závěru
(`Kalendar.VetaPresunu`) a formulář termínu u regaty, která není plánovaná,
pole *Důvod přesunu*. Mail kapitánům je zvlášť, ve skupině F. R41 přerostl
11. 12. v *pokyn komise s rozsahem* a je postavený 12. 12. (skupina C2).

~~**Osm Dependabot PR mimo appku** taky nic nedrží~~ — **sloučené 11. 12.**,
podrobně ve skupině F.

~~**Dvě opravy z revize webu**~~ — **obě byly v main dřív, než se sem
zapsaly** (ověřeno v kódu 12. 12.): `?kam=` nese Moje lodě
(`moje-lode/page.tsx:138`, 7. 12.) i `/prihlaseni` (`route.ts:28`, 8. 12.),
klíč k telefonu jezdí v cookie a QR ho nese za `#` (`lib/klice.ts:30`,
krok 0 konzilia posádek, 9. 12.). Původní zápis níž zůstává jako doklad.

**Dvě opravy z revize webu** (`konzilium/revize-webu/ZAVER.md`) taky nic
nedrží. Hlásí je 11. 12. sesše, která tu revizi staví; **v kódu jsem je
neověřoval**, na rozdíl od čtyř položek v tabulce.

- **`?kam=` po přihlášení v Mých lodích a na `/prihlaseni`.**
  `lib/prihlaseni-zpet.ts` ho od várky 8. 12. nese ve správě a v Mém účtu
  (`ZAVER.md:465`), tyhle dvě cesty ne — kdo se přihlásí odtud, skončí
  jinde, než odkud šel.
- **Klíč k telefonu `?klic=` v adrese Mých lodí.** Traefik píše cestu i
  s dotazem (`ZAVER.md:596`), takže klíč leží v logu, který rotuje
  3 × 10 MB. Je to tatáž oprava, jakou dostal připojovací kód 6. 12.
  (`lib/kod-v-cookie.ts`): do httpOnly cookie a v QR za `#`.

**Pozor na mez téhle skupiny:** ověřoval jsem ty čtyři položky, ne celý
seznam moderátorských rozhodnutí z 5.–6. 12. Zbytek (vrácení vyloučení,
DNE jedním úkonem, žádost o nápravu blokující uznání, dvě slova do
slovníku) jsem **nekontroloval** — a to je taky tvrzení, jen opačné.

**Čtyři starší položky z Filipových odpovědí jsou postavené a nasazené**
(22. 11.):

| Co | Jak to dopadlo |
| --- | --- |
| **Zámek startovní listiny** | Visí na tom dřívějším ze dvou: vyhlášená rozprava (otevřené okno dne), nebo zapsaný čas startu. Dvacetiminutová mezera mezi klubovnou a zápisem času zmizela |
| **Protestní lhůta drží podpis** | `Protesty.ProcNejdePodepsat` se zbývajícími minutami a koncem v čase Orlíku; web tlačítko během lhůty nenabízí. Rozjížďka bez dojezdu nečeká. **Zkrátit** ji jde na výslovný pokyn s povinným důvodem (rozbalovač u rozjížďky, `Protesty.ProcNejdeZkratit`); prodloužit ne, pod dojezd poslední lodi ne, uplynulou ne, a zkrácení zůstane napsané i po podpisu |
| **Uzavření regaty** | Úkon existoval (Vypsaný → Odjetý); přibyl automat po dvou dnech od konce posledního závodního dne. Zavírá, nepodepisuje, a regatu, ve které se nic nejelo, nechá stát |
| **Dráha a hodina posledního startu** | Dvě kolonky u regaty, s nápovědou z ročníku — medián hodiny, poslední použitá dráha. K tomu **místo konání**, které vypsání do 22. 11. mělo zadrátované jako „neuvedené" |

> **Formulář je hotový** (22. 11., `62eb314b`): vypsání má vlastní sekci
> u regaty (`/sprava/<ročník>/vypsani/<regata>`) se všemi sedmi kolonkami
> a nápovědou z ročníku, karta kalendáře nese štítek *uzavřeno samo*.
> Vzhled na produkci ověřený není — správa chce přihlášení. A má co dělat:
> u *Jarního větru* jsou dnes J1.1(5), J1.1(6) i J1.3(4) prázdné a místo
> konání se ve vypsání pořád tiskne jako *neuvedené* (ověřeno na produkci
> 22. 11.). Vyplnění těch sedmi kolonek ty tři body zaplní.

## B) Čeká na Miloše — přípravná vlajka (R39), jméno a prezence

**Přípravná vlajka u startu** (R39, 9. 12. 2026): Filip ji nechal na
Milošovi a appka ji do jeho odpovědi nestaví. Do té doby se každý
předčasný start zapisuje jako pod P (OCS, odčinění). Otázka je na konci
soupisu v [`OTAZKY-MILOS.md`](OTAZKY-MILOS.md); kdyby se stavělo, Filip
se přiklonil k P předvybrané se štítkem na panelu startu.


Všech osm otázek oponentury rozhodčího je zodpovězených (poslední tři
Filip 4. 12. 2026): přehled o lodích za jízdy patří na web a tabuli,
uznání výsledků je jeden úkon za celou regatu (stavba ve skupině A)
a vyloučená loď si odjeté rozjížďky v bodování nechá — tak, jak to
aplikace dělá. V [`OTAZKY-MILOS.md`](OTAZKY-MILOS.md) zůstala jen
soupis toho, co se rozhodlo za něj — uchovává se a Miloš ho dostane
dodatečně k posouzení (Filip, 4. 12.). Nová rozhodnutí za Miloše se
připisují tam.

**Jméno poháru a dvě věci za ním** (`konzilium/revize-webu/ZAVER.md:535`,
krok 6). Dokud Miloš neřekne, které jméno platí — jeho dokumenty mluví
o „Orlické série" —, nejde ven `openGraph`, nápis na úvodu ani věta pro
cizího: všechny tři to jméno nesou natrvalo. Krok 6 proto stojí celý.
Druhá otázka závěru je **prezence**: u stolu před rozpravou, nebo i na
molu? 5-jachting soudil podle zvyku klubových regat a neověřil to.

## C) Čeká na rozhodnutí Filipa — soupis je v OTAZKY.md

**Otázky se odsud 11. 12. odpoledne přestěhovaly do
[OTAZKY.md](OTAZKY.md).** Důvod je Filipův: *„Jestliže tam máme
neodpovězené otázky, tak potřebujeme udělat jasnou otázku, ať na ni můžeme
odpovědět. Případně ukázat screenshot, kde se to děje."* Řádek typu
*„kontakt do ozvi se — čí a komu"* je zápis pro toho, kdo ho psal, ne
otázka, na kterou jde odpovědět.

V `OTAZKY.md` je každá otázka s provozním důvodem, možnostmi
a doporučením, a jsou rozdělené podle toho, co od Filipa chtějí: větu,
pohled na obrázek, nebo rozhodnutí o rozsahu. Odpovězená otázka odtamtud
zmizí a odpověď jde do závěru svého konzilia.

**Večer 11. 12. se odpovědělo patnáct z osmnácti otázek.** Zbyly tři, co
potřebují obrázek (podoba tabule mezi startem a dojezdem, pořadí seriálu
mezi koly, pět drobností na webu). Co tím vzniklo za práci, stojí hned pod
tímhle oddílem.

## C2) Odemčeno odpověďmi z 11. 12. večer — dá se stavět

Žádnou z těchhle věcí už nic nedrží. Pořadí je podle toho, co stojí
v cestě lednové výzvě.

- ~~**Zkušební data z produkce pryč**~~ — **12. 12. datovou migrací
  `UklidZkusebnichDat`** podle soupisu, který Filip odsouhlasil záznam po
  záznamu: lodě „ZKOUŠKA — smazat" a „test3" z ročníku 2027, rozjížďky
  Jarního větru 2027 s výsledky, okna a stopy uznání a konce dne,
  zkušební směrnice stažená. **Relax zůstává.** Nemazalo se: tratě,
  boje, zprávy regaty a trasy Jarního větru. Pruh *Ukázková data* visí
  jen nad ročníkem nanečisto a zmizí s jeho skrytím (další položka,
  `noindex`).
- **Ročník 2027 ven i s nejistými termíny** a web s ostrými daty na
  `orlickypohar.klihovka.cz`. Ročník 2027 je publikovaný od 8. 10.;
  **`noindex` na ukázkových datech je od 12. 12.** (`web/app/serie/[slug]/
  layout.tsx`, řídí ho `UKAZKOVE_SERIE`). **Zbývá doména** — dohodne se
  s Milošem, do té doby se nic nekupuje.
- ~~**Texty přihlášky**~~ — **12. 12.:** bez rozhodčího ročníku ukáže
  „Rozhoduje…" správce ročníku, jinak správce webu (`MujPoharDto.Spravci`);
  u čekající přihlášky „Nic nemusíš, rozhodnutí přijde obvykle do 3 dnů."
  na webu i v appce. **Regata** „ozvi se" dnes nikde nepíše — pořadatel
  a pomocník přijdou na řadu, až tam taková věta vznikne.
- ~~**Fronta před poštou, která dávkuje**~~ — **12. 12.:** e-maily
  z outboxu jdou po dávkách 20 za 90 minut (`PostaDavka`), ať zbude
  v hodině nejméně deset spojení Zitadelu; zbytek čeká. Správa webu má
  dlaždici *Pošta* (`/sprava/posta`): kolik čeká, kolik odešlo v okně
  a kdy jede další dávka. Nepovedené pokusy se do okna nepočítají —
  i ony ale spotřebují spojení na firewallu.
- ~~**Pokyn komise dostane rozsah**~~ — **postavený 12. 12. (R41):**
  `DruhUkonu.Pokyn` bez prvku, s textem, vlajkou Y a rozsahem rozjížďka /
  celý den (migrace `PokynKomise`). Rozhodčí ho vyhlašuje v appce na
  obrazovce *Trať za jízdy* (blok *Pokyn lodím*), posádka ho vidí na
  *Moje regata* i v dalších rozjížďkách téhož dne. **Zbývá:** (1) vyhlásit
  pokyn **před startem** — dlaždice *Trať* je jen v panelu za jízdy, a ten
  je odladěný (pravidlo 7), takže to chce srovnání a souhlas; ~~(2) pokyn
  na webu a tabuli~~ — **14. 12. hotovo:** veřejné
  `GET /serie/{s}/zavody/{z}/pokyny` vydá, co platí teď (jen dnešní; na
  den do půlnoci, na rozjížďku do startu další). Tabule je ukazuje
  v panelu *Vydáno k regatě* hned za výstrahami, bez vlastního panelu
  (pravidlo 8), a jako novou zprávu i alertem; správa je má ke čtení
  v bloku *Zprávy na tabuli* na Lodích na vodě. Veřejná stránka regaty
  vývěsku nemá, tak ani pokyny. ~~(3) push~~ — jde od 12. 12. Obrazovku rozhodčího ukázka nemá, v
  simulátoru ověřená jen strana posádky.
- **Zprávy do telefonů, všechny z tabulky konzilia** — odklad s časem
  i bez, „dnes už se nejede", zrušená rozjížďka, uznání výsledků, nová
  verze směrnice, zrušená i přesunutá regata (ta i mailem, s důvodem),
  posun prvního vyzývacího znamení. **Všeobecné odvolání a zkrácení
  dráhy pushem taky.** Texty mají žít na jednom místě, ne roztroušeně
  po kódu.
  - **12. 12. hotový předpoklad — kanál regaty dojde.** Odběr
    `zavod:{ročník}/{regata}` rozbaluje server: telefony účtů s lodí
    přihlášenou na regatu a posádky s účtem (`TokenyRegatyAsync`). Appka
    se hlásit nemusí, takže odklad a odvolání, které už se posílaly
    do prázdna, teď dojdou i dnešním appkám. Telefon bez účtu (jen
    s klíčem lodi) je zatím mimo.
  - **12. 12. hotovo — tabulka zpráv.** Texty žijí v
    `Features/Upozorneni/Zpravy.cs` (v hlavičce tabulka událost · komu ·
    kanál) a `ZpravyTests` hlídá, že žádné zařazení zprávy nemá text
    jinde (výjimky: radar a zpráva kapitánovi o přihlášce, mají vlastní
    slovník). Nově jdou pushem lodím na regatě: „dnes už se nejede",
    zrušená rozjížďka, pokyn komise, posun prvního vyzývacího znamení
    a nová verze směrnice (od verze 2). Zrušená regata jde pushem
    sledujícím ročník a mailem kapitánům přihlášených lodí, přesun
    navíc taky mailem. Odklad a odvolání mají titulek = název regaty
    a už neslibují, že „nový čas oznámí závodní komise".
  - **Nepostaveno: zkrácení dráhy (vlajka S).** V systému zatím není
    úkon, na který by se push dal pověsit; přijde s ním.
- ~~**Záznam „kdo to udělal"**~~ — **12. 12. hotovo.** Tabulka
  `ZaznamyUkonu` (kdo, kdy, čeho se týká, z čeho na co, poznámka), jen
  přibývá. Zapisuje se: stav a publikace regaty, publikace ročníku
  a viditelnost výsledků regat, udělení a odebrání role (ročník i web),
  stav výsledků rozjížďky (i z konce dne) a **změna kódu lodi** v zápisu
  i z rozhodnutí protestu — tím je doklad, kdo loď vyloučil. Čte se
  zavřeným rozbalovačem *Kdo co udělal* na konci oddílu Stav regaty,
  na oprávněních ročníku a na oprávněních webu
  (`GET /sprava/serie/{serie}/zaznamy[?zavod=]`, `/sprava/web/zaznamy`).
  Přihlášky a uznání mají vlastní záznam už dřív. Záznam se vede od
  12. 12. 2026 — starší úkony v něm nejsou. Uzavření regaty automatem
  má dál jen svůj štítek „uzavřeno samo".
- ~~**Zbytek protestů z R13**~~ — **12. 12. hotovo.** Vytlačená loď
  v appce u protestu klepne *Vytlačili nás* a žádá tím zproštění viny
  podle 43.1(a) (`PodaniProtestu.ZadaZprosteni`); komise to vidí u podání.
  Rozhodnutí protestu má volbu **zproštěna**: trest (DSQ, DNE, ZFP)
  zmizí, pořadí zůstane, zapíše se „ZPJ 43.1(a)". Loď, které trest
  pořadí nahradil, zprostit nejde — pořadí zapíše rozhodčí v zápisu.
  Náprava podle 61.4(c) zrušením rozjížďky je zaškrtnutí u *Zrušit
  rozjížďku* na kartě rozjížďky; do důvodu se zapíše „Náprava (ZPJ
  61.4(c))". Zrušení na vodě v appce se nemění (pravidlo 7). Na
  obrazovce závodníka stojí protest až za pokyny komise (Filip 12. 12.).
- ~~**Push o schválení přihlášky**~~ — **12. 12. hotovo.** Rozhodnutí
  o přihlášce do ročníku (přijatá, vrácená k doplnění s důvodem,
  nepřijatá) jde pushem na účty lodi a toho, kdo ji podal, a mailem na
  adresu jeho účtu; klepnutí vede na *Moje lodě*. Text je v katalogu
  `Zpravy.PrihlaskaRocniku`. Aktivace a deaktivace schválené lodi se
  neposílají. Vazba telefonu na účet, kvůli které to tu stálo, existuje
  od 9. 12. (`Zarizeni.UzivatelId`, appka posílá při registraci klíč
  účtu) — stavěla se se zprávou o přihlášce na regatu.
- ~~**Posádka na regatu, kroky 1–4**~~ — **13. 12. hotovo.** Kroky 1, 3
  a 4 stály od 10.–11. 12.; teď přibyl krok 2 se 2b. Telefony jedné lodi
  se neslévají: ukázanou polohu vybírá `Polohy/VyberPolohy.cs` (kormidelník
  před kapitánem před posádkou, ze tří a víc shodná většina, vybočující
  kapitán se sám nepřepne). Rozcházet se znamená být dál než mez ve všech
  porovnáních (až tři, po 30 s), odmlčený telefon nehlasuje, odepnutý
  vůbec. Mez je v nastavení trackeru (`MezSporuM`, výchozí 200 m,
  nezamyká se, změna jde do záznamu změn). Pořadatel vidí nad listinou
  *Lodě na vodě* blok „dva telefony, dvě místa" s odepnutím z řádku; oba
  telefony dostanou s dávkou `spor` a karta závodníka ukáže neobviňující
  větu. Role telefonu počítá jedno místo
  (`ZavodnikSprava.RoleTelefonuAsync`) pro kartu i mapu.
  **Zbývá:** krok 5 (konflikt osob, přesun, odhlášení) dál odložený;
  „telefon na břehu je ten vadný" nestojí (břeh nemá v kódu tvar, viz
  závěr); ~~kostičky baterie u telefonu ve sporu~~ mají od 14. 12.
  `--stav-zruseny` a v popisu „dva telefony, dvě místa" (2-design;
  odmítnutý telefon server nezná, ten zůstává); mez ověřit z prvních
  ostrých dat.

## D) Postavené, ale neověřené — čeká na telefon a na vodu

- **Zkouška stavitele trati**: `ZKOUSKA-STAVITELE.md`, **26 bodů** (tři přibyly 11. 12. za přečíslování, výměnu prvku a přesun s klony),
  srovnaných 21. 11. s přestavěnou obrazovkou (seznam je nově řádka na
  značku, s osou a stavem jedním slovem; detail ukazuje jen fakta). Od commitu `ea0e6682` (meze polohy rozvolněné z Orlíku na Česko) se
  celý průvodce projde **na suchu**; na vodě zbývá jen to, co vodu doopravdy
  potřebuje. Tohle je dnes nejvýš položená věc ve frontě: tři týdny stavby
  nikdo nedržel v ruce.
  **Od 11. 12. k tomu patří instalace balíčku.** Sloučením appkové dávky
  (PR 585, `be2ffebf`) se posunul otisk, takže telefon s dnes
  nainstalovanou appkou **už žádnou aktualizaci po síti nedostane**. Ty
  i Miloš si před zkouškou musíte vzít balíček z interního testu Play;
  jinak se zkouší starý JavaScript a vypadá to, že se stavba neprojevila
  (`AGENTS.md`, oddíl o pastech).
- ~~**R18 — že push dojde na telefon posádky do minuty.**~~ **Zavřeno
  11. 12.:** měřit se to nebude (*„to záleží na tom, jakou máme
  konektivitu"*). Podmínka je **dojde, ne za jak dlouho** — pokyn musí být
  v appce, jak si ji posádka vyzvedne ze serveru.
- **Tracking z telefonu.** Nasazený 24. 10., z telefonu neověřený.
- **Sezení se skutečným pořadatelem.** Ze 37 scénářů (`SCENARE-OVLADANI.md`)
  jsou skupiny E a F odjeté **reprodukcí** (9. 10.) a část C a D při
  reprodukci 8. 10.; u skutečného pořadatele neodjel zatím nikdo.
- **Tabule na skutečné televizi.** Celá *Režie tabule* je postavená
  a nasazená, ale viděl ji jen prohlížeč: měřeno na 1024 × 768, 1600 × 900
  a 1920 × 1080. **Ultrawide 3440 × 820 změřený není** — a přitom právě kvůli
  němu se všechno přepisovalo z `vw` na `--tv` (pokus 11. 12. v panelu
  prohlížeče selhal: na výšce 410 px stránka podstrčí telefonní podobu).
  Čtení ze čtyř metrů, barvy na cizí televizi a nové písmo Inter 400/700
  posoudí jedině oko u obrazovky.

- **Nerušit si dirigent na iPhonu nevyžádá** (na Androidu ano). Není to vada,
  je to mez systému — patří sem proto, aby se u vody nečekalo, že to zabere.

## E) Velké věci s vlastním rozhodnutím

- **Protesty (K2).** Protestní komise se nestaví a je to tak rozhodnuté:
  pohár není pod svazem a odvolání k ČSJ odpadá. **Zbytek R13 se ale
  11. 12. večer rozhodl postavit** — protest vytlačené lodi, náprava podle
  61.4(c) a zproštění viny podle 43.1(a); je to ve skupině C2. Důvod:
  loď, kterou někdo vytlačil, dnes nemá v systému jak to říct. Protestní
  limit podle 60.3(b) i cesta komise (zrušení s důvodem, odložení, důkaz
  z trasy podle 61.4(d)) běží.
- ~~**Vypsání jako plný dokument J1**~~ (R1, R8). **Zůstává osnovou**
  (Filip, 11. 12. večer): plný dokument potřebuje dva body od Miloše
  a vedené místo konání, a dokud to nikdo nevyžaduje, není proč ho do toho
  tahat. Dva body si aplikace dosadí sama — to zůstává ve skupině A.
- ~~**Obecná offline fronta v appce.**~~ **Postaveno 22. 11. 2026**
  (`d0fa64b9`, `a641a5d1`) session stavitele: `app/src/lib/outbox.ts` stojí
  **po druzích, ne globálně** — u prvků trati určuje pořadí server podle
  doručení, takže odmítnutý prvek musí zastavit i ty za ním, kdežto sebrání
  jedné bóje nemá co blokovat přebarvení druhé. Prvním uživatelem jsou
  akce detailu značky, které do té doby bez signálu padaly. Dávka bodů
  trasy se do něj nestěhuje (tisíce řádků, byl by to druhý tracker) a
  fronta prvků trati až po vodě.
- **Mimo revizi webu — do plánu** (`konzilium/revize-webu/ZAVER.md:541`).
  Sedm věcí, které konzilium vyřadilo z kol, protože chtějí **nový model
  nebo API**, ne jen jinou obrazovku. **Z nich se 11. 12. večer bere jen
  záznam „kdo to udělal"** (skupina C2), zbytek čeká dál: záznam „kdo to
  udělal" u stavů a publikace regaty, ročníku a oprávnění · verze fotek papíru místo
  přepisu (držet do vyhlášení ročníku) · mazání přihlášky v jedné
  transakci · zpráva do telefonů „výsledky staženy k opravě" · rozprava
  v modelu a na stránce regaty · náhradní termín regaty a automat, který
  ji zavírá. Ten automat podle 9-rizika **přepíše každý povolený krok
  zpět**, takže se nedá postavit zvlášť od pravidel kroků.

## F) Údržba a drobnosti

- ~~**Přeložený termín i mailem**~~ — **postavené 12. 12.** se zprávami
  do telefonů (skupina C2: přesun jde i mailem kapitánům, s důvodem).
  Původní zápis: (zbytek
  K5). *„Je to fajn, že jim to napíše mail, že byla regata přeložená na
  jindy."* Dnes zpráva o přeložení odchází odběrem ročníku jen do
  telefonů; mail jde kapitánům lodí, kterých se to týká, takže dojde
  i tomu, kdo appku nemá. SMS ne.

- ~~**Dependabot: deset otevřených PR**~~ — **dotaženo 11. 12. 2026**, jinou
  sesší, ne tady. **Appková dávka je sloučená:**
  `@react-native-community/datetimepicker`, `expo-sharing`
  a `react-native-safe-area-context` šly v jednom PR 585 (`be2ffebf`,
  sloučeno 13:23 UTC) **se zapsaným otiskem**, jak to úloha `otisk`
  vyžaduje; JS pro starý otisk vyšel předtím (`89622fd2`) a balíček do Play
  prošel během 48798650041. **Osm mimo appku je taky sloučených** — `next`,
  `actions/setup-node`, skupina `typy` ve webu a pět balíčků API.
  Otevřený Dependabot PR teď není žádný (ověřeno 11. 12. přes `gh pr list`;
  #534 zavřel Dependabot sám, protože ho dávka obsahově duplikovala).
  **Co to posunulo do skupiny D:** posunutý otisk znamená, že telefon se
  starým balíčkem už aktualizaci po síti nedostane. Zkouška stavitele proto
  začíná instalací balíčku z interního testu, ne spuštěním appky. Dřív tu
  stálo, že appkovou dávku ta zkouška **drží**; platilo to do 11. 12. a
  Filip rozhodl závislosti dotáhnout.
- **Zrušený krok `Deploy` ověření verze už neobejde** (22. 11.). Stálo tu,
  že záplata je volba mezi falešnou červenou a nezabitelným během; volba to
  nebyla. Ověření běží na `always()` a po zrušení se produkce **jednou**
  zeptá — bez čekací smyčky, takže zrušení nic nedrží — a napíše do souhrnu,
  co na obou službách doopravdy běží. Verdikt si ta větev nepřisvojuje
  (`exit 0`): úloha je červená tak jako tak, mizí jen hádání. Ověřeno
  proti běžící produkci, než se to poslalo.
  **Co to neřeší:** *proč* se krok zruší, se z běhu 45070281902 nedoloží —
  log toho jobu GitHub nemá (`BlobNotFound`), takže se opravil následek,
  ne příčina. (Věta, že po zrušeném nasazení se přeskočí i vydání appky,
  je od 27. 11. pryč: `aktualizace-appky` běží na `always()`, ověřeno
  5. 12. 2026 v `build-deploy.yml`.)

---

## Co z fronty vypadlo

- **10.–11. 12. 2026 — *Režie tabule* postavená celá, všechny čtyři
  dávky.** Tabule přestala lhát (tma natvrdo, zrušená regata, jeden
  `pocet()`, stav zápisu na kartě), čte se ze čtyř metrů (podlaha písma,
  title-safe, pečeti, připíchnutá trojice), pozná, co se děje (podobu volí
  stav rozjížďky, pauza s časem dalšího startu, shrnutí poháru v `konec`)
  a je televizní (přechody, clona jen pro výstrahu, souboj se spouští
  blízkostí a nevybírá podle pozice, třídy v režii, dav podle typu značky,
  souběžné výměny, `vw` → `--tv`). Poslední kus je **Inter 400/700 pro celé
  `.tabule`** (`78228e31`, `a67ad815`): dvě podmnožiny po 26 kB
  z Interu 4.1 vyrábí `web/scripts/pismo-tabule.py`, `tnum` v nich zůstává.
  Zbývají dvě věci a obě čekají na Filipa — skupina C, body 1 a 2.

- **10.–11. 12. 2026 — posádky a klíče: kroky 0, 1, 3, 3b a 4 postavené**
  (`a3a27298`, `5003a7ee`, `55ff0a4f`, `389cc305`, `2a94d984`, `3ff682dd`).
  Dialog před přepsáním klíče, jedna čtečka s krátkým kódem pod QR, klíč
  na regatu se dvěma sloty a platností od půlnoci do poledne po regatě,
  QR od stolu prezence a posádka na regatu jménem. Ve frontě zůstává
  **krok 2** (důvod ze serveru a dvojí poloha ze závěru
  `posadka-na-regatu`, body 1 a 2) — ověřeno čtením závěru, ne kódu.

- **5. 12. 2026 — obě ranní otázky k tabuli rozhodl Filip a jsou
  postavené.**
  - **Signál od hodin** (nález 14 v `TABULE-DIVAK.md`): stáří polohy se
    na tabuli počítá od serverového času, ne od nejčerstvějšího bodu
    pole. Tabule si z každé dávky poloh pamatuje posun hodin serveru
    proti prohlížeči, takže televize s rozhozenými hodinami nevadí; když
    spadne celé spojení, údaj dál roste a lodě časem propadnou do
    `nehlásí`. Poloha na mapě se nemění. Ukázka v demu jede po své
    vymyšlené časové ose a hodiny nedostává.
  - **Pečeť v žebříčku na mapě**, když jede jen jedna třída: nese ji
    první trojice, nedostupná loď ne; kroužek je tentýž jako ve výsledcích
    (1,6 × `--tv`, číslice 1 × `--tv`, první plná). Sloupec pořadí je na
    tabuli `max(1,6rem, 1,7 × --tv)`, aby se kroužek vešel i na 1920 px.
  Ověřeno: pečeť na 1600×900 s vynucenou jednou třídou (kroužek 25,6 px,
  nepřesahuje znak třídy), se třemi třídami žádná; na 1920 px má
  nejdelší jméno v žebříčku po rozšíření sloupce rezervu 37 px.
  **Revize téhož dne našla vadu a je opravená:** čas serveru chodí
  i z mikrocache (běžně až 10 s stará odpověď, při výpadku webu nebo
  API až 10 min), takže signál skákal zpátky a při výpadku nerostl.
  Posun hodin teď smí jen růst (`web/lib/hodiny-serveru.ts`). Výpadek
  simuluje `web/testy/hodiny-serveru.test.ts` (cache, výpadek API,
  výpadek sítě televize); s původním chováním dva jeho testy padají.
  Na živé tabuli to vidět nejde: mock trať zkušební regaty do snímku
  tabule nepustí.

- **5. 12. 2026 — dávka 2 *Režie tabule* dokončená**: vedoucí trojice
  připíchnutá, váha prvního řádku, nadpis nad body, `signál` a pečeti.
  - **Trojice** v žebříčku na mapě je `sticky` a při točení zůstává
    nahoře; ověřeno v nízkém okně (přetečení 71 px): v obou polohách jsou
    vidět první tři a žádná loď nezůstane schovaná nikdy. Platí, dokud se
    pole nevejde ani na dvě otočky (víc než dvojnásobek okna bez tří).
  - **Pečeti** jen ve výsledcích, ne v žebříčku na mapě: ten je
    „pomyslné pořadí podle vody" přes všechny třídy a pečeť by z něj
    udělala pořadí závodu napříč třídami, přesně proti čemu S7 varuje.
    Totožné ve všech třídách (1 plná, 2 a 3 obtažené, jen číslice);
    „Celkem" vedle tříd je nedostane, sám ano. Slovo `vede`, po dojetí
    a uznání `vítěz` (uznání v mocku není, ověřeno jen čtením kódu).
  - **První řádek** výsledků: jméno 700 a o 0,3 × `--tv` větší, číslo
    v `--text`. Řádky se zúžily (padding 0,18 → 0,12 × `--tv`), jinak by
    „a další" ve sloupci Celkem zajelo pod pásy (717 px proti 716).
  - **Nadpis** `body — nejmíň vyhrává` v řádku nadpisu třídy, body
    s příponou `b` jako v pásu.
  - **`signál 12 s` / `nehlásí`** jen na tabuli; slovo je nástřel
    konzilia a otevřená otázka zůstává, viz níž.
  Ověřeno na 1600×900 i 1920×1080 ve čtyřech podobách.
  Obě ranní otázky (signál od hodin, pečeť v žebříčku) rozhodl Filip
  týž den, viz bod výš.

- **5. 12. 2026 v noci — zátěžový test tempem 40 proběhl**
  (`platform/scripts/zatez.sh`, 16 × 2,5/s, cíl cache). **S11 drží na
  všech šesti cestách:** přihlášený samé 200 a medián pod sekundu —
  divák 0,18 s, sezení 0,44, parametr 0,41, rsc 0,51, správa 0,51,
  správa se sezením 0,69. Útočník dostává 429 (limit), žádné 5xx.
  **Co hlídat:** nejhorší odpověď u zátěže `parametr` 6,5 s u diváka
  i přihlášeného, anonymní replika přitom na 75 % jádra; jinde nejhůř
  ~2 s. **Past:** první běh zkazilo nasazení uprostřed testu — skript si
  jméno kontejneru zjistí jednou na začátku a po výměně kontejnerů bušil
  do neexistujícího (`NEPLATNÉ MĚŘENÍ` ho správně chytil). Nepouštět,
  když běží CI na `main`.

- **5. 12. 2026 — podlaha písma, `--linka-tv` a šrafa u dema na tabuli**
  (konzilium *Režie tabule*, dávka 2). Všechno, co nese slovo nebo číslo,
  má aspoň 1 × `--tv`; předtím 27 tříd pod ní, nejmenší `pas-stitek`
  0,65. Ověřeno měřením vykreslených velikostí ve všech čtyřech podobách
  při 1600×900 i 1920×1080 — tam padala pod podlahu i jména v žebříčku,
  protože stála na `1rem`. Stáří polohy z pásu tříd zmizelo, zůstává
  v žebříčku. Linky s významem (štítky, obrysy stavů, baterie) mají
  `max(2px, 0,1 × --tv)`; značka dema a „ukázka" v žebříčku jsou místo
  červené šrafované. Cestou: značka s kebabem ležely v mapové podobě přes
  řádky žebříčku a ve výsledcích přes desátý řádek „Celkem" — teď stojí
  vedle kolečka na mapě, ve výsledcích nahoře vpravo; přehrávka psala
  „před 46.1666666 s". **Co se po zvětšení nevejde** (1600×900, proti
  předchozímu stavu): pás Nad7m ukáže naráz 11 lodí místo 13 a jeho
  otočka je o 18 % delší; pásy jsou o 19 px vyšší a o tolik přišla mapa.
  Řádek žebříčku se štítkem „v cíli" narostl z 27 na 35 px — opraveno
  týž den na 29 px (štítek s `line-height: 1`), pole o 18 lodích se
  vejde celé. (Původně tu stálo „15 řádků místo 19": měřeno proti horní
  hraně pásů, jenže sloupec žebříčku jde vedle nich až dolů.) Ořezané
  jméno nikde. Tohle je místo, kde se podlaha vrátí, až se něco nevejde.

- **5. 12. 2026 — push „déšť do hodiny" z radaru ČHMÚ** (Filip: zdroj
  radar, práh 24 dBZ). `Features/Pocasi`: čtení kompozitů a nowcastu
  převzaté z `web/lib/radar.ts`, úloha po pěti minutách jen v den regaty
  mezi 6. a 21. hodinou, push na odběr ročníku jednou za déšť; další až po
  hodině sucha. Stav v tabulce `HlidaniDeste`, push přes outbox v téže
  transakci. Zapnuté `Pocasi__HlidatDest`. **Ověřeno na skutečných
  souborech ČHMÚ** (5. 12., Filipovo ano ke stažení): dnešní měření
  a nowcast z 8:30 a tři deštivé kompozity z 30. 11. a 3. 12. dávají
  v C# do čísla totéž co `web/lib/radar.ts` — pixel Orlíku, dBZ v okruhu
  i maximum přes celou ČR (24, 40 a 36 dBZ). Nowcast má sedm kroků po
  deseti minutách, jak `Kroky` čeká.

- **5. 12. 2026 — pořadí série v appce: tvoje loď a posun** (Filip: ano).
  `poradi.tsx`: lodě přihlášeného účtu (`/ja/lode`, párování podle názvu
  — řádek pořadí id lodi nenese) jsou přilepené nahoře a v seznamu mají
  rámeček v barvě vody. U každé lodi „▲ 1 · předtím 4." z `poradiPred`,
  jako na webu bez nové barvy. Po první regatě předchozí stav není, takže
  šipka chybí — vlastní podoba se nevymýšlela. Přilepený blok má pevný
  horní okraj 44 bodů, aby ho nezakrývala plovoucí tlačítka. Snímek
  ukázky dohnal mock (`poradiPred`, uznání). Ověřeno v simulátoru.

- **5. 12. 2026 — title-safe okraj tabule** podle konzilia *Režie tabule*
  (dávka 2): `--safe-x` 5 × `--tv` a `--safe-y` 3 × `--tv` na `.tabule`,
  i na prvcích, které padding nechytá (pásy tříd, panel pořadí, logo,
  panýlky, kolečko stáří). Podklady jdou dál ke kraji, odsazený je obsah.
  Místo dala mapa, ne sloupec pořadí (`--pravy-blok`). Změřeno v mapové
  podobě i ve výsledcích při 1600×900 a 1920×1080: statický text drží
  aspoň 5 % od boků a 3 % shora, mapa a panel se nepřekrývají.

- **5. 12. 2026 — dvě položky stavitele byly zastaralé.** *Co z konzilia
  nestojí*: karta zádrhelu, úkony detailu (přesun, sebrání, barva, tvar,
  mazání) i dolní pruh pípání stojí v kódu (`stavba.tsx`,
  `detail-znacky.tsx`). *Barvy bójí*: appka je maluje z kopie webové
  tabulky (`app/src/components/znak-boje.tsx`, originál
  `web/app/znak-boje.tsx`), třetí zdroj nevznikl.

- **4. 12. 2026 — uznání výsledků za celou regatu** podle závěru
  konzilia (`konzilium/uznani-vysledku/ZAVER.md`): blok Uznání ve správě
  regaty, lhůta a její zkrácení v jednom toku, zámek koncem dne
  rozhodčího, „Zapsat rozhodnutí protestu", uznaná regata zmrazená
  a pohár ze snímku, veřejný pruh předběžné/uznané, přepínač „Výsledky
  smí uznat i pořadatel". Importované odjeté regaty se uznají samy.
  Spolu s tím trať na webu sladěná s appkou (seznam varianta A, blok
  Přijetí trati).

- **4. 12. 2026 — přijetí trati ve staviteli v appce** (Filip: rozhodčí
  na břehu otevře stavitele ve svém mobilu, přijme trať a jde rovnou ke
  startu). Blok „Přijetí trati" nahoře: stavitel hlásí hotovo a vidí
  vrácení s důvodem, rozhodčí přijme nebo vrátí (čipy důvodů) a po
  přijetí „Ke startu N. rozjížďky"; při kontrole se mu schová průvodce.
  K tomu podle Filipa: průjezdní se kreslí jako zatáčka, otočná a otočná
  brána jako obrat o 180°, dlaždice „Otočná — levobokem/pravobokem",
  brána je v seznamu jeden řádek se dvěma siluetami, řádka ukazuje náhled
  fotky (klepnutím velká) a u zamčené trati nepíše nic. Odskok značit
  jinak — domluvit s Milošem.

- **4. 12. 2026 — rozhodčí dokončí opravu po revizi sám.** Krok
  `KRevizi → Navrzeno` smí vedle pořadatele i rozhodčí ročníku
  (`Workflow.OtevritSmiIRozhodci`), na serveru i v nabídce stavů pro web.
  Do té doby oprava po protestu uvízla u regaty, kde Miloš nemá i roli
  pořadatele. Našlo konzilium nad uznáním výsledků.

- **4. 12. 2026 — cílovka v appce už nepřepíše cizí opravu.** Po 409
  posílá sadu znovu jen u rozjížďky, která se jede; po dojetí, zastavené
  časomíře nebo vrácení k revizi se zastaví a sadu si nechá
  (`lib/cil.ts`, `revizePoKonfliktu`). Rozepsaný zápis si pamatuje revizi,
  ze které vyšel, takže po znovuotevření appky už nejde na server s novou.
  Našlo konzilium nad uznáním výsledků, předpoklad jeho stavby.

- **4. 12. 2026 — pořadí dlaždic stavitele podle četnosti.** Filip:
  *„většina rozjížděk je start, cíl, dvě bójky plavební dráhy, otočná
  bóje"*, brány a otočka pod dráty jsou jednotky případů. Nahoře start,
  cíl, průjezdní a otočná (levobok vedle pravoboku), dole zóna, brány
  a odskok; v appce i na webu, test hlídá prvních šest a poslední dva.

**4. 12. 2026** vypadlo všech šest položek stavitele z Filipova videa,
nasazené a vydané do telefonů (`7a97007a`, `0e2f857d`, `00685eba`): změna
barvy a tvaru dojde na server (odpověď 204 se brala jako výpadek signálu),
mapka s dráhou ve stavbě a mapka s fotkou v detailu bóje, pořadí jízdy
v seznamu místo šipek v detailu, bok konce startu a cíle, ikonky na
dlaždicích průvodce, větší Zpět. Obyčejný válec v nabídce tvarů byl
(„válcová"); nešel vybrat kvůli té chybě fronty. Na telefonu a na vodě
ověřené není — patří to ke zkoušce stavitele ve skupině D.

**22. 11. večer** vypadly obě *Drobnosti* z plánu, které byly prací.
**Kategorie lodi** (`ea19dc98`): správce loď přeřadí u ní na obrazovce
lodí. Návrh to ale říkal zavádějivě — body se nepřenesou, *přepočítají*
se, protože vznikají uvnitř kategorie, takže přeřazení změní pořadí obou
a body i lodím, které nic neudělaly; proto je úkon za zaškrtnutím.
**Testy správy přes HTTP** (`582265e7`): fixtura umí podepsat testovací
token, takže správa jde zkoušet přes HTTP, a čtyři testy hlídají, že se
tím ověřování podpisu nezměkčilo. Zbylá *Drobnost* — odsazení tabule —
zůstává, protože ji drží dávka 2 toho závěru; viz skupinu F.

**Z oponentury rozhodčího** se zavřelo K1, K3, K5, K6, K7 (v appce), K8, R3,
R4, R6, R9, R10, R12, R13 (cesta komise), R17, R19, R33, R34, R35, R36, R37,
R38 (polovina) a R39, a s nimi celá startovní procedura podle ZPJ 26 včetně
dirigenta. Z devatenácti nálezů, které 28. 10. čekaly na rozhodnutí, nečeká
**ani jeden**.

**Z fronty v plánu** vypadl **úvodník jako příznak článku** — plán z 20. 10.
tvrdí, že to pole neexistuje nikde, a dnes je v `Clanek.cs:132` i ve správě
článků a na stránce regaty. A zbytek, který měl 28. 10. *pípání a focení bójí
z appky*, postavily `a4710ffa`, `34605f3d` a `4b9c256d`.

**18. 11. odpoledne** vypadly tři položky skupiny A: shoda v cíli na webu
(`8dee3387`, 15 testů), verze 3 souhlasu s podmínkami účasti (`8a254875`,
6 testů a nová kontrola rozchodu znění v CI) a verze buildu na `/appka`
(`0b00bb36`). Čtvrtá se rozpadla při čtení kódu — barvy bójí (od 5. 12. vyřízené, viz výš).

**22. 11. odpoledne** vypadlo **„integrační testy nejdou na tomhle
stroji"**, a to beze zbytku. Dvakrát se k té položce napsala špatná
příčina — nejdřív nedostupný Docker Hub, pak že kontejnerový runtime na
stroji není vůbec. Filip řekl *„docker tu asi mám"* a měl pravdu: Docker
Desktop je nainstalovaný, jen přesunutý do `/Applications/Vývoj`, zatímco
symlinky v `/usr/local/bin` míří na starou cestu a visí naprázdno. Proto
`which docker` nic nenašel. Stačilo appku spustit: **1186 testů zelených
za 19 s**, integrační včetně, a Testcontainers si socket najde samo bez
jediné proměnné. Oprava je v `AGENTS.md`; za tou noční dvojicí červených
main tedy nestál stroj, ale dvakrát nedoložené tvrzení o něm.

**21. 11.** vypadly z A další dvě položky, a ani jedna nebyla práce.
**Graf tlaku na stránce regaty už tam je** — `BokVitr` ho nese spolu
s 24hodinovým průběhem a na regatě se vykresluje (ověřeno na produkci:
*„Tlak · Kocelovice 1006 hPa ↗ +1,6 za 3 h"*); zápis v plánu je z 20. 10.
a od té doby zestárl. A **dva prázdné body vypsání**, o kterých jsem psal,
že si je aplikace dosadí sama, si dosadit neumí: R21 říká, že *Dráhu* vydává
Miloš jako text ve směrnici a zbylé dva pohár nevyhlašuje vůbec. Jedno patří
do B, druhé do C.

Téhož dne odešel i **`VeleniDto`**: příčina nebyla v appce, ale v API —
oba endpointy velitele vracely `IResult`, takže se tvar odpovědi do
kontraktu nedostal. Po `Produces<VeleniDto>()` a přegenerování kontraktu
z produkce je ruční typ v `api.ts` pryč. **Skupina A je tím prázdná** až
na rozšíření `kontrast.test.ts`, a to má smysl až se stavitelem, protože
barvy, které by hlídalo, zatím nikdo nemaluje.

## Jak se tahle fronta udržuje

1. Nový nález jde do svého zdroje — oponentura, závěr konzilia, plán —, ne sem.
2. Stav Milošova požadavku jde do `STAV-RESENI.md`, ne sem.
3. Sem se píše **jen to, co se má vzít**, a řádek se maže teprve tehdy, když
   je věc v kódu nebo nasazená. Hotovo se nepíše do sloupce, hotovo řádek
   odebere — doklad zůstane v commitu.
4. Co se tvrdí, má mít u sebe cestu a číslo řádku. Kde je místo toho napsané
   *nekontroloval jsem*, je to taky tvrzení — jen opačné.

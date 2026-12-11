# Závěr konzilia — vstup nového majitele lodi (5. 12. 2026)

Osm oborů (ergonomie, design, UX, jazyk, jachting na Orlíku, psycholog, PR,
rizika), tři kola, 24 posudků. Tohle je, co z toho platí. Nesouhlas je zapsaný;
kde nevyšla shoda, rozhodl moderátor a je to u toho napsané.

**Měřítko** (Filip, připomínky 1–3 v `navrh/PRIPOMINKY-ZADAVATELE.md`):
doménu nepřestavujeme, chybí **přehlednost, jednoduchost, efektivita
a polidštění**; obrazovky mají být uspořádané podle úkolů člověka, ne podle
tabulek modelu.

**Podklady:** `ZADANI.md`, `navrh/SCENARE.md`, `navrh/PRIPOMINKY-ZADAVATELE.md`,
`KOLO2.md`, `KOLO3.md`, posudky `<obor>-kolo{1,2,3}.md`.

## Hlavní zjištění o dnešním stavu (ověřeno v kódu)

- **Kapitán svůj stav v poháru nevidí nikde.** Po registraci „Čekáš na
  schválení“ a pak ticho: žádná zpráva, *Moje lodě* ukazují jen roli, appka
  „vidíš totéž co nepřihlášený“ (`ucet.tsx:108–113`), a v lednu (před vypsáním
  regat) ani přihláška na regatu. Čekající loď navíc z registrace zmizí,
  takže se vrátí a narazí na „už v evidenci“.
- **Vrácená přihláška je slepá:** správa slibuje „kapitán uvidí důvod
  a opraví“, kapitán důvod nevidí a opravit nemá kde (chybí obrazovka
  i přechod `KDoplneni → Ceka`).
- **Prodej lodi, jejíž majitel má účet, nejde provést vůbec** (S5) — a po
  převzetí lodi bez účtu zůstávají starým kapitánům přístup a klíče.
- **„Ozvi se rozhodčímu“ nikde nenese kontakt.**
- **Výzva do poháru je šedá věta** v kalendáři; na úvodu a v menu *Závodím*
  chybí, a v lednu by kvůli „skončenému“ ročníku nesvítila vůbec.
- **Slovník se rozjíždí:** registrace / přihláška / ročník / pohár / potvrdit /
  zapsat znamenají v jedné cestě různé věci.

## Co se mění

### 1. Jedno místo se stavem: *Moje lodě* přestavět podle úkolů kapitána
**Shoda všech** (kolo 2). Žádná druhá stránka „Moje přihlášky“. Kostra shora:
1. **Co teď** — jen když má kapitán něco udělat; jedna věta, jeden plný úkon
   (vráceno → *Doplnit*; v poháru → *Přihlásit {loď} na {regata}*; loňská →
   *Přihlásit do poháru 2027*).
2. **Karta lodi** — štítek stavu v poháru 2027, **od kdy, kdo rozhoduje a jeho
   kontakt**; u vrácené a nepřijaté důvod doslova. Řádek nejbližší regaty
   (*čeká na zapsání* / *ve startovní listině*). Loď v převzetí je karta téhož
   seznamu („předání a přihláška: čeká na rozhodčího“). S jednou lodí rovnou
   detail.
3. **Kdo se mnou jezdí** — jeden seznam lidí i telefonů; u člověka role, má
   appku, poloha naposled. Jedno **Přidat do posádky** (bod 8).
4. **Výjimky** (odebrat, vypnout telefon) v rozbalení u člověka; červená až
   ve druhém klepnutí.

Slova z modelu (*nárok, vazba, klíč, požadavek*) z obrazovky pryč. Konec
registrace, appka i budoucí e-mail vedou sem. Appka ukáže tentýž stav.

**Štítek stavu = jeden komponent** (paleta `.stitek-prijeti`, bez obrysu,
vždy se slovem): *čeká na rozhodčího* („nic nemusíš“) · *vráceno — doplň* ·
*v poháru 2027* · *nepřijato* · *pozastaveno rozhodčím*.

### 2. Registrace: jeden formulář s lodí nahoře, mezikrok jen při shodě
**Jednomyslně** (kolo 3, α: 1, 2, 3, 7, 8, 9 pro variantu 2). Byl to kruhový
ústup — ergonomie dvoukrok navrhla a stáhla, ostatní k němu přešli a v kole 3
se vrátili; varianta 2 dává menšině (kupec ojeté lodi) vše, co dvoukrok,
a většině nepřidá krok.
- Pořadí: **Loď nahoře** (s větou „Koupil jsi loď, která už pohár jela?
  Napiš její jméno, poznáme ji.“ a kritérii kategorie), **O tobě dole**.
- Při podobné nebo stejné lodi **samostatná obrazovka** jen s rozhodnutím:
  plné *Je moje, požádat o převzetí*, obrys *Moje loď je jiná*. Ostatní pole
  čekají v httpOnly cookie (ne v adrese), hesla se píšou až potom.
- Mezikrok má stejný limit na IP jako odeslání. Nabídka je **stejná, ať
  majitel účet má, nebo nemá** (s bodem 4 není co prozrazovat).
- Přihlášený jméno a příjmení nevyplňuje (vezme se z účtu); *Přihlas se* nese
  vyplněnou loď s sebou; už čekající loď registrace ukáže („{loď} už čeká →
  Moje lodě“); příchod z regaty se nese (`?zavod=`) a konec nabídne regatu.
- Adresa **`/prihlaska`**, `/registrace` na ni přesměruje; bez otevřeného
  ročníku věta, kdy se přihlášky otevřou, ne 404.

### 3. Vrácená přihláška: postavit opravu, do té doby *Vrátit* schovat
**Shoda** (kolo 2 D, kolo 3 β: 1, 3, 4, 5, 7).
- Na kartě důvod doslova a *Doplnit* → předvyplněný formulář → *Poslat znovu*
  (`KDoplneni → Ceka`), loď se vrátí do fronty rozhodčího.
- **Co kapitán smí změnit:** loď bez výsledků — všechno; loď s výsledky
  (převzetí, obnova) — kategorii, typ a telefon; název a plachtu **vzkazem
  rozhodčímu** (nepovinné pole u každé opravy).
- Rozhodčí u odeslané opravy vidí, **co se změnilo a vzkaz** (3-ux).
- Dokud oprava není, úkon *Vrátit k doplnění* ve správě není nabízený.

### 4. Převod lodi, jejíž majitel má účet: ano, rozhoduje rozhodčí, bez lhůty
**Shoda** (kolo 2 B: 3, 5, 7, 9).
- Žádost o převzetí jde i u lodi s majitelem s účtem; **bez souhlasu a bez
  lhůty prodávajícího** (kupec nesmí čekat na člověka, kterému je to jedno).
- Pojistky místo čekání: u žádosti **kontakt dosavadního majitele** (z
  `KontaktOsoby`), věta následku, **předchozí majitel se zapíše**, *Vrátit
  předání* (jen rozhodčí, v historii) a dosavadní majitel uvidí v *Moje lodě*
  „{loď} předal rozhodčí {jméno} na {nového majitele} {datum}“ s kontaktem.
- **Staré vazby Majitel a Kapitán se při předání zruší samy a jejich klíče
  zneplatní v téže transakci**; posádka zůstane novému majiteli k pročištění
  („posádka po dřívějším majiteli“). Nenabízí se to rozhodčímu jako volba.
- **Podmínka (5, 9):** stavět až s bodem 9 (historie majitele a jména
  podle ročníku), jinak předání přepíše výsledky minulých let.

### 5. *Předat a schválit* jako jeden úkon; S5 smí jen rozhodčí
Úkon **shoda** (kolo 2 C); **kdo smí — většina 3 : 1** (kolo 3 δ: 3, 5, 9 pro
variantu 2, 1 proti).
- Plné tlačítko mimo `.stavy`, kategorie ve stejném formuláři, druhé klepnutí
  s větou následku („FAR STAR III přejde na Jana Nováka a pojede pohár 2027
  v Race. Petr Svoboda a Karel Dvořák k ní ztratí přístup, jejich telefony
  přestanou posílat polohu. Posádka zůstane.“), potvrzení **plné, ne červené**.
- *Zamítnout převzetí* s důvodem zamítne i přihlášku, kterou žádost založila.
  Dokud převzetí čeká, samostatné *Schválit* se nenabízí. Převzetí se počítá
  do *Co teď*.
- **S4** (majitel bez účtu): rozhodčí i pořadatel celého ročníku, vyšší moc
  rozhodčího. **S5** (majitel s účtem): **jen rozhodčí**; pořadatel místo
  tlačítka vidí „rozhoduje rozhodčí“.

### 6. Slovník — jedno místo, hlídaný testem
**Shoda** (kolo 2 F).

| Co | Podstatné jméno | Tlačítko / sloveso |
|---|---|---|
| vstup do poháru | **přihláška do poháru 2027** | *Přihlásit loď do poháru 2027* |
| regata | **přihláška na regatu** | *Přihlásit {loď} na {regata}* |
| úkon pořadatele | stav **zapsaná** | *Zapsat do startovní listiny* |
| na místě | **prezence** | *Potvrdit prezenci* |
| rozhodčí | schválení / vrácení / odmítnutí | *Schválit*, *Vrátit k doplnění*, *Odmítnout* |
| převzetí | **předání lodi** | kapitán *požádá o převzetí*, rozhodčí *předá* |

„Potvrdit“ jen prezence a e-mail; rok místo „ročníku“; kategorie „rozhodčí ji
**potvrdí, nebo změní**“; „rozhodčí ji **posoudí**“ místo slibu „schválí“;
„výsledky z minulých let zůstanou u lodi“ místo „i s body“. „Chceš jet pohár?“
smí zůstat (na Orlíku přirozené). Celé na jedné konstantě (kvůli pohár × série)
a `slovnik.test.ts` rozšířit o „zaregistr-“, „do ročníku“, „Požadavek“,
„potvrdí“ u regaty. Na obrazovce nikdy „ověřit“ (test).

### 7. Výzva podle stavu, na čtyřech místech — až po bodech 1 a 13
**Shoda** (kolo 2 G).

| Kdo | Úvod (hero) | Menu *Závodím*, 1. položka | Ročník pod podtitulkem | Lodě ročníku |
|---|---|---|---|---|
| nepřihlášený / bez lodi | plné *Přihlásit loď do poháru 2027* | totéž | plné | prázdné: plné; jinak obrys |
| loňská loď | plné *Přihlásit {loď} do poháru 2027* | totéž | plné | obrys |
| čeká / vráceno | štítek stavu → Moje lodě | *Moje lodě* | štítek | nic |
| v poháru | *Přihlásit {loď} na {regata}*, je-li vypsaná | *Moje lodě* | nic | nic |

Zmizí s koncem ročníku. **V lednu: ročník 2027 zveřejnit dřív, než Miloš pošle
výzvu** (prázdný ročník výzvu rozsvítí sám, `registrace-lodi.ts:21`). Plné
tlačítko jen tam, kde po klepnutí jde něco udělat. Náhled odkazu na FB
(`openGraph`).

### 8. Přidat do posádky: kapitán odpoví na jednu otázku
**Jednomyslně** (kolo 3 γ: 1, 3, 4, 7 pro variantu 1). Varianta „jeden QR,
cestu volí pozvaný“ nejde bez nového práva a endpointu (3-ux,
`KliceSprava.cs:62, 74`).
Pod *Přidat do posádky* dvě tlačítka přímo, s půl větou před klepnutím, podle
toho, co kapitán ví (7-psycholog): **„Bude loď vidět u sebe v appce“** →
kód, platí čtvrt hodiny · **„Jen poveze telefon, který posílá polohu“** →
odkaz do telefonu. *Kód* a *pozvánka* jen jako výsledek, ne jako nadpis.

### 9. Majitel a jméno lodi ve výsledcích platné pro ročník
**Shoda** (kolo 2 I: 5, 3, 8, 9) a **podmínka pro bod 4**. Pořadí poháru uvádí
majitele, startovní listina a výsledky regaty kormidelníka — dvě různá pole.

### 10. Kormidelník jako pole přihlášky na regatu — teď
**Rozhodl moderátor, ne shoda** (kolo 3 ζ 2 : 2 — teď 1, 5; později 3, 9).
Rozhoduje to, že argument „opraví pořadatel u prezence“ (3-ux) neplatí: tenhle
úkon dnes neexistuje (`napoveda/page.tsx:748`, 5-jachting), takže bez pole se
do výsledků zapisuje nepravda. Pole je předvyplněné přihlášeným (0 polí
navíc v obvyklém případě). **Podmínka 9-rizik platí:** kormidelník jako text
nebo osoba bez účtu, nikdy párování jménem na osobu s účtem.

### 11. Přejmenování a změna plachty rozhodčím — spolu s bodem 9, ne dřív
**Rozhodl moderátor, ne shoda** (kolo 3 ζ 2 : 2 — teď 3, 5; později 1, 9).
Oba argumenty platí, každý o jiném okamžiku: bez přejmenování vede vzkaz
z bodu 3 do prázdna a S6 je neprůchozí (3, 5); před historií podle ročníku by
přejmenování přepsalo staré výsledky (9). Proto **stavět v téže fázi jako
bod 9**, v nejmenší podobě (formulář ve správě lodí s historií „dříve …“,
bez slučování). **Do té doby** se u opravy nesmí slibovat, že rozhodčí název
nebo plachtu změní (výhrada 5-jachting), a S6 zůstává zapsaná jako neprůchozí.

### 12. Během čekání: posádku připojit ano, telefony ne
**Shoda** (kolo 3 ε: 3, 7, 9). Připojit posádku kódem jde i během čekání (mít
co dělat). **Vydat klíč nebo pozvánku telefonu smí až po schválení kdokoli,
i posádka** (dnes smí i posádka, `KliceSprava.cs:60–63`). Odmítnutí nové lodi
zruší i připojení vzniklá během čekání. Na kartě: „Po schválení spáruješ
telefony.“

### 13. Do pošty a po poště
**Shoda** (kolo 2 H).
- **Do pošty:** o e-mailu ani slovo; u telefonu „rozhodčí ti může zavolat,
  než tě schválí“; ve správě `tel:` a jedna věta nad frontou („Pošta zatím
  nechodí. Schval toho, koho znáš nebo komu jsi zavolal.“) místo štítku
  u každé lodi; *Zapomněl jsem heslo* → „Napiš rozhodčímu ({jméno, kontakt})“
  — rozhodčí člověka pozná nebo mu zavolá, heslo nastaví Filip, předá se na
  telefon z přihlášky.
- **Po poště:** „Poslali jsme odkaz na {e-mail}. Nepřišel? *Poslat znovu* ·
  *Opravit adresu*“; změny stavu e-mailem s odkazem do *Moje lodě*; schválení
  až s potvrzeným e-mailem (kromě zápisu u stolu), stav „čeká, až potvrdíš
  e-mail“.

### 14. Opravy bez sporu (kolo 2 J, přijaté všemi)
„Potvrdí“ → „zapíše“ u regaty · technické hlášky („API odpovědělo 500“,
„token“) → lidská věta · `.poznamka a` podtržení (WCAG 1.4.1) · hlavní úkon
řádku plný, `.stavy button` ověřit na 44 px · jedno plné tlačítko na obrazovku ·
převzetí v žádostech „čeká na rozhodčího“ · vypršelá cookie → „Účet máš, loď
vyplň znovu“ · osobní údaje ne do adresy · host se nepáruje jménem na osobu
s účtem · import nepřepíše majitele s vazbou z registrace/převzetí ·
odmítnutý registrant nevydává klíče · smazání požadavku nemaže odmítnutí
s historií, vyndání jako stav · **antispam bez JS** (past, limit na IP vč.
mezikroku, strop 3 čekajících lodí na účet, účty poháru ve vlastní organizaci
Zitadelu) · podobnost plachty bez předpony země · nápověda bez neplatných vět.

## Co se nemění
Doména (rámec 1–4), schvalování jedním úkonem, vyšší moc rozhodčího, host
přes pořadatele, celoroční kategorie lodi, obnova klepnutím, typ lodi
nepovinný. **Později:** slučování lodí, *moje / půjčená loď*, spolumajitelé.

## Pořadí stavby (podmínky z oborů)

1. **Bez změny modelu, hned:** štítek stavu (komponent) · *Moje lodě* podle
   bodu 1 vč. *Co teď* a appky · slovník + test · registrace podle bodu 2 +
   `/prihlaska` · texty „do pošty“ · *Vrátit* schovat · opravy z bodu 14 vč.
   antispamu · kontakt v „ozvi se“ (čeká na Filipa) · přihlášení na webu
   na celou sezónu (připomínka 9; postaveno 5. 12. 2026).
2. **Malé změny API:** oprava vrácené přihlášky (bod 3) · přidat do posádky
   (bod 8) · zámek klíčů do schválení (bod 12) · kormidelník (bod 10).
3. **Výzva na čtyři místa (bod 7)** — až po fázi 1 a antispamu, a po
   zveřejnění ročníku 2027.
4. **Historie podle ročníku (bod 9) → převod lodí (body 4–5) a přejmenování
   (bod 11)** — v tomhle pořadí.
5. **Po spuštění pošty:** bod 13 „po poště“.

## Rozhodl Filip 8. 12. 2026

- **Moje lodě v kebab menu nejsou.** Položka odešla při revizi nabídky
  (7. 12., commit 7216f060) a zůstává odebraná; přebíjí to dřívější
  rozhodnutí ji v nabídce *Závodím* držet. Odkazy „→ Moje lodě“ z hlášek
  a stránek zůstávají.

## Co čeká na Filipa
1. **Kontakt do „ozvi se“:** čí (rozhodčí ročníku, pořadatel regaty, adresa
   poháru), veřejně, nebo jen přihlášenému? Bez toho žádná hláška „ozvi se“
   nevznikne; do té doby „rozhodčí se ti ozve na {e-mail/telefon}“.
2. **Ročník 2027 zveřejnit před lednovou výzvou** (i bez regat).
3. **„Obvykle do X dnů“** — jen se skutečným číslem; jinak věta bez slibu času.
4. **Push o schválení do appky dřív než pošta?** Vyžaduje vázat zařízení na
   účet (dnes schválně ne, `ucet.tsx:149`).
5. **Stavět podle pořadí výš?** Fáze 1 je bez změny modelu a pokryje největší
   ticho (S2, S7, S8, S14).

## Co čeká na Miloše
Pohár × série (slovník visí na jedné konstantě) · kritérium kategorie Race
(věta pod výběrem) · VMP / technický průkaz „je-li vyžadován“ v souhlasu
(J17, verze souhlasu) · body při přeřazení kategorie uprostřed ročníku.

## Use casy kapitána (výchozí pro simulaci)
Z kola 2, sjednocené s rozhodnutími výš; podrobné průchody jsou v posudcích:
- **UC1 Nová loď z lednové výzvy** (S1, S2, S7) — `3-ux-kolo2.md`,
  `1-ergonomie-kolo2.md` UC-K1, `8-pr-kolo2.md` UC-PR1.
- **UC2 Kupec ojeté lodi, majitel má / nemá účet** (S4, S5) — `3-ux-kolo2.md`
  UC2, `9-rizika-kolo2.md` UC-R1, `5-jachting-kolo2.md` UC-J1.
- **UC3 Čekám a chci vědět, kde jsem; vráceno; schváleno** (S8, S9, S7) —
  `7-psycholog-kolo2.md` UC2, `4-jazyk-kolo2.md` UC-J2.
- **UC4 Další regata, kormidluje syn** (S7) — `1-ergonomie-kolo2.md` UC-K2,
  `5-jachting-kolo2.md` UC-J2.
- **UC5 Zapomenuté heslo bez pošty** (S13) — `9-rizika-kolo2.md` UC-R2.
- **UC6 Další sezóna** (S14) — obnova z *Co teď* / výzvy podle stavu.
- **Neprůchozí do fáze 4:** S6 (přejmenovaná loď) — vznikne nová loď.

## Co se při stavbě zapomene první
- **ergonomie:** po stavbě změřit hlavní cesty stejnými jednotkami — S2 nejvýš
  2 K + 7 P, S7 nejvýš 5 K, kontrola stavu 2 K odkudkoli; 44 px ověřit
  vykreslením.
- **design:** hierarchii kontrolovat na vykreslené stránce (nejvýš jedno plné
  tlačítko na kartu a je to hlavní úkon), štítek stavu jako komponent dřív
  než obrazovky.
- **UX:** každý nabízený úkon brát z téhož pravidla jako server; do všech
  „ozvi se“ v API (`PrihlaskaKapitana.cs`, `PrihlaskyRocniku.cs`,
  `PrevzetiLodi.cs`, `PrihlaskySprava.cs:392`) jméno a kontakt.
- **jazyk:** slovník v jedné konstantě hlídaný `slovnik.test.ts`; texty ze
  závěru nepřepisovat se slovem „ověřit“.
- **jachting:** jméno majitele a lodi ve výsledcích pro ročník; kormidelník
  a majitel jsou dva lidé, ne jedno pole.
- **psycholog:** „od kdy“ a jméno s kontaktem na kartě lodi; dosavadní majitel
  se o předání dozví větou, ne tím, že mu loď zmizí.
- **PR:** výzva, tlačítko, nadpis `/prihlaska` a náhled na FB stejným slovem;
  výzva až po zveřejnění ročníku a stavu na kartě.
- **rizika:** zneplatnění klíčů a zápis předchozího majitele v téže transakci
  jako předání; antispam před výzvou.

## Zapsané nesouhlasy
- **1-ergonomie k bodu 5:** S5 má smět i pořadatel — bez rozhodčího v klubovně
  by kupec nejel a musel přijít znovu. Přijato „jen rozhodčí“ (3 : 1), protože
  se bere loď živému účtu a jen rozhodčí smí *Vrátit předání*.
- **3-ux a 9-rizika k bodu 10:** kormidelník později. Moderátor rozhodl „teď“,
  protože oprava u prezence dnes neexistuje.
- **1-ergonomie a 9-rizika k bodu 11:** přejmenování později. Moderátor ho
  spojil s bodem 9, čímž námitku 9-rizik splnil; výhrada 5-jachting je
  zapsaná v bodě 11.

### Rozhodl Filip 11. 12. 2026 večer

- **„Ozvi se" ukáže toho, kdo s tím může hnout**, ne jednu pevnou osobu:
  u přihlášky do ročníku rozhodčího nebo správce, u regaty pořadatele
  nebo jeho pomocníka. Obecná adresa poháru ne — na ni by nikdo
  neodpověděl.
- **„Obvykle do 3 dnů"** u čekající přihlášky. Je to slib, který musí
  rozhodčí stíhat; bez čísla by kapitán nevěděl, jestli čekat den nebo
  tři týdny.
- **Schválení přihlášky jde pushem i mailem.** Push znamená svázat
  telefon s účtem, což dnes schválně není (`ucet.tsx:149`) — je to práce
  navíc a stojí ve frontě jako vlastní krok, ne jako samozřejmost.
- **Fáze 4 (historie podle ročníku, převod lodí mezi kapitány,
  přejmenování lodi) se odkládá za lednovou výzvu.** Je to migrace dat
  a do ledna mají přednost přihlášky a ročník 2027.

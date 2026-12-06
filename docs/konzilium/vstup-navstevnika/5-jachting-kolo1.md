# jachting na Orlíku a ČSJ — kolo 1

Měřeno 7. 12. 2026 na produkci, šířka 390 pt. „Zvyk praxe“ = jak to na regatách kajutových
lodí chodí. Neověřené označuji jako dojem.

## Typy příchozích
| Typ | Kdy v roce a s čím | Co chce | Účet? |
|---|---|---|---|
| **Loňský kapitán** (většina ze 37 lodí 2026, `PLAN.md` hlavička) | leden–únor, odkaz z výzvy rozhodčího (mail, FB, WhatsApp oddílu) | znovu přihlásit svou loď do poháru | má, nebo ho založí s přihláškou |
| **Nový majitel lodi** (jednotky za rok — dojem) | leden–květen, odkaz od kamaráda, Google | zjistit, jestli jeho loď smí jet a do jaké kategorie, a přihlásit ji | ano, s přihláškou |
| **Loď na zkoušku** (host) | týden před regatou, vypsání, známý z mola | jet jednu regatu bez závazku na celý rok | **ne** — zapíše ho pořadatel u stolu (`ZAVER.md` *Co se nemění*) |
| **Kapitán před regatou** | týden před regatou | vypsání, směrnice, přihláška na regatu | ano, má ho |
| **Posádka** (stálá i přibraná) | na molu při prezenci (QR z papíru), odkaz od kapitána do WhatsAppu | kdy je sraz, kde je loď, poslat trasu, večer výsledky | většinou **ne** |
| **Fanoušek** (rodina, chaty a kempy kolem Orlíku, jiné oddíly) | v den regaty a večer po ní, odkaz z FB a WhatsAppu | živá mapa, výsledky, pořadí, fotky | ne |
| **Pořadatel, rozhodčí** (jednotky lidí) | celý rok, ze záložky | do správy | má, role mu udělil správce |
| **Chci se svézt** (bez lodi) | jaro, Google | dostat se na loď | **ne** — to je přesně registrace, kterou Filip nechce |

## Co je dobře
- **Účet jen s lodí odpovídá tomu, kdo v poháru něco zapisuje.** Body sbírá loď (`PLAN.md`,
  *Doménový model*). Kdo nemá loď, nemá co přihlásit ani spravovat. V oboru je to stejné:
  přihlašuje se loď, ne člověk.
- **Menu dělí lidi na *Závodím* a *Fandím*** (`menu.tsx:41,48`). Tak se lidé u vody sami
  dělí. Jachtař řekne „jezdím pohár“, rodina řekne „fandím“.
- **Záplata `a5de9cbc` dává fanouškovi větu, že účet nepotřebuje** (`prihlaseni/login/page.tsx:91`).
  Fanoušek se jinak bojí, že mu bez účtu něco uteče, třeba mapa nebo výsledky.
- **QR pro posádku na papíře od pořadatele** (`PLAN.md` *Jak se z přihlášení stane…*) je
  přesně okamžik prezence: posádka stojí u stolu, kapitán podepisuje, telefony jsou v ruce.
- **Stránka regaty nese *Vypsání závodu* a *Plachetní směrnici* jako první dvě sekce.**
  To jsou dva dokumenty, které kapitán týden před regatou hledá. Jmenují se stejně jako
  v ZPJ (vypsání = NoR, směrnice = SI).

## Co je špatně

**1. „Přihlásit“ v hlavičce jachtař čte jako „přihlásit se do závodu“.**
- **Nález** — v oboru znamená *přihláška* a *přihlásit se* vždycky přihlášku do závodu.
  Česká vypsání píšou „přihlásit se lze do…“, ČSJ má „přihlášky do závodů“. Jediné tlačítko
  se slovem *Přihlásit* na úvodu (`menu.tsx`, odkaz `/prihlaseni`) proto kapitán s lodí
  klepne v domnění, že jde přihlásit loď. Přesně to 7. 12. udělal Filip.
- **Proč to vadí** — nejcennější příchozí, kapitán z výzvy, skončí u hesla a účet nemá.
  Fanoušek se to tlačítko zase bojí nechat bez povšimnutí.
- **Návrh** — v hlavičce se smí slovem *přihlásit* jmenovat jen loď. Slovo pro účet vybere
  4-jazyk. V oboru se pro účet používá „účet“, „můj profil“ nebo „vstup“, nikdy „registrace“
  (viz bod 6).

**2. Úvod nemá cestu pro loď ani přes zimu, ani v sezóně.**
- **Nález** — na úvodu není žádný odkaz na `/prihlaska` (měřeno: 0 odkazů na 4 049 px
  stránky). Kalendář je až na 641 px, novinky na 1 165 px. Ani stránka vypsané regaty
  (`/serie/2027/zavody/jarni-vitr`) nemá přihlášku na regatu, jen sedm sekcí s dokumenty
  a listinami.
- **Proč to vadí** — rok má dvě vlny. **Leden až březen** patří lodím: výzva, obnova
  přihlášky, noví majitelé. **Květen až září** patří regatám a fanouškům. Dnešní úvod
  ukazuje celý rok to, co se hodí jen pro tu druhou vlnu: konečné pořadí 2026 a „Další:
  Jarní vítr“. Kdo přijde v lednu s lodí, nemá kam klepnout.
- **Návrh** — výzvu na úvod stavět podle kalendáře poháru. Od zveřejnění ročníku do první
  regaty je hlavní věta pro lodě („Přihlášky do poháru 2027 jsou otevřené“). V sezóně se
  vrací k regatě a pořadí. Je to bod 7 závěru *vstup-kapitana*, jen s datem místo stavu.

**3. Posádka je typ, který účet téměř nikdy nepotřebuje. Cesta přes `/pripojeni` z ní dělá
typ, který na registraci narazí.**
- **Nález** — QR na papíře vede na `/pripojeni` a ta nepřihlášeného pošle na přihlášení
  (`pripojeni/akce.ts:22`). Účet se ale zakládá jen s lodí.
- **Proč to vadí** — posádka se na Orlíku obměňuje. Stálé jádro jsou dva nebo tři lidé
  a k tomu přibraní na jednu regatu (rodina, kamarádi, někdo z mola). Ti chtějí vědět,
  kde je sraz, poslat trasu a večer vidět výsledek. Nic z toho účet nepotřebuje: výsledky
  jsou veřejné a trasu posílá telefon pozvánkou bez účtu (`ZAVER.md` bod 8, „Jen poveze
  telefon“). Když QR pošle přibraného člověka na heslo, buď odejde, nebo založí účet bez
  lodi. To je přesně ten případ, kterého se Filip bojí.
- **Návrh** — QR, který se rozdává u stolu, ať vede na pozvánku telefonu nebo na stránku
  lodi, ne na přihlášení. Připojení s účtem ať zůstane pro stálou posádku, kterou si
  kapitán vybere sám (*Přidat do posádky*, „Bude loď vidět u sebe“).

**4. Loď na zkoušku (host) na webu chybí, a přitom to je obvyklá cesta nováčka.**
- **Nález** — blok *Ještě nemáš účet?* zná jen dvě možnosti: fandíš, nebo „máš loď a chceš
  jet pohár“ (`prihlaseni/login/page.tsx:91–95`). Host přes pořadatele platí
  (`ZAVER.md` *Co se nemění*), ale vede k němu jen věta na přihlášce na regatu.
- **Proč to vadí** — nový majitel se zvykem praxe nejdřív sveze jednu regatu, než se zaváže
  na celý rok. Když vidí jen „přihlásit loď do poháru“, buď nepřijede, nebo přihlásí loď
  na celý rok. Pak dostává DNC za regaty, na které nejel (body neúčasti, `PLAN.md`
  *Otevřené: přihlášení lodi na jednu zastávku*). Ten druhý případ vyrábí právě účty, které
  pak v poháru nejezdí.
- **Návrh** — přidat třetí větu: „Chceš si to jednou zkusit? Přijeď na prezenci, pořadatel
  tě zapíše jako hosta. Účet nepotřebuješ.“ Ke kontaktu pořadatele z vypsání (`ZAVER.md`,
  *Co čeká na Filipa* 1).

**5. Přihlášku často nevyplňuje majitel. Účet tak vznikne na jiného člověka než na kapitána.**
- **Nález** — účet vzniká na osobu, která formulář odeslala, a ta se zapíše jako majitel
  (`RegistraceLodi.cs:118–123`, `ZAVER.md` *Později: moje / půjčená loď*).
- **Proč to vadí** — starší majitelé kajutovek přihlášku běžně svěří synovi, dceři nebo
  kamarádovi z posádky. Některé lodě vlastní oddíl nebo firma (dojem, ověří Miloš). Typ
  „přihlašuji loď za někoho“ je u vstupu skutečný. Dnes z něj vznikne účet, který loď
  vlastní jen na papíře webu.
- **Návrh** — tady nic nestavět. Do vstupní věty ale nepsat „máš loď“, ale „jezdíš s lodí
  pohár“. Vyplnit to tak může i ten, kdo loď přihlašuje za majitele. Model nechat na
  pozdější bod *moje / půjčená loď*.

**6. „Registrace“ znamená v jachtingu něco jiného.**
- **Nález** — redirect `/registrace` → `/prihlaska` (`ZAVER.md` bod 2). Na webu ČSJ znamená
  *registrace* členství závodníka ve svazu (registrační číslo, licence).
- **Proč to vadí** — kdo uvidí „registrace“, může si myslet, že pohár chce svazovou licenci.
  Ta se na Orlíku nevyžaduje a nováček s malou lodí by se mohl zaleknout.
- **Návrh** — slovo *registrace* na obrazovku nepouštět vůbec (přesměrování nevadí).
  Navazuje na test „zaregistr-“ ve slovníku (`ZAVER.md` bod 6).

**7. Stránka regaty tvrdí v prosinci „Právě se jede 4. rozjížďka“.**
- **Nález** — stránka regaty Jarní vítr (15. 5. 2027) to na produkci 7. 12. ukazuje.
  Pravděpodobně jde o pozůstatek ukázkových dat (dojem, neověřoval jsem příčinu).
- **Proč to vadí** — fanoušek z FB i kapitán to poznají na první pohled. Web, který lže
  o tom, co se jede, ztratí důvěru i ve výsledky.
- **Návrh** — „právě se jede“ ukazovat jen v den regaty. Příčinu dohledá 3-ux nebo 9-rizika.

## Co bych potřeboval vědět
- **Filip / Miloš:** kolik lodí ročně přibývá a kolik jich jede jen jednu regatu jako host?
  Podle toho se pozná, jestli host potřebuje větu na úvodu, nebo stačí u přihlášky.
- **Miloš:** kam vede odkaz ve výzvě, na úvod, nebo rovnou na `/prihlaska`? Je to nejčastější
  vstup kapitánů v roce a cíl toho odkazu rozhoduje víc než hlavička.
- **Miloš:** jsou mezi loděmi poháru lodě oddílů nebo firem (bod 5)?
- **3-ux:** potřebuje posádka účet ještě k něčemu, co pozvánka telefonu nepokryje (bod 3)?
- **9-rizika:** je host zapsaný pořadatelem bez účtu bezpečnější cesta pro nováčka, než
  registrace s lodí, kterou rozhodčí posuzuje?
- **8-pr:** výzva podle kalendáře (bod 2). Kdy se v lednu posílá, aby úvod přepnul včas?

## Čeho se nedotýkám
Konkrétní slova tlačítek a nadpisů (4-jazyk; dodávám jen oborová: přihláška = do závodu,
vypsání, směrnice, prezence, host, kormidelník, registrace = svazová). Rozvržení úvodu
a hlavičky (2-design, 1-ergonomie). Toky a slepé uličky mimo posádku (3-ux). Zneužití
registrace (9-rizika). Technické provedení všech návrhů.
